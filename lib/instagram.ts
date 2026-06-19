import type { InstagramResult, OrgDetail } from "./types";

const HANDLE_RE = /^[A-Za-z0-9._]{2,30}$/;
const RESERVED = new Set([
  "explore",
  "reels",
  "stories",
  "p",
  "accounts",
  "about",
  "developer",
  "directory",
  "tv",
]);

function normalizeHandle(raw: string): string | null {
  const stripped = raw
    .replace(/^@/, "")
    .replace(/[/?#].*$/, "")
    .trim();
  if (!stripped) return null;
  if (!HANDLE_RE.test(stripped)) return null;
  if (RESERVED.has(stripped.toLowerCase())) return null;
  return stripped;
}

function handleFromUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  let candidate = url.trim();
  if (!candidate) return null;
  // Allow bare handle in URL field
  if (candidate.startsWith("@")) return normalizeHandle(candidate);
  if (!candidate.includes("/") && HANDLE_RE.test(candidate)) {
    return normalizeHandle(candidate);
  }
  try {
    const u = new URL(candidate.startsWith("http") ? candidate : `https://${candidate}`);
    const host = u.host.toLowerCase();
    if (!host.includes("instagram.com")) return null;
    const seg = u.pathname.split("/").filter(Boolean)[0];
    if (!seg) return null;
    return normalizeHandle(seg);
  } catch {
    return null;
  }
}

function stripHtml(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function findHandleInText(text: string): string | null {
  if (!text) return null;

  const urlRe = /(?:https?:\/\/)?(?:www\.)?instagram\.com\/([A-Za-z0-9._]+)/i;
  const urlMatch = text.match(urlRe);
  if (urlMatch) {
    const h = normalizeHandle(urlMatch[1]);
    if (h) return h;
  }

  const tagRe = /(?<![A-Za-z0-9._])@([A-Za-z0-9._]{2,30})/g;
  const ignored = new Set(["gmail", "yahoo", "outlook", "hotmail", "uc", "mail"]);
  let m: RegExpExecArray | null;
  while ((m = tagRe.exec(text)) !== null) {
    const candidate = m[1];
    // Skip likely email local-parts: pattern like "@gmail.com"
    const after = text.slice(m.index + m[0].length, m.index + m[0].length + 5);
    if (after.startsWith(".com") || after.startsWith(".org") || after.startsWith(".net") || after.startsWith(".edu")) {
      continue;
    }
    if (ignored.has(candidate.toLowerCase())) continue;
    const h = normalizeHandle(candidate);
    if (h) return h;
  }

  return null;
}

/**
 * Three-tier Instagram detection:
 *   1. socialMedia.InstagramUrl (source: "profile")
 *   2. description scan for @handle / instagram.com/... (source: "description")
 *   3. ExternalWebsite if it's an instagram URL or contains a handle (source: "link")
 */
export function extractInstagram(detail: OrgDetail): InstagramResult {
  const sm = detail.socialMedia ?? {};

  const fromProfile = handleFromUrl(sm.InstagramUrl ?? null);
  if (fromProfile) return { handle: fromProfile, source: "profile" };

  const desc = detail.description ?? "";
  if (desc) {
    const fromDescHtml = findHandleInText(desc);
    if (fromDescHtml) return { handle: fromDescHtml, source: "description" };
    const fromDescPlain = findHandleInText(stripHtml(desc));
    if (fromDescPlain) return { handle: fromDescPlain, source: "description" };
  }

  const fromExternal = handleFromUrl(sm.ExternalWebsite ?? null);
  if (fromExternal) return { handle: fromExternal, source: "link" };

  return { handle: "", source: null };
}
