'use client';

import { useEffect, useState } from 'react';
import { flushUrlState } from '@/lib/useUrlState';

type Status = 'idle' | 'copied' | 'failed';

const MESSAGES: Record<Status, string> = {
  idle: '',
  copied: 'Link copied.',
  failed: 'Could not copy. Copy the address from the address bar instead.',
};

/** Copies this page's address, which carries the current inputs. */
export default function CopyLinkButton() {
  const [status, setStatus] = useState<Status>('idle');

  useEffect(() => {
    if (status !== 'copied') return;
    const timer = window.setTimeout(() => setStatus('idle'), 2500);
    return () => window.clearTimeout(timer);
  }, [status]);

  const copy = async () => {
    flushUrlState();
    try {
      await navigator.clipboard.writeText(window.location.href);
      setStatus('copied');
    } catch {
      // No clipboard permission, or an insecure context: say what to do instead.
      setStatus('failed');
    }
  };

  return (
    <div className="ml-auto flex flex-wrap items-center justify-end gap-x-3 gap-y-1">
      <span role="status" className={`text-xs font-medium ${status === 'failed' ? 'text-alert' : 'text-trace-2-ink'}`}>
        {MESSAGES[status]}
      </span>
      <button type="button" onClick={copy} className="btn-icon gap-2 px-4 text-sm">
        <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6.5 9.5l3-3M7 4.5l1.2-1.2a2.8 2.8 0 0 1 4 4L11 8.5M9 11.5l-1.2 1.2a2.8 2.8 0 0 1-4-4L5 7.5" />
        </svg>
        Copy link
      </button>
    </div>
  );
}
