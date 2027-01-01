# Portfolio engineering notes

The portfolio is a static React and TypeScript application. Its demos use fictional data and local browser state. They illustrate frontend design and implementation choices without connecting to employer systems or handling real payments or messages.

## Interface architecture

Feature views are loaded on demand. Shared controls cover dialogs, search, statuses, and summary cards. Workflow rules are kept outside React where practical so scheduling conflicts, queue transitions, permissions, billing calculations, and reporting can be tested independently of the interface.

The operations workspace shares state across scheduling, queue, patients, tasks, billing, and reports. Local persistence validates saved records before use and restores sample data when storage is unavailable or invalid. Activity entries describe committed changes. Messaging keeps reply drafts separately from delivery records and supports retry of simulated failures. The campaign studio previews structured content in a sandboxed frame. Product comparison uses bundled records, URL state, and browser storage.

## Interaction details

Scheduling checks both practitioner and patient availability. Queue dragging accepts allowed transitions; buttons expose the same actions to keyboard and touch users. Pending saves lock affected controls, while failed saves retain drafts for retry. Role-aware controls and a central write guard keep the demo's fictional permissions consistent. CSV exports escape values that spreadsheet software could interpret as formulas.

## Verification scope

TypeScript and production builds, unit tests, Playwright browser tests, viewport checks, and selected axe checks cover the portfolio. Browser tests include Chromium, Firefox, and WebKit profiles. They exercise local demo behavior; the portfolio has no production backend, authentication service, payment processor, or messaging delivery service.
