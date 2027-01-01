import test from 'node:test';
import assert from 'node:assert/strict';
import {
  appointmentError,
  canWrite,
  migrateWorkspace,
  nextStatuses,
  recordChanges,
  reportMetrics,
  seedData,
  validData,
} from '../src/workspace/operations.mjs';
import { seedData as originalData, today } from '../src/domain.mjs';

const appointment = (overrides) => ({
  id: 'new-visit',
  patientId: 'pt-1',
  practitioner: 'Dr. Kavya Rao',
  date: today(),
  time: '14:00',
  duration: 30,
  reason: 'Follow-up',
  status: 'Booked',
  ...overrides,
});

test('appointments reject practitioner overlap, patient overlap, and invalid clinic hours', () => {
  const data = seedData();
  assert.match(
    appointmentError(
      appointment({ patientId: 'pt-2', time: '09:45' }),
      data.appointments,
      data.patients,
    ),
    /already has an appointment/,
  );
  assert.match(
    appointmentError(
      appointment({ practitioner: 'Dr. Dev Shah', time: '09:45' }),
      data.appointments,
      data.patients,
    ),
    /patient already has/,
  );
  assert.match(
    appointmentError(appointment({ time: '17:45' }), data.appointments, data.patients),
    /clinic hours/,
  );
  assert.match(
    appointmentError(appointment({ date: '2026-02-30' }), data.appointments, data.patients),
    /valid appointment date/,
  );
  assert.match(
    appointmentError(appointment({ patientId: 'pt-3' }), data.appointments, data.patients),
    /active patient/,
  );
});

test('adjacent visits and rescheduling the same record do not conflict; cancellations release slots', () => {
  const data = seedData();
  assert.equal(
    appointmentError(appointment({ time: '10:00' }), data.appointments, data.patients),
    '',
  );
  assert.equal(appointmentError(data.appointments[0], data.appointments, data.patients), '');
  const appointments = data.appointments.map((a) => ({ ...a, status: 'Cancelled' }));
  assert.equal(appointmentError(appointment({ time: '09:30' }), appointments, data.patients), '');
});

test('queue state machine closes terminal states and prevents skipping clinical steps', () => {
  assert.deepEqual(nextStatuses('Booked'), ['Checked in', 'Cancelled']);
  assert.deepEqual(nextStatuses('In consultation'), ['Completed']);
  assert.deepEqual(nextStatuses('Completed'), []);
  assert.deepEqual(nextStatuses('Cancelled'), []);
});

test('role policies distinguish financial writes from reception and clinical operations', () => {
  assert.equal(canWrite('Administrator', 'billing'), true);
  assert.equal(canWrite('Receptionist', 'billing'), false);
  assert.equal(canWrite('Receptionist', 'schedule'), true);
  assert.equal(canWrite('Clinician', 'patients'), false);
  assert.equal(canWrite('Clinician', 'schedule'), true);
  assert.equal(canWrite('Observer', 'tasks'), false);
  assert.equal(canWrite('invented', 'billing'), false);
});

test('activity is derived from real changes; identical snapshots produce no duplicate events', () => {
  const before = seedData();
  const after = structuredClone(before);
  after.tasks[0].status = 'Done';
  const result = recordChanges(before, after, 'Administrator', 'op-1', '2026-12-10T10:00:00Z');
  assert.equal(result.activity.length, 1);
  assert.equal(result.activity[0].action, 'To do → Done');
  assert.equal(result.activity[0].detail, before.tasks[0].title);
  assert.equal(
    recordChanges(result, result, 'Administrator', 'op-2', '2026-12-10T10:01:00Z').activity.length,
    1,
  );
});

test('report collection follows payment date independently of invoice date', () => {
  const data = seedData();
  data.invoices = [
    {
      ...data.invoices[0],
      date: '2026-10-01',
      payments: [{ id: 'paid-later', amount: 1000, mode: 'UPI', date: '2026-11-15' }],
    },
  ];
  const report = reportMetrics(data, '2026-11-01', '2026-11-30');
  assert.equal(report.billed, 0);
  assert.equal(report.collected, 1000);
  assert.equal(report.paymentModes.find((p) => p.mode === 'UPI').amount, 1000);
});

test('version-one migration preserves user records and initializes new workflow collections', () => {
  const old = originalData();
  old.patients[0].name = 'Changed before upgrade';
  const migrated = migrateWorkspace(old);
  assert.equal(migrated.version, 3);
  assert.equal(migrated.patients[0].name, 'Changed before upgrade');
  assert.equal(migrated.activity.length, 0);
  assert.equal(validData(migrated), true);
  assert.equal(validData({ ...migrated, appointments: [{}] }), false);
  assert.equal(validData({ ...migrated, activity: [{}] }), false);
});
