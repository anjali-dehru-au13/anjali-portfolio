import test from 'node:test';
import assert from 'node:assert/strict';
import {
  invoiceTotals,
  validatePayment,
  validateInvoice,
  patientError,
  seedData,
  validData,
} from '../src/domain.mjs';

test('partial payments reconcile to invoice balances and statuses', () => {
  const data = seedData();
  assert.deepEqual(invoiceTotals(data.invoices[0]), {
    subtotal: 2000,
    total: 2000,
    paid: 1000,
    balance: 1000,
    status: 'Part paid',
  });
  assert.equal(invoiceTotals(data.invoices[1]).status, 'Unpaid');
  assert.equal(invoiceTotals(data.invoices[2]).status, 'Paid');
  const invoice = structuredClone(data.invoices[0]);
  invoice.payments.push({ id: 'new', amount: 1000, mode: 'UPI', date: '2026-12-10' });
  assert.equal(invoiceTotals(invoice).status, 'Paid');
  assert.equal(invoiceTotals(invoice).balance, 0);
});

test('payments reject overpayments, invalid values, and fractional paise', () => {
  const invoice = seedData().invoices[0];
  for (const amount of [0, -1, NaN, Infinity, 1001, 0.001])
    assert.ok(validatePayment(invoice, amount));
  for (const amount of [0.01, 125.55, 1000]) assert.equal(validatePayment(invoice, amount), '');
});

test('itemized totals use quantities, flat discounts and decimal rounding', () => {
  const invoice = {
    items: [
      { description: 'A', quantity: 3, rate: 0.1 },
      { description: 'B', quantity: 1, rate: 0.2 },
    ],
    discount: 0.1,
    payments: [{ amount: 0.3 }],
  };
  assert.deepEqual(invoiceTotals(invoice), {
    subtotal: 0.5,
    total: 0.4,
    paid: 0.3,
    balance: 0.1,
    status: 'Part paid',
  });
  assert.equal(validateInvoice(invoice.items, 0.1), '');
  assert.ok(validateInvoice(invoice.items, 0.6));
  assert.ok(validateInvoice([], 0));
  assert.ok(validateInvoice([{ description: '', quantity: 1, rate: 10 }], 0));
  assert.ok(validateInvoice([{ description: 'X', quantity: 1.5, rate: 10 }], 0));
});

test('patient validation permits editing own number and rejects duplicates and invalid input', () => {
  const { patients } = seedData();
  assert.equal(patientError(patients[0], patients, patients[0].id), '');
  assert.ok(patientError(patients[0], patients));
  assert.ok(patientError({ ...patients[0], phone: '123' }, patients, patients[0].id));
  assert.ok(patientError({ ...patients[0], age: -1 }, patients, patients[0].id));
  assert.ok(patientError({ ...patients[0], age: 3.5 }, patients, patients[0].id));
  assert.ok(patientError({ ...patients[0], email: 'invalid' }, patients, patients[0].id));
});

test('storage validation rejects malformed records and broken cross-module references', () => {
  const data = seedData();
  assert.equal(validData(data), true);
  for (const value of [
    null,
    {},
    { ...data, version: 2 },
    { ...data, patients: [{}] },
    { ...data, tasks: [{}] },
    { ...data, invoices: [{}] },
  ])
    assert.equal(validData(value), false);
  const broken = structuredClone(data);
  broken.tasks[0].patientId = 'missing';
  assert.equal(validData(broken), false);
  const duplicate = structuredClone(data);
  duplicate.patients.push(duplicate.patients[0]);
  assert.equal(validData(duplicate), false);
  const invalidPayment = structuredClone(data);
  invalidPayment.invoices[0].payments[0].amount = 3000;
  assert.equal(validData(invalidPayment), false);
});
