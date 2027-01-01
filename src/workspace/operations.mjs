import { seedConversations, seedCampaigns, validShowcaseData } from '../showcase/model.mjs';
import { seedData as seedRecords, validData as validRecords, today } from '../domain.mjs';

export const practitioners = ['Dr. Kavya Rao', 'Dr. Dev Shah'];
export const appointmentStatuses = [
  'Booked',
  'Checked in',
  'In consultation',
  'Completed',
  'Cancelled',
];
export const roles = ['Administrator', 'Receptionist', 'Clinician', 'Observer'];
const permissions = {
  Administrator: ['patients', 'tasks', 'billing', 'schedule', 'inbox', 'campaigns'],
  Receptionist: ['patients', 'tasks', 'schedule', 'inbox'],
  Clinician: ['tasks', 'schedule', 'inbox'],
  Observer: [],
};

export function canWrite(role, module) {
  return permissions[role]?.includes(module) ?? false;
}

export function seedData() {
  return {
    ...seedRecords(),
    version: 3,
    appointments: [
      {
        id: 'appt-1',
        patientId: 'pt-1',
        practitioner: practitioners[0],
        date: today(),
        time: '09:30',
        duration: 30,
        reason: 'Routine check-up',
        status: 'Booked',
      },
      {
        id: 'appt-2',
        patientId: 'pt-2',
        practitioner: practitioners[1],
        date: today(),
        time: '10:00',
        duration: 30,
        reason: 'Dental consultation',
        status: 'Checked in',
      },
      {
        id: 'appt-3',
        patientId: 'pt-4',
        practitioner: practitioners[0],
        date: today(),
        time: '11:00',
        duration: 60,
        reason: 'Preventive care',
        status: 'In consultation',
      },
    ],
    activity: [],
    conversations: seedConversations(),
    campaigns: seedCampaigns(),
  };
}

export function timeInMinutes(time) {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

export function nextStatuses(status) {
  return (
    {
      Booked: ['Checked in', 'Cancelled'],
      'Checked in': ['In consultation', 'Cancelled'],
      'In consultation': ['Completed'],
      Completed: [],
      Cancelled: [],
    }[status] ?? []
  );
}

export function appointmentError(draft, appointments, patients) {
  const patient = patients.find((p) => p.id === draft.patientId);
  if (!patient || patient.status !== 'Active') return 'Choose an active patient before booking.';
  if (!practitioners.includes(draft.practitioner)) return 'Choose a practitioner.';
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(draft.date) ||
    Number.isNaN(new Date(draft.date + 'T12:00:00').valueOf()) ||
    new Date(draft.date + 'T12:00:00').toLocaleDateString('en-CA') !== draft.date
  )
    return 'Choose a valid appointment date.';
  if (draft.date < today()) return 'Choose today or a future date.';
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(draft.time) || ![20, 30, 60].includes(draft.duration))
    return 'Choose a valid time and a 20, 30, or 60 minute duration.';
  const start = timeInMinutes(draft.time);
  const end = start + draft.duration;
  if (start < 9 * 60 || end > 18 * 60)
    return 'Appointments must fit within clinic hours, 09:00–18:00.';
  if (!draft.reason.trim()) return 'Add a visit reason.';
  const collision = appointments.find(
    (a) =>
      a.id !== draft.id &&
      a.status !== 'Cancelled' &&
      a.date === draft.date &&
      (a.practitioner === draft.practitioner || a.patientId === draft.patientId) &&
      start < timeInMinutes(a.time) + a.duration &&
      end > timeInMinutes(a.time),
  );
  if (collision)
    return collision.patientId === draft.patientId
      ? 'This patient already has an overlapping appointment.'
      : `${draft.practitioner} already has an appointment at that time. Choose another slot.`;
  return '';
}

export function migrateWorkspace(value) {
  if (value?.version === 1 && validRecords(value)) return { ...seedData(), ...value, version: 3 };
  if (value?.version === 2)
    return { ...value, version: 3, conversations: seedConversations(), campaigns: seedCampaigns() };
  return value;
}

export function validData(value) {
  if (
    !value ||
    value.version !== 3 ||
    !validRecords({ ...value, version: 1 }) ||
    !Array.isArray(value.appointments) ||
    !Array.isArray(value.activity)
  )
    return false;
  const string = (value) => typeof value === 'string';
  const appointmentsOk = value.appointments.every(
    (a) =>
      a &&
      ['id', 'patientId', 'practitioner', 'date', 'time', 'reason', 'status'].every((key) =>
        string(a[key]),
      ) &&
      practitioners.includes(a.practitioner) &&
      appointmentStatuses.includes(a.status) &&
      [20, 30, 60].includes(a.duration) &&
      /^([01]\d|2[0-3]):[0-5]\d$/.test(a.time) &&
      /^\d{4}-\d{2}-\d{2}$/.test(a.date) &&
      value.patients.some((p) => p.id === a.patientId),
  );
  const activitiesOk = value.activity.every(
    (a) =>
      a &&
      ['id', 'at', 'actor', 'module', 'action', 'detail'].every((key) => string(a[key])) &&
      !Number.isNaN(Date.parse(a.at)) &&
      ['patients', 'tasks', 'billing', 'schedule', 'inbox', 'campaigns'].includes(a.module),
  );
  return (
    appointmentsOk &&
    activitiesOk &&
    validShowcaseData(value) &&
    new Set(value.appointments.map((a) => a.id)).size === value.appointments.length
  );
}

// Derive activity from committed state changes, so failed requests never appear as successful work.
export function recordChanges(before, after, actor, operationId, timestamp) {
  const changes = [];
  for (const [collection, module] of [
    ['patients', 'patients'],
    ['tasks', 'tasks'],
    ['invoices', 'billing'],
    ['appointments', 'schedule'],
    ['conversations', 'inbox'],
    ['campaigns', 'campaigns'],
  ]) {
    const previous = new Map(before[collection].map((row) => [row.id, row]));
    const next = new Map(after[collection].map((row) => [row.id, row]));
    const label = (row) =>
      row.name ||
      row.title ||
      row.number ||
      row.subject ||
      `${after.patients.find((p) => p.id === row.patientId)?.name || 'Patient'} · ${row.date} ${row.time}`;
    for (const row of after[collection]) {
      const old = previous.get(row.id);
      if (!old) changes.push({ module, action: 'Created', detail: label(row) });
      else if (JSON.stringify(old) !== JSON.stringify(row)) {
        if (collection === 'conversations') {
          const changed = row.messages.filter(
            (message) =>
              !old.messages.some(
                (previous) =>
                  previous.id === message.id &&
                  JSON.stringify(previous) === JSON.stringify(message),
              ),
          );
          if (changed.length)
            for (const message of changed)
              changes.push({
                module,
                action:
                  message.direction === 'note'
                    ? 'Internal note saved'
                    : message.state === 'Failed'
                      ? 'Delivery failed'
                      : message.direction === 'incoming'
                        ? 'Message received'
                        : 'Message sent',
                detail: label(row),
              });
          else if (old.status !== row.status || old.assignee !== row.assignee)
            changes.push({
              module,
              action:
                old.status !== row.status
                  ? 'Conversation ' + row.status.toLowerCase()
                  : 'Assignment changed',
              detail: label(row),
            });
          continue;
        }
        const action =
          collection === 'invoices' && row.payments.length > old.payments.length
            ? 'Payment recorded'
            : old.status !== row.status
              ? `${old.status} → ${row.status}`
              : 'Updated';
        changes.push({ module, action, detail: label(row) });
      }
    }
    for (const row of before[collection])
      if (!next.has(row.id)) changes.push({ module, action: 'Deleted', detail: label(row) });
  }
  return {
    ...after,
    activity: [
      ...changes.map((change, index) => ({
        ...change,
        id: `${operationId}-${index}`,
        actor,
        at: timestamp,
      })),
      ...before.activity,
    ].slice(0, 200),
  };
}

export function reportMetrics(data, from, to) {
  const within = (date) => date >= from && date <= to;
  const invoices = data.invoices.filter((i) => within(i.date));
  const billed =
    invoices.reduce(
      (sum, i) =>
        sum +
        i.items.reduce((s, item) => s + Math.round(item.quantity * item.rate * 100), 0) -
        Math.round(i.discount * 100),
      0,
    ) / 100;
  // Collection belongs to the payment date, even if the invoice was raised earlier.
  const collected =
    data.invoices.reduce(
      (sum, i) =>
        sum +
        i.payments
          .filter((p) => within(p.date))
          .reduce((s, p) => s + Math.round(p.amount * 100), 0),
      0,
    ) / 100;
  const appointments = data.appointments.filter((a) => within(a.date));
  const statusCounts = appointmentStatuses.map((status) => ({
    status,
    count: appointments.filter((a) => a.status === status).length,
  }));
  const paymentModes = ['UPI', 'Card', 'Cash', 'Bank transfer'].map((mode) => ({
    mode,
    amount:
      data.invoices.reduce(
        (sum, i) =>
          sum +
          i.payments
            .filter((p) => p.mode === mode && within(p.date))
            .reduce((s, p) => s + Math.round(p.amount * 100), 0),
        0,
      ) / 100,
  }));
  return {
    billed,
    collected,
    appointments: appointments.length,
    completed: appointments.filter((a) => a.status === 'Completed').length,
    statusCounts,
    paymentModes,
    invoices,
  };
}
