import { useState } from 'react';
import type { Patient, Item, Payment, Invoice, ModuleProps } from '../workspace/types';
import { Icon, Badge, Modal, Empty, Search, Stats } from '../components/ui';
import { money, dateLabel, uid } from '../lib/format';
import { invoiceTotals, today, validateInvoice, validatePayment } from '../domain.mjs';
import { downloadCsv } from '../lib/download';

export function Billing({ data, setData, notify, readOnly = false }: ModuleProps) {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('All');
  const [creating, setCreating] = useState(false);
  const [details, setDetails] = useState<string | null>(null);
  const [paying, setPaying] = useState<string | null>(null);
  const patientName = (id: string) =>
    data.patients.find((p) => p.id === id)?.name || 'Unknown patient';
  const rows = data.invoices.filter(
    (i) =>
      `${i.number} ${patientName(i.patientId)}`.toLowerCase().includes(search.toLowerCase()) &&
      (status === 'All' || invoiceTotals(i).status === status),
  );
  const totals = data.invoices.reduce(
    (sum, i) => {
      const t = invoiceTotals(i);
      return { billed: sum.billed + t.total, paid: sum.paid + t.paid, due: sum.due + t.balance };
    },
    { billed: 0, paid: 0, due: 0 },
  );
  const selected = data.invoices.find((i) => i.id === details);
  const paymentInvoice = data.invoices.find((i) => i.id === paying);
  function exportInvoices() {
    downloadCsv(
      [
        ['Invoice', 'Patient', 'Date', 'Total (INR)', 'Paid (INR)', 'Balance (INR)', 'Status'],
        ...rows.map((i) => {
          const t = invoiceTotals(i);
          return [i.number, patientName(i.patientId), i.date, t.total, t.paid, t.balance, t.status];
        }),
      ],
      'portfolio-invoices.csv',
    );
    notify('Invoice CSV downloaded.');
  }
  return (
    <>
      <div className="module-heading">
        <div>
          <h3>Billing overview</h3>
          <p>Every amount, accounted for.</p>
        </div>
        <div className="heading-actions">
          <button className="button ghost small" onClick={exportInvoices} disabled={!rows.length}>
            <Icon name="download" size={16} /> Export CSV
          </button>
          <button
            className="button primary small"
            disabled={readOnly || !data.patients.length}
            onClick={() => setCreating(true)}
          >
            <Icon name="plus" size={17} /> New invoice
          </button>
        </div>
      </div>
      <Stats
        items={[
          { label: 'Total billed', value: money(totals.billed) },
          { label: 'Collected', value: money(totals.paid) },
          { label: 'Outstanding', value: money(totals.due) },
        ]}
      />
      <div className="module-toolbar">
        <Search value={search} onChange={setSearch} placeholder="Search invoices" />
        <select
          aria-label="Invoice status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="All">All statuses</option>
          <option>Unpaid</option>
          <option>Part paid</option>
          <option>Paid</option>
        </select>
      </div>
      {rows.length ? (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Invoice</th>
                <th>Patient</th>
                <th>Total</th>
                <th>Collected</th>
                <th>Balance</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((i) => {
                const t = invoiceTotals(i);
                return (
                  <tr key={i.id}>
                    <td>
                      <button className="invoice-link" onClick={() => setDetails(i.id)}>
                        {i.number}
                      </button>
                      <small className="cell-subtext">{dateLabel(i.date)}</small>
                    </td>
                    <td>{patientName(i.patientId)}</td>
                    <td className="numeric">{money(t.total)}</td>
                    <td className="numeric">{money(t.paid)}</td>
                    <td className="numeric">{money(t.balance)}</td>
                    <td>
                      <Badge kind={t.status}>{t.status}</Badge>
                    </td>
                    <td>
                      {t.balance > 0 ? (
                        <button
                          className="button subtle small"
                          disabled={readOnly}
                          onClick={() => setPaying(i.id)}
                        >
                          Collect payment
                        </button>
                      ) : (
                        <button className="text-button" onClick={() => setDetails(i.id)}>
                          View invoice
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="table-count">{rows.length} invoices · All amounts in INR</div>
        </div>
      ) : (
        <Empty
          title="No matching invoices"
          description="Try a different search or create a new invoice."
        />
      )}
      {creating && (
        <InvoiceEditor
          patients={data.patients}
          onClose={() => setCreating(false)}
          onSave={(draft) => {
            setData((prev) => {
              const sequence =
                Math.max(1000, ...prev.invoices.map((i) => Number(i.number.slice(4)))) + 1;
              return {
                ...prev,
                invoices: [{ ...draft, number: `INV-${sequence}` }, ...prev.invoices],
              };
            });
            setCreating(false);
            notify('Invoice created.');
          }}
        />
      )}
      {paymentInvoice && (
        <PaymentEditor
          invoice={paymentInvoice}
          patientName={patientName(paymentInvoice.patientId)}
          onClose={() => setPaying(null)}
          onSave={(payment) => {
            setData((prev) => ({
              ...prev,
              invoices: prev.invoices.map((i) =>
                i.id === paymentInvoice.id ? { ...i, payments: [...i.payments, payment] } : i,
              ),
            }));
            setPaying(null);
            notify('Payment recorded. Balance updated.');
          }}
        />
      )}
      {selected && (
        <Modal title={selected.number} onClose={() => setDetails(null)} wide>
          <div className="invoice-detail-heading">
            <div>
              <strong>{patientName(selected.patientId)}</strong>
              <p>{dateLabel(selected.date)}</p>
            </div>
            <Badge kind={invoiceTotals(selected).status}>{invoiceTotals(selected).status}</Badge>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Qty</th>
                  <th>Rate</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {selected.items.map((item) => (
                  <tr key={item.id}>
                    <td>{item.description}</td>
                    <td>{item.quantity}</td>
                    <td>{money(item.rate)}</td>
                    <td>{money(item.rate * item.quantity)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <dl className="invoice-totals">
            <div>
              <dt>Subtotal</dt>
              <dd>{money(invoiceTotals(selected).subtotal)}</dd>
            </div>
            <div>
              <dt>Discount</dt>
              <dd>{money(selected.discount)}</dd>
            </div>
            <div>
              <dt>Invoice total</dt>
              <dd>{money(invoiceTotals(selected).total)}</dd>
            </div>
            <div>
              <dt>Collected</dt>
              <dd>{money(invoiceTotals(selected).paid)}</dd>
            </div>
            <div className="total-line">
              <dt>Outstanding balance</dt>
              <dd>{money(invoiceTotals(selected).balance)}</dd>
            </div>
          </dl>
          <h3 className="subheading">Payment history</h3>
          {selected.payments.length ? (
            <ul className="payment-history">
              {selected.payments.map((p, i) => (
                <li key={p.id}>
                  <span>
                    <Icon name="check" size={16} />
                    Receipt {i + 1} · {p.mode}
                    <small>{dateLabel(p.date)}</small>
                  </span>
                  <strong>{money(p.amount)}</strong>
                </li>
              ))}
            </ul>
          ) : (
            <p>No payments recorded yet.</p>
          )}
          <div className="form-actions">
            <button
              className="button ghost"
              onClick={() => {
                downloadCsv(
                  [
                    ['Invoice', 'Item', 'Quantity', 'Rate (INR)', 'Amount (INR)'],
                    ...selected.items.map((item) => [
                      selected.number,
                      item.description,
                      item.quantity,
                      item.rate,
                      item.quantity * item.rate,
                    ]),
                    ['', 'Subtotal', '', '', invoiceTotals(selected).subtotal],
                    ['', 'Discount', '', '', selected.discount],
                    ['', 'Total', '', '', invoiceTotals(selected).total],
                    ['', 'Collected', '', '', invoiceTotals(selected).paid],
                    ['', 'Balance', '', '', invoiceTotals(selected).balance],
                  ],
                  `${selected.number}.csv`,
                );
                notify('Itemized invoice downloaded.');
              }}
            >
              <Icon name="download" size={17} /> Download invoice
            </button>
            {invoiceTotals(selected).balance > 0 && (
              <button
                className="button primary"
                disabled={readOnly}
                onClick={() => {
                  setDetails(null);
                  setPaying(selected.id);
                }}
              >
                Collect payment
              </button>
            )}
          </div>
        </Modal>
      )}
    </>
  );
}

function InvoiceEditor({
  patients,
  onClose,
  onSave,
}: {
  patients: Patient[];
  onClose: () => void;
  onSave: (invoice: Invoice) => void;
}) {
  const [patientId, setPatientId] = useState(patients[0]?.id || '');
  const [items, setItems] = useState<Item[]>([
    { id: uid(), description: '', quantity: 1, rate: 0 },
  ]);
  const [discount, setDiscount] = useState(0);
  const [error, setError] = useState('');
  const totals = invoiceTotals({ items, discount, payments: [] });
  function itemUpdate(id: string, key: keyof Item, value: string | number) {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, [key]: value } : i)));
    setError('');
  }
  return (
    <Modal title="Create an invoice" onClose={onClose} wide>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const message = validateInvoice(items, discount);
          if (message) return setError(message);
          if (!patients.some((p) => p.id === patientId)) return setError('Select a patient.');
          onSave({
            id: uid(),
            number: '',
            patientId,
            date: today(),
            items: items.map((i) => ({ ...i, description: i.description.trim() })),
            discount,
            payments: [],
          });
        }}
      >
        <label className="standalone-field">
          Patient
          <select
            aria-label="Patient"
            required
            value={patientId}
            onChange={(e) => setPatientId(e.target.value)}
          >
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <div className="invoice-item-labels">
          <span>Description</span>
          <span>Qty</span>
          <span>Rate (INR)</span>
          <span />
        </div>
        {items.map((item, index) => (
          <div className="invoice-item-form" key={item.id}>
            <input
              required
              aria-label={`Item ${index + 1} description`}
              placeholder="e.g. Consultation"
              maxLength={120}
              value={item.description}
              onChange={(e) => itemUpdate(item.id, 'description', e.target.value)}
            />
            <input
              required
              aria-label={`Item ${index + 1} quantity`}
              type="number"
              min="1"
              max="10000"
              step="1"
              value={item.quantity}
              onChange={(e) => itemUpdate(item.id, 'quantity', Number(e.target.value))}
            />
            <input
              required
              aria-label={`Item ${index + 1} rate`}
              type="number"
              min="0"
              max="10000000"
              step="0.01"
              value={item.rate}
              onChange={(e) => itemUpdate(item.id, 'rate', Number(e.target.value))}
            />
            <button
              type="button"
              className="icon-button danger"
              aria-label={`Remove item ${index + 1}`}
              disabled={items.length === 1}
              onClick={() => setItems((prev) => prev.filter((i) => i.id !== item.id))}
            >
              <Icon name="trash" size={17} />
            </button>
          </div>
        ))}
        <button
          type="button"
          className="text-button add-line"
          onClick={() =>
            setItems((prev) => [...prev, { id: uid(), description: '', quantity: 1, rate: 0 }])
          }
        >
          <Icon name="plus" size={15} /> Add another item
        </button>
        <div className="invoice-editor-bottom">
          <label>
            Discount (INR)
            <input
              required
              type="number"
              min="0"
              max={totals.subtotal}
              step="0.01"
              value={discount}
              onChange={(e) => setDiscount(Number(e.target.value))}
            />
          </label>
          <div>
            <span>Invoice total</span>
            <strong>{money(totals.total)}</strong>
          </div>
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
            Create invoice
          </button>
        </div>
      </form>
    </Modal>
  );
}

function PaymentEditor({
  invoice,
  patientName,
  onClose,
  onSave,
}: {
  invoice: Invoice;
  patientName: string;
  onClose: () => void;
  onSave: (payment: Payment) => void;
}) {
  const balance = invoiceTotals(invoice).balance;
  const [amount, setAmount] = useState(balance);
  const [mode, setMode] = useState('UPI');
  const [error, setError] = useState('');
  return (
    <Modal title="Collect a payment" onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const message = validatePayment(invoice, amount);
          if (message) return setError(message);
          onSave({ id: uid(), amount, mode, date: today() });
        }}
      >
        <div className="payment-callout">
          <span>
            {invoice.number} · {patientName}
          </span>
          <strong>{money(balance)}</strong>
          <small>Outstanding balance</small>
        </div>
        <div className="form-grid">
          <label>
            Amount (INR)
            <input
              required
              type="number"
              min="0.01"
              step="0.01"
              value={amount}
              onChange={(e) => {
                setAmount(Number(e.target.value));
                setError('');
              }}
            />
          </label>
          <label>
            Payment method
            <select value={mode} onChange={(e) => setMode(e.target.value)}>
              {['UPI', 'Card', 'Cash', 'Bank transfer'].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
        </div>
        <p className="module-hint">
          This records a simulated payment only. No money is transferred.
        </p>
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
            Record payment
          </button>
        </div>
      </form>
    </Modal>
  );
}
