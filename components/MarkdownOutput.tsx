"use client";

import { useState } from "react";

interface MarkdownOutputProps {
  markdown: string;
  html: string;
  tsv: string;
  rowCount: number;
}

type CopyState = null | "table" | "markdown";

async function copyRich(html: string, plainFallback: string): Promise<boolean> {
  if (typeof window === "undefined") return false;

  // Modern path: put both HTML and plain text on clipboard so apps that
  // understand HTML (Google Docs/Sheets, Notion, Word) get a real table,
  // while plain-text tools fall back gracefully.
  const supportsClipboardItem =
    typeof ClipboardItem !== "undefined" &&
    typeof navigator.clipboard?.write === "function";

  if (supportsClipboardItem) {
    try {
      const item = new ClipboardItem({
        "text/html": new Blob([html], { type: "text/html" }),
        "text/plain": new Blob([plainFallback], { type: "text/plain" }),
      });
      await navigator.clipboard.write([item]);
      return true;
    } catch {
      // fall through to legacy path
    }
  }

  // Legacy path: copy a hidden contenteditable selection containing the HTML,
  // which preserves table formatting on paste in most rich-text targets.
  try {
    const container = document.createElement("div");
    container.contentEditable = "true";
    container.style.position = "fixed";
    container.style.left = "-9999px";
    container.style.top = "0";
    container.innerHTML = html;
    document.body.appendChild(container);

    const range = document.createRange();
    range.selectNodeContents(container);
    const selection = window.getSelection();
    if (selection) {
      selection.removeAllRanges();
      selection.addRange(range);
    }
    const ok = document.execCommand("copy");
    selection?.removeAllRanges();
    container.remove();
    if (ok) return true;
  } catch {
    // fall through
  }

  // Final fallback: plain text only
  try {
    await navigator.clipboard.writeText(plainFallback);
    return true;
  } catch {
    return false;
  }
}

export function MarkdownOutput({
  markdown,
  html,
  tsv,
  rowCount,
}: MarkdownOutputProps) {
  const [copied, setCopied] = useState<CopyState>(null);
  const [expanded, setExpanded] = useState(false);

  const flash = (which: CopyState) => {
    setCopied(which);
    setTimeout(() => setCopied(null), 1500);
  };

  const handleCopyTable = async () => {
    const ok = await copyRich(html, tsv);
    if (ok) flash("table");
  };

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(markdown);
      flash("markdown");
    } catch {
      // ignore
    }
  };

  return (
    <div className="sticky top-0 z-10 space-y-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elev)] p-4 shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-medium uppercase tracking-wider text-[var(--color-text-muted)]">
          Export ({rowCount} {rowCount === 1 ? "row" : "rows"})
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="rounded-md border border-[var(--color-border)] px-2 py-1.5 text-xs text-[var(--color-text-muted)] transition hover:border-[var(--color-border-strong)] hover:text-[var(--color-text)]"
          >
            {expanded ? "Hide preview" : "Show preview"}
          </button>
          <button
            type="button"
            onClick={handleCopyMarkdown}
            disabled={!markdown}
            title="For Obsidian, GitHub, any markdown editor"
            className="rounded-md border border-[var(--color-border)] bg-transparent px-3 py-1.5 text-xs font-medium text-[var(--color-text)] transition hover:border-[var(--color-border-strong)] hover:bg-[var(--color-bg-elev-2)] disabled:opacity-60"
          >
            {copied === "markdown" ? "Copied!" : "Copy markdown"}
          </button>
          <button
            type="button"
            onClick={handleCopyTable}
            disabled={!html}
            title="One-step paste into Google Docs, Sheets, Notion, Word as a real table"
            className="rounded-md bg-[var(--color-accent)] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-[var(--color-accent-hover)] disabled:opacity-60"
          >
            {copied === "table" ? "Copied!" : "Copy as table"}
          </button>
        </div>
      </div>
      <p className="text-xs text-[var(--color-text-dim)]">
        <span className="font-medium text-[var(--color-text-muted)]">
          Copy as table
        </span>
        : real table when pasted into Google Docs, Sheets, Notion, or Word ·{" "}
        <span className="font-medium text-[var(--color-text-muted)]">
          Copy markdown
        </span>
        : plain markdown for Obsidian / GitHub.
      </p>
      {expanded && (
        <textarea
          readOnly
          value={markdown}
          className="h-48 w-full resize-y rounded-md border border-[var(--color-border)] bg-[var(--color-bg-elev-2)] p-3 font-mono text-xs leading-5 text-[var(--color-text)]"
          spellCheck={false}
        />
      )}
    </div>
  );
}
