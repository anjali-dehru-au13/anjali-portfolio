import { useState } from 'react';
import type { Patient, Task, ModuleProps } from '../workspace/types';
import { Icon, Badge, Modal, Empty, Search, Stats } from '../components/ui';
import { dateLabel, initials, uid } from '../lib/format';
import { taskStatuses, today } from '../domain.mjs';

export function Tasks({ data, setData, notify, readOnly = false }: ModuleProps) {
  const [search, setSearch] = useState('');
  const [priority, setPriority] = useState('All');
  const [view, setView] = useState('Board');
  const [editor, setEditor] = useState<Task | 'new' | null>(null);
  const [removing, setRemoving] = useState<Task | null>(null);
  const name = (id: string) => data.patients.find((p) => p.id === id)?.name || 'No patient linked';
  const rows = data.tasks.filter(
    (t) =>
      `${t.title} ${name(t.patientId)} ${t.assignee}`
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      (priority === 'All' || t.priority === priority),
  );
  const updateStatus = (id: string, status: string) => {
    if (!taskStatuses.includes(status)) return;
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === id ? { ...t, status } : t)),
    }));
    notify(`Task moved to ${status.toLowerCase()}.`);
  };
  return (
    <>
      <div className="module-heading">
        <div>
          <h3>Team tasks</h3>
          <p>Less keeping track. More getting done.</p>
        </div>
        <button
          className="button primary small"
          disabled={readOnly}
          onClick={() => setEditor('new')}
        >
          <Icon name="plus" size={17} /> Create task
        </button>
      </div>
      <Stats
        items={[
          { label: 'Open tasks', value: data.tasks.filter((t) => t.status !== 'Done').length },
          {
            label: 'In progress',
            value: data.tasks.filter((t) => t.status === 'In progress').length,
          },
          { label: 'Completed', value: data.tasks.filter((t) => t.status === 'Done').length },
        ]}
      />
      <div className="module-toolbar">
        <Search value={search} onChange={setSearch} placeholder="Search tasks" />
        <div className="toolbar-filters">
          <select
            aria-label="Filter task priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
          >
            <option value="All">All priorities</option>
            <option>High</option>
            <option>Medium</option>
            <option>Low</option>
          </select>
          <div className="view-switch" aria-label="Task view">
            {['Board', 'List'].map((v) => (
              <button key={v} aria-pressed={view === v} onClick={() => setView(v)}>
                {v}
              </button>
            ))}
          </div>
        </div>
      </div>
      {view === 'Board' ? (
        <div className="task-board">
          {taskStatuses.map((status) => (
            <section
              className={`task-column ${status.toLowerCase().replaceAll(' ', '-')}`}
              key={status}
              aria-label={`${status} tasks`}
              onDragOver={(e) => {
                if (e.dataTransfer.types.includes('application/x-portfolio-task'))
                  e.preventDefault();
              }}
              onDrop={(e) => {
                e.preventDefault();
                const id = e.dataTransfer.getData('application/x-portfolio-task');
                const task = data.tasks.find((t) => t.id === id);
                if (task && task.status !== status) updateStatus(id, status);
              }}
            >
              <div className="column-heading">
                <h4>{status}</h4>
                <span>{rows.filter((t) => t.status === status).length}</span>
              </div>
              {rows
                .filter((t) => t.status === status)
                .map((t) => (
                  <article
                    className="task-card"
                    key={t.id}
                    draggable={!readOnly}
                    onDragStart={(e) => {
                      e.dataTransfer.setData('application/x-portfolio-task', t.id);
                      e.dataTransfer.effectAllowed = 'move';
                    }}
                  >
                    <div className="task-card-top">
                      <Badge kind={t.priority}>{t.priority}</Badge>
                      <button
                        className="icon-button"
                        aria-label={`Edit task ${t.title}`}
                        disabled={readOnly}
                        onClick={() => setEditor(t)}
                      >
                        <Icon name="edit" size={15} />
                      </button>
                    </div>
                    <h4>{t.title}</h4>
                    <p>{name(t.patientId)}</p>
                    <div className="task-meta">
                      <span>{dateLabel(t.due)}</span>
                      <span className="tiny-avatar" title={t.assignee}>
                        {initials(t.assignee)}
                      </span>
                    </div>
                    <select
                      aria-label={`Status for ${t.title}`}
                      disabled={readOnly}
                      value={t.status}
                      onChange={(e) => updateStatus(t.id, e.target.value)}
                    >
                      {taskStatuses.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </article>
                ))}
              {!rows.some((t) => t.status === status) && (
                <div className="column-empty">
                  {search || priority !== 'All' ? 'No matching tasks' : 'No tasks here yet'}
                  <small>Move a task here or create one.</small>
                </div>
              )}
            </section>
          ))}
        </div>
      ) : rows.length ? (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Task</th>
                <th>Patient</th>
                <th>Priority</th>
                <th>Due date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((t) => (
                <tr key={t.id}>
                  <td>
                    <strong>{t.title}</strong>
                    <small className="cell-subtext">{t.assignee}</small>
                  </td>
                  <td>{name(t.patientId)}</td>
                  <td>
                    <Badge kind={t.priority}>{t.priority}</Badge>
                  </td>
                  <td>{dateLabel(t.due)}</td>
                  <td>
                    <select
                      aria-label={`Status for ${t.title}`}
                      disabled={readOnly}
                      value={t.status}
                      onChange={(e) => updateStatus(t.id, e.target.value)}
                    >
                      {taskStatuses.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <button
                      className="icon-button"
                      aria-label={`Edit task ${t.title}`}
                      disabled={readOnly}
                      onClick={() => setEditor(t)}
                    >
                      <Icon name="edit" size={17} />
                    </button>
                    <button
                      className="icon-button danger"
                      aria-label={`Delete task ${t.title}`}
                      disabled={readOnly}
                      onClick={() => setRemoving(t)}
                    >
                      <Icon name="trash" size={17} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty title="No matching tasks" description="Clear your filters or create a new task." />
      )}
      <p className="module-hint">
        Move cards between columns by dragging, or use each card’s status menu. Switch to List for
        task removal.
      </p>
      {editor && (
        <TaskEditor
          task={editor === 'new' ? undefined : editor}
          patients={data.patients}
          onClose={() => setEditor(null)}
          onSave={(t) => {
            setData((prev) => ({
              ...prev,
              tasks:
                editor === 'new'
                  ? [...prev.tasks, t]
                  : prev.tasks.map((x) => (x.id === t.id ? t : x)),
            }));
            setEditor(null);
            notify(editor === 'new' ? 'Task created.' : 'Task updated.');
          }}
        />
      )}
      {removing && (
        <Modal title="Delete this task?" onClose={() => setRemoving(null)}>
          <p>“{removing.title}” will be removed from this demo.</p>
          <div className="form-actions">
            <button className="button ghost" onClick={() => setRemoving(null)}>
              Cancel
            </button>
            <button
              className="button destructive"
              onClick={() => {
                setData((prev) => ({
                  ...prev,
                  tasks: prev.tasks.filter((t) => t.id !== removing.id),
                }));
                setRemoving(null);
                notify('Task deleted.');
              }}
            >
              Delete task
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}

function TaskEditor({
  task,
  patients,
  onClose,
  onSave,
}: {
  task?: Task;
  patients: Patient[];
  onClose: () => void;
  onSave: (task: Task) => void;
}) {
  const [draft, setDraft] = useState<Task>(
    task || {
      id: uid(),
      title: '',
      description: '',
      patientId: '',
      due: today(),
      priority: 'Medium',
      status: 'To do',
      assignee: 'Anjali',
    },
  );
  const [error, setError] = useState('');
  const update = (key: keyof Task, value: string) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setError('');
  };
  return (
    <Modal title={task ? 'Edit task' : 'Create a task'} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (draft.title.trim().length < 3)
            return setError('Give the task a title with at least three characters.');
          onSave({ ...draft, title: draft.title.trim(), description: draft.description.trim() });
        }}
      >
        <div className="form-grid">
          <label className="full">
            Task title
            <input
              required
              maxLength={120}
              value={draft.title}
              onChange={(e) => update('title', e.target.value)}
              placeholder="e.g. Confirm next appointment"
            />
          </label>
          <label className="full">
            Patient
            <select
              aria-label="Patient"
              value={draft.patientId}
              onChange={(e) => update('patientId', e.target.value)}
            >
              <option value="">No patient linked</option>
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Priority
            <select value={draft.priority} onChange={(e) => update('priority', e.target.value)}>
              {['High', 'Medium', 'Low'].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <label>
            Status
            <select value={draft.status} onChange={(e) => update('status', e.target.value)}>
              {taskStatuses.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <label>
            Due date
            <input
              type="date"
              required
              value={draft.due}
              onChange={(e) => update('due', e.target.value)}
            />
          </label>
          <label>
            Assignee
            <select value={draft.assignee} onChange={(e) => update('assignee', e.target.value)}>
              {['Anjali', 'Priya', 'Neel'].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <label className="full">
            Notes <span className="optional">optional</span>
            <textarea
              rows={3}
              maxLength={800}
              value={draft.description}
              onChange={(e) => update('description', e.target.value)}
            />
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
          <button className="button primary" type="submit">
            {task ? 'Save task' : 'Create task'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
