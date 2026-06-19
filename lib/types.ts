export type InstagramSource = "profile" | "description" | "link" | null;

export interface InstagramResult {
  handle: string;
  source: InstagramSource;
}

export interface ScrapedOrg {
  id: string;
  name: string;
  websiteKey: string | null;
  email: string;
  instagramHandle: string;
  instagramSource: InstagramSource;
  organizationType: string;
  categoryNames: string[];
}

export interface FailedOrg {
  id: string;
  name: string;
  websiteKey: string | null;
  reason: string;
}

export interface OrgTypeCount {
  name: string;
  count: number;
}

export interface ScrapeResult {
  schoolHost: string;
  scrapedAt: number;
  totalOrgs: number;
  organizationTypes: OrgTypeCount[];
  orgs: ScrapedOrg[];
  failedOrgs: FailedOrg[];
}

export type SseEvent =
  | { type: "host"; schoolHost: string }
  | { type: "listing"; total: number }
  | { type: "fetching"; done: number; total: number; failures: number }
  | { type: "slowdown"; concurrency: number; reason: string }
  | { type: "speedup"; concurrency: number }
  | { type: "complete"; result: ScrapeResult }
  | { type: "error"; message: string };

/** CampusLink discovery search result item (subset). */
export interface SearchOrg {
  Id: string;
  Name: string;
  WebsiteKey: string | null;
  Description: string | null;
  CategoryNames: string[];
  Status: string;
  Visibility: string;
}

/** CampusLink organization detail (subset). */
export interface OrgDetail {
  id: number;
  name: string;
  websiteKey: string | null;
  email: string | null;
  description: string | null;
  socialMedia: {
    InstagramUrl?: string | null;
    ExternalWebsite?: string | null;
    FacebookUrl?: string | null;
    TwitterUrl?: string | null;
    LinkedInUrl?: string | null;
    YoutubeUrl?: string | null;
    TumblrUrl?: string | null;
    FlickrUrl?: string | null;
    PinterestUrl?: string | null;
    VimeoUrl?: string | null;
  } | null;
  organizationType: { id: number; name: string } | null;
}
