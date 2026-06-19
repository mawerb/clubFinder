"use client";

import type { ColumnOptions } from "@/lib/markdown";
import type { AdvancedFilterState, SortKey } from "@/lib/filters";

interface AdvancedFiltersProps {
  filter: AdvancedFilterState;
  onFilterChange: (next: AdvancedFilterState) => void;
  sort: SortKey;
  onSortChange: (next: SortKey) => void;
  columns: ColumnOptions;
  onColumnsChange: (next: ColumnOptions) => void;
}

export function AdvancedFilters({
  filter,
  onFilterChange,
  sort,
  onSortChange,
  columns,
  onColumnsChange,
}: AdvancedFiltersProps) {
  return (
    <div className="grid gap-4 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elev)] p-4 md:grid-cols-3">
      <div className="space-y-2 md:col-span-1">
        <label className="block text-xs font-medium uppercase tracking-wider text-[var(--color-text-muted)]">
          Search
        </label>
        <input
          type="text"
          value={filter.search}
          onChange={(e) =>
            onFilterChange({ ...filter, search: e.target.value })
          }
          placeholder="Name, email, or Instagram"
          className="w-full rounded-md border border-[var(--color-border)] bg-[var(--color-bg-elev-2)] px-3 py-1.5 text-sm placeholder:text-[var(--color-text-dim)]"
        />
      </div>

      <div className="space-y-2">
        <span className="block text-xs font-medium uppercase tracking-wider text-[var(--color-text-muted)]">
          Filters
        </span>
        <div className="flex flex-col gap-1.5 text-sm">
          <Toggle
            label="Has email"
            checked={filter.hasEmail}
            onChange={(v) => onFilterChange({ ...filter, hasEmail: v })}
          />
          <Toggle
            label="Has Instagram"
            checked={filter.hasInstagram}
            onChange={(v) => onFilterChange({ ...filter, hasInstagram: v })}
          />
          <Toggle
            label="Hide orgs missing both"
            checked={filter.excludeMissingBothContacts}
            onChange={(v) =>
              onFilterChange({ ...filter, excludeMissingBothContacts: v })
            }
          />
        </div>
      </div>

      <div className="space-y-2">
        <span className="block text-xs font-medium uppercase tracking-wider text-[var(--color-text-muted)]">
          Sort
        </span>
        <select
          value={sort}
          onChange={(e) => onSortChange(e.target.value as SortKey)}
          className="w-full rounded-md border border-[var(--color-border)] bg-[var(--color-bg-elev-2)] px-3 py-1.5 text-sm"
        >
          <option value="alphaAsc">Name A → Z</option>
          <option value="alphaDesc">Name Z → A</option>
          <option value="typeThenName">Type, then name</option>
        </select>

        <div className="pt-3">
          <span className="block text-xs font-medium uppercase tracking-wider text-[var(--color-text-muted)]">
            Optional columns
          </span>
          <div className="mt-1.5 flex flex-col gap-1.5 text-sm">
            <Toggle
              label="Category"
              checked={columns.category}
              onChange={(v) => onColumnsChange({ ...columns, category: v })}
            />
            <Toggle
              label="CampusLink URL"
              checked={columns.campusLinkUrl}
              onChange={(v) =>
                onColumnsChange({ ...columns, campusLinkUrl: v })
              }
            />
            <Toggle
              label="Instagram source"
              checked={columns.instagramSource}
              onChange={(v) =>
                onColumnsChange({ ...columns, instagramSource: v })
              }
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-[var(--color-text-muted)]">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 accent-[var(--color-accent)]"
      />
      <span>{label}</span>
    </label>
  );
}
