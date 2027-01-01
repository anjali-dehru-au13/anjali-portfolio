import { useState } from 'react';
import type { DemoData } from '../workspace/types';
import { reportMetrics } from '../workspace/operations.mjs';
import { today } from '../domain.mjs';
import { money } from '../lib/format';
import { downloadCsv } from '../lib/download';
import { Icon, Stats } from '../components/ui';

export function Reports({ data }: { data: DemoData }) {
  const [from, setFrom] = useState(today().slice(0, 7) + '-01');
  const [to, setTo] = useState(today());
  const invalid = !from || !to || from > to;
  const metrics = reportMetrics(data, from, to);
  const maxPayment = Math.max(1, ...metrics.paymentModes.map((p) => p.amount));
  return (
    <>
      <div className="module-heading">
        <div>
          <h3>Practice insights</h3>
          <p>Reports derived from the records in this workspace.</p>
        </div>
        <button
          disabled={invalid}
          className="button ghost small"
          onClick={() =>
            downloadCsv(
              [
                ['Metric', 'Value', 'From', 'To'],
                ['Billed (INR)', metrics.billed, from, to],
                ['Collected (INR)', metrics.collected, from, to],
                ['Appointments', metrics.appointments, from, to],
                ['Completed visits', metrics.completed, from, to],
                ...metrics.paymentModes.map((row) => [
                  `${row.mode} collection (INR)`,
                  row.amount,
                  from,
                  to,
                ]),
              ],
              'practice-insights.csv',
            )
          }
        >
          <Icon name="download" size={16} /> Export report
        </button>
      </div>
      <div className="report-filters">
        <label className="date-filter">
          Report from
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label className="date-filter">
          Report to
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </label>
        <button
          className="text-button"
          onClick={() => {
            setFrom(today());
            setTo(today());
          }}
        >
          Today
        </button>
      </div>
      {invalid ? (
        <p role="alert" className="form-error">
          Choose a valid date range. The end date must be on or after the start date.
        </p>
      ) : (
        <>
          <Stats
            items={[
              { label: 'Billed in period', value: money(metrics.billed) },
              { label: 'Collected in period', value: money(metrics.collected) },
              {
                label: 'Completed visits',
                value: `${metrics.completed} / ${metrics.appointments}`,
              },
            ]}
          />
          <div className="report-grid">
            <section className="report-panel">
              <h4>Collection by payment method</h4>
              <p>Payments received during the selected dates.</p>
              <div
                className="bar-chart"
                role="img"
                aria-label={metrics.paymentModes
                  .map((p) => `${p.mode}: ${money(p.amount)}`)
                  .join(', ')}
              >
                {metrics.paymentModes.map((row) => (
                  <div className="bar-row" key={row.mode}>
                    <span>{row.mode}</span>
                    <div className="bar-track">
                      <span style={{ width: `${(row.amount / maxPayment) * 100}%` }} />
                    </div>
                    <strong>{money(row.amount)}</strong>
                  </div>
                ))}
              </div>
            </section>
            <section className="report-panel">
              <h4>Appointment outcomes</h4>
              <p>Scheduled visits within the selected dates.</p>
              <ul className="outcome-list">
                {metrics.statusCounts.map((row) => (
                  <li key={row.status}>
                    <span>{row.status}</span>
                    <strong>{row.count}</strong>
                  </li>
                ))}
              </ul>
            </section>
          </div>
          <p className="module-hint">
            Billed revenue uses invoice dates. Collections use payment dates, including payments
            against older invoices. These figures can differ; this demo makes no accounting or
            compliance claim.
          </p>
        </>
      )}
    </>
  );
}
