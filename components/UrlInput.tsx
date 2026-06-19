"use client";

import { useState } from "react";

interface UrlInputProps {
  isScraping: boolean;
  onScrape: (url: string) => void;
  onCancel: () => void;
}

export function UrlInput({ isScraping, onScrape, onCancel }: UrlInputProps) {
  const [value, setValue] = useState("https://campuslink.uc.edu/organizations");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isScraping && value.trim()) {
      onScrape(value.trim());
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
      <input
        type="url"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="https://campuslink.<school>.edu/organizations"
        disabled={isScraping}
        className="flex-1 rounded-md border border-[var(--color-border)] bg-[var(--color-bg-elev)] px-4 py-2.5 text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-dim)] disabled:opacity-60"
        spellCheck={false}
      />
      {isScraping ? (
        <button
          type="button"
          onClick={onCancel}
          className="rounded-md border border-[var(--color-border-strong)] bg-transparent px-4 py-2.5 text-sm font-medium text-[var(--color-text)] transition hover:bg-[var(--color-bg-elev-2)]"
        >
          Cancel (keep partial)
        </button>
      ) : (
        <button
          type="submit"
          className="rounded-md bg-[var(--color-accent)] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[var(--color-accent-hover)] disabled:opacity-60"
          disabled={!value.trim()}
        >
          Scrape
        </button>
      )}
    </form>
  );
}
