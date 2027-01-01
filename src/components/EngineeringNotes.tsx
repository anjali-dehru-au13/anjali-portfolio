import type { Module } from '../workspace/types';
import { Icon } from './ui';

export function EngineeringNotes({ openDemo }: { openDemo: (module: Module) => void }) {
  return (
    <section className="section-container engineering-section" id="engineering">
      <div className="section-heading">
        <div>
          <span className="eyebrow">HOW I APPROACH FRONTEND WORK</span>
          <h2>Behavior is part of the interface.</h2>
        </div>
        <p>The examples below make implementation choices visible and testable.</p>
      </div>
      <div className="review-grid">
        <article>
          <Icon name="mail" />
          <h3>Design for asynchronous work</h3>
          <p>
            The inbox keeps separate drafts for each conversation, distinguishes internal notes from
            replies, and retries failed delivery using the same message ID.
          </p>
          <button className="text-button" onClick={() => openDemo('inbox')}>
            Try message recovery
          </button>
        </article>
        <article>
          <Icon name="edit" />
          <h3>Keep content inside a clear boundary</h3>
          <p>
            The campaign editor validates structured content, escapes its HTML output, and renders
            previews in a sandboxed frame. Unsaved edits stay separate from saved records.
          </p>
          <button className="text-button" onClick={() => openDemo('campaigns')}>
            Inspect the content editor
          </button>
        </article>
        <article>
          <Icon name="search" />
          <h3>Make data views predictable</h3>
          <p>
            The product comparison example filters bundled records, keeps choices in the URL, and
            exports the same values shown on screen.
          </p>
          <button className="text-button" onClick={() => openDemo('catalogue')}>
            Inspect product comparison
          </button>
        </article>
        <article>
          <Icon name="shield" />
          <h3>Verify the limits, too</h3>
          <p>
            Feature modules load on demand. The repository checks the initial JavaScript size, tests
            keyboard and mobile workflows, and runs automated accessibility checks on the new tools.
          </p>
          <button className="text-button" onClick={() => openDemo('activity')}>
            Review committed changes
          </button>
        </article>
      </div>
      <p className="engineering-footnote">
        Read the repository notes for data boundaries, test coverage and architecture decisions.
      </p>
    </section>
  );
}
