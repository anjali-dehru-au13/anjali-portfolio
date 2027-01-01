import { initials } from './lib/format';
import { lazy, Suspense, useEffect, useState } from 'react';
import type { DemoData, Module } from './workspace/types';
import { storageKey } from './domain.mjs';
import {
  seedData,
  validData,
  migrateWorkspace,
  roles,
  canWrite,
  recordChanges,
} from './workspace/operations.mjs';
import { modules } from './workspace/modules';
import { Icon, Modal } from './components/ui';
import { SelectedWork } from './components/SelectedWork';
import { DemoBoundary } from './components/DemoBoundary';
import { EngineeringNotes } from './components/EngineeringNotes';
import { PatternGuide } from './components/PatternGuide';
const ProductExplorer = lazy(() =>
  import('./features/ProductExplorer').then((module) => ({ default: module.ProductExplorer })),
);
const Patients = lazy(() =>
  import('./features/Patients').then((module) => ({ default: module.Patients })),
);
const Tasks = lazy(() => import('./features/Tasks').then((module) => ({ default: module.Tasks })));
const Billing = lazy(() =>
  import('./features/Billing').then((module) => ({ default: module.Billing })),
);
const Schedule = lazy(() =>
  import('./features/Schedule').then((module) => ({ default: module.Schedule })),
);
const Reports = lazy(() =>
  import('./features/Reports').then((module) => ({ default: module.Reports })),
);
const ActivityLog = lazy(() =>
  import('./features/ActivityLog').then((module) => ({ default: module.ActivityLog })),
);
const Inbox = lazy(() => import('./features/Inbox').then((module) => ({ default: module.Inbox })));
const CampaignStudio = lazy(() =>
  import('./features/CampaignStudio').then((module) => ({ default: module.CampaignStudio })),
);
export default function App() {
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('anjali-theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });
  const [storageIssue, setStorageIssue] = useState('');
  const [data, setStoredData] = useState<DemoData>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed: unknown = migrateWorkspace(JSON.parse(raw));
        if (validData(parsed)) return parsed as DemoData;
      }
    } catch {
      /* Start with a usable demo when local storage is unavailable. */
    }
    return seedData();
  });
  const [role, setRole] = useState(() => {
    try {
      const saved = localStorage.getItem('anjali-demo-role');
      return roles.includes(saved || '') ? saved! : 'Administrator';
    } catch {
      return 'Administrator';
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem('anjali-demo-role', role);
    } catch {
      /* Role remains available for this session. */
    }
  }, [role]);
  const [module, setModule] = useState<Module>(() => {
    const value = location.hash.slice(1);
    return modules.some((m) => m.id === value) ? (value as Module) : 'catalogue';
  });
  const [mobileNav, setMobileNav] = useState(false);
  const [toast, setToast] = useState('');
  const [reset, setReset] = useState(false);
  const [resetRevision, setResetRevision] = useState(0);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('anjali-theme', theme);
    } catch {
      /* Theme remains usable in memory. */
    }
  }, [theme]);
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(data));
      setStorageIssue('');
    } catch {
      setStorageIssue('Browser storage is unavailable. Changes will last for this session only.');
    }
  }, [data]);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 4500);
    return () => clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    const handler = () => {
      const value = location.hash.slice(1);
      if (modules.some((m) => m.id === value)) {
        setModule(value as Module);
        document.getElementById('playground')?.scrollIntoView();
      }
    };
    window.addEventListener('hashchange', handler);
    if (modules.some((m) => m.id === location.hash.slice(1))) requestAnimationFrame(handler);
    return () => window.removeEventListener('hashchange', handler);
  }, []);
  function openDemo(id: Module) {
    setModule(id);
    history.replaceState(null, '', `#${id}`);
    document.getElementById('playground')?.scrollIntoView({ behavior: 'smooth' });
  }
  const notify = (message: string) => setToast(message);
  const updateFor =
    (scope: string): React.Dispatch<React.SetStateAction<DemoData>> =>
    (update) => {
      if (!canWrite(role, scope)) {
        notify('This role has read-only access to this module.');
        return;
      }
      const operationId = crypto.randomUUID();
      const at = new Date().toISOString();
      setStoredData((previous) =>
        recordChanges(
          previous,
          typeof update === 'function' ? update(previous) : update,
          role,
          operationId,
          at,
        ),
      );
    };
  const moduleProps = (scope: string) => ({
    data,
    setData: updateFor(scope),
    readOnly: !canWrite(role, scope),
    notify: (message: string) =>
      notify(canWrite(role, scope) ? message : 'This role has read-only access to this module.'),
  });
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="site-header">
        <a className="wordmark" href="#" aria-label="Anjali Dehru home">
          anjali<span>.</span>
        </a>
        <button
          className="icon-button mobile-menu"
          aria-label="Toggle navigation"
          aria-expanded={mobileNav}
          onClick={() => setMobileNav((v) => !v)}
        >
          <Icon name="menu" />
        </button>
        <nav className={mobileNav ? 'open' : ''} aria-label="Main navigation">
          <a href="#work" onClick={() => setMobileNav(false)}>
            Selected work
          </a>
          <a href="#experience" onClick={() => setMobileNav(false)}>
            Experience
          </a>
          <a href="#about" onClick={() => setMobileNav(false)}>
            About
          </a>
        </nav>
        <div className="header-actions">
          <button
            className="icon-button theme-toggle"
            onClick={() => setTheme((v) => (v === 'light' ? 'dark' : 'light'))}
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
          >
            <Icon name={theme === 'light' ? 'moon' : 'sun'} />
          </button>
          <a href="mailto:anjalidehru@gmail.com" className="button small contact-header">
            Let’s talk <Icon name="mail" size={16} />
          </a>
        </div>
      </header>
      <main id="main">
        <section className="hero section-container">
          <div className="hero-content">
            <div className="intro-label">
              <span className="intro-line" /> FRONTEND ENGINEER · AHMEDABAD, INDIA
            </div>
            <h1>
              React interfaces for
              <br />
              <em>complex workflows.</em>
            </h1>
            <p className="hero-description">
              I&apos;m Anjali Dehru, a frontend engineer with 4+ years across product and enterprise
              software. At Hypha I work on task, billing and patient workflows; at Cogito I built
              data-heavy React interfaces and realtime features. The examples below show how I
              approach the interaction details.
            </p>
            <div className="hero-buttons">
              <a href="#work" className="button primary">
                Explore selected work <Icon name="board" size={18} />
              </a>
              <a href="./Anjali_Dehru_Resume.docx" download className="button ghost">
                Download resume <Icon name="download" size={18} />
              </a>
            </div>
            <div className="hero-proof">
              <div>
                <strong>4+ years</strong>
                <span>building for the web</span>
              </div>
              <div>
                <strong>React + TypeScript</strong>
                <span>product and enterprise interfaces</span>
              </div>
            </div>
          </div>
          <div className="hero-visual" aria-label="Illustration of a product team workspace">
            <div className="orbit orbit-one" />
            <div className="orbit orbit-two" />
            <div className="visual-spark spark-one">✳</div>
            <div className="visual-spark spark-two">+</div>
            <div className="floating-label">
              <span className="mini-code">&lt;/&gt;</span> Task and billing workflows
            </div>
            <div className="workspace-illustration">
              <div className="mini-toolbar">
                <div className="window-dots">
                  <i />
                  <i />
                  <i />
                </div>
                <span>studio / workspace</span>
                <Icon name="settings" size={14} />
              </div>
              <div className="mini-workspace">
                <div className="mini-sidebar">
                  <span className="mini-brand">c.</span>
                  <div className="mini-nav selected">
                    <Icon name="board" size={15} />
                  </div>
                  <div className="mini-nav">
                    <Icon name="users" size={15} />
                  </div>
                  <div className="mini-nav">
                    <Icon name="receipt" size={15} />
                  </div>
                  <div className="mini-sidebar-bottom">
                    <Icon name="settings" size={15} />
                  </div>
                </div>
                <div className="mini-body">
                  <div className="mini-greeting">
                    <span>Good morning, Anjali</span>
                    <h3>
                      Work in progress.
                      <br />
                      Across the team.
                    </h3>
                  </div>
                  <div className="mini-stat-row">
                    <div>
                      <Icon name="users" size={14} />
                      <strong>Tasks</strong>
                      <span>In progress</span>
                    </div>
                    <div>
                      <Icon name="check" size={14} />
                      <strong>Billing</strong>
                      <span>Review due</span>
                    </div>
                  </div>
                  <div className="mini-row-title">
                    Team activity <span>Today</span>
                  </div>
                  {['Maya Shah', 'Arjun Mehta', 'Leena Patel'].map((name, i) => (
                    <div className="mini-person" key={name}>
                      <span className={`avatar color-${i}`}>{initials(name)}</span>
                      <div>
                        <b>{name}</b>
                        <span>
                          {
                            [
                              'Reviewing component states',
                              'Reviewing filter behavior',
                              'Checking keyboard navigation',
                            ][i]
                          }
                        </span>
                      </div>
                      <span className="mini-time">{['09:30', '10:00', '10:30'][i]}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="quality-note">
              <span className="quality-check">
                <Icon name="check" size={17} />
              </span>
              <div>
                <b>One workflow, several states.</b>
                <span>From first load to recovery.</span>
              </div>
            </div>
            <div className="visual-caption">
              An illustration of the product workflows I work on.
            </div>
          </div>
        </section>
        <div className="stack-strip">
          <span>MY EVERYDAY TOOLKIT</span>
          <div>
            {[
              'React',
              'TypeScript',
              'JavaScript',
              'TanStack Query',
              'Ant Design',
              'Playwright',
            ].map((skill) => (
              <span key={skill}>{skill}</span>
            ))}
          </div>
        </div>
        <SelectedWork openDemo={openDemo} />
        <section id="playground" className="playground-section">
          <div className="section-container">
            <div className="section-heading">
              <div>
                <span className="eyebrow">THE INTERACTIVE PART</span>
                <h2>Try the interaction patterns.</h2>
              </div>
              <p>
                Filter a product list, recover a message, or preview a campaign. Each example shows
                a different frontend decision.
                <br />
                Your changes stay in this browser.
              </p>
            </div>
            <div className="demo-shell">
              <div className="demo-topbar">
                <div className="demo-brand">
                  <span className="demo-logo">c.</span>
                  <div>
                    <strong>Product lab</strong>
                    <span>Portfolio edition</span>
                  </div>
                </div>
                <div className="demo-topbar-actions">
                  {module !== 'catalogue' && (
                    <label className="role-control">
                      Demo role
                      <select
                        aria-label="Demo role"
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                      >
                        {roles.map((value) => (
                          <option key={value}>{value}</option>
                        ))}
                      </select>
                    </label>
                  )}
                  <span className="demo-mode">SYNTHETIC DATA</span>
                  <button className="button subtle small" onClick={() => setReset(true)}>
                    <Icon name="reset" size={15} /> Reset demo
                  </button>
                </div>
              </div>
              <p className="role-notice">
                <Icon name="shield" size={15} />
                {module === 'catalogue' ? (
                  'Explore sample software plans and compare their features.'
                ) : (
                  <>
                    Role controls are simulated UI policies, not server authorization.{' '}
                    {role === 'Observer'
                      ? 'Observer can inspect all modules; writes are disabled.'
                      : `${role} permissions apply to record changes.`}
                  </>
                )}
              </p>
              <div className="demo-navigation" role="tablist" aria-label="Project demos">
                {modules.map((m) => (
                  <button
                    key={m.id}
                    role="tab"
                    id={`tab-${m.id}`}
                    aria-controls={`panel-${m.id}`}
                    aria-selected={module === m.id}
                    tabIndex={module === m.id ? 0 : -1}
                    onKeyDown={(e) => {
                      if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
                        e.preventDefault();
                        const index = modules.findIndex((m) => m.id === module);
                        const next =
                          e.key === 'Home'
                            ? 0
                            : e.key === 'End'
                              ? modules.length - 1
                              : (index + (e.key === 'ArrowRight' ? 1 : modules.length - 1)) %
                                modules.length;
                        setModule(modules[next].id);
                        document.getElementById(`tab-${modules[next].id}`)?.focus();
                      }
                    }}
                    onClick={() => {
                      setModule(m.id);
                      history.replaceState(null, '', `#${m.id}`);
                    }}
                  >
                    <Icon name={m.icon} size={18} />
                    {m.tab}
                  </button>
                ))}
              </div>
              {storageIssue && (
                <p className="storage-warning" role="alert">
                  {storageIssue}
                </p>
              )}
              <div
                className="demo-content"
                role="tabpanel"
                id={`panel-${module}`}
                aria-labelledby={`tab-${module}`}
                key={`${module}-${resetRevision}`}
              >
                <DemoBoundary key={`${module}-${resetRevision}`}>
                  <Suspense
                    fallback={
                      <div className="demo-loading" role="status">
                        Loading workspace module...
                      </div>
                    }
                  >
                    {module === 'catalogue' && <ProductExplorer />}
                    {module === 'patients' && <Patients {...moduleProps('patients')} />}
                    {module === 'tasks' && <Tasks {...moduleProps('tasks')} />}
                    {module === 'billing' && <Billing {...moduleProps('billing')} />}
                    {module === 'schedule' && <Schedule {...moduleProps('schedule')} />}
                    {module === 'reports' && <Reports data={data} />}
                    {module === 'activity' && <ActivityLog data={data} />}
                    {module === 'inbox' && <Inbox {...moduleProps('inbox')} />}
                    {module === 'campaigns' && <CampaignStudio {...moduleProps('campaigns')} />}
                  </Suspense>
                </DemoBoundary>
              </div>
              <div className="demo-footer">
                <span>
                  <Icon name="code" size={14} /> React + TypeScript
                </span>
                <span>
                  {module === 'catalogue'
                    ? 'Shareable filters · Saved comparisons · No sign-in needed'
                    : 'Local browser storage · No sign-in needed'}
                </span>
              </div>
            </div>
          </div>
        </section>
        <EngineeringNotes openDemo={openDemo} />
        <PatternGuide />
        <section id="experience" className="section-container experience-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">THE JOURNEY SO FAR</span>
              <h2>Experience that ships.</h2>
            </div>
            <a className="text-button" href="./Anjali_Dehru_Resume.docx" download>
              Full resume <Icon name="download" size={17} />
            </a>
          </div>
          <div className="experience-layout">
            <div className="experience-intro">
              <p>I work where product thinking meets engineering detail.</p>
              <span>
                From an API contract to the last validation state, I care about the whole
                experience.
              </span>
              <div className="experience-symbol" aria-hidden="true">
                &lt;<em>/</em>&gt;
              </div>
            </div>
            <div className="timeline">
              <article>
                <div className="timeline-date">OCT 2024 — PRESENT</div>
                <div className="timeline-title">
                  <h3>Frontend Developer</h3>
                  <span>Hypha</span>
                </div>
                <p>
                  Building healthcare applications that connect patient management, scheduling,
                  billing, CRM, and day-to-day operations.
                </p>
                <ul>
                  <li>
                    Modernizing frontend workflows with React, TypeScript, Vite, and reusable UI
                    foundations.
                  </li>
                  <li>
                    Developing typed API integrations, permission-aware interfaces, and configurable
                    forms.
                  </li>
                  <li>Verifying critical journeys with Playwright and API regression tests.</li>
                </ul>
                <div className="tags">
                  <span>React</span>
                  <span>TypeScript</span>
                  <span>TanStack Query</span>
                  <span>Playwright</span>
                </div>
              </article>
              <article>
                <div className="timeline-date">MAR 2022 — MAR 2024</div>
                <div className="timeline-title">
                  <h3>Software Engineer</h3>
                  <span>Cogito Metaverse</span>
                </div>
                <p>
                  Developed responsive React applications, reusable data tables, protected
                  workflows, and real-time notifications for enterprise platforms.
                </p>
                <ul>
                  <li>
                    Built REST-driven interfaces with JWT authentication and reusable
                    server-paginated tables.
                  </li>
                  <li>
                    Developed real-time notifications with WebSockets and RxJS, plus newsletter
                    editing and live previews.
                  </li>
                  <li>
                    Added React Testing Library coverage and collaborated on reviews and
                    Node.js/Express integrations.
                  </li>
                </ul>
                <div className="tags">
                  <span>React</span>
                  <span>Material UI</span>
                  <span>WebSockets</span>
                  <span>RxJS</span>
                </div>
              </article>
            </div>
          </div>
        </section>
        <section id="about" className="about-section">
          <div className="section-container about-layout">
            <div>
              <span className="eyebrow">A BIT ABOUT ME</span>
              <h2>
                I like making
                <br />
                <em>complex feel simple.</em>
              </h2>
              <p>
                I’m a frontend engineer based in Ahmedabad, India. My work focuses on applications
                people rely on to get things done: customer-facing tools, internal dashboards,
                content workflows, and operational software.
              </p>
              <p>
                I enjoy owning the details between a requirement and a working release: component
                boundaries, API contracts, responsive behavior, validation, and recovery. I bring
                that approach to product teams and client delivery work.
              </p>
              <div className="location">
                <Icon name="pin" size={17} /> Ahmedabad, Gujarat, India
              </div>
            </div>
            <div className="principles">
              <div>
                <span>
                  <Icon name="board" />
                </span>
                <div>
                  <h3>Build for the real workflow</h3>
                  <p>
                    Loading states, validation, permissions, and recovery deserve as much care as
                    the happy path.
                  </p>
                </div>
              </div>
              <div>
                <span>
                  <Icon name="code" />
                </span>
                <div>
                  <h3>Make the next feature easier</h3>
                  <p>
                    Reusable components and clear boundaries help an application grow with less
                    friction.
                  </p>
                </div>
              </div>
              <div>
                <span>
                  <Icon name="shield" />
                </span>
                <div>
                  <h3>Test what people depend on</h3>
                  <p>Meaningful checks give complex interactions the confidence they need.</p>
                </div>
              </div>
            </div>
          </div>
        </section>
        <section id="contact" className="section-container contact-section">
          <span className="eyebrow">LET’S MAKE SOMETHING USEFUL</span>
          <h2>
            Good work starts
            <br />
            with a conversation<span>.</span>
          </h2>
          <a href="mailto:anjalidehru@gmail.com" className="contact-email">
            anjalidehru@gmail.com <Icon name="mail" size={28} />
          </a>
          <div className="contact-links">
            <a
              href="https://www.linkedin.com/in/anjali-d-64454585/"
              target="_blank"
              rel="noreferrer"
            >
              LinkedIn
            </a>
            <a href="https://github.com/anjali-dehru-au13" target="_blank" rel="noreferrer">
              GitHub
            </a>
            <a href="./Anjali_Dehru_Resume.docx" download>
              Resume
            </a>
          </div>
        </section>
      </main>
      <footer className="site-footer section-container">
        <a href="#" className="wordmark">
          anjali<span>.</span>
        </a>
        <span>Thoughtfully built with React & TypeScript.</span>
        <span>© {new Date().getFullYear()} Anjali Dehru</span>
      </footer>
      <div className="toast" role="status" aria-live="polite">
        {toast && (
          <>
            <Icon name="check" size={18} />
            {toast}
          </>
        )}
      </div>
      {reset && (
        <Modal title="Start fresh?" onClose={() => setReset(false)}>
          <p>
            This restores the fictional patients, tasks, appointments, invoices, payments,
            conversations, campaigns and activity history. Reply drafts and product comparisons are
            cleared. Your theme and field preferences stay as they are.
          </p>
          <div className="form-actions">
            <button className="button ghost" onClick={() => setReset(false)}>
              Keep my changes
            </button>
            <button
              className="button primary"
              onClick={() => {
                setStoredData(seedData());
                try {
                  localStorage.removeItem('anjali-inbox-drafts');
                  localStorage.removeItem('anjali-product-comparison-v1');
                } catch {
                  /* Session state is reset below. */
                }
                setResetRevision((previous) => previous + 1);
                setReset(false);
                notify('Demo reset to its original records.');
              }}
            >
              Reset all demo data
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
