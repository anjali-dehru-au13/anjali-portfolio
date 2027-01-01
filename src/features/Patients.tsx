import { useState } from 'react';
import type { FormEvent } from 'react';
import type { Patient, ModuleProps } from '../workspace/types';
import { Icon, Badge, Modal, Empty, Search, Stats } from '../components/ui';
import { money, dateLabel, initials, uid } from '../lib/format';
import { invoiceTotals, patientError, today } from '../domain.mjs';

export function Patients({ data, setData, notify, readOnly = false }: ModuleProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [sort, setSort] = useState('name');
  const [editor, setEditor] = useState<Patient | 'new' | null>(null);
  const [details, setDetails] = useState<string | null>(null);
  const [preferences, setPreferences] = useState(false);
  const [showFields, setShowFields] = useState<string[]>(() => {
    try {
      const v: unknown = JSON.parse(
        localStorage.getItem('anjali-patient-fields') || '["email","age","concern"]',
      );
      return Array.isArray(v) && v.every((x) => ['email', 'age', 'concern'].includes(x))
        ? v
        : ['email', 'age', 'concern'];
    } catch {
      return ['email', 'age', 'concern'];
    }
  });
  const rows = data.patients
    .filter(
      (p) =>
        `${p.name} ${p.phone} ${p.email}`.toLowerCase().includes(search.toLowerCase()) &&
        (filter === 'All' || p.status === filter),
    )
    .sort((a, b) =>
      sort === 'name' ? a.name.localeCompare(b.name) : b.created.localeCompare(a.created),
    );
  const selected = data.patients.find((p) => p.id === details);
  return (
    <>
      <div className="module-heading">
        <div>
          <h3>Patient directory</h3>
          <p>A clear view of every patient.</p>
        </div>
        <button
          className="button primary small"
          disabled={readOnly}
          onClick={() => setEditor('new')}
        >
          <Icon name="plus" size={17} /> Add patient
        </button>
      </div>
      <Stats
        items={[
          { label: 'Total patients', value: data.patients.length },
          {
            label: 'Active patients',
            value: data.patients.filter((p) => p.status === 'Active').length,
          },
          { label: 'Open tasks', value: data.tasks.filter((t) => t.status !== 'Done').length },
        ]}
      />
      <div className="module-toolbar">
        <Search value={search} onChange={setSearch} placeholder="Search patients" />
        <div className="toolbar-filters">
          <select
            aria-label="Patient status"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="All">All statuses</option>
            <option>Active</option>
            <option>Inactive</option>
          </select>
          <select aria-label="Sort patients" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="name">Name A–Z</option>
            <option value="recent">Recently added</option>
          </select>
          <button
            className="icon-button bordered"
            aria-label="Customize patient columns"
            onClick={() => setPreferences(true)}
          >
            <Icon name="settings" size={18} />
          </button>
        </div>
      </div>
      {rows.length ? (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Patient</th>
                <th>Phone</th>
                {showFields.includes('email') && <th>Email</th>}
                {showFields.includes('age') && <th>Age</th>}
                {showFields.includes('concern') && <th>Visit reason</th>}
                <th>Status</th>
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p, i) => (
                <tr key={p.id}>
                  <td>
                    <button className="patient-link" onClick={() => setDetails(p.id)}>
                      <span className={`avatar color-${i % 4}`}>{initials(p.name)}</span>
                      <span>
                        <strong>{p.name}</strong>
                        <small>Added {dateLabel(p.created)}</small>
                      </span>
                    </button>
                  </td>
                  <td>{p.phone}</td>
                  {showFields.includes('email') && <td>{p.email || '—'}</td>}
                  {showFields.includes('age') && <td>{p.age}</td>}
                  {showFields.includes('concern') && <td>{p.concern || '—'}</td>}
                  <td>
                    <Badge kind={p.status}>{p.status}</Badge>
                  </td>
                  <td>
                    <button
                      className="icon-button"
                      aria-label={`Edit ${p.name}`}
                      disabled={readOnly}
                      onClick={() => setEditor(p)}
                    >
                      <Icon name="edit" size={17} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="table-count">
            Showing {rows.length} of {data.patients.length} patients
          </div>
        </div>
      ) : (
        <Empty
          title="No matching patients"
          description="Try another search or add a new patient."
        />
      )}
      {editor && (
        <PatientEditor
          patient={editor === 'new' ? undefined : editor}
          patients={data.patients}
          onClose={() => setEditor(null)}
          onSave={(p) => {
            setData((prev) => ({
              ...prev,
              patients:
                editor === 'new'
                  ? [...prev.patients, p]
                  : prev.patients.map((x) => (x.id === p.id ? p : x)),
            }));
            setEditor(null);
            notify(editor === 'new' ? 'Patient registered.' : 'Patient details updated.');
          }}
        />
      )}
      {selected && (
        <Modal title={selected.name} onClose={() => setDetails(null)}>
          <div className="patient-summary">
            <span className="avatar large">{initials(selected.name)}</span>
            <div>
              <Badge kind={selected.status}>{selected.status}</Badge>
              <p>
                {selected.age} years · {selected.phone}
              </p>
            </div>
          </div>
          <dl className="detail-list">
            <div>
              <dt>Email</dt>
              <dd>{selected.email || 'Not provided'}</dd>
            </div>
            <div>
              <dt>Visit reason</dt>
              <dd>{selected.concern || 'Not provided'}</dd>
            </div>
            <div>
              <dt>Added on</dt>
              <dd>{dateLabel(selected.created)}</dd>
            </div>
            <div>
              <dt>Linked tasks</dt>
              <dd>{data.tasks.filter((t) => t.patientId === selected.id).length}</dd>
            </div>
            <div>
              <dt>Outstanding balance</dt>
              <dd>
                {money(
                  data.invoices
                    .filter((i) => i.patientId === selected.id)
                    .reduce((sum, i) => sum + invoiceTotals(i).balance, 0),
                )}
              </dd>
            </div>
          </dl>
          <div className="form-actions">
            <button
              className="button primary"
              disabled={readOnly}
              onClick={() => {
                setDetails(null);
                setEditor(selected);
              }}
            >
              Edit patient
            </button>
          </div>
        </Modal>
      )}
      {preferences && (
        <Modal title="Make this view yours" onClose={() => setPreferences(false)}>
          <p>Choose the patient details to show. Name, phone, status, and actions stay visible.</p>
          <div className="checkbox-list">
            {[
              ['email', 'Email address'],
              ['age', 'Age'],
              ['concern', 'Visit reason'],
            ].map(([key, label]) => (
              <label key={key}>
                <input
                  type="checkbox"
                  checked={showFields.includes(key)}
                  onChange={(e) =>
                    setShowFields((prev) =>
                      e.target.checked ? [...prev, key] : prev.filter((x) => x !== key),
                    )
                  }
                />
                {label}
              </label>
            ))}
          </div>
          <div className="form-actions">
            <button
              className="button primary"
              onClick={() => {
                try {
                  localStorage.setItem('anjali-patient-fields', JSON.stringify(showFields));
                  notify('Column preferences saved.');
                } catch {
                  notify('View updated for this session; storage is unavailable.');
                }
                setPreferences(false);
              }}
            >
              Save preferences
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}

function PatientEditor({
  patient,
  patients,
  onClose,
  onSave,
}: {
  patient?: Patient;
  patients: Patient[];
  onClose: () => void;
  onSave: (patient: Patient) => void;
}) {
  const [draft, setDraft] = useState<Patient>(
    patient || {
      id: uid(),
      name: '',
      phone: '',
      email: '',
      age: 30,
      concern: '',
      status: 'Active',
      created: today(),
    },
  );
  const [error, setError] = useState('');
  const update = (key: keyof Patient, value: string | number) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setError('');
  };
  function submit(e: FormEvent) {
    e.preventDefault();
    const cleaned = {
      ...draft,
      name: draft.name.trim(),
      phone: draft.phone.trim(),
      email: draft.email.trim(),
      concern: draft.concern.trim(),
    };
    const error = patientError(cleaned, patients, patient?.id);
    if (error) return setError(error);
    onSave(cleaned);
  }
  return (
    <Modal title={patient ? 'Edit patient' : 'Register a patient'} onClose={onClose}>
      <form onSubmit={submit}>
        <p className="form-intro">
          Use fictional information to explore the registration workflow.
        </p>
        <div className="form-grid">
          <label className="full">
            Full name
            <input
              required
              autoComplete="off"
              maxLength={80}
              value={draft.name}
              onChange={(e) => update('name', e.target.value)}
              placeholder="e.g. Aanya Joshi"
            />
          </label>
          <label>
            Phone number
            <input
              required
              inputMode="numeric"
              maxLength={10}
              value={draft.phone}
              onChange={(e) => update('phone', e.target.value)}
              placeholder="10-digit number"
            />
          </label>
          <label>
            Age
            <input
              required
              type="number"
              min="0"
              max="120"
              step="1"
              value={draft.age}
              onChange={(e) => update('age', Number(e.target.value))}
            />
          </label>
          <label className="full">
            Email <span className="optional">optional</span>
            <input
              type="email"
              value={draft.email}
              maxLength={120}
              onChange={(e) => update('email', e.target.value)}
              placeholder="aanya@example.test"
            />
          </label>
          <label>
            Visit reason
            <input
              value={draft.concern}
              maxLength={100}
              onChange={(e) => update('concern', e.target.value)}
              placeholder="Routine check-up"
            />
          </label>
          <label>
            Status
            <select value={draft.status} onChange={(e) => update('status', e.target.value)}>
              <option>Active</option>
              <option>Inactive</option>
            </select>
          </label>
        </div>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="form-actions">
          <button type="button" className="button ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="button primary">
            {patient ? 'Save patient' : 'Register patient'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
