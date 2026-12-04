# Atlas Capture — Field Ops Sales Report

One page that carries two field-ops reports for the Philippines, with a sidebar that
switches between them and each report's own tabs hanging underneath as sub-tabs.

- **Weekly Utilization** — Direct by SDR and External by partner. A snapshot of the
  headline figures read from the live dashboard on 4 Dec 2026: weekly hours per device
  per day for both channels, attainment against the 6-hour target, and Studio QC
  approval rates. Each sub-tab deep-links into the live dashboard for the per-SDR and
  per-site detail.
- **PH Leads by Prio Rating** — the full P0/P1 lead lists pulled from Google Maps
  listings on 2–3 Dec 2026: Metro Manila/Bulacan/Laguna, CDO, Isabela and Cebu, plus
  Pending for Onboarding, Business Type Status and a Summary calculator. Filters,
  sorting, Copy as CSV and the device-allocation maths all work.

## Running it

It is a static site — `index.html` plus one data file. It needs a server rather than
`file://`, because the page fetches `leads-data.json`:

    npx --yes serve .

Then open the address it prints. Any static host works, GitHub Pages included: set
Pages to serve from the repository root and `index.html` is the entry point.

## Files

| File | What it is |
| --- | --- |
| `index.html` | The whole site — styles, markup and script |
| `leads-data.json` | 336 lead records (regional, Metro Manila, pending, status tiers) |

## Notes

- The page is theme-aware; it follows the viewer's light or dark setting.
- Recorder counts on the leads tables save to shared storage when the page runs as a
  Claude artifact. Served as a plain static site, they fall back to per-browser storage.
- The Utilization figures are a dated snapshot, not a live feed. Re-read them from the
  source dashboard when they go stale.
- No credentials belong in this repository. Anything that needs one reads it from the
  environment, and `.env` files are ignored.
