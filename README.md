# YearPatch

A phone-first, local-first Year in Pixels journal built with Next.js and TypeScript.

**Live demo:** [yearpatch-chi.vercel.app](https://yearpatch-chi.vercel.app/)

## What's Inside

- **Year & Month Mood Grid:** Hand-paint each day's square directly with custom mood colors and optional color-blind pattern overlays.
- **Notebook Cover:** Open/close hardcover with light and evening dark themes, freehand doodles, and draggable/rotatable/resizable stickers and washi tape.
- **Daily Pages:** Track mood, weather, energy (5-bar battery), focus/study, daily notes, and media/outings with cover lookup and search.
- **Custom Categories:** Create up to 3 custom trackers (up to 6 color and pattern options each).
- **Sticker & Tape Unlocks:** Earn 26 illustrated stickers and 10 washi tapes through daily journaling streaks and milestones.
- **Today-Only Lock:** Only today's entry can be edited using the device clock; past and future days remain read-only.
- **Private & Local:** Stored in browser IndexedDB with no accounts, plus JSON export/import for backups and offline PWA support.

## Stack

- Next.js 16 (App Router) & React 19
- TypeScript
- Tailwind CSS v4
- Zustand
- IndexedDB & Vitest

## Running Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Checks

```bash
npm test
npm run lint
npm run build
```
