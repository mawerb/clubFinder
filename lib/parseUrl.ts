/**
 * Validate a pasted CampusLink URL and return its host.
 *
 * Accepts hosts that look like a CampusLink/CampusGroups instance:
 *   campuslink.<school>.edu, <school>.campuslabs.com,
 *   <school>.campusgroups.com, getinvolved.<school>.edu, etc.
 */
export function parseSchoolHost(input: string): {
  host: string;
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
      `Host "${host}" doesn't look like a CampusLink site. Expected something like campuslink.<school>.edu.`
    );
  }

  return { host, baseUrl: `${url.protocol}//${host}` };
}
