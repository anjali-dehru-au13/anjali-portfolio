/** @returns {import('../workspace/types').Conversation[]} */
export function seedConversations() {
  return [
    {
      id: 'thread-maya',
      patientId: 'pt-1',
      contact: 'Maya Shah',
      subject: 'Workspace onboarding',
      assignee: 'Anjali',
      status: 'Open',
      unread: 1,
      messages: [
        {
          id: 'msg-1',
          direction: 'incoming',
          text: 'Hi, can you help me invite the rest of my team to our workspace?',
          state: 'Received',
          at: '2026-12-10T09:00:00.000Z',
        },
      ],
    },
    {
      id: 'thread-arjun',
      patientId: 'pt-2',
      contact: 'Arjun Mehta',
      subject: 'Export permissions',
      assignee: 'Unassigned',
      status: 'Open',
      unread: 2,
      messages: [
        {
          id: 'msg-2',
          direction: 'incoming',
          text: 'Which team roles can export a project report?',
          state: 'Received',
          at: '2026-12-10T08:30:00.000Z',
        },
        {
          id: 'msg-3',
          direction: 'incoming',
          text: 'We need to share a report with our client this week.',
          state: 'Received',
          at: '2026-12-10T08:31:00.000Z',
        },
      ],
    },
    {
      id: 'thread-rohan',
      patientId: 'pt-4',
      contact: 'Rohan Desai',
      subject: 'Account setup',
      assignee: 'Priya',
      status: 'Resolved',
      unread: 0,
      messages: [
        {
          id: 'msg-4',
          direction: 'outgoing',
          text: 'Your workspace is ready. You can invite your team from Settings.',
          state: 'Sent',
          at: '2026-12-10T08:00:00.000Z',
        },
        {
          id: 'msg-5',
          direction: 'incoming',
          text: 'Thank you, see you then.',
          state: 'Received',
          at: '2026-12-10T08:05:00.000Z',
        },
      ],
    },
  ];
}

/** @returns {import('../workspace/types').Campaign[]} */
export function seedCampaigns() {
  return [
    {
      id: 'campaign-release',
      name: 'Product release',
      subject: 'A clearer view of your workday',
      preheader: 'See what is new in your workspace.',
      headline: 'Less admin. More room for your work.',
      body: 'We have updated the workspace to make everyday tasks easier to find.\n\nExplore a simpler task board, clearer activity history, and more useful reports. Your existing work stays right where you left it.',
      ctaLabel: 'Explore the update',
      ctaUrl: 'https://example.com/updates',
      accent: '#235b42',
      layout: 'Announcement',
      updatedAt: '2026-12-10T08:00:00.000Z',
    },
    {
      id: 'campaign-newsletter',
      name: 'Community newsletter',
      subject: 'This month in the community',
      preheader: 'Notes, resources, and upcoming events.',
      headline: 'A few things worth sharing.',
      body: 'Welcome to the monthly roundup.\n\nThis month we are sharing practical resources for building accessible interfaces, updates from the community, and a look at what is coming next.\n\nThanks for being part of the conversation.',
      ctaLabel: 'Read the roundup',
      ctaUrl: 'https://example.com/community',
      accent: '#465786',
      layout: 'Newsletter',
      updatedAt: '2026-12-10T08:00:00.000Z',
    },
  ];
}

/** @param {string} text */
export function messageError(text) {
  if (!text.trim()) return 'Write a message before sending.';
  if (text.trim().length > 2000) return 'Keep messages within 2,000 characters.';
  return '';
}

// Upsert by client message ID: a retry changes the same record rather than appending another bubble.
/**
 * @param {import('../workspace/types').Conversation[]} conversations
 * @param {string} conversationId
 * @param {import('../workspace/types').Message} message
 */
export function putMessage(conversations, conversationId, message) {
  return conversations.map((thread) => {
    if (thread.id !== conversationId) return thread;
    const exists = thread.messages.some((previous) => previous.id === message.id);
    return {
      ...thread,
      messages: exists
        ? thread.messages.map((previous) => (previous.id === message.id ? message : previous))
        : [...thread.messages, message],
    };
  });
}

/**
 * @param {import('../workspace/types').Conversation[]} conversations
 * @param {string} conversationId
 * @param {import('../workspace/types').Message} message
 * @param {string} activeId
 */
export function receiveMessage(conversations, conversationId, message, activeId) {
  const thread = conversations.find((thread) => thread.id === conversationId);
  if (!thread || thread.messages.some((previous) => previous.id === message.id))
    return conversations;
  return putMessage(conversations, conversationId, message).map((thread) =>
    thread.id === conversationId
      ? { ...thread, status: 'Open', unread: thread.id === activeId ? 0 : thread.unread + 1 }
      : thread,
  );
}

/** @param {import('../workspace/types').Campaign} draft */
export function campaignError(draft) {
  if (!draft.name.trim() || draft.name.length > 80)
    return 'Give the campaign a name of up to 80 characters.';
  if (!draft.subject.trim() || draft.subject.length > 78)
    return 'Use a subject line between 1 and 78 characters.';
  if (draft.preheader.length > 150) return 'Keep preview text within 150 characters.';
  if (!draft.headline.trim() || draft.headline.length > 160)
    return 'Use a headline between 1 and 160 characters.';
  if (!draft.body.trim() || draft.body.length > 4000)
    return 'Add body copy of up to 4,000 characters.';
  if (!/^#[\da-f]{6}$/i.test(draft.accent)) return 'Choose a six-digit hex accent color.';
  if (!['Announcement', 'Newsletter'].includes(draft.layout))
    return 'Choose a supported email layout.';
  if (draft.ctaLabel.length > 45) return 'Keep the button label within 45 characters.';
  if (!!draft.ctaLabel.trim() !== !!draft.ctaUrl.trim())
    return 'Add both a button label and destination, or leave both empty.';
  if (draft.ctaUrl.trim()) {
    try {
      const url = new URL(draft.ctaUrl);
      if (!['https:', 'http:'].includes(url.protocol))
        return 'Button links must start with https:// or http://.';
    } catch {
      return 'Enter a complete button URL, including https://.';
    }
  }
  return '';
}

/** @param {string} value */
export function escapeHtml(value) {
  return value.replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char],
  );
}

/** @param {import('../workspace/types').Campaign} draft */
export function renderCampaign(draft) {
  const invalid = campaignError(draft);
  if (invalid) throw new Error(invalid);
  const escape = escapeHtml;
  const accent = draft.accent;
  const paragraphs = draft.body
    .split(/\n\s*\n/)
    .map(
      (text) =>
        `<p style="margin:0 0 20px;font-size:16px;line-height:1.75;color:#46524b">${escape(text).replaceAll('\n', '<br>')}</p>`,
    )
    .join('');
  const button = draft.ctaLabel.trim()
    ? `<p style="margin:30px 0"><a href="${escape(draft.ctaUrl.trim())}" style="display:inline-block;background:${accent};color:#ffffff;text-decoration:none;border-radius:6px;padding:14px 22px;font-size:16px;font-weight:bold">${escape(draft.ctaLabel)}</a></p>`
    : '';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><title>${escape(draft.subject)}</title></head><body style="margin:0;background:#f0f3ef;font-family:Arial,sans-serif"><div style="display:none;max-height:0;overflow:hidden">${escape(draft.preheader)}</div><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:24px 12px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#ffffff;border-radius:8px;overflow:hidden"><tr><td style="padding:24px 30px;border-top:6px solid ${accent};color:${accent};font-size:14px;font-weight:bold;letter-spacing:2px">${draft.layout === 'Newsletter' ? 'THE MONTHLY EDIT' : 'WORKSPACE NOTES'}</td></tr><tr><td style="padding:10px 30px 30px"><h1 style="font-size:30px;line-height:1.25;color:#243b32;margin:0 0 25px">${escape(draft.headline)}</h1>${paragraphs}${button}<hr style="border:0;border-top:1px solid #e1e7e1;margin:30px 0"><p style="font-size:13px;line-height:1.6;color:#69776f;margin:0">A fictional campaign created in Anjali Dehru's portfolio. No email has been sent.</p></td></tr></table></td></tr></table></body></html>`;
}

export function validShowcaseData(value) {
  if (!value || typeof value !== 'object') return false;
  const string = (value) => typeof value === 'string';
  const unique = (rows) => new Set(rows.map((row) => row?.id)).size === rows.length;
  return (
    Array.isArray(value.conversations) &&
    value.conversations.length > 0 &&
    Array.isArray(value.campaigns) &&
    value.campaigns.length > 0 &&
    unique(value.conversations) &&
    unique(value.campaigns) &&
    value.conversations.every(
      (thread) =>
        thread &&
        ['id', 'patientId', 'contact', 'subject', 'assignee', 'status'].every((key) =>
          string(thread[key]),
        ) &&
        ['Open', 'Resolved'].includes(thread.status) &&
        ['Anjali', 'Priya', 'Unassigned'].includes(thread.assignee) &&
        Number.isInteger(thread.unread) &&
        thread.unread >= 0 &&
        Array.isArray(thread.messages) &&
        unique(thread.messages) &&
        thread.messages.every(
          (message) =>
            message &&
            ['id', 'text', 'at'].every((key) => string(message[key])) &&
            ['incoming', 'outgoing', 'note'].includes(message.direction) &&
            ['Received', 'Sent', 'Failed', 'Recorded'].includes(message.state) &&
            !Number.isNaN(Date.parse(message.at)),
        ),
    ) &&
    value.campaigns.every(
      (campaign) =>
        campaign &&
        [
          'id',
          'name',
          'subject',
          'preheader',
          'headline',
          'body',
          'ctaLabel',
          'ctaUrl',
          'accent',
          'layout',
          'updatedAt',
        ].every((key) => string(campaign[key])) &&
        !campaignError(campaign) &&
        !Number.isNaN(Date.parse(campaign.updatedAt)),
    )
  );
}
