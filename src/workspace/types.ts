import type { Dispatch, SetStateAction } from 'react';

export type Patient = {
  id: string;
  name: string;
  email: string;
  phone: string;
  age: number;
  concern: string;
  status: string;
  created: string;
};
export type Task = {
  id: string;
  title: string;
  patientId: string;
  priority: string;
  status: string;
  due: string;
  assignee: string;
  description: string;
};
export type Item = { id: string; description: string; quantity: number; rate: number };
export type Payment = { id: string; amount: number; mode: string; date: string };
export type Invoice = {
  id: string;
  number: string;
  patientId: string;
  date: string;
  items: Item[];
  discount: number;
  payments: Payment[];
};
export type Appointment = {
  id: string;
  patientId: string;
  practitioner: string;
  date: string;
  time: string;
  duration: number;
  reason: string;
  status: string;
};
export type Activity = {
  id: string;
  at: string;
  actor: string;
  module: string;
  action: string;
  detail: string;
};
export type Message = {
  id: string;
  text: string;
  direction: 'incoming' | 'outgoing' | 'note';
  state: 'Received' | 'Sent' | 'Failed' | 'Recorded';
  at: string;
};
export type Conversation = {
  id: string;
  patientId: string;
  contact: string;
  subject: string;
  assignee: string;
  status: string;
  unread: number;
  messages: Message[];
};
export type Campaign = {
  id: string;
  name: string;
  subject: string;
  preheader: string;
  headline: string;
  body: string;
  ctaLabel: string;
  ctaUrl: string;
  accent: string;
  layout: string;
  updatedAt: string;
};
export type DemoData = {
  version: number;
  patients: Patient[];
  tasks: Task[];
  invoices: Invoice[];
  appointments: Appointment[];
  activity: Activity[];
  conversations: Conversation[];
  campaigns: Campaign[];
};
export type Module =
  | 'patients'
  | 'tasks'
  | 'billing'
  | 'schedule'
  | 'reports'
  | 'activity'
  | 'inbox'
  | 'campaigns'
  | 'catalogue';
export type ModuleProps = {
  data: DemoData;
  setData: Dispatch<SetStateAction<DemoData>>;
  notify: (message: string) => void;
  readOnly?: boolean;
};
