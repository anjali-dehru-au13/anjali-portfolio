import { useState } from 'react';
import type { Campaign, ModuleProps } from '../workspace/types';
import { campaignError, renderCampaign } from '../showcase/model.mjs';
import { downloadText } from '../lib/download';
import { Icon, Modal } from '../components/ui';

export function CampaignStudio({ data, setData, notify, readOnly = false }: ModuleProps) {
  const [selectedId, setSelectedId] = useState(data.campaigns[0]?.id || '');
  const [draft, setDraft] = useState<Campaign>(data.campaigns[0]);
  const [viewport, setViewport] = useState('Desktop');
  const [error, setError] = useState('');
  const [switchTo, setSwitchTo] = useState<string | null>(null);
  const saved = data.campaigns.find((campaign) => campaign.id === selectedId)!;
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  const invalid = campaignError(draft);
  const html = invalid ? '' : renderCampaign(draft);
  function edit<K extends keyof Campaign>(key: K, value: Campaign[K]) {
    setDraft((previous) => ({ ...previous, [key]: value }));
    setError('');
  }
  function selectCampaign(id: string) {
    const next = data.campaigns.find((campaign) => campaign.id === id);
    if (next) {
      setSelectedId(id);
      setDraft({ ...next });
      setError('');
    }
  }
  function save() {
    if (readOnly) return;
    if (invalid) {
      setError(invalid);
      return;
    }
    const next = { ...draft, updatedAt: new Date().toISOString() };
    setData((previous) => ({
      ...previous,
      campaigns: previous.campaigns.map((campaign) =>
        campaign.id === selectedId ? next : campaign,
      ),
    }));
    setDraft(next);
    notify('Campaign draft saved.');
  }
  function exportHtml() {
    if (invalid) {
      setError(invalid);
      return;
    }
    downloadText(html, 'campaign-preview.html', 'text/html;charset=utf-8');
    notify('Email HTML downloaded. No email was sent.');
  }
  return (
    <>
      <div className="module-heading">
        <div>
          <h3>Campaign studio</h3>
          <p>Structured content editing with a responsive email preview.</p>
        </div>
        <button className="button ghost small" onClick={exportHtml}>
          <Icon name="download" size={16} /> Export HTML
        </button>
      </div>
      <div className="studio-toolbar">
        <label>
          Campaign
          <select
            aria-label="Select campaign"
            value={selectedId}
            onChange={(event) => {
              if (dirty) setSwitchTo(event.target.value);
              else selectCampaign(event.target.value);
            }}
          >
            {data.campaigns.map((campaign) => (
              <option key={campaign.id} value={campaign.id}>
                {campaign.name}
              </option>
            ))}
          </select>
        </label>
        <span className="draft-status" role="status">
          {dirty ? 'Unsaved changes' : 'Draft saved'}
        </span>
        <button className="button primary small" disabled={readOnly || !dirty} onClick={save}>
          Save draft
        </button>
      </div>
      <div className="studio-layout">
        <form
          className="campaign-fields"
          onSubmit={(event) => {
            event.preventDefault();
            save();
          }}
        >
          <fieldset disabled={readOnly} className="plain-fieldset">
            <div className="form-grid">
              <label className="full">
                Campaign name
                <input
                  required
                  maxLength={80}
                  value={draft.name}
                  onChange={(event) => edit('name', event.target.value)}
                />
              </label>
              <label className="full">
                Email subject
                <input
                  required
                  maxLength={78}
                  value={draft.subject}
                  onChange={(event) => edit('subject', event.target.value)}
                />
                <span className="field-help">{draft.subject.length}/78 characters</span>
              </label>
              <label className="full">
                Preview text
                <input
                  maxLength={150}
                  value={draft.preheader}
                  onChange={(event) => edit('preheader', event.target.value)}
                />
              </label>
              <label className="full">
                Headline
                <input
                  required
                  maxLength={160}
                  value={draft.headline}
                  onChange={(event) => edit('headline', event.target.value)}
                />
              </label>
              <label className="full">
                Body copy
                <textarea
                  required
                  rows={7}
                  maxLength={4000}
                  value={draft.body}
                  onChange={(event) => edit('body', event.target.value)}
                />
              </label>
              <label className="full">
                Button label
                <input
                  maxLength={45}
                  value={draft.ctaLabel}
                  onChange={(event) => edit('ctaLabel', event.target.value)}
                />
              </label>
              <label className="full">
                Button destination
                <input
                  type="text"
                  inputMode="url"
                  value={draft.ctaUrl}
                  onChange={(event) => edit('ctaUrl', event.target.value)}
                  placeholder="https://example.com/update"
                />
              </label>
              <label>
                Email layout
                <select
                  aria-label="Email layout"
                  value={draft.layout}
                  onChange={(event) => edit('layout', event.target.value)}
                >
                  <option>Announcement</option>
                  <option>Newsletter</option>
                </select>
              </label>
              <label>
                Accent color
                <input
                  type="color"
                  value={draft.accent}
                  onChange={(event) => edit('accent', event.target.value)}
                />
              </label>
            </div>
          </fieldset>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button
            type="submit"
            className="button primary studio-save"
            disabled={readOnly || !dirty}
          >
            Save campaign
          </button>
        </form>
        <section className="email-preview-panel" aria-label="Email preview panel">
          <div className="email-preview-tools">
            <span>Live preview</span>
            <div className="view-switch">
              {['Desktop', 'Mobile'].map((value) => (
                <button
                  type="button"
                  key={value}
                  aria-pressed={viewport === value}
                  onClick={() => setViewport(value)}
                >
                  {value}
                </button>
              ))}
            </div>
          </div>
          <div className={`email-preview-canvas ${viewport.toLowerCase()}`}>
            {html ? (
              <iframe title="Email preview" srcDoc={html} sandbox="" referrerPolicy="no-referrer" />
            ) : (
              <div className="preview-validation">
                <Icon name="edit" size={26} />
                <p>{invalid}</p>
              </div>
            )}
          </div>
          <p className="preview-caption">
            {viewport === 'Mobile' ? '375px' : '600px'} target width; scales to fit this screen.
            Preview content is sandboxed.
          </p>
          <details className="generated-html">
            <summary>Inspect generated HTML</summary>
            <pre>{html || 'Complete the required content to generate the HTML.'}</pre>
          </details>
        </section>
      </div>
      <p className="module-hint">
        Based on newsletter/template work in my previous role. This independent demo saves drafts
        and exports escaped, table-based HTML. It does not send campaigns or claim compatibility
        with every email client.
      </p>
      {switchTo && (
        <Modal title="Discard unsaved changes?" onClose={() => setSwitchTo(null)}>
          <p>
            The current campaign has edits that have not been saved. Switching campaigns will
            discard those edits.
          </p>
          <div className="form-actions">
            <button className="button ghost" onClick={() => setSwitchTo(null)}>
              Keep editing
            </button>
            <button
              className="button primary"
              onClick={() => {
                selectCampaign(switchTo);
                setSwitchTo(null);
              }}
            >
              Discard and switch
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
