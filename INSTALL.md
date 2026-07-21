# Installing the live-race website

This replaces the web page FPVTrackside shows at **Live Timing / Web** with a
modern, TV-friendly pit-screen. It reads the same race data FPVTrackside already
publishes, so there is **nothing to configure** — you just copy some files.

You do **not** need to build or install any developer tools. If someone gave you
`fpvtrackside-live-website.zip`, start here.

## Install (2 minutes)

1. **Close FPVTrackside** (fully quit it).
2. Find your FPVTrackside folder — the one that contains `FPVTrackside.exe`.
   Inside it there is a folder called **`httpfiles`**.
3. Open `fpvtrackside-live-website.zip` and **copy everything inside it into that
   `httpfiles` folder**, choosing **Replace / Overwrite** if Windows asks.
   - Keep any existing files that aren't being replaced (e.g. `Channels.json`) —
     just merge the new files in.
4. **Start FPVTrackside again.**
5. Open the website the usual way (the **Live Timing** / **Web** link in the
   FPVTrackside menu, or browse to `http://localhost:8080/`).

That's it. The page now shows the new live view and updates every few seconds.

> **Tip — put it on a pits TV:** on any device on the same network, open
> `http://<the timing PC's IP>:8080/` (for example `http://192.168.1.50:8080/`).

## What you'll see

- **Live** — the race on track right now, with live positions, each pilot's
  channel colour, lap count and a countdown clock. Shows what's up next.
- **Lap Splits** — every lap time for the current race as it happens.
- **Standings** — championship points or total laps, by round.
- **Records** — the event's best laps per pilot.

## Customise it for your club

Open **`httpfiles\club.json`** in Notepad. Everything is optional — leave a value
as `""` to keep the default.

```json
{
  "clubName": "Tiny Whoop Staffordshire",
  "tagline": "Potters Cup",
  "logo": "logo.png",
  "colors": {
    "primary":   "#F4165B",
    "secondary": "#0B1E5C",
    "page":       "#F4F6FB"
  }
}
```

- **clubName** — shown big in the header. Leave blank to show the event name instead.
- **tagline** — a short line under the title (e.g. a series name).
- **logo** — a file inside `httpfiles`. Drop your own `logo.png` (or `logo.svg`)
  in there and put its name here. Leave blank for no logo. A transparent PNG
  looks best on the dark header.
- **colors** — `primary` is the accent (the pink), `secondary` is the header
  colour, `page` is the background. Give a hex code; the lighter/darker shades
  are worked out for you.

Save the file and refresh the page (`Ctrl`+`F5`). No reinstall needed — you can
tweak colours and refresh as often as you like.

## Going back to the original site

Before installing, make a copy of your `httpfiles` folder. To revert, delete the
new `assets` folder and `index.html`, then restore your backup.

## Troubleshooting

- **Page is blank or says "No connection":** make sure FPVTrackside is running
  and the web server is started (open it from the FPVTrackside menu once — it
  auto-starts the server).
- **Says "waiting for event data":** open your event in FPVTrackside; the page
  follows whatever event is currently open.
- **Channels show no colour / "Standing by" won't clear:** fully restart
  FPVTrackside once after installing — it regenerates `Channels.json` on launch.
