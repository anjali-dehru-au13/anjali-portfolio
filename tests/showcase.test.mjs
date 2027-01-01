import test from 'node:test';
import assert from 'node:assert/strict';
import {
  campaignError,
  messageError,
  putMessage,
  receiveMessage,
  renderCampaign,
  seedCampaigns,
  seedConversations,
  validShowcaseData,
} from '../src/showcase/model.mjs';
import {
  migrateWorkspace,
  recordChanges,
  seedData,
  validData,
} from '../src/workspace/operations.mjs';

test('message validation rejects empty and oversized content', () => {
  assert.ok(messageError('  '));
  assert.ok(messageError('x'.repeat(2001)));
  assert.equal(messageError('A useful reply'), '');
});

test('retry replaces the failed message with the same client ID', () => {
  let threads = seedConversations();
  const failed = {
    id: 'retry-1',
    text: 'Testing delivery',
    direction: 'outgoing',
    state: 'Failed',
    at: '2026-12-10T10:00:00Z',
  };
  threads = putMessage(threads, threads[0].id, failed);
  threads = putMessage(threads, threads[0].id, { ...failed, state: 'Sent' });
  assert.equal(threads[0].messages.filter((message) => message.id === failed.id).length, 1);
  assert.equal(threads[0].messages.at(-1).state, 'Sent');
});

test('incoming event replay is idempotent, increments unread once and reopens a resolved thread', () => {
  let threads = seedConversations();
  const incoming = {
    id: 'incoming-1',
    text: 'A new question',
    direction: 'incoming',
    state: 'Received',
    at: '2026-12-10T10:00:00Z',
  };
  threads = receiveMessage(threads, 'thread-rohan', incoming, 'thread-maya');
  assert.equal(threads[2].status, 'Open');
  assert.equal(threads[2].unread, 1);
  const duplicate = receiveMessage(threads, 'thread-rohan', incoming, 'thread-maya');
  assert.equal(duplicate, threads);
  assert.equal(duplicate[2].unread, 1);
  const active = receiveMessage(
    threads,
    'thread-rohan',
    { ...incoming, id: 'incoming-2' },
    'thread-rohan',
  );
  assert.equal(active[2].unread, 0);
});

test('campaign validation rejects executable URLs, incomplete buttons and invalid colors', () => {
  const draft = seedCampaigns()[0];
  for (const ctaUrl of [
    'javascript:alert(1)',
    'data:text/html,test',
    '/relative-link',
    'not a URL',
  ])
    assert.ok(campaignError({ ...draft, ctaUrl }));
  assert.ok(campaignError({ ...draft, ctaLabel: '' }));
  assert.ok(campaignError({ ...draft, accent: 'red;display:none' }));
  assert.equal(campaignError({ ...draft, ctaLabel: '', ctaUrl: '' }), '');
});

test('HTML output escapes content and attributes and contains a restrictive content policy', () => {
  const draft = {
    ...seedCampaigns()[0],
    subject: '<script>bad()</script>',
    headline: '<img src=x onerror=alert(1)>',
    body: '<script>window.bad=true</script>\n\nA & B',
    ctaUrl: 'https://example.com/?x="quoted"&a=b',
  };
  const html = renderCampaign(draft);
  assert.ok(html.includes('&lt;script&gt;'));
  assert.ok(html.includes('&lt;img'));
  assert.ok(html.includes('A &amp; B'));
  assert.ok(html.includes('&quot;quoted&quot;'));
  assert.ok(!html.includes('<script>'));
  assert.ok(html.includes("default-src 'none'"));
  assert.throws(() => renderCampaign({ ...draft, ctaUrl: 'javascript:alert(1)' }));
});

test('version-two migration preserves user records and adds messaging/content collections', () => {
  const data = seedData();
  const { conversations, campaigns, ...legacy } = data;
  legacy.version = 2;
  legacy.patients[0].name = 'Existing user edit';
  const next = migrateWorkspace(legacy);
  assert.equal(next.version, 3);
  assert.equal(next.patients[0].name, 'Existing user edit');
  assert.equal(next.conversations.length, conversations.length);
  assert.equal(next.campaigns.length, campaigns.length);
  assert.equal(validData(next), true);
});

test('showcase persistence guards reject malformed records without throwing', () => {
  const valid = { conversations: seedConversations(), campaigns: seedCampaigns() };
  assert.equal(validShowcaseData(valid), true);
  assert.equal(validShowcaseData({ ...valid, conversations: [null] }), false);
  assert.equal(validShowcaseData({ ...valid, campaigns: [{}] }), false);
  assert.equal(
    validShowcaseData({
      ...valid,
      conversations: [{ ...valid.conversations[0], messages: [null] }],
    }),
    false,
  );
});

test('activity distinguishes failed delivery, retry and internal notes; read state creates no audit noise', () => {
  const before = seedData();
  const after = structuredClone(before);
  after.conversations[0].unread = 0;
  assert.equal(
    recordChanges(before, after, 'Administrator', 'read', '2026-12-10T10:00:00Z').activity.length,
    0,
  );
  const failed = {
    id: 'send-1',
    text: 'Example',
    direction: 'outgoing',
    state: 'Failed',
    at: '2026-12-10T10:00:00Z',
  };
  after.conversations = putMessage(after.conversations, 'thread-maya', failed);
  const failedState = recordChanges(before, after, 'Administrator', 'failed', failed.at);
  assert.equal(failedState.activity[0].action, 'Delivery failed');
  const delivered = {
    ...failedState,
    conversations: putMessage(failedState.conversations, 'thread-maya', {
      ...failed,
      state: 'Sent',
    }),
  };
  assert.equal(
    recordChanges(failedState, delivered, 'Administrator', 'sent', failed.at).activity[0].action,
    'Message sent',
  );
});
