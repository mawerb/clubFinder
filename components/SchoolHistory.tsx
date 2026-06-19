"use client";

import type { ScrapeResult } from "@/lib/types";

interface SchoolHistoryProps {
  history: Record<string, ScrapeResult>;
  activeHost: string | null;
  combineHosts: Set<string>;
  onSelect: (host: string) => void;
  onToggleCombine: (host: string) => void;
  onRemove: (host: string) => void;
  onClearAll: () => void;
}

function fmtDate(ts: number): string {
  return new Date(ts).toLocaleString();
}

export function SchoolHistory({
  history,
  activeHost,
  combineHosts,
  onSelect,
  onToggleCombine,
  onRemove,
  onClearAll,
}: SchoolHistoryProps) {
  const entries = Object.values(history).sort(
    (a, b) => b.scrapedAt - a.scrapedAt
  );

  if (entries.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-[var(--color-border)] p-4 text-sm text-[var(--color-text-dim)]">
        Scraped schools will appear here.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium uppercase tracking-wider text-[var(--color-text-muted)]">
          School history
        </h2>
        <button
          type="button"
          onClick={onClearAll}
          className="text-xs text-[var(--color-text-dim)] underline-offset-2 transition hover:text-[var(--color-danger)] hover:underline"
        >
          Clear all cached data
        </button>
      </div>
      <ul className="space-y-2">
        {entries.map((r) => {
          const isActive = r.schoolHost === activeHost;
          const inCombine = combineHosts.has(r.schoolHost);
          return (
            <li
              key={r.schoolHost}
              className={`flex items-center gap-3 rounded-md border px-3 py-2 transition ${
                isActive
                  ? "border-[var(--color-accent)] bg-[var(--color-accent)]/10"
                  : "border-[var(--color-border)] bg-[var(--color-bg-elev)] hover:border-[var(--color-border-strong)]"
              }`}
            >
              <input
                type="checkbox"
                checked={inCombine}
                onChange={() => onToggleCombine(r.schoolHost)}
                aria-label={`Include ${r.schoolHost} in combined export`}
                className="h-4 w-4 accent-[var(--color-accent)]"
              />
              <button
                type="button"
                onClick={() => onSelect(r.schoolHost)}
                className="flex-1 text-left"
              >
                <div className="text-sm font-medium">{r.schoolHost}</div>
                <div className="text-xs text-[var(--color-text-dim)]">
                  {r.totalOrgs} orgs · {fmtDate(r.scrapedAt)}
                </div>
              </button>
              <button
                type="button"
                onClick={() => onRemove(r.schoolHost)}
                aria-label={`Remove ${r.schoolHost}`}
                className="text-xs text-[var(--color-text-dim)] transition hover:text-[var(--color-danger)]"
              >
                ✕
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
