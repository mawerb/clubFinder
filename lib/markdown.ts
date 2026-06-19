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

// --- HTML / TSV builders for one-step paste into Docs, Sheets, Notion ---

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function htmlCell(value: string, link?: string | null): string {
  const safe = escapeHtml(value);
  if (link) {
    return `<td><a href="${escapeHtml(link)}">${safe}</a></td>`;
  }
  return `<td>${safe}</td>`;
}

function emptyCell(): string {
  // &nbsp; keeps Google Docs from collapsing the cell to nothing
  return "<td>&nbsp;</td>";
}

function tsvSanitize(value: string): string {
  return value.replace(/\t/g, " ").replace(/\r?\n/g, " ").trim();
}

function buildHtmlHeader(cols: ColumnOptions): string {
  const headers: string[] = ["Name", "Instagram Handle", "Email"];
  if (cols.instagramSource) headers.push("Instagram Source");
  if (cols.category) headers.push("Category");
  if (cols.campusLinkUrl) headers.push("CampusLink URL");
  headers.push("Date Messaged", "Date Responded");
  return `<tr>${headers.map((h) => `<th>${escapeHtml(h)}</th>`).join("")}</tr>`;
}

function buildHtmlRow(
  org: ScrapedOrg,
  host: string,
  cols: ColumnOptions
): string {
  const igHandle = org.instagramHandle ? `@${org.instagramHandle}` : "";
  const igLink = org.instagramHandle
    ? `https://instagram.com/${org.instagramHandle}`
    : null;
  const emailLink = org.email ? `mailto:${org.email}` : null;
  const profile = org.websiteKey
    ? `https://${host}/organization/${org.websiteKey}`
    : null;

  const cells: string[] = [
    htmlCell(org.name.trim()),
    igHandle ? htmlCell(igHandle, igLink) : emptyCell(),
    org.email ? htmlCell(org.email, emailLink) : emptyCell(),
  ];
  if (cols.instagramSource) {
    cells.push(org.instagramSource ? htmlCell(org.instagramSource) : emptyCell());
  }
  if (cols.category) {
    cells.push(
      org.categoryNames.length > 0
        ? htmlCell(org.categoryNames.join(" | "))
        : emptyCell()
    );
  }
  if (cols.campusLinkUrl) {
    cells.push(profile ? htmlCell(profile, profile) : emptyCell());
  }
  cells.push(emptyCell(), emptyCell());
  return `<tr>${cells.join("")}</tr>`;
}

export function buildHtmlTable(
  orgs: ScrapedOrg[],
  host: string,
  cols: ColumnOptions = DEFAULT_COLUMNS
): string {
  const rows = orgs.map((o) => buildHtmlRow(o, host, cols)).join("");
  // Inline border so Google Docs draws visible cell lines on paste.
  return (
    `<table border="1" cellspacing="0" cellpadding="6" ` +
    `style="border-collapse:collapse;border:1px solid #999;">` +
    `<thead>${buildHtmlHeader(cols)}</thead>` +
    `<tbody>${rows}</tbody>` +
    `</table>`
  );
}

export function buildCombinedHtml(
  schools: SchoolExport[],
  cols: ColumnOptions = DEFAULT_COLUMNS
): string {
  return schools
    .map(
      (s) =>
        `<h2>${escapeHtml(s.host)}</h2>${buildHtmlTable(s.orgs, s.host, cols)}`
    )
    .join("<br/>");
}

function buildTsvHeader(cols: ColumnOptions): string {
  const headers: string[] = ["Name", "Instagram Handle", "Email"];
  if (cols.instagramSource) headers.push("Instagram Source");
  if (cols.category) headers.push("Category");
  if (cols.campusLinkUrl) headers.push("CampusLink URL");
  headers.push("Date Messaged", "Date Responded");
  return headers.join("\t");
}

function buildTsvRow(
  org: ScrapedOrg,
  host: string,
  cols: ColumnOptions
): string {
  const cells: string[] = [
    tsvSanitize(org.name.trim()),
    tsvSanitize(org.instagramHandle ? `@${org.instagramHandle}` : ""),
    tsvSanitize(org.email),
  ];
  if (cols.instagramSource) cells.push(tsvSanitize(org.instagramSource ?? ""));
  if (cols.category)
    cells.push(tsvSanitize(org.categoryNames.join(" | ")));
  if (cols.campusLinkUrl) {
    cells.push(
      tsvSanitize(
        org.websiteKey ? `https://${host}/organization/${org.websiteKey}` : ""
      )
    );
  }
  cells.push("", "");
  return cells.join("\t");
}

export function buildTsvTable(
  orgs: ScrapedOrg[],
  host: string,
  cols: ColumnOptions = DEFAULT_COLUMNS
): string {
  const lines: string[] = [buildTsvHeader(cols)];
  for (const org of orgs) lines.push(buildTsvRow(org, host, cols));
  return lines.join("\n");
}

export function buildCombinedTsv(
  schools: SchoolExport[],
  cols: ColumnOptions = DEFAULT_COLUMNS
): string {
  return schools
    .map((s) => `${s.host}\n${buildTsvTable(s.orgs, s.host, cols)}`)
    .join("\n\n");
}
