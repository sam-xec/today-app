# Today

A personal day dashboard: lectures, shifts, gym and top 3 tasks. React, strict TypeScript, Vite. Installed on an iPhone from GitHub Pages.

## Commands

- `npm run dev`: run locally (no service worker)
- `npm run check`: types, lint, unit tests, build. Must pass before every commit
- `npm run e2e`: Playwright in Chromium and WebKit, on the real build. Also saves `screenshots/`
- `node scripts/make-icons.js`: remake the PNG icons from `public/icon.svg`

## Layout

- `src/domain/`: all logic, as plain functions with tests beside them. No React, no storage
- `src/db/`: IndexedDB. `open.ts` has the migrations, `store.ts` reads and writes
- `src/db/DataProvider.tsx`: loads all data once. Screens read and change it with `useData()`
- `src/screens/`: one folder per tab. `src/components/`: shared pieces
- `src/styles/`: design tokens and base styles
- `sw/sw.js`: service worker. The build fills in its file list (see `vite.config.ts`)
- `e2e/`: browser tests

## Rules

- Free forever: no paid services, backend, API keys, analytics or tracking
- Never commit a real roster, timetable, tasks or backup. Use made-up sample data
- sam-xec.github.io is shared with other apps. Start every cache, database and storage name with `today-`, keep the service worker to `/today-app/`, and never clear anything belonging to another app
- Never edit a shipped migration. Add a new one to the end
- Store dates as `2027-01-04` and times as `17:00`, in Irish time. Use `domain/time.ts`, never `new Date()` arithmetic
- Keep dependencies few, and say why each is needed
- Do not rebuild workout logging. Link to https://sam-xec.github.io/gymlog-app/
- Tap targets at least 44px, WCAG AA contrast, respect reduced motion and safe areas
- One colour for each kind of event, set in `base.css`. They were checked for colour-blind readers, so check again if one changes
- Plain, short, friendly text. No motivational quotes, guilt or emoji icons
- Look at screenshots at 390x844 and 1440x900, light and dark, before calling a screen done
- Ideas outside the current version go in `IDEAS.md`
