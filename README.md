# FPVTrackside Live Website

A drop-in replacement for FPVTrackside's built-in live-race website. It ships as
a **prebuilt static bundle** that end users copy into their `httpfiles` folder —
no build step, no changes to FPVTrackside. End-user instructions live in
[`INSTALL.md`](./INSTALL.md).

![Current race — the live pit screen](docs/current-race.png)

- **Live pit screen** — current race with live positions, channel colours, lap
  counts and a countdown clock, plus what's on deck and the previous result.
- **Lap splits** — per-lap times for the current race, updating as laps land.
- **Standings** — championship points / lap counts by round.
- **Records** — event best laps per pilot.
- **Per-club branding** — set the club name, logo and colours in `club.json`.

## Screenshots

Running live at a Tiny Whoop Staffordshire event — branding set via `club.json`.

**Standings** — points or lap counts by round, with brackets.

![Standings](docs/standings.png)

**Lap records** — each pilot's best holeshot, consecutive laps and race time.

![Lap records](docs/lap-records.png)

## Download & install (no build needed)

Grab the latest `fpvtrackside-live-website.zip` from the
[**Releases**](../../releases/latest) page and follow [`INSTALL.md`](./INSTALL.md):
unzip it into your FPVTrackside `httpfiles` folder and restart. Re-brand it for
your club by editing `club.json` — see the customise section in `INSTALL.md`.

## How it works

FPVTrackside runs a small web server (`Webb/EventWebServer.cs`) that:

- serves files from the working directory — a request for
  `/httpfiles/assets/x.js` maps to `<exe dir>/httpfiles/assets/x.js`;
- serves `httpfiles/index.html` at `/`, replacing the token `%eventDirectory%`
  with `events/<current-event-guid>` on the way out;
- writes the live race data as JSON on disk under `events/<id>/` — `Event.json`,
  `Pilots.json`, `Rounds.json`, and per race `<raceId>/Race.json` + `Result.json`;
- sends `Access-Control-Allow-Origin: *` on every response.

So the "website" is just static files reading JSON. This project rebuilds that
front-end with React while keeping the **exact same data contract and URL layout**,
so it slots in with zero server changes. The domain calculations (best-consecutive
laps, lap records, points with drop-worst-round + round roll-over, live positions,
channel-colour assignment) are ported faithfully from the original
`httpfiles/EventManager.js` / `Formatter.js` and covered by tests.

### Two build constraints worth knowing

Both are handled in [`vite.config.ts`](./vite.config.ts):

1. **Base path.** Built with `base: '/httpfiles/'` and `outDir: 'httpfiles'`, so
   every emitted asset URL lines up with how the server resolves paths.
2. **Classic script, not ES module.** The server sends **no `Content-Type` for
   `.js`**, and browsers refuse ES modules without a JS MIME type. So we emit one
   classic IIFE bundle and rewrite the `<script type="module">` tag to a plain
   `<script>`, which runs regardless of MIME.

Fonts are self-hosted (bundled) because the pit network is usually offline.

## Development

```bash
npm install
npm run dev      # http://localhost:5173/httpfiles/ — serves a built-in sample event
npm test         # domain-logic + view render tests (Vitest)
npm run build    # outputs the distributable into ./httpfiles
npm run package  # build + zip into fpvtrackside-live-website.zip
```

`npm run dev` uses a dev-only mock (see `vite.config.ts` + `.env.development`)
that serves a sample event, so you get a working pit screen without running
FPVTrackside. To point the dev server at a **real** running instance instead:

```
http://localhost:5173/httpfiles/?api=http://localhost:8080&eventDir=events/<event-id>
```

(The running instance's CORS header makes cross-origin fetch work.)

## Project layout

```
src/
  data/
    types.ts         JSON shapes (mirror the C# DB.JSON models)
    config.ts        resolves event dir + API base (prod vs dev)
    api.ts           fetch layer with cache-busting
    eventManager.ts  port of EventManager.js (raw data model + math)
    compute.ts       race summaries, lap records, lap counts, points
    useLiveEvent.ts  polling hook -> one Snapshot per tick
    __tests__/       fixture + domain tests
  lib/               formatting + small helpers
  components/        AppShell, RaceStatusCard, Leaderboard, SidePanels, views
  theme.css          the Race Dashboard theme (navy + pink, Anton / Archivo)
```

## Notes

- `httpfiles/` is build output and is git-ignored; run `npm run build` to produce it.
- One intentional deviation from the original: live mid-race position ordering is
  computed by furthest-sector-then-earliest-time. The original's sort comparator
  is a no-op for distinct sectors; this only affects the transient in-progress
  order (final results still come from `Result.json`). See `eventManager.ts`.
