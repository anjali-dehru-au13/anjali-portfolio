import { useEffect, useState } from 'react';

export function useDrafts() {
  const [drafts, setDrafts] = useState<Record<string, string>>(() => {
    try {
      const value: unknown = JSON.parse(localStorage.getItem('anjali-inbox-drafts') || '{}');
      if (
        value &&
        typeof value === 'object' &&
        !Array.isArray(value) &&
        Object.values(value).every((item) => typeof item === 'string' && item.length <= 2000)
      )
        return value as Record<string, string>;
    } catch {
      /* A blocked or malformed draft store should not prevent messaging. */
    }
    return {};
  });
  const [persisted, setPersisted] = useState(true);
  useEffect(() => {
    try {
      localStorage.setItem('anjali-inbox-drafts', JSON.stringify(drafts));
      setPersisted(true);
    } catch {
      setPersisted(false);
    }
  }, [drafts]);
  return {
    drafts,
    persisted,
    setDraft: (id: string, text: string) => setDrafts((previous) => ({ ...previous, [id]: text })),
  };
}
