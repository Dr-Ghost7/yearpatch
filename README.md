# YearPatch — Hand-Crafted Year in Pixels

A tactile, phone-first bullet journal web app where every day of the year is a layered block you scribble in by hand. Built to feel like paper, marker ink, washi tape, and quiet stickers — not a clinical dashboard.

> **Private by default:** No account, no cloud, no tracking. All entries, custom palettes, and decorations live locally in your browser's **IndexedDB**, with one-click JSON backup & restore.

---

## Features Implemented (Versions 1 & 2)

- **Hand-Crafted Mobile Notebook UI**
  - Cream dot-grid paper surface, stitched notebook spine, handwriting typography (`Caveat`), and 3D page-flip transitions between real journal pages.
  - **Real Pages:** Cover, Year Grid (`12 × 31`), Monthly Spreads, Weather Log, Media & Outings Shelf, One-Line Highlights, Energy Battery, Focus/Study, plus up to **3 Custom Pages**.
- **Scribble Marker Coloring**
  - Select any of your 5–6 custom mood markers and **drag across multiple days** (mouse or touch) to color them in one fluid stroke with an animated SVG scribble fill.
- **Layered Day Blocks**
  - Main scribble fill = **Mood color**
  - Top-right corner = **Weather icon** (Sunny, Cloudy, Rain, Storm, Cold, Humid)
  - Bottom-left corner = **Media / Outing icon** (Movie, Series, Anime, Podcast, Book, Game, Event, Trip, Other)
  - Bottom-right dot = **Energy / Focus marker**
  - Tap any block to open the **under-30-second Day Sheet**.
- **Color-Blind Accessibility Patterns (Empathy Lens)**
  - Toggle **Patterns** in the header or settings to overlay distinct SVG ink patterns (dots, waves, diagonal ink, grid, crosshatch) over mood colors so every day remains readable regardless of color vision.
- **Washi Tape & Quiet Unlockable Stickers**
  - Unlock stickers organically (e.g., *First Ink*, *Gentle Week*, *Full Moon Spread*, *Rainy Tea*, *Story Keeper*, *Full Palette*) with zero punishment for missed days.
  - Stick and drag washi tapes and stickers onto your Cover, Monthly Spreads, and Highlights page.
- **Gentle, Non-Medical Insights**
  - Monthly summaries show your top mood, top media type, longest gentle streak, and light weekday patterns (e.g., *"Mondays are mostly Rainy Blue"*).
  - Intentionally excludes food, weight, and calorie trackers.
- **PWA & Offline Support**
  - Includes a web app manifest (`/manifest.webmanifest`) and offline service worker (`/sw.js`) so it installs cleanly on mobile.

---

## Tech Stack

- **Framework:** Next.js (App Router) + React 19
- **Language:** TypeScript (`strict: true`)
- **State:** Zustand
- **Persistence:** Native IndexedDB (`yearpatch-journal`) + schema-validated JSON Export/Import
- **Styling & Graphics:** Tailwind CSS v4, custom deterministic SVG scribble paths & pattern overlays, Lucide icons
- **Testing:** Vitest + `fake-indexeddb`

---

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser (or toggle mobile device toolbar at ~390–430px width for the full phone-journal feel).

### Run Tests & Checks

```bash
npm test
npm run lint
npm run build
```

---

## Date & Timezone Safety

All journal entries are keyed strictly by `YYYY-MM-DD` strings (`DateKey`) with pure calendar math (`src/lib/dateGrid.ts`) for leap years, month lengths, and week alignment across month boundaries — avoiding JavaScript `Date` UTC/local timezone drift bugs.

---

## What I'd Add Next (Version 3 Roadmap)

- **Alternate Craft Views** (same underlying data, new tactile representations):
  - **Knitted Scarf:** one row per week growing down the screen as the year progresses.
  - **Granny-Square Quilt:** stitched patchwork tiles grouped by month.
  - **Night Sky:** each day as a star where brighter days shine larger.
  - **Botanical Garden / Stained Glass:** flowers or leaded glass panes blooming with mood & weather.
- **Year Wrapped & Printable Poster Export (PNG):** One-tap shareable Year Wrapped summary card + high-res printable poster rendered via Canvas/SVG export.
- **Time Capsule Notes:** Lock a day's highlight note so it stays sealed until the same date one year later.
- **Demo GIF:** Record a short walkthrough GIF of drag-scribbling a week and switching craft views once Version 3 lands.
