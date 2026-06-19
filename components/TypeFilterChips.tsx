"use client";

import { isSchoolType, isStudentType } from "@/lib/filters";
import type { OrgTypeCount } from "@/lib/types";

interface TypeFilterChipsProps {
  types: OrgTypeCount[];
  selected: Set<string>;
  onChange: (next: Set<string>) => void;
}

export function TypeFilterChips({
  types,
  selected,
  onChange,
}: TypeFilterChipsProps) {
  if (types.length === 0) return null;

  const toggle = (name: string) => {
    const next = new Set(selected);
    if (next.has(name)) next.delete(name);
    else next.add(name);
    onChange(next);
  };

  const selectAll = () => onChange(new Set(types.map((t) => t.name)));
  const clearAll = () => onChange(new Set());
  const selectStudent = () =>
    onChange(new Set(types.filter((t) => isStudentType(t.name)).map((t) => t.name)));
  const selectSchool = () =>
    onChange(new Set(types.filter((t) => isSchoolType(t.name)).map((t) => t.name)));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="font-medium uppercase tracking-wider text-[var(--color-text-muted)]">
          Organization type
        </span>
        <div className="flex gap-1">
          <PresetButton onClick={selectStudent}>Student preset</PresetButton>
          <PresetButton onClick={selectSchool}>School preset</PresetButton>
          <PresetButton onClick={selectAll}>All</PresetButton>
          <PresetButton onClick={clearAll}>None</PresetButton>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {types.map((t) => {
          const active = selected.has(t.name);
          return (
            <button
              key={t.name}
              type="button"
              onClick={() => toggle(t.name)}
              className={`rounded-full border px-3 py-1 text-xs transition ${
                active
                  ? "border-[var(--color-accent)] bg-[var(--color-accent)]/15 text-[var(--color-text)]"
                  : "border-[var(--color-border)] bg-[var(--color-bg-elev)] text-[var(--color-text-muted)] hover:border-[var(--color-border-strong)] hover:text-[var(--color-text)]"
              }`}
            >
              {t.name}
              <span className="ml-1.5 text-[var(--color-text-dim)]">
                ({t.count})
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function PresetButton({
  children,
  onClick,
}: {
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded border border-[var(--color-border)] px-2 py-1 text-[var(--color-text-muted)] transition hover:border-[var(--color-border-strong)] hover:text-[var(--color-text)]"
    >
      {children}
    </button>
  );
}
