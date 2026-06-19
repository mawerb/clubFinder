"use client";

import { useState } from "react";
import type { FailedOrg } from "@/lib/types";

interface FailedOrgsListProps {
  failed: FailedOrg[];
}

export function FailedOrgsList({ failed }: FailedOrgsListProps) {
  const [open, setOpen] = useState(false);
  if (failed.length === 0) return null;

  return (
    <div className="rounded-md border border-[var(--color-warning)]/40 bg-[var(--color-warning)]/5">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between px-4 py-2 text-left text-sm font-medium text-[var(--color-warning)]"
      >
        <span>
          {failed.length} organization{failed.length === 1 ? "" : "s"} failed
          to fetch detail
        </span>
        <span aria-hidden>{open ? "−" : "+"}</span>
      </button>
      {open && (
        <ul className="space-y-1 border-t border-[var(--color-warning)]/20 px-4 py-2 text-xs">
          {failed.map((f) => (
            <li key={f.id} className="flex justify-between gap-3">
              <span className="text-[var(--color-text)]">{f.name}</span>
              <span className="text-[var(--color-text-dim)]">{f.reason}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
