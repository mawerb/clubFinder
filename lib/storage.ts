import type { ScrapeResult } from "./types";

const HISTORY_KEY = "campuslink-scraper:history:v1";
const ACK_KEY = "campuslink-scraper:acknowledged:v1";

export interface HistoryMap {
  [host: string]: ScrapeResult;
}

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadHistory(): HistoryMap {
  if (typeof window === "undefined") return {};
  return safeParse<HistoryMap>(localStorage.getItem(HISTORY_KEY), {});
}

export function saveHistory(history: HistoryMap): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

export function upsertScrape(result: ScrapeResult): HistoryMap {
  const history = loadHistory();
  history[result.schoolHost] = result;
  saveHistory(history);
  return history;
}

export function removeSchool(host: string): HistoryMap {
  const history = loadHistory();
  delete history[host];
  saveHistory(history);
  return history;
}

export function clearAllCachedData(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(HISTORY_KEY);
}

export function isAcknowledged(): boolean {
  if (typeof window === "undefined") return true;
  return localStorage.getItem(ACK_KEY) === "true";
}

export function setAcknowledged(value: boolean): void {
  if (typeof window === "undefined") return;
  if (value) {
    localStorage.setItem(ACK_KEY, "true");
  } else {
    localStorage.removeItem(ACK_KEY);
  }
}
