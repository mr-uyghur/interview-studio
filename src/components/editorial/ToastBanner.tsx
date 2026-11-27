'use client';

import { useEffect } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export type ToastTone = 'error' | 'info' | 'success';

export interface ToastState {
  id: number;
  message: string;
  tone: ToastTone;
}

const AUTO_DISMISS_MS = 7000;

/** Global, dismissible banner. Mounted once inside AppProvider. */
export function ToastBanner({
  toast,
  onDismiss,
}: {
  toast: ToastState | null;
  onDismiss: () => void;
}) {
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(onDismiss, AUTO_DISMISS_MS);
    return () => window.clearTimeout(timer);
  }, [toast, onDismiss]);

  if (!toast) return null;

  const isError = toast.tone === 'error';
  const Icon = isError ? AlertCircle : CheckCircle2;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex justify-center px-4">
      <div
        role={isError ? 'alert' : 'status'}
        className={`pointer-events-auto flex max-w-lg items-start gap-3 rounded-lg border bg-surface px-4 py-3 font-sans text-sm shadow-lg ${
          isError ? 'border-bad/40 text-ink' : 'border-hairline text-ink'
        }`}
      >
        <Icon
          className={`mt-0.5 h-4 w-4 shrink-0 ${isError ? 'text-bad' : 'text-ok'}`}
          aria-hidden
        />
        <p className="leading-snug">{toast.message}</p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="-mr-1 rounded p-0.5 text-ink-muted hover:bg-subtle hover:text-ink"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      </div>
    </div>
  );
}
