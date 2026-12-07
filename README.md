# Atlas Capture — Field Ops Sales Report

A Next.js app carrying two field-ops reports for the Philippines. A sidebar switches
between them and each report's own tabs hang underneath as sub-tabs. Everything on the
page is read from Postgres (Neon) on the server.

- **Weekly Utilization** — Direct by SDR and External by partner. A dated reading of the
  live dashboard: weekly hours per device per day for both channels, attainment against
  the 6-hour target, and Studio QC approval rates. Each sub-tab deep-links into the live
  dashboard for the per-SDR and per-site detail.
- **PH Leads by Prio Rating** — the P0/P1 lead lists pulled from Google Maps listings on
  2–3 Dec 2026: Metro Manila/Bulacan/Laguna, CDO, Isabela and Cebu, plus Pending for
  Onboarding and the Business Type Status page.

## Running it

Copy `.env.example` to `.env` and fill in the two Neon URLs. They are different endpoints
of the same database and both are needed:

- `DATABASE_URL` — the **pooled** endpoint (`...-pooler...`). Used by the app at runtime;
  serverless invocations are short-lived, so pooling avoids exhausting connections.
- `DIRECT_DATABASE_URL` — the **direct** endpoint (the same host without `-pooler`). Used
  by the Prisma CLI. Migrations take a session-level advisory lock that the pooler does
  not support; through the pooler they hang and then fail with P1002.

```
npm install          # also runs prisma generate
npm run db:migrate   # apply migrations
npm run db:seed      # load the report data
npm run dev          # http://localhost:3000
```

## How it is put together

| Path | What it is |
| --- | --- |
| `app/utilization/[tab]` | One page per dashboard tab, driven by `UtilizationTab` rows |
| `app/leads/[list]` | The lead lists, Pending for Onboarding and Business Type Status |
| `components/Sidebar.tsx` | The rail; its contents come from the database, not a hardcoded list |
| `components/WeeklyChart.tsx` | Direct against External, with the target as a rule across the top |
| `lib/data.ts` | Every read, each one cached and tagged |
| `prisma/schema.prisma` | The data model |
| `prisma/seed.ts` | Loads `prisma/leads.json` and the recorded dashboard reading |
| `legacy/` | The original single-file static version, kept for reference |

Reads are wrapped in `use cache` with `cacheLife("hours")` and tagged, so every route
prerenders and a write only has to revalidate its tag. `params` is read inside the
`<Suspense>` boundary on both dynamic routes, which keeps the shell static and navigation
between tabs instant.

Adding a utilization tab or changing a sidebar label is a row in the database, not an edit
to the components.

## Deploying to Netlify

`netlify.toml` carries the build command, publish directory, Node version and the
Next.js plugin, so the build fields in Netlify's UI should be left empty — the file
wins over them anyway.

What the UI *must* supply is the two database URLs, under
**Site configuration → Environment variables**:

| Key | Value |
| --- | --- |
| `DATABASE_URL` | the pooled Neon endpoint (hostname contains `-pooler`) |
| `DIRECT_DATABASE_URL` | the same endpoint without `-pooler` |

**If `DATABASE_URL` will not save**, the host is reserving that name for a
database of its own — Netlify's database extension does this. Use
`NEON_DATABASE_URL` and `NEON_DIRECT_DATABASE_URL` instead, with the same two
values. The app reads either pair and prefers the plain names when both exist.

Two more things to get right, both of which have bitten this project:

- **Tick the Builds scope.** Netlify scopes each variable (Builds / Functions /
  Runtime / Post processing). A variable scoped only to Functions is invisible to
  the build, and the build is where it is needed first.
- **Check you are on this site**, in the team that owns it. Variables set on another
  site or team look saved and do nothing here.

The build prerenders every route, and those pages read from Postgres, so a missing
`DATABASE_URL` fails the build rather than just the running site. `lib/prisma.ts`
checks for it and says so by name; without that check the pg driver falls back to
`localhost:5432` and the build dies with a bare `ECONNREFUSED` that names a Prisma
model and nothing else.

Migrations do not run on deploy. To change that, make the build command
`npm run db:migrate && npm run build`, which is what `DIRECT_DATABASE_URL` is for.

## Notes

- The Utilization figures are a **dated reading**, not a live feed. `UtilizationSnapshot`
  records when the dashboard was read; add a new snapshot rather than editing the old one,
  and the app shows the most recent.
- No credentials belong in this repository. `.env` is ignored; `.env.example` shows the
  shape with the values stripped out.
