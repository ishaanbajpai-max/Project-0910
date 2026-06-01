# Scaler Influencer Dashboard

A Modash-style influencer search and outreach platform built for Scaler's marketing team. Pulls a curated creator roster from Google Sheets, enriches it with live data from Apify (followers, engagement, recent posts), and turns it into a searchable directory with one-click email and DM outreach.

---

## Features

### Data pipeline

- **Google Sheets sync** — pulls Instagram and YouTube rosters from a shared sheet on demand
- **Local SQLite store** — fast queries, no network round-trips, fully self-contained
- **Live Apify enrichment** — fresh follower counts, profile pictures, bio, verified status, and recent-post engagement on every profile open

### Discovery

- Search by name, handle, or genre
- Multi-dimensional filters: platform, follower range (log-scale slider), genre, sub-genre
- Contextual sub-genre filtering — sub-genre options update based on the parent genres you've selected
- Modash-style card grid with real YouTube avatars and platform-gradient initials for Instagram

### Outreach

- **Email creator** — auto-detects public emails in the bio and opens Gmail with a templated outreach message pre-filled
- **DM creator** — opens Instagram's `ig.me` deep-link for direct messaging (web compose on desktop, native app on mobile)
- **Open profile** — jumps to the creator's IG or YouTube page in a new tab

### Live engagement panel

For Instagram profiles, the dashboard computes public-data engagement metrics from the creator's last 30 days of posts:

- Engagement rate (industry-standard formula: `(avg likes + avg comments) / followers × 100`)
- Average likes per post
- Average comments per post
- Average Reel views per video post
- Tier label (Below average / Average / Strong / Exceptional) based on industry benchmarks
- Sheet baseline values shown side-by-side for comparison

### Executive dashboard

The home page presents a high-level view of the roster:

- KPI strip: total influencers, combined reach, average reach, unique genres, top-10 concentration
- Genre distribution donut chart (top 8 + "Others" bucket)
- Platform split (Instagram vs YouTube count and reach)
- Tier breakdown (Micro / Mid / Macro / Mega)
- Auto-generated insights (dominant genre, reach skew, Pareto concentration, mean vs median)
- Top 10 power list

---

## Tech stack

- **Next.js 16** (App Router, Turbopack)
- **TypeScript**
- **Tailwind CSS** with custom glassmorphism utilities
- **better-sqlite3** for the local data store (WAL mode)
- **Apify API** — `apify/instagram-profile-scraper` and `streamers/youtube-channel-scraper`
- **Radix UI** — Slider and Popover primitives
- **Recharts** — donut and bar charts on the dashboard
- **Framer Motion** — page transitions and list animations
- **Lucide React** — icon set

---

## Getting started

### Prerequisites

- Node.js 20 or higher
- A Google Sheet with Instagram and YouTube tabs (publicly readable)
- An Apify account with an API token

### Setup

1. Clone the repo and install dependencies

   ```bash
   git clone https://github.com/<your-username>/scaler-influencer-dashboard.git
   cd scaler-influencer-dashboard
   npm install
   ```

2. Copy the env template and fill in your credentials

   ```bash
   cp .env.example .env.local
   ```

   Open `.env.local` and set:
   - `GOOGLE_SHEET_ID` — the ID portion of your Google Sheets URL (`https://docs.google.com/spreadsheets/d/THIS_PART/edit`)
   - `INSTAGRAM_TAB` / `YOUTUBE_TAB` — the exact tab names in your sheet
   - `APIFY_TOKEN` — get one at <https://console.apify.com/account/integrations>
   - `APIFY_INSTAGRAM_ACTOR` and `APIFY_YOUTUBE_ACTOR` — defaults work for most cases

3. Make sure the Google Sheet is publicly readable

   File → Share → General access → Anyone with the link → Viewer

4. Run the dev server

   ```bash
   npm run dev
   ```

5. Open <http://localhost:3000>

6. Click **Sync from Sheet** in the top right to pull your roster into the local database

### Expected sheet columns

The sync looks for these columns (case-sensitive, prefix-matched for verbose headers):

| Field | Sheet column(s) |
|---|---|
| Name | `Name` |
| Profile URL | `Profile URL`, `Channel URL`, `Profile Link` |
| Followers | `Followers`, `Subscribers`, `Followers / Subscribers` |
| Commercials | `Commercials`, `Rate` |
| Avg views | `Average views of last 10 posts`, `Avg views` |
| Engagement | `Engagement in numbers of last 10 posts`, `Engagement` |
| Main genre | `Main Genre`, `Genre` |
| Sub-genre | `Sub Genre`, `Sub-Genre`, `Subgenre` |
| CPV (YouTube) | `CPV` |

Missing optional columns fall back gracefully — only `Name` and `Profile URL` are required.

---

## Project structure

```
app/
  api/                    REST endpoints
    sync/                 Pulls Google Sheets into SQLite
    influencers/          Search + list with filters
    stats/                Dashboard aggregates
    live-stats/           Per-profile Apify fetch
    genre-tree/           Hierarchical genre data
  page.tsx                Dashboard home
  search/page.tsx         Search page with grid + profile view
  layout.tsx              Root layout wrapping AppShell
  globals.css             Tailwind + custom glass utilities

components/
  AppShell.tsx            Left rail + top header + sync button
  Sidebar.tsx             Filter panel (search input + platform list + filter sections)
  Filters.tsx             Follower range slider + genre/sub-genre multi-selects
  ResultsGrid.tsx         Modash-style card grid for search results
  ProfileView.tsx         Right-pane profile detail with engagement panel
  DashboardCharts.tsx     Genre donut, platform split, tiers, insights
  BrandIcons.tsx          Inline Instagram + YouTube SVG icons

lib/
  db.ts                   SQLite setup, queries, light migrations
  sheets.ts               Google Sheets CSV fetch + row parsing
  apify.ts                Apify actor wrappers + engagement computation
  parse.ts                Number formatters, email extraction, Gmail URL builder
  types.ts                Influencer + LiveStats type definitions

data/                     (gitignored) SQLite database, regenerated on sync
```

---

## Notes and limitations

- The local SQLite database (`data/influencers.db`) is gitignored. On a fresh clone, click **Sync from Sheet** to populate it — there is no shipped seed data.
- Apify cold starts take ~5-15s for Instagram, 15-90s for YouTube. Profile opens block on the live fetch by design (the LIVE badge reflects truly-current data).
- Instagram's anti-hotlinking blocks third-party avatar scraping (signed CDN URLs, referrer checks). The search grid shows platform-gradient initials for IG creators; YouTube avatars come from the public unavatar.io CDN.
- Engagement metrics are computed from public-data signals only. **Reach, impressions, and saves are private Instagram Insights** — accessible only via the Instagram Graph API with the creator's explicit OAuth grant. Not in scope for this tool.
- The Apify Instagram profile scraper returns up to ~12 most recent posts; the 30-day engagement window samples whatever falls within that horizon. Heavy posters (more than ~12 posts in 30 days) get under-sampled.

---

## License

Internal Scaler project. Add a `LICENSE` file of your choice (MIT, Apache 2.0, etc.) if you intend to make this public.
