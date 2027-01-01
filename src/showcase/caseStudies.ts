import type { Module } from '../workspace/types';

export type CaseStudy = {
  id: string;
  title: string;
  category: string;
  demo: Module;
  artwork: Module;
  description: string;
  skills: string[];
  experience: string;
  problem: string;
  decisions: string[];
  checks: string[];
  limits: string;
};

export const caseStudies: CaseStudy[] = [
  {
    id: 'product-explorer',
    title: 'A product comparison interface',
    category: 'PRODUCT DISCOVERY / BROWSER STATE',
    demo: 'catalogue',
    artwork: 'catalogue',
    description:
      'Search and compare sample software plans with filtering, pagination, shareable URLs, and CSV export.',
    skills: ['Filtering', 'URL state', 'Comparison', 'CSV export'],
    experience:
      'A portfolio exercise in data presentation, browser state and export behavior. It uses bundled sample records.',
    problem:
      'A useful comparison page should keep filters stable after reload and ensure the exported information matches what a visitor selected.',
    decisions: [
      'Kept search, category, budget, sort and paging in a validated URL query model.',
      'Applied filtering and pagination to bundled sample records so the example runs on a static host.',
      'Debounced search input and reset the page when filters change.',
      'Limited comparison to three plans, persisted the choice locally, and exported the same plan data shown on screen.',
    ],
    checks: [
      'Filter by category, sort by price, change pages, and reload the shareable URL.',
      'Change the search and budget, then reload to check that the URL restores them.',
      'Compare two or three plans and export their actual features as CSV.',
    ],
    limits:
      'This is a static interface with sample records. It does not connect to an external catalogue, accept payment or demonstrate a production API integration.',
  },
  {
    id: 'messaging',
    title: 'A resilient messaging inbox',
    category: 'ASYNC UI / COLLABORATION',
    demo: 'inbox',
    artwork: 'inbox',
    description:
      'A multi-pane inbox with unread state, reply drafts, internal notes, assignment, and recoverable message delivery.',
    skills: ['Async state', 'Draft recovery', 'Idempotent retry', 'Responsive UI'],
    experience:
      'Draws on my real-time notification experience at Cogito and patient-linked communication work at Hypha. This demo uses a local event simulator.',
    problem:
      'Messaging combines events arriving outside the current conversation with in-progress drafts and uncertain delivery. The interface needs to preserve context and make failed messages recoverable.',
    decisions: [
      'Keyed messages by a client ID so retry updates the existing message instead of appending a duplicate.',
      'Kept per-conversation reply drafts separate from sent history; notes have a distinct internal-only presentation.',
      'Used an explicit incoming-event simulator to demonstrate unread counts and reopening resolved threads without connecting real recipients.',
    ],
    checks: [
      'Switch conversations while keeping different reply drafts.',
      'Fail a delivery and retry the same message.',
      'Simulate an incoming message in another conversation and inspect its unread count.',
    ],
    limits:
      'No messaging provider or WebSocket server. Delivery is simulated; a real integration needs server acknowledgements and reconciliation.',
  },
  {
    id: 'content',
    title: 'An email campaign studio',
    category: 'CONTENT TOOLS / PREVIEW SYSTEMS',
    demo: 'campaigns',
    artwork: 'campaigns',
    description:
      'A structured newsletter editor with responsive preview, draft management, safe content rendering, and HTML export.',
    skills: ['Form UX', 'Content safety', 'Live preview', 'Export workflow'],
    experience:
      'Based on my newsletter authoring and HTML-template preview work at Cogito Metaverse.',
    problem:
      'Content authors need immediate feedback without losing drafts, accidentally navigating away, or introducing executable content into the preview.',
    decisions: [
      'Chose structured fields instead of arbitrary HTML so content validation and output escaping have clear boundaries.',
      'Rendered the preview inside a sandboxed iframe with a restrictive content policy.',
      'Separated unsaved edits from saved campaigns and confirmed before discarding changes when switching records.',
    ],
    checks: [
      'Change the subject and headline and compare mobile/desktop previews.',
      'Try a javascript: button URL and inspect the validation.',
      'Save a draft, reload, and export the generated HTML.',
    ],
    limits:
      'No email sending or recipient management. Exported markup is an example, not a promise of compatibility with all email clients.',
  },
  {
    id: 'operations',
    title: 'A connected operations workspace',
    category: 'PRODUCT UI / COMPLEX WORKFLOWS',
    demo: 'schedule',
    artwork: 'patients',
    description:
      'Patient records, task management, appointments, billing, and reporting connected through one shared workspace.',
    skills: ['Typed forms', 'Workflow state', 'Permissions', 'Reporting'],
    experience: 'Inspired by my patient-management, task, billing, and scheduling work at Hypha.',
    problem:
      'Operational screens share the same records. A booking, payment, or patient edit should remain consistent across related views and handle invalid actions clearly.',
    decisions: [
      'Kept validation and state-transition rules outside React components so they can be tested independently.',
      'Used a central mutation guard and before/after activity history; role selection is explicitly a frontend simulation.',
      'Separated invoice dates from payment dates so reporting can explain differences between billed and collected amounts.',
    ],
    checks: [
      'Try a conflicting appointment, then choose a free slot.',
      'Simulate a failed save and retry without losing the draft.',
      'Switch to Observer and inspect the disabled write controls.',
    ],
    limits:
      'Browser-only persistence. A production service would need server authorization, concurrency control, and a financial ledger.',
  },
];
