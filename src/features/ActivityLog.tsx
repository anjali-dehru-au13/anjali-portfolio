import { useState } from 'react';
import type { DemoData } from '../workspace/types';
import { Empty, Search } from '../components/ui';

export function ActivityLog({ data }: { data: DemoData }) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const rows = data.activity.filter(
    (row) =>
      (filter === 'All' || row.module === filter) &&
      `${row.actor} ${row.action} ${row.detail}`.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <>
      <div className="module-heading">
        <div>
          <h3>Workspace activity</h3>
          <p>A history of committed changes across the demo.</p>
        </div>
        <span className="history-count">{data.activity.length} recorded changes</span>
      </div>
      <div className="module-toolbar">
        <Search value={search} onChange={setSearch} placeholder="Search activity" />
        <select
          aria-label="Activity module"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="All">All modules</option>
          {['patients', 'tasks', 'billing', 'schedule', 'inbox', 'campaigns'].map((value) => (
            <option key={value}>{value}</option>
          ))}
        </select>
      </div>
      {rows.length ? (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>When</th>
                <th>Demo role</th>
                <th>Module</th>
                <th>Change</th>
                <th>Record</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>{new Date(row.at).toLocaleString('en-IN')}</td>
                  <td>{row.actor}</td>
                  <td>{row.module}</td>
                  <td>{row.action}</td>
                  <td>{row.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty
          title={data.activity.length ? 'No matching activity' : 'No changes recorded yet'}
          description={
            data.activity.length
              ? 'Try a different search or module filter.'
              : 'Book a visit, edit a patient, move a task, or record a payment to see its history here.'
          }
        />
      )}
      <p className="module-hint">
        The latest 200 changes are retained in this browser. Failed requests and blocked writes are
        not shown as completed actions. This local history is a demo, not a tamper-proof audit
        service.
      </p>
    </>
  );
}
