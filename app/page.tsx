"use client";

import { useEffect, useMemo, useState } from "react";
import { FirstRunModal } from "@/components/FirstRunModal";
import { UrlInput } from "@/components/UrlInput";
import { ScrapeProgress } from "@/components/ScrapeProgress";
import { SchoolHistory } from "@/components/SchoolHistory";
import { TypeFilterChips } from "@/components/TypeFilterChips";
import { AdvancedFilters } from "@/components/AdvancedFilters";
import { ResultsTable } from "@/components/ResultsTable";
import { MarkdownOutput } from "@/components/MarkdownOutput";
import { FailedOrgsList } from "@/components/FailedOrgsList";
import {
  applyFilters,
  defaultStudentTypeSelection,
  sortOrgs,
  type AdvancedFilterState,
  type SortKey,
} from "@/lib/filters";
import {
  buildCombinedHtml,
  buildCombinedMarkdown,
  buildCombinedTsv,
  buildHtmlTable,
  buildMarkdownTable,
  buildTsvTable,
  DEFAULT_COLUMNS,
  type ColumnOptions,
} from "@/lib/markdown";
import {
  clearAllCachedData,
  isAcknowledged,
  loadHistory,
  removeSchool,
  setAcknowledged,
  upsertScrape,
  type HistoryMap,
} from "@/lib/storage";
import { useScrape } from "@/lib/useScrape";
import type { ScrapeResult } from "@/lib/types";

const DEFAULT_FILTER: AdvancedFilterState = {
  search: "",
  hasEmail: false,
  hasInstagram: false,
  excludeMissingBothContacts: true,
};

export default function Page() {
  const [hydrated, setHydrated] = useState(false);
  const [history, setHistory] = useState<HistoryMap>({});
  const [activeHost, setActiveHost] = useState<string | null>(null);
  const [combineHosts, setCombineHosts] = useState<Set<string>>(new Set());
  const [showModal, setShowModal] = useState(false);

  const [selectedTypes, setSelectedTypes] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState<AdvancedFilterState>(DEFAULT_FILTER);
  const [sort, setSort] = useState<SortKey>("alphaAsc");
  const [columns, setColumns] = useState<ColumnOptions>(DEFAULT_COLUMNS);

  // Hydrate from localStorage on first client render.
  useEffect(() => {
    const h = loadHistory();
    setHistory(h);
    const hosts = Object.keys(h);
    if (hosts.length > 0) {
      const newest = Object.values(h).sort(
        (a, b) => b.scrapedAt - a.scrapedAt
      )[0];
      setActiveHost(newest.schoolHost);
    }
    setShowModal(!isAcknowledged());
    setHydrated(true);
  }, []);

  const onComplete = (result: ScrapeResult) => {
    const next = upsertScrape(result);
    setHistory(next);
    setActiveHost(result.schoolHost);
    // Default to student preset for the newly scraped school.
    const types = result.organizationTypes.map((t) => t.name);
    setSelectedTypes(new Set(defaultStudentTypeSelection(types)));
  };

  const { progress, isScraping, start, cancel } = useScrape({ onComplete });

  // When the active school changes, reset selection to its student preset.
  useEffect(() => {
    if (!activeHost || !history[activeHost]) {
      setSelectedTypes(new Set());
      return;
    }
    const types = history[activeHost].organizationTypes.map((t) => t.name);
    setSelectedTypes(new Set(defaultStudentTypeSelection(types)));
    setFilter(DEFAULT_FILTER);
  }, [activeHost, history]);

  const activeResult: ScrapeResult | null = activeHost
    ? history[activeHost] ?? null
    : null;

  const filteredOrgs = useMemo(() => {
    if (!activeResult) return [];
    const filtered = applyFilters(activeResult.orgs, selectedTypes, filter);
    return sortOrgs(filtered, sort);
  }, [activeResult, selectedTypes, filter, sort]);

  const exports = useMemo(() => {
    const combineList = activeResult
      ? Object.values(history)
          .filter((h) => combineHosts.has(h.schoolHost))
          .sort((a, b) => a.schoolHost.localeCompare(b.schoolHost))
          .map((r) => ({
            host: r.schoolHost,
            orgs: sortOrgs(applyFilters(r.orgs, selectedTypes, filter), sort),
          }))
      : [];

    if (combineList.length > 1) {
      return {
        markdown: buildCombinedMarkdown(combineList, columns),
        html: buildCombinedHtml(combineList, columns),
        tsv: buildCombinedTsv(combineList, columns),
      };
    }

    if (!activeResult) return { markdown: "", html: "", tsv: "" };
    return {
      markdown: buildMarkdownTable(
        filteredOrgs,
        activeResult.schoolHost,
        columns
      ),
      html: buildHtmlTable(filteredOrgs, activeResult.schoolHost, columns),
      tsv: buildTsvTable(filteredOrgs, activeResult.schoolHost, columns),
    };
  }, [
    activeResult,
    history,
    combineHosts,
    selectedTypes,
    filter,
    sort,
    filteredOrgs,
    columns,
  ]);

  const totalRows = useMemo(() => {
    const combineList = Object.values(history).filter((h) =>
      combineHosts.has(h.schoolHost)
    );
    if (combineList.length > 1) {
      return combineList.reduce(
        (acc, r) =>
          acc + applyFilters(r.orgs, selectedTypes, filter).length,
        0
      );
    }
    return filteredOrgs.length;
  }, [history, combineHosts, selectedTypes, filter, filteredOrgs]);

  const handleAcknowledge = () => {
    setAcknowledged(true);
    setShowModal(false);
  };

  const handleSelectSchool = (host: string) => {
    setActiveHost(host);
  };

  const handleToggleCombine = (host: string) => {
    setCombineHosts((prev) => {
      const next = new Set(prev);
      if (next.has(host)) next.delete(host);
      else next.add(host);
      return next;
    });
  };

  const handleRemoveSchool = (host: string) => {
    const next = removeSchool(host);
    setHistory(next);
    if (activeHost === host) {
      const newest = Object.values(next).sort(
        (a, b) => b.scrapedAt - a.scrapedAt
      )[0];
      setActiveHost(newest?.schoolHost ?? null);
    }
    setCombineHosts((prev) => {
      const c = new Set(prev);
      c.delete(host);
      return c;
    });
  };

  const handleClearAll = () => {
    if (!confirm("Remove all cached scrape data from this browser?")) return;
    clearAllCachedData();
    setHistory({});
    setActiveHost(null);
    setCombineHosts(new Set());
    setSelectedTypes(new Set());
  };

  if (!hydrated) {
    return (
      <main className="mx-auto max-w-6xl px-6 py-12 text-[var(--color-text-dim)]">
        Loading…
      </main>
    );
  }

  return (
    <>
      <FirstRunModal open={showModal} onAcknowledge={handleAcknowledge} />
      <main className="mx-auto max-w-6xl space-y-8 px-6 py-10">
        <header className="space-y-1.5">
          <h1 className="text-2xl font-semibold tracking-tight">
            CampusLink Scraper
          </h1>
          <p className="text-sm text-[var(--color-text-muted)]">
            Paste a CampusLink organizations URL and pull a copyable
            outreach table.
          </p>
        </header>

        <section className="space-y-4">
          <UrlInput
            isScraping={isScraping}
            onScrape={start}
            onCancel={cancel}
          />
          <ScrapeProgress state={progress} />
        </section>

        <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
          <aside>
            <SchoolHistory
              history={history}
              activeHost={activeHost}
              combineHosts={combineHosts}
              onSelect={handleSelectSchool}
              onToggleCombine={handleToggleCombine}
              onRemove={handleRemoveSchool}
              onClearAll={handleClearAll}
            />
          </aside>

          <section className="space-y-6">
            {activeResult ? (
              <>
                <TypeFilterChips
                  types={activeResult.organizationTypes}
                  selected={selectedTypes}
                  onChange={setSelectedTypes}
                />

                <AdvancedFilters
                  filter={filter}
                  onFilterChange={setFilter}
                  sort={sort}
                  onSortChange={setSort}
                  columns={columns}
                  onColumnsChange={setColumns}
                />

                <FailedOrgsList failed={activeResult.failedOrgs} />

                {combineHosts.size > 1 && (
                  <div className="rounded-md border border-[var(--color-accent)]/30 bg-[var(--color-accent)]/5 px-4 py-2 text-xs text-[var(--color-text-muted)]">
                    Combined export of {combineHosts.size} schools — preview
                    below shows the active school&apos;s rows; the markdown
                    export contains a section per selected school.
                  </div>
                )}

                <MarkdownOutput
                  markdown={exports.markdown}
                  html={exports.html}
                  tsv={exports.tsv}
                  rowCount={totalRows}
                />

                <ResultsTable
                  orgs={filteredOrgs}
                  host={activeResult.schoolHost}
                  columns={columns}
                />
              </>
            ) : (
              <div className="rounded-md border border-dashed border-[var(--color-border)] bg-[var(--color-bg-elev)] p-10 text-center text-sm text-[var(--color-text-dim)]">
                Scrape a CampusLink URL above to get started.
              </div>
            )}
          </section>
        </div>

        <footer className="border-t border-[var(--color-border)] pt-6 text-xs text-[var(--color-text-dim)]">
          Local tool. Reads only public CampusLink directory data. Respect
          each school&rsquo;s terms of service and the people behind these
          contact addresses.
        </footer>
      </main>
    </>
  );
}
