# CampusLink Scraper

Local Next.js tool that turns a CampusLink/CampusGroups school directory into a copyable markdown outreach table.

## Features

- Paste a CampusLink URL (e.g. `https://campuslink.uc.edu/organizations`) and stream-scrape every public organization.
- Live SSE progress (`Fetching details 142/865…`) with backoff and `slowing down` warnings on rate-limit errors.
- Cancel mid-scrape and keep partial results.
- Three-tier Instagram detection: profile field → description text → external links — with an optional `Instagram Source` column.
- Selectable organization-type chips with **Student**, **School**, **All**, **None** presets. New scrapes default to the student preset.
- Advanced filters: text search, has-email, has-instagram, hide-orgs-missing-both.
- Sortable in-app table preview plus copyable markdown table.
- Optional markdown columns: Category (pipe-separated), CampusLink profile URL, Instagram Source.
- localStorage history of scraped schools. Switch between them, multi-select to combine into one markdown doc with a section per school, or clear all cached data.
- First-run responsible-use acknowledgment.

## Run

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## Project layout

```
app/
  page.tsx                # Main UI
  api/scrape/route.ts     # SSE stream endpoint
components/               # UI components
lib/
  campuslink.ts           # Scrape pipeline (list + detail, concurrency 8 + backoff)
  parseUrl.ts             # URL validation
  instagram.ts            # Three-tier Instagram extraction
  filters.ts              # Type presets, advanced filters, sort
  markdown.ts             # Table + combined-export builders
  storage.ts              # localStorage history & ack flag
  types.ts                # Shared types
  useScrape.ts            # Client SSE hook
```

## Notes on responsible use

The CampusLink discovery API serves data already shown on the public organization directory. This tool is intended for personal outreach planning. Don&rsquo;t use it for spam, mass automation, or anything against a school&rsquo;s terms of service. Sanity-check Instagram handles before contacting — extraction from descriptions is best-effort.

## Out of scope (for now)

- Public deployment / auth
- CSV/TSV export
- Mobile layout
- Event scraping
- Editing dates inside the app
