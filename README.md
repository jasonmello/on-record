# My Listening Record
[![Live site](https://img.shields.io/badge/live-my--listening--record.pages.dev-blue)](https://my-listening-record.pages.dev)

Turn your Spotify or Apple Music streaming history into an interactive vinyl record and a dozen other visual charts. 

Everything runs entirely in your browser. There are no servers, and your data is never uploaded or saved. 

![on-record — every day of your Spotify or Apple Music listening, pressed into vinyl](./on-record-demo.gif)

## Features
* **The Record:** Every day of your listening history pressed into a single vinyl groove.
* **The Race & Eras:** Animated bar charts and streamgraphs tracking your top artists over time.
* **Every Day:** A calendar heatmap. Pick any specific date and see exactly what you played.
* **Constellation & Pulse:** Force-directed maps of your listening scenes and ridgeline charts of when you discovered new music.
* **Exportable Posters:** Generate and download custom, high-res posters of your stats in multiple formats (Instagram Story, 4:5 post, or print).

## How to Get Your Data

**Spotify**
1. Go to [spotify.com/account/privacy](https://www.spotify.com/account/privacy/) and request your **Extended streaming history**.
2. Wait for the download link via email (can take up to 30 days).
3. Drag and drop the downloaded `.zip` file directly onto the site.

**Apple Music** *(Beta)*
1. Go to [privacy.apple.com](https://privacy.apple.com/), choose **Request a copy of your data**, and check **Apple Media Services information**.
2. Wait for the email link (usually takes a few days).
3. Download all parts and drop them (or the `.zip` files) onto the site.

**YouTube Music** *(Beta)*
1. Go to [takeout.google.com](https://takeout.google.com/), choose **Deselect all** and tick **YouTube and YouTube Music**.
2. Under **Multiple formats**, set **history** to **JSON**, and under **All YouTube data included** keep only **history**.
3. Drop the `.zip` (or the `watch-history.json` inside it) onto the site. Hours are estimated, since YouTube Music records only what started and when.

**Last.fm** *(Beta)*
1. Save your scrobbles as a `.csv` with [lastfm-to-csv](https://benjaminbenben.com/lastfm-to-csv/).
2. Drop the file onto the site by itself.

*Note: You can drop exports from several services in together to merge your timelines.*

## Project Structure

```text
src/
├── components/    # Visualization widgets, tour deck, and navigation UI
├── data/          # File parsing (JSON/CSV), stream deduping, and stats engines
│   ├── load.ts    # Archive unpacker, format detection, and stream validation
│   ├── apple.ts   # Apple Music reconciliation (track heuristics, split-joins)
│   ├── lastfm.ts  # Last.fm scrobble exports (format check, estimated durations)
│   ├── youtube.ts # YouTube Music history from Google Takeout (music only, estimated durations)
│   └── stats.ts   # Metric aggregation (streaks, listening curves, ranks)
├── viz/           # Canvas renderers, vinyl drawing math, and poster generators
│   ├── record.ts  # Vinyl groove projection and tonearm kinematics
│   ├── poster.ts  # High-res print and social poster layouts
│   └── raceVideo.ts # In-browser 9:16 video encoding pipeline
└── lib/           # Color palettes (colorblind-safe), touch gestures, and state
```

## Local Development

Built with React and Vite.

```bash
npm install
npm run dev       # Start local server
npm test          # Run Vitest tests
npm run build     # Type-check and build to dist/
```

## License & Legal

Two licenses, explained in [LICENSE](LICENSE): the original app by Carson Godwin stays under the [MIT License](LICENSE-MIT), and Jason Mello's additions (YouTube Music, the filters, the Portuguese translation, the tutorial and later changes) are under the [PolyForm Strict License 1.0.0](LICENSE-POLYFORM-STRICT.md), which allows personal, noncommercial use but no redistribution or modified versions. Bundled typefaces (*Bricolage Grotesque*, *Instrument Serif*, *JetBrains Mono*) are licensed under the [SIL Open Font License 1.1](https://openfontlicense.org).

*My Listening Record is an independent project and is not affiliated with, endorsed by, or sponsored by Spotify AB, Apple Inc., Google LLC or Last.fm Ltd.*
