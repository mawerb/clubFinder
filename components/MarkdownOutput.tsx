"use client";

import { useState } from "react";

interface MarkdownOutputProps {
  markdown: string;
  rowCount: number;
}

export function MarkdownOutput({ markdown, rowCount }: MarkdownOutputProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium uppercase tracking-wider text-[var(--color-text-muted)]">
          Markdown ({rowCount} {rowCount === 1 ? "row" : "rows"})
        </h2>
        <button
          type="button"
          onClick={handleCopy}
          disabled={!markdown}
          className="rounded-md bg-[var(--color-accent)] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-[var(--color-accent-hover)] disabled:opacity-60"
        >
          {copied ? "Copied!" : "Copy markdown"}
        </button>
      </div>
      <textarea
        readOnly
        value={markdown}
        className="h-72 w-full resize-y rounded-md border border-[var(--color-border)] bg-[var(--color-bg-elev)] p-3 font-mono text-xs leading-5 text-[var(--color-text)]"
        spellCheck={false}
      />
    </div>
  );
}
