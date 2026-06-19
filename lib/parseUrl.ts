/**
 * Validate a pasted CampusLink/Engage URL and return its API base.
 *
 * Some schools sit at the host root (e.g. `https://campuslink.uc.edu/...`)
 * while CampusLabs / Engage instances live under a path prefix
 * (e.g. `https://csulb.campuslabs.com/engage/organizations`).
 *
 * Returns:
 *  - `schoolKey`: stable identifier for caching + display
 *      → `campuslink.uc.edu` or `csulb.campuslabs.com/engage`
 *  - `baseUrl`: full origin + prefix, no trailing slash
 *      → API calls go to `${baseUrl}/api/discovery/...`
 *      → profile URLs are `https://${schoolKey}/organization/<key>`
 */
export function parseSchoolHost(input: string): {
  schoolKey: string;
  baseUrl: string;
} {
  const trimmed = input.trim();
  if (!trimmed) {
    throw new Error("Please paste a CampusLink URL.");
  }

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    throw new Error(
      "That doesn't look like a valid URL. Include https:// at the start."
    );
  }

  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error("URL must start with https:// or http://.");
  }

  const host = url.host.toLowerCase();
  const looksLikeCampusLink =
    host.includes("campuslink") ||
    host.includes("campusgroups") ||
    host.includes("campuslabs") ||
    host.startsWith("getinvolved.") ||
    host.includes("engage.");

  if (!looksLikeCampusLink) {
    throw new Error(
      `Host "${host}" doesn't look like a CampusLink/Engage site. ` +
        `Expected something like campuslink.<school>.edu or <school>.campuslabs.com.`
    );
  }

  const prefix = extractPathPrefix(url);
  const schoolKey = prefix ? `${host}${prefix}` : host;
  const baseUrl = `${url.protocol}//${schoolKey}`;
  return { schoolKey, baseUrl };
}

const KNOWN_PAGES = new Set([
  "organizations",
  "organization",
  "events",
  "event",
  "documents",
  "forms",
  "actions",
  "service",
]);

function extractPathPrefix(url: URL): string {
  let segments = url.pathname.split("/").filter(Boolean);
  // If the user pasted a raw API URL, drop everything from `api` onward.
  const apiIdx = segments.indexOf("api");
  if (apiIdx >= 0) segments = segments.slice(0, apiIdx);
  // Trim trailing known directory pages (e.g. /organizations, /event/123).
  const pageIdx = segments.findIndex((s) => KNOWN_PAGES.has(s.toLowerCase()));
  const prefixSegs = pageIdx >= 0 ? segments.slice(0, pageIdx) : segments;
  return prefixSegs.length ? `/${prefixSegs.join("/")}` : "";
}
