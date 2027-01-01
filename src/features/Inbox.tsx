import { useEffect, useRef, useState } from 'react';
import type { Message, ModuleProps } from '../workspace/types';
import { messageError, putMessage, receiveMessage } from '../showcase/model.mjs';
import { useDrafts } from '../showcase/useDrafts';
import { initials, uid } from '../lib/format';
import { Badge, Empty, Icon, Modal, Search } from '../components/ui';

export function Inbox({ data, setData, notify, readOnly = false }: ModuleProps) {
  const [selectedId, setSelectedId] = useState(data.conversations[0]?.id || '');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [mode, setMode] = useState('Reply');
  const [note, setNote] = useState('');
  const [mobileThread, setMobileThread] = useState(false);
  const [failNext, setFailNext] = useState(false);
  const [pending, setPending] = useState<{ threadId: string; message: Message } | null>(null);
  const [error, setError] = useState('');
  const [receiving, setReceiving] = useState(false);
  const [incomingId, setIncomingId] = useState(data.conversations[1]?.id || selectedId);
  const [incomingText, setIncomingText] = useState(
    'Could you help me change the owner of our workspace?',
  );
  const { drafts, setDraft, persisted } = useDrafts();
  const alive = useRef(true);
  const locked = useRef(false);
  const policy = useRef(readOnly);
  policy.current = readOnly;
  const heading = useRef<HTMLHeadingElement>(null);
  const log = useRef<HTMLDivElement>(null);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const selected = data.conversations.find((thread) => thread.id === selectedId);
  const linkedContact = data.patients.find((record) => record.id === selected?.patientId);
  const rows = data.conversations.filter((thread) => {
    const matchesSearch = `${thread.contact} ${thread.subject}`
      .toLowerCase()
      .includes(search.toLowerCase());
    const matchesFilter =
      filter === 'All' || (filter === 'Unread' ? thread.unread > 0 : thread.status === filter);
    return matchesSearch && matchesFilter;
  });
  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight, behavior: 'instant' });
  }, [selectedId, selected?.messages.length, pending]);

  function selectThread(id: string) {
    setSelectedId(id);
    setMobileThread(true);
    setError('');
    setMode('Reply');
    setNote('');
    if (!readOnly)
      setData((previous) => ({
        ...previous,
        conversations: previous.conversations.map((thread) =>
          thread.id === id ? { ...thread, unread: 0 } : thread,
        ),
      }));
    requestAnimationFrame(() => heading.current?.focus());
  }

  async function send(retrying?: Message) {
    if (!selected || locked.current || readOnly) return;
    const text = retrying?.text || (mode === 'Internal note' ? note : drafts[selected.id] || '');
    const invalid = messageError(text);
    if (invalid) {
      setError(invalid);
      return;
    }
    if (selected.status === 'Resolved') {
      setError('Reopen this conversation before sending.');
      return;
    }
    const message: Message = retrying || {
      id: uid(),
      text: text.trim(),
      direction: mode === 'Internal note' ? 'note' : 'outgoing',
      state: mode === 'Internal note' ? 'Recorded' : 'Sent',
      at: new Date().toISOString(),
    };
    if (message.direction === 'note') {
      setData((previous) => ({
        ...previous,
        conversations: putMessage(previous.conversations, selected.id, message),
      }));
      setNote('');
      setError('');
      notify('Internal note saved.');
      return;
    }
    const shouldFail = failNext;
    const threadId = selected.id;
    setFailNext(false);
    locked.current = true;
    setPending({ threadId, message });
    setError('');
    await new Promise((resolve) => setTimeout(resolve, 500));
    locked.current = false;
    if (!alive.current) return;
    setPending(null);
    if (policy.current) {
      setError('Your role changed before delivery. Nothing was sent.');
      return;
    }
    const delivered: Message = { ...message, state: shouldFail ? 'Failed' : 'Sent' };
    setData((previous) => ({
      ...previous,
      conversations: putMessage(previous.conversations, threadId, delivered),
    }));
    if (!retrying) setDraft(threadId, '');
    if (shouldFail) setError('Delivery failed in the simulator. Retry the message below.');
    else notify(retrying ? 'Message delivered on retry.' : 'Message delivered in the simulator.');
  }

  function receive() {
    const invalid = messageError(incomingText);
    if (invalid || readOnly) {
      setError(invalid);
      return;
    }
    const message: Message = {
      id: uid(),
      text: incomingText.trim(),
      direction: 'incoming',
      state: 'Received',
      at: new Date().toISOString(),
    };
    setData((previous) => ({
      ...previous,
      conversations: receiveMessage(
        previous.conversations,
        incomingId,
        message,
        mobileThread || !window.matchMedia('(max-width: 600px)').matches ? selectedId : '',
      ),
    }));
    setReceiving(false);
    notify('Simulated incoming message received.');
  }

  return (
    <>
      <div className="module-heading">
        <div>
          <h3>Messaging inbox</h3>
          <p>Reply, collaborate, and recover from failed delivery.</p>
        </div>
        <button
          className="button ghost small"
          disabled={readOnly || !!pending}
          onClick={() => {
            setError('');
            setReceiving(true);
          }}
        >
          <Icon name="plus" size={16} /> Simulate incoming
        </button>
      </div>
      <div className="inbox-layout" data-thread-open={mobileThread}>
        <aside className="conversation-list" aria-label="Conversations">
          <div className="conversation-filters">
            <Search value={search} onChange={setSearch} placeholder="Search conversations" />
            <select
              aria-label="Conversation filter"
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
            >
              {['All', 'Unread', 'Open', 'Resolved'].map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </div>
          <div className="conversation-results">
            {rows.map((thread) => (
              <button
                key={thread.id}
                className={`conversation-item ${selectedId === thread.id ? 'selected' : ''}`}
                aria-label={`Open conversation with ${thread.contact}`}
                aria-pressed={selectedId === thread.id}
                onClick={() => selectThread(thread.id)}
              >
                <span className="avatar">{initials(thread.contact)}</span>
                <span className="conversation-copy">
                  <strong>{thread.contact}</strong>
                  <span>{thread.subject}</span>
                  <small>{thread.messages.at(-1)?.text}</small>
                </span>
                {thread.unread > 0 && (
                  <span className="unread-count" aria-label={`${thread.unread} unread messages`}>
                    {thread.unread}
                  </span>
                )}
              </button>
            ))}
            {!rows.length && (
              <Empty
                title="No conversations found"
                description="Try another name or change the filter."
              />
            )}
          </div>
        </aside>
        <section className="conversation-thread" aria-label="Selected conversation">
          {selected ? (
            <>
              <header className="thread-header">
                <button
                  className="button ghost small thread-back"
                  onClick={() => setMobileThread(false)}
                >
                  Conversations
                </button>
                <div>
                  <h4 ref={heading} tabIndex={-1}>
                    {selected.contact}
                  </h4>
                  <p>{selected.subject}</p>
                </div>
                <Badge kind={selected.status}>{selected.status}</Badge>
              </header>
              <div className="thread-tools">
                <label>
                  Assigned to
                  <select
                    aria-label="Conversation assignee"
                    value={selected.assignee}
                    disabled={readOnly || !!pending}
                    onChange={(event) =>
                      setData((previous) => ({
                        ...previous,
                        conversations: previous.conversations.map((thread) =>
                          thread.id === selected.id
                            ? { ...thread, assignee: event.target.value }
                            : thread,
                        ),
                      }))
                    }
                  >
                    {['Unassigned', 'Anjali', 'Priya'].map((name) => (
                      <option key={name}>{name}</option>
                    ))}
                  </select>
                </label>
                <button
                  className="button subtle small"
                  disabled={readOnly || !!pending}
                  onClick={() =>
                    setData((previous) => ({
                      ...previous,
                      conversations: previous.conversations.map((thread) =>
                        thread.id === selected.id
                          ? { ...thread, status: thread.status === 'Open' ? 'Resolved' : 'Open' }
                          : thread,
                      ),
                    }))
                  }
                >
                  {selected.status === 'Open' ? 'Resolve conversation' : 'Reopen conversation'}
                </button>
              </div>
              <div className="thread-context">
                <Icon name="users" size={15} />
                <span>
                  {linkedContact
                    ? `Linked contact: ${linkedContact.name} ? ${linkedContact.email || linkedContact.phone}`
                    : 'No contact linked'}
                </span>
              </div>
              <div
                className="message-log"
                role="log"
                aria-label="Conversation messages"
                aria-live="polite"
                ref={log}
              >
                {[
                  ...selected.messages.filter(
                    (message) =>
                      message.id !== pending?.message.id || pending.threadId !== selected.id,
                  ),
                  ...(pending?.threadId === selected.id ? [pending.message] : []),
                ].map((message) => {
                  const sending =
                    pending?.message.id === message.id && pending.threadId === selected.id;
                  return (
                    <article
                      className={`message-bubble ${message.direction} ${message.state.toLowerCase()}`}
                      key={message.id}
                      aria-label={
                        message.direction === 'note'
                          ? 'Internal note'
                          : message.direction === 'incoming'
                            ? 'Incoming message'
                            : 'Outgoing message'
                      }
                    >
                      <span className="message-kind">
                        {message.direction === 'note'
                          ? 'Internal note · visible to the team'
                          : message.direction === 'incoming'
                            ? selected.contact
                            : 'You'}
                      </span>
                      <p>{message.text}</p>
                      <footer>
                        <time dateTime={message.at}>
                          {new Date(message.at).toLocaleTimeString('en-IN', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </time>
                        <span>{sending ? 'Sending…' : message.state}</span>
                      </footer>
                      {message.state === 'Failed' && !sending && (
                        <button
                          className="text-button"
                          disabled={readOnly || !!pending}
                          onClick={() => void send(message)}
                        >
                          Retry message
                        </button>
                      )}
                    </article>
                  );
                })}
              </div>
              <form
                className="message-composer"
                onSubmit={(event) => {
                  event.preventDefault();
                  void send();
                }}
              >
                <div className="compose-mode">
                  {['Reply', 'Internal note'].map((value) => (
                    <button
                      type="button"
                      key={value}
                      aria-pressed={mode === value}
                      onClick={() => {
                        setMode(value);
                        setError('');
                      }}
                    >
                      {value}
                    </button>
                  ))}
                </div>
                <label className="sr-only" htmlFor="message-composer">
                  {mode === 'Reply' ? 'Reply message' : 'Internal note text'}
                </label>
                <textarea
                  id="message-composer"
                  value={mode === 'Reply' ? drafts[selected.id] || '' : note}
                  maxLength={2000}
                  disabled={readOnly || !!pending || selected.status === 'Resolved'}
                  placeholder={
                    selected.status === 'Resolved'
                      ? 'Reopen this conversation to reply.'
                      : mode === 'Internal note'
                        ? 'Add context for your team…'
                        : 'Write a reply…'
                  }
                  onChange={(event) => {
                    mode === 'Reply'
                      ? setDraft(selected.id, event.target.value)
                      : setNote(event.target.value);
                    setError('');
                  }}
                  onKeyDown={(event) => {
                    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                      event.preventDefault();
                      void send();
                    }
                  }}
                />
                {error && !receiving && (
                  <p className="form-error" role="alert">
                    {error}
                  </p>
                )}
                <div className="composer-bottom">
                  <label>
                    <input
                      type="checkbox"
                      checked={failNext}
                      disabled={readOnly || !!pending || mode !== 'Reply'}
                      onChange={(event) => setFailNext(event.target.checked)}
                    />{' '}
                    Fail next delivery
                  </label>
                  <button
                    className="button primary small"
                    type="submit"
                    disabled={readOnly || !!pending || selected.status === 'Resolved'}
                  >
                    {pending ? 'Sending…' : mode === 'Internal note' ? 'Save note' : 'Send reply'}
                  </button>
                </div>
                <small className="draft-note">
                  {persisted
                    ? 'Reply drafts are saved on this device.'
                    : 'Draft storage is blocked; keep this tab open.'}{' '}
                  Ctrl/⌘ + Enter to submit.
                </small>
              </form>
            </>
          ) : (
            <Empty
              title="Select a conversation"
              description="Choose someone from the inbox to see their messages."
            />
          )}
        </section>
      </div>
      <p className="module-hint">
        Incoming events and delivery are simulated locally. No WebSocket server, messaging provider,
        or real recipient is connected. Internal notes stay inside this fictional team workspace.
      </p>
      {receiving && (
        <Modal title="Simulate an incoming message" onClose={() => setReceiving(false)}>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              receive();
            }}
          >
            <div className="form-grid">
              <label className="full">
                Conversation
                <select
                  aria-label="Incoming conversation"
                  value={incomingId}
                  onChange={(event) => setIncomingId(event.target.value)}
                >
                  {data.conversations.map((thread) => (
                    <option key={thread.id} value={thread.id}>
                      {thread.contact}
                    </option>
                  ))}
                </select>
              </label>
              <label className="full">
                Incoming message
                <textarea
                  required
                  maxLength={2000}
                  value={incomingText}
                  onChange={(event) => setIncomingText(event.target.value)}
                />
              </label>
            </div>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <div className="form-actions">
              <button type="button" className="button ghost" onClick={() => setReceiving(false)}>
                Cancel
              </button>
              <button className="button primary" disabled={readOnly} type="submit">
                Receive message
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
