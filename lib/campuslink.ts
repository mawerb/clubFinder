import pLimit from "p-limit";
import { extractInstagram } from "./instagram";
import type {
  FailedOrg,
  OrgDetail,
  OrgTypeCount,
  ScrapeResult,
  ScrapedOrg,
  SearchOrg,
  SseEvent,
} from "./types";

const USER_AGENT =
  "Mozilla/5.0 (CampusLinkScraper/0.1; +local-tool) AppleWebKit/537.36";
const PAGE_SIZE = 100;
const INITIAL_CONCURRENCY = 8;
const MIN_CONCURRENCY = 2;
const DETAIL_RETRIES = 3;

interface SearchResponse {
  "@odata.count": number;
  value: SearchOrg[];
}

async function fetchJson<T>(
  url: string,
  signal?: AbortSignal,
  retries = 0
): Promise<T> {
  let lastErr: unknown = null;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: {
          Accept: "application/json",
          "User-Agent": USER_AGENT,
        },
        signal,
        cache: "no-store",
      });
      if (!res.ok) {
        if (res.status >= 500 && attempt < retries) {
          await sleep(500 * Math.pow(2, attempt));
          continue;
        }
        throw new Error(`HTTP ${res.status} for ${url}`);
      }
      return (await res.json()) as T;
    } catch (err) {
      lastErr = err;
      if (
        err instanceof DOMException &&
        err.name === "AbortError"
      ) {
        throw err;
      }
      if (attempt < retries) {
        await sleep(500 * Math.pow(2, attempt));
        continue;
      }
    }
  }
  throw lastErr instanceof Error
    ? lastErr
    : new Error("Unknown fetch error");
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

async function listAllOrgs(
  baseUrl: string,
  signal: AbortSignal,
  onListing: (total: number) => void
): Promise<SearchOrg[]> {
  const all: SearchOrg[] = [];
  let skip = 0;
  let total = 0;
  let firstPage = true;

  while (true) {
    if (signal.aborted) throw new DOMException("Aborted", "AbortError");
    const url =
      `${baseUrl}/api/discovery/search/organizations` +
      `?orderBy%5B0%5D=UpperName%20asc&top=${PAGE_SIZE}&skip=${skip}&filter=&query=`;
    const data = await fetchJson<SearchResponse>(url, signal, 2);
    if (firstPage) {
      total = data["@odata.count"] ?? 0;
      onListing(total);
      firstPage = false;
    }
    if (!data.value || data.value.length === 0) break;
    all.push(...data.value);
    skip += data.value.length;
    if (skip >= (total || all.length) || data.value.length < PAGE_SIZE) break;
  }
  return all;
}

async function fetchOrgDetail(
  baseUrl: string,
  id: string,
  signal: AbortSignal
): Promise<OrgDetail> {
  const url = `${baseUrl}/api/discovery/organization/${encodeURIComponent(id)}?`;
  return fetchJson<OrgDetail>(url, signal, DETAIL_RETRIES);
}

function toScrapedOrg(search: SearchOrg, detail: OrgDetail | null): ScrapedOrg {
  const ig =
    detail && (detail.email !== undefined || detail.socialMedia)
      ? extractInstagram(detail)
      : { handle: "", source: null as null };

  return {
    id: search.Id,
    name: (detail?.name ?? search.Name).trim(),
    websiteKey: detail?.websiteKey ?? search.WebsiteKey ?? null,
    email: (detail?.email ?? "").trim(),
    instagramHandle: ig.handle,
    instagramSource: ig.source,
    organizationType:
      detail?.organizationType?.name?.trim() || "Unknown",
    categoryNames: search.CategoryNames ?? [],
  };
}

function tallyTypes(orgs: ScrapedOrg[]): OrgTypeCount[] {
  const counts = new Map<string, number>();
  for (const o of orgs) {
    counts.set(o.organizationType, (counts.get(o.organizationType) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export interface ScrapeOptions {
  baseUrl: string;
  schoolHost: string;
  signal: AbortSignal;
  onEvent: (event: SseEvent) => void;
}

/**
 * Scrape all public organizations for a school.
 * Emits SSE-shaped events through `onEvent` and returns the final result.
 *
 * Errors during individual detail fetches are collected into `failedOrgs`
 * and the scrape continues with whatever search-index data is available.
 */
export async function scrapeSchool(opts: ScrapeOptions): Promise<ScrapeResult> {
  const { baseUrl, schoolHost, signal, onEvent } = opts;
  onEvent({ type: "host", schoolHost });

  const searchResults = await listAllOrgs(baseUrl, signal, (total) =>
    onEvent({ type: "listing", total })
  );

  const orgs: ScrapedOrg[] = [];
  const failed: FailedOrg[] = [];
  let done = 0;
  let failures = 0;
  let concurrency = INITIAL_CONCURRENCY;
  let limit = pLimit(concurrency);
  let recentErrors = 0;
  let recentSuccesses = 0;

  const total = searchResults.length;
  const reportProgress = () =>
    onEvent({ type: "fetching", done, total, failures });
  reportProgress();

  const adjustConcurrency = (delta: number, reason?: string) => {
    const next = Math.max(MIN_CONCURRENCY, Math.min(INITIAL_CONCURRENCY, concurrency + delta));
    if (next === concurrency) return;
    concurrency = next;
    limit = pLimit(concurrency);
    if (delta < 0 && reason) {
      onEvent({ type: "slowdown", concurrency, reason });
    } else if (delta > 0) {
      onEvent({ type: "speedup", concurrency });
    }
  };

  await Promise.all(
    searchResults.map((s) =>
      limit(async () => {
        if (signal.aborted) return;
        try {
          const detail = await fetchOrgDetail(baseUrl, s.Id, signal);
          orgs.push(toScrapedOrg(s, detail));
          recentSuccesses++;
          if (recentSuccesses >= 30 && concurrency < INITIAL_CONCURRENCY) {
            recentSuccesses = 0;
            recentErrors = 0;
            adjustConcurrency(+2);
          }
        } catch (err) {
          if (err instanceof DOMException && err.name === "AbortError") return;
          failures++;
          recentErrors++;
          recentSuccesses = 0;
          orgs.push(toScrapedOrg(s, null));
          failed.push({
            id: s.Id,
            name: s.Name.trim(),
            websiteKey: s.WebsiteKey ?? null,
            reason: err instanceof Error ? err.message : String(err),
          });
          if (recentErrors >= 3 && concurrency > MIN_CONCURRENCY) {
            recentErrors = 0;
            adjustConcurrency(-2, "repeated request errors");
          }
        } finally {
          done++;
          if (done % 5 === 0 || done === total) reportProgress();
        }
      })
    )
  );

  const result: ScrapeResult = {
    schoolHost,
    scrapedAt: Date.now(),
    totalOrgs: orgs.length,
    organizationTypes: tallyTypes(orgs),
    orgs,
    failedOrgs: failed,
  };

  onEvent({ type: "complete", result });
  return result;
}
