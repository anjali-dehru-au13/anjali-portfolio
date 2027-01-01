import { useState } from 'react';
import { Modal, Search } from './ui';

export function PatternGuide() {
  const [query, setQuery] = useState('');
  const [dialog, setDialog] = useState(false);
  const patterns = [
    {
      name: 'Search',
      behavior:
        'A labelled search field keeps its value while results change. Empty and request-error states have separate copy.',
      proof: 'Product explorer and patient list',
    },
    {
      name: 'Dialog',
      behavior:
        'Native dialog contains keyboard focus, closes with Escape and returns focus to the trigger.',
      proof: 'Case studies and record editors',
    },
    {
      name: 'Status',
      behavior:
        'Text names the state; color reinforces it. Disabled actions are paired with permission checks.',
      proof: 'Tasks, schedule and billing',
    },
    {
      name: 'Recovery states',
      behavior: 'A failed save keeps the edit in progress and offers a clear retry path.',
      proof: 'Inbox and appointment editor',
    },
  ];
  return (
    <section id="patterns" className="section-container pattern-guide">
      <div className="section-heading">
        <div>
          <span className="eyebrow">COMPONENT NOTES</span>
          <h2>Patterns that stay usable.</h2>
        </div>
        <p>Small shared controls and interaction rules used across the working examples.</p>
      </div>
      <div className="pattern-layout">
        <div className="pattern-example">
          <span>Try the search control</span>
          <Search value={query} onChange={setQuery} placeholder="Search component patterns" />
          <p role="status">
            {
              patterns.filter((pattern) => pattern.name.toLowerCase().includes(query.toLowerCase()))
                .length
            }{' '}
            patterns shown
          </p>
          <button className="button ghost small" onClick={() => setDialog(true)}>
            Open dialog example
          </button>
        </div>
        <div className="pattern-list">
          {patterns
            .filter((pattern) => pattern.name.toLowerCase().includes(query.toLowerCase()))
            .map((pattern) => (
              <article key={pattern.name}>
                <h3>{pattern.name}</h3>
                <p>{pattern.behavior}</p>
                <small>See it in: {pattern.proof}</small>
              </article>
            ))}
        </div>
      </div>
      {dialog && (
        <Modal title="Dialog behavior" onClose={() => setDialog(false)}>
          <p>Press Escape or use Close. Focus returns to the button that opened this example.</p>
        </Modal>
      )}
    </section>
  );
}
