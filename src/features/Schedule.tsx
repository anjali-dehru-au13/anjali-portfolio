import { useEffect, useRef, useState } from 'react';
import type { Appointment, DemoData, ModuleProps } from '../workspace/types';
import { appointmentError, nextStatuses, practitioners } from '../workspace/operations.mjs';
import { today } from '../domain.mjs';
import { dateLabel, initials, uid } from '../lib/format';
import { Badge, Empty, Icon, Modal, Search, Stats } from '../components/ui';

type Command = {
  kind: 'create' | 'update' | 'status';
  appointment: Appointment;
  previousStatus?: string;
};

export function Schedule({ data, setData, notify, readOnly = false }: ModuleProps) {
  const [date, setDate] = useState(today());
  const [practitioner, setPractitioner] = useState('All');
  const [search, setSearch] = useState('');
  const [view, setView] = useState('Agenda');
  const [editor, setEditor] = useState<Appointment | null>(null);
  const [editing, setEditing] = useState(false);
  const [cancelling, setCancelling] = useState<Appointment | null>(null);
  const [pending, setPending] = useState(false);
  const [failNext, setFailNext] = useState(false);
  const [failure, setFailure] = useState('');
  const [retry, setRetry] = useState<Command | null>(null);
  const mounted = useRef(true);
  const current = useRef({ data, readOnly });
  current.current = { data, readOnly };
  const locked = useRef(false);
  const draggingId = useRef<string | null>(null);
  const [dropTarget, setDropTarget] = useState('');
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const patientName = (id: string) =>
    data.patients.find((p) => p.id === id)?.name || 'Unknown patient';
  const rows = data.appointments
    .filter(
      (a) =>
        a.date === date &&
        (practitioner === 'All' || a.practitioner === practitioner) &&
        `${patientName(a.patientId)} ${a.reason}`.toLowerCase().includes(search.toLowerCase()),
    )
    .sort((a, b) => a.time.localeCompare(b.time));

  function validate(command: Command, snapshot: DemoData) {
    const existing = snapshot.appointments.find((a) => a.id === command.appointment.id);
    if (command.kind !== 'create' && !existing)
      return 'This appointment no longer exists. Close the form and refresh this view.';
    if (command.kind === 'status') {
      if (
        existing!.status !== command.previousStatus ||
        !nextStatuses(existing!.status).includes(command.appointment.status)
      )
        return 'The appointment changed. Review its current status before trying again.';
      return '';
    }
    if (command.kind === 'update' && existing!.status !== 'Booked')
      return 'Only booked appointments can be rescheduled.';
    return appointmentError(command.appointment, snapshot.appointments, snapshot.patients);
  }

  async function execute(command: Command) {
    if (locked.current) return;
    if (current.current.readOnly) {
      setFailure('Your current demo role cannot change appointments.');
      return;
    }
    const invalid = validate(command, current.current.data);
    if (invalid) {
      setFailure(invalid);
      setRetry(null);
      return;
    }
    locked.current = true;
    setPending(true);
    setFailure('');
    setRetry(null);
    const shouldFail = failNext;
    setFailNext(false);
    // A deterministic simulated transport lets reviewers inspect pending and retry behavior offline.
    await new Promise((resolve) => setTimeout(resolve, 450));
    if (!mounted.current) {
      locked.current = false;
      return;
    }
    locked.current = false;
    setPending(false);
    if (current.current.readOnly) {
      setFailure('Your role changed while saving. Nothing was written.');
      return;
    }
    if (shouldFail) {
      setFailure(
        'The simulated service is unavailable. Your changes were kept; nothing was saved.',
      );
      setRetry(command);
      return;
    }
    const stale = validate(command, current.current.data);
    if (stale) {
      setFailure(stale);
      return;
    }
    setData((previous) => ({
      ...previous,
      appointments:
        command.kind === 'create'
          ? [...previous.appointments, command.appointment]
          : previous.appointments.map((a) =>
              a.id === command.appointment.id ? command.appointment : a,
            ),
    }));
    setEditor(null);
    setCancelling(null);
    setRetry(null);
    notify(
      command.kind === 'create'
        ? 'Appointment booked.'
        : command.kind === 'update'
          ? 'Appointment rescheduled.'
          : `Appointment moved to ${command.appointment.status.toLowerCase()}.`,
    );
  }

  function openEditor(appointment?: Appointment) {
    setFailure('');
    setRetry(null);
    setEditing(!!appointment);
    setEditor(
      appointment
        ? { ...appointment }
        : {
            id: uid(),
            patientId: data.patients.find((p) => p.status === 'Active')?.id || '',
            practitioner: practitioners[0],
            date,
            time: '14:00',
            duration: 30,
            reason: '',
            status: 'Booked',
          },
    );
  }

  const error = failure && (
    <div className="request-error" role="alert">
      <p>{failure}</p>
      {retry && (
        <button
          type="button"
          className="button ghost small"
          disabled={pending || readOnly}
          onClick={() => void execute(retry)}
        >
          Retry save
        </button>
      )}
    </div>
  );
  const statusButtons = (appointment: Appointment) => (
    <div className="queue-actions">
      {nextStatuses(appointment.status).map((status: string) => (
        <button
          className={`button small ${status === 'Cancelled' ? 'ghost' : 'subtle'}`}
          key={status}
          disabled={pending || readOnly}
          onClick={() => {
            setFailure('');
            setRetry(null);
            if (status === 'Cancelled') setCancelling(appointment);
            else
              void execute({
                kind: 'status',
                appointment: { ...appointment, status },
                previousStatus: appointment.status,
              });
          }}
        >
          {status === 'Checked in'
            ? 'Check in'
            : status === 'In consultation'
              ? 'Start consultation'
              : status === 'Completed'
                ? 'Complete visit'
                : 'Cancel visit'}
        </button>
      ))}
    </div>
  );

  return (
    <>
      <div className="module-heading">
        <div>
          <h3>Appointments & queue</h3>
          <p>Conflict-aware scheduling, from booking to completion.</p>
        </div>
        <button
          className="button primary small"
          disabled={readOnly || pending}
          onClick={() => openEditor()}
        >
          <Icon name="plus" size={17} /> Book appointment
        </button>
      </div>
      <Stats
        items={[
          { label: 'Visits in view', value: rows.filter((a) => a.status !== 'Cancelled').length },
          { label: 'Waiting', value: rows.filter((a) => a.status === 'Checked in').length },
          { label: 'Completed', value: rows.filter((a) => a.status === 'Completed').length },
        ]}
      />
      <div className="module-toolbar schedule-toolbar">
        <label className="date-filter">
          Appointment date
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <select
          aria-label="Filter practitioner"
          value={practitioner}
          onChange={(e) => setPractitioner(e.target.value)}
        >
          <option value="All">All practitioners</option>
          {practitioners.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
        <Search value={search} onChange={setSearch} placeholder="Search appointments" />
        <div className="view-switch">
          {['Agenda', 'Queue'].map((value) => (
            <button key={value} aria-pressed={view === value} onClick={() => setView(value)}>
              {value}
            </button>
          ))}
        </div>
      </div>
      <div className="simulation-control">
        <label>
          <input
            type="checkbox"
            checked={failNext}
            disabled={pending || readOnly}
            onChange={(e) => setFailNext(e.target.checked)}
          />{' '}
          Simulate failure on next save
        </label>
        <span>Try recovery without losing your form.</span>
      </div>
      {!editor && !cancelling && error}
      <div aria-live="polite" className="pending-status">
        {pending ? 'Saving appointment…' : ''}
      </div>
      {view === 'Agenda' ? (
        rows.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Patient</th>
                  <th>Practitioner</th>
                  <th>Reason</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <strong>{a.time}</strong>
                      <small className="cell-subtext">{a.duration} minutes</small>
                    </td>
                    <td>
                      <span className="patient-inline">
                        <span className="avatar">{initials(patientName(a.patientId))}</span>
                        {patientName(a.patientId)}
                      </span>
                    </td>
                    <td>{a.practitioner}</td>
                    <td>{a.reason}</td>
                    <td>
                      <Badge kind={a.status}>{a.status}</Badge>
                    </td>
                    <td>
                      {a.status === 'Booked' && (
                        <button
                          className="text-button"
                          disabled={pending || readOnly}
                          onClick={() => openEditor(a)}
                        >
                          Reschedule
                        </button>
                      )}
                      {statusButtons(a)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty
            title="No appointments in this view"
            description="Change the date or filters, or book a new visit."
          />
        )
      ) : (
        <div className="queue-grid">
          {['Booked', 'Checked in', 'In consultation', 'Completed'].map((status: string) => (
            <section
              className={`queue-column ${dropTarget === status ? 'drop-target' : ''}`}
              key={status}
              aria-label={`${status} queue`}
              onDragOver={(event) => {
                const source = data.appointments.find((item) => item.id === draggingId.current);
                if (
                  !readOnly &&
                  !pending &&
                  source &&
                  nextStatuses(source.status).includes(status)
                ) {
                  event.preventDefault();
                  event.dataTransfer.dropEffect = 'move';
                  setDropTarget(status);
                }
              }}
              onDragLeave={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node)) setDropTarget('');
              }}
              onDrop={(event) => {
                event.preventDefault();
                setDropTarget('');
                const source = data.appointments.find((item) => item.id === draggingId.current);
                draggingId.current = null;
                if (!source || readOnly || pending || !nextStatuses(source.status).includes(status))
                  return;
                setFailure('');
                setRetry(null);
                if (status === 'Cancelled') setCancelling(source);
                else
                  void execute({
                    kind: 'status',
                    appointment: { ...source, status },
                    previousStatus: source.status,
                  });
              }}
            >
              <h4>
                {status} <span>{rows.filter((a) => a.status === status).length}</span>
              </h4>
              {rows
                .filter((a) => a.status === status)
                .map((a) => (
                  <article
                    className="queue-card"
                    key={a.id}
                    draggable={!readOnly && !pending && nextStatuses(a.status).length > 0}
                    onDragStart={(event) => {
                      draggingId.current = a.id;
                      event.dataTransfer.setData('application/x-portfolio-appointment', a.id);
                      event.dataTransfer.effectAllowed = 'move';
                    }}
                    onDragEnd={() => {
                      draggingId.current = null;
                      setDropTarget('');
                    }}
                  >
                    <span className="queue-time">
                      {a.time} · {a.duration} min
                    </span>
                    <h4>{patientName(a.patientId)}</h4>
                    <p>{a.practitioner}</p>
                    <p>{a.reason}</p>
                    {statusButtons(a)}
                  </article>
                ))}
              {!rows.some((a) => a.status === status) && (
                <p className="column-empty">No visits here</p>
              )}
            </section>
          ))}
        </div>
      )}
      <p className="module-hint">
        Clinic hours: 09:00–18:00. Overlaps are checked for both the practitioner and patient. Drag
        a queue card to its next allowed column, or use the action buttons. Completed visits cannot
        be reopened.
      </p>
      {editor && (
        <Modal
          title={editing ? 'Reschedule appointment' : 'Book an appointment'}
          onClose={() => {
            if (!pending) {
              setEditor(null);
              setFailure('');
            }
          }}
        >
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void execute({
                kind: editing ? 'update' : 'create',
                appointment: { ...editor, reason: editor.reason.trim() },
              });
            }}
          >
            <fieldset disabled={pending || readOnly} className="plain-fieldset">
              <div className="form-grid">
                <label className="full">
                  Patient
                  <select
                    aria-label="Appointment patient"
                    value={editor.patientId}
                    required
                    onChange={(e) => {
                      setEditor({ ...editor, patientId: e.target.value });
                      setFailure('');
                      setRetry(null);
                    }}
                  >
                    {data.patients
                      .filter((p) => p.status === 'Active')
                      .map((p) => (
                        <option value={p.id} key={p.id}>
                          {p.name}
                        </option>
                      ))}
                  </select>
                </label>
                <label className="full">
                  Practitioner
                  <select
                    aria-label="Appointment practitioner"
                    value={editor.practitioner}
                    onChange={(e) => {
                      setEditor({ ...editor, practitioner: e.target.value });
                      setFailure('');
                      setRetry(null);
                    }}
                  >
                    {practitioners.map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Date
                  <input
                    aria-label="Visit date"
                    required
                    type="date"
                    min={today()}
                    value={editor.date}
                    onChange={(e) => {
                      setEditor({ ...editor, date: e.target.value });
                      setFailure('');
                      setRetry(null);
                    }}
                  />
                </label>
                <label>
                  Time
                  <input
                    required
                    aria-label="Visit time"
                    type="time"
                    value={editor.time}
                    onChange={(e) => {
                      setEditor({ ...editor, time: e.target.value });
                      setFailure('');
                      setRetry(null);
                    }}
                  />
                </label>
                <label>
                  Duration
                  <select
                    aria-label="Visit duration"
                    value={editor.duration}
                    onChange={(e) => {
                      setEditor({ ...editor, duration: Number(e.target.value) });
                      setFailure('');
                      setRetry(null);
                    }}
                  >
                    {[20, 30, 60].map((minutes) => (
                      <option key={minutes} value={minutes}>
                        {minutes} minutes
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Visit reason
                  <input
                    required
                    maxLength={120}
                    value={editor.reason}
                    onChange={(e) => {
                      setEditor({ ...editor, reason: e.target.value });
                      setFailure('');
                      setRetry(null);
                    }}
                  />
                </label>
              </div>
            </fieldset>
            {error}
            <div className="form-actions">
              <button
                type="button"
                className="button ghost"
                disabled={pending}
                onClick={() => {
                  setEditor(null);
                  setFailure('');
                }}
              >
                Cancel
              </button>
              <button className="button primary" type="submit" disabled={pending || readOnly}>
                {pending ? 'Saving…' : editing ? 'Save new time' : 'Book visit'}
              </button>
            </div>
          </form>
        </Modal>
      )}
      {cancelling && (
        <Modal
          title="Cancel this visit?"
          onClose={() => {
            if (!pending) setCancelling(null);
          }}
        >
          <p>
            {patientName(cancelling.patientId)} · {dateLabel(cancelling.date)} at {cancelling.time}.
            The appointment stays in the agenda as cancelled and releases its time slot.
          </p>
          {error}
          <div className="form-actions">
            <button
              className="button ghost"
              disabled={pending}
              onClick={() => {
                setCancelling(null);
                setFailure('');
              }}
            >
              Keep appointment
            </button>
            <button
              className="button destructive"
              disabled={pending || readOnly}
              onClick={() =>
                void execute({
                  kind: 'status',
                  appointment: { ...cancelling, status: 'Cancelled' },
                  previousStatus: cancelling.status,
                })
              }
            >
              {pending ? 'Saving…' : 'Confirm cancellation'}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
