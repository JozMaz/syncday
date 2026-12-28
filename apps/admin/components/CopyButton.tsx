'use client';

import { useEffect, useState } from 'react';
import { Icon } from './icons';

/** Puts a value on the clipboard and ticks for a moment to say so. */
export function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(timer);
  }, [copied]);

  return (
    <button
      type="button"
      aria-label={copied ? 'Zkopírováno' : label}
      title={copied ? 'Zkopírováno' : label}
      onClick={() => void navigator.clipboard.writeText(value).then(() => setCopied(true))}
      className={`inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md transition ${
        copied
          ? 'text-emerald-600 dark:text-emerald-400'
          : 'text-zinc-400 hover:bg-zinc-900/[0.06] hover:text-zinc-700 dark:hover:bg-white/[0.08] dark:hover:text-zinc-200'
      }`}
    >
      <Icon name={copied ? 'check' : 'copy'} className="size-3.5" />
    </button>
  );
}
