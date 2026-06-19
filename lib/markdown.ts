import type { ScrapedOrg } from "./types";

export interface ColumnOptions {
  category: boolean;
  campusLinkUrl: boolean;
  instagramSource: boolean;
}

export const DEFAULT_COLUMNS: ColumnOptions = {
  category: false,
  campusLinkUrl: false,
  instagramSource: false,
};

function escapeCell(value: string): string {
  return value
    .replace(/\r?\n/g, " ")
    .replace(/\|/g, "\\|")
    .trim();
}

function profileUrl(host: string, websiteKey: string | null): string {
  if (!websiteKey) return "";
  return `https://${host}/organization/${websiteKey}`;
}

function buildHeader(cols: ColumnOptions): string[] {
  const headers = ["Name", "Instagram Handle", "Email"];
  if (cols.instagramSource) headers.push("Instagram Source");
  if (cols.category) headers.push("Category");
  if (cols.campusLinkUrl) headers.push("CampusLink URL");
  headers.push("Date Messaged", "Date Responded");
  return headers;
}

function buildRow(
  org: ScrapedOrg,
  host: string,
  cols: ColumnOptions
): string[] {
  const row: string[] = [
    escapeCell(org.name.trim()),
    escapeCell(org.instagramHandle ? `@${org.instagramHandle}` : ""),
    escapeCell(org.email),
  ];
  if (cols.instagramSource) {
    row.push(escapeCell(org.instagramSource ?? ""));
  }
  if (cols.category) {
    row.push(escapeCell(org.categoryNames.join(" \\| ")));
  }
  if (cols.campusLinkUrl) {
    row.push(escapeCell(profileUrl(host, org.websiteKey)));
  }
  row.push("", "");
  return row;
}

export function buildMarkdownTable(
  orgs: ScrapedOrg[],
  host: string,
  cols: ColumnOptions = DEFAULT_COLUMNS
): string {
  const headers = buildHeader(cols);
  const lines: string[] = [];
  lines.push(`| ${headers.join(" | ")} |`);
  lines.push(`| ${headers.map(() => "---").join(" | ")} |`);
  for (const org of orgs) {
    const cells = buildRow(org, host, cols);
    lines.push(`| ${cells.join(" | ")} |`);
  }
  return lines.join("\n");
}

export interface SchoolExport {
  host: string;
  orgs: ScrapedOrg[];
}

export function buildCombinedMarkdown(
  schools: SchoolExport[],
  cols: ColumnOptions = DEFAULT_COLUMNS
): string {
  return schools
    .map((s) => `## ${s.host}\n\n${buildMarkdownTable(s.orgs, s.host, cols)}`)
    .join("\n\n");
}
