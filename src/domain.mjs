export const storageKey = 'anjali-portfolio-demo-v1';
export const taskStatuses = ['To do', 'In progress', 'Done'];
export const today = () => new Date().toLocaleDateString('en-CA');

export function seedData() {
  return {
    version: 1,
    patients: [
      {
        id: 'pt-1',
        name: 'Maya Shah',
        email: 'maya@example.test',
        phone: '9000000101',
        age: 32,
        concern: 'Routine check-up',
        status: 'Active',
        created: '2026-12-01',
      },
      {
        id: 'pt-2',
        name: 'Arjun Mehta',
        email: 'arjun@example.test',
        phone: '9000000102',
        age: 28,
        concern: 'Dental consultation',
        status: 'Active',
        created: '2026-12-02',
      },
      {
        id: 'pt-3',
        name: 'Leena Patel',
        email: 'leena@example.test',
        phone: '9000000103',
        age: 45,
        concern: 'Follow-up visit',
        status: 'Inactive',
        created: '2026-12-03',
      },
      {
        id: 'pt-4',
        name: 'Rohan Desai',
        email: 'rohan@example.test',
        phone: '9000000104',
        age: 36,
        concern: 'Preventive care',
        status: 'Active',
        created: '2026-12-04',
      },
    ],
    tasks: [
      {
        id: 'task-1',
        title: 'Confirm follow-up appointment',
        patientId: 'pt-1',
        priority: 'High',
        status: 'To do',
        due: today(),
        assignee: 'Anjali',
        description: 'Confirm the preferred consultation time with the patient.',
      },
      {
        id: 'task-2',
        title: 'Prepare consultation notes',
        patientId: 'pt-2',
        priority: 'Medium',
        status: 'In progress',
        due: today(),
        assignee: 'Priya',
        description: 'Review visit history before the consultation.',
      },
      {
        id: 'task-3',
        title: 'Review lab order',
        patientId: 'pt-3',
        priority: 'High',
        status: 'To do',
        due: today(),
        assignee: 'Anjali',
        description: 'Check whether the lab report has arrived.',
      },
      {
        id: 'task-4',
        title: 'Share preventive care guide',
        patientId: 'pt-4',
        priority: 'Low',
        status: 'Done',
        due: today(),
        assignee: 'Neel',
        description: 'Send the post-visit care guide.',
      },
    ],
    invoices: [
      {
        id: 'inv-1001',
        number: 'INV-1001',
        patientId: 'pt-1',
        date: today(),
        items: [
          { id: 'item-1', description: 'Consultation', quantity: 1, rate: 800 },
          { id: 'item-2', description: 'Dental cleaning', quantity: 1, rate: 1200 },
        ],
        discount: 0,
        payments: [{ id: 'pay-1', amount: 1000, mode: 'UPI', date: today() }],
      },
      {
        id: 'inv-1002',
        number: 'INV-1002',
        patientId: 'pt-2',
        date: today(),
        items: [{ id: 'item-3', description: 'Dental consultation', quantity: 1, rate: 800 }],
        discount: 0,
        payments: [],
      },
      {
        id: 'inv-1003',
        number: 'INV-1003',
        patientId: 'pt-4',
        date: today(),
        items: [{ id: 'item-4', description: 'Preventive check-up', quantity: 1, rate: 600 }],
        discount: 0,
        payments: [{ id: 'pay-2', amount: 600, mode: 'Card', date: today() }],
      },
    ],
  };
}

export function invoiceTotals(invoice) {
  const round = (value) => Math.round((value + Number.EPSILON) * 100) / 100;
  const subtotal = round(invoice.items.reduce((sum, item) => sum + item.quantity * item.rate, 0));
  const total = round(Math.max(0, subtotal - invoice.discount));
  const paid = round(invoice.payments.reduce((sum, payment) => sum + payment.amount, 0));
  const balance = round(Math.max(0, total - paid));
  return {
    subtotal,
    total,
    paid,
    balance,
    status: balance === 0 ? 'Paid' : paid > 0 ? 'Part paid' : 'Unpaid',
  };
}

export function validatePayment(invoice, amount) {
  if (!Number.isFinite(amount) || amount <= 0) return 'Enter a payment greater than zero.';
  if (Math.round(amount * 100) / 100 !== amount) return 'Use no more than two decimal places.';
  if (amount > invoiceTotals(invoice).balance)
    return 'Payment cannot exceed the outstanding balance.';
  return '';
}

export function validateInvoice(items, discount) {
  if (!items.length) return 'Add at least one invoice item.';
  if (
    items.some(
      (item) =>
        !item.description.trim() ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1 ||
        !Number.isFinite(item.rate) ||
        item.rate < 0,
    )
  )
    return 'Every item needs a description, a whole quantity of at least one, and a non-negative rate.';
  const subtotal = invoiceTotals({ items, discount: 0, payments: [] }).subtotal;
  if (!Number.isFinite(discount) || discount < 0 || discount > subtotal)
    return 'Discount must be between zero and the subtotal.';
  return '';
}

export function patientError(patient, patients, editingId) {
  if (patient.name.trim().length < 2) return 'Enter a name with at least two characters.';
  if (!/^\d{10}$/.test(patient.phone)) return 'Enter a 10-digit phone number.';
  if (patients.some((item) => item.phone === patient.phone && item.id !== editingId))
    return 'A patient with this phone number already exists.';
  if (!Number.isInteger(patient.age) || patient.age < 0 || patient.age > 120)
    return 'Enter a whole age between 0 and 120.';
  if (patient.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(patient.email))
    return 'Enter a valid email address.';
  return '';
}

export function validData(value) {
  const str = (x) => typeof x === 'string';
  const finite = (x) => typeof x === 'number' && Number.isFinite(x);
  if (
    !value ||
    value.version !== 1 ||
    !Array.isArray(value.patients) ||
    !Array.isArray(value.tasks) ||
    !Array.isArray(value.invoices)
  )
    return false;
  const patientsOk = value.patients.every(
    (p) =>
      p &&
      ['id', 'name', 'phone', 'email', 'concern', 'created'].every((k) => str(p[k])) &&
      Number.isInteger(p.age) &&
      p.age >= 0 &&
      p.age <= 120 &&
      ['Active', 'Inactive'].includes(p.status),
  );
  const tasksOk = value.tasks.every(
    (t) =>
      t &&
      ['id', 'title', 'patientId', 'due', 'assignee', 'description'].every((k) => str(t[k])) &&
      taskStatuses.includes(t.status) &&
      ['High', 'Medium', 'Low'].includes(t.priority),
  );
  const invoicesOk = value.invoices.every(
    (i) =>
      i &&
      ['id', 'number', 'patientId', 'date'].every((k) => str(i[k])) &&
      finite(i.discount) &&
      i.discount >= 0 &&
      Array.isArray(i.items) &&
      i.items.length > 0 &&
      i.items.every(
        (x) =>
          x &&
          str(x.id) &&
          str(x.description) &&
          Number.isInteger(x.quantity) &&
          x.quantity > 0 &&
          finite(x.rate) &&
          x.rate >= 0,
      ) &&
      Array.isArray(i.payments) &&
      i.payments.every(
        (p) =>
          p &&
          str(p.id) &&
          str(p.date) &&
          ['UPI', 'Card', 'Cash', 'Bank transfer'].includes(p.mode) &&
          finite(p.amount) &&
          p.amount > 0,
      ) &&
      !validateInvoice(i.items, i.discount) &&
      invoiceTotals(i).paid <= invoiceTotals(i).total,
  );
  const unique = (rows) => new Set(rows.map((r) => r.id)).size === rows.length;
  return (
    patientsOk &&
    tasksOk &&
    invoicesOk &&
    unique(value.patients) &&
    unique(value.tasks) &&
    unique(value.invoices) &&
    value.tasks.every((t) => !t.patientId || value.patients.some((p) => p.id === t.patientId)) &&
    value.invoices.every((i) => value.patients.some((p) => p.id === i.patientId))
  );
}
