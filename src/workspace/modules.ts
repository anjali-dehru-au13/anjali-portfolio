import type { Module } from './types';
export const modules: {
  id: Module;
  title: string;
  tab: string;
  label: string;
  description: string;
  tag: string;
  icon: string;
}[] = [
  {
    id: 'catalogue',
    title: 'Product comparison',
    tab: 'Products',
    label: 'Product comparison UI',
    description: 'Search, filter, paginate, inspect and compare sample software plans.',
    tag: 'Filtering / URL state / CSV export',
    icon: 'search',
  },
  {
    id: 'inbox',
    title: 'Messaging inbox',
    tab: 'Inbox',
    label: 'Communication tools',
    description: 'Conversation state, internal notes, per-thread drafts and recoverable delivery.',
    tag: 'Async state / Recovery / Collaboration',
    icon: 'mail',
  },
  {
    id: 'campaigns',
    title: 'Campaign studio',
    tab: 'Campaigns',
    label: 'Content tools',
    description: 'Structured editing, responsive email previews and safe HTML exports.',
    tag: 'Live preview / Forms / Content safety',
    icon: 'edit',
  },
  {
    id: 'patients',
    title: 'Patient workspace',
    tab: 'Patients',
    label: 'Patient management',
    description:
      'Registration, validation, saved views, and patient records linked to tasks and outstanding invoices.',
    tag: 'Forms / Validation / Preferences',
    icon: 'users',
  },
  {
    id: 'tasks',
    title: 'Team task board',
    tab: 'Tasks',
    label: 'Workflow management',
    description:
      'Linked tasks with priorities, keyboard-accessible status changes, and board/list views.',
    tag: 'Kanban / Permissions / Persistence',
    icon: 'board',
  },
  {
    id: 'billing',
    title: 'Billing & payments',
    tab: 'Billing',
    label: 'Financial workflows',
    description:
      'Itemized invoices, partial payments, overpayment guards, and exports that reconcile.',
    tag: 'Payments / Validation / Exports',
    icon: 'receipt',
  },
  {
    id: 'schedule',
    title: 'Appointments & queue',
    tab: 'Schedule',
    label: 'Scheduling workflows',
    description:
      'Book a visit, catch overlapping appointments, and move patients through a consultation queue.',
    tag: 'Conflicts / State machine / Recovery',
    icon: 'board',
  },
  {
    id: 'reports',
    title: 'Practice insights',
    tab: 'Reports',
    label: 'Data and reporting',
    description:
      'Date-filtered reporting derived from recorded visits, invoices, and payments, with clear date semantics.',
    tag: 'Aggregation / Date filters / CSV',
    icon: 'receipt',
  },
  {
    id: 'activity',
    title: 'Activity & access',
    tab: 'Activity',
    label: 'Traceable changes',
    description:
      'Inspect committed changes and switch demo roles to see how write policies affect each workflow.',
    tag: 'Audit history / Role policies',
    icon: 'shield',
  },
];
