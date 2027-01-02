# Today

My day at a glance: when I work, which lectures I have, whether I train, and the 3 things that matter most. It installs on a phone, works offline, and keeps all data on the device.

Live at https://sam-xec.github.io/today-app/

## Put it on an iPhone

1. Open the link in Safari.
2. Tap Share, then Add to Home Screen.
3. Open Today from the Home Screen once while online. After that it works in flight mode.

Install it before adding anything: the installed app keeps its own data, separate from Safari.

## Run it on a computer

You need Node 24.

    npm install
    npm run dev

To check everything before committing:

    npm run check                            # types, lint, unit tests, build
    npx playwright install chromium webkit   # first time only
    npm run e2e                              # the main flows in real browsers

`npm run e2e` also saves pictures of every screen in `screenshots/`.

## Deploy it

Push to `main`. GitHub Actions runs the checks and, if they pass, publishes to GitHub Pages. Phones show "A new version is ready" the next time the app is opened online. In a new copy of the repository, first set Settings, Pages, Source to "GitHub Actions".

## How the code is organised

| Folder | What is in it |
|---|---|
| `src/domain/` | All the decisions, as plain functions with tests beside them. No React and no storage. |
| `src/db/` | Saving and loading with IndexedDB, the browser's built-in database. |
| `src/screens/` | One folder for each tab, plus first use. |
| `src/components/` | Pieces that screens share, such as the pop-up sheet. |
| `src/styles/` | Colours, type and layout. |
| `sw/sw.js` | The service worker, which saves the app's files so it opens offline. |
| `e2e/` | Tests that use the app in a real browser. |

### How a change travels

1. You tap something on a screen, such as a tick.
2. The screen asks a function in `domain/` what the new data should be.
3. `DataProvider` shows the new data at once, then saves it. If saving fails, it loads the saved data again and says so.

### Ideas worth knowing

- **Times:** dates are stored as `2027-01-04` and times as `17:00`, always meaning Irish time. `domain/time.ts` turns them into exact moments when a real length is needed, so a night shift over a clock change has the right hours.
- **The day bar** runs from 06:00 to 02:00, so a late shift fits. `domain/dayTrack.ts` turns each event into a place along it. It is only a picture: the same facts are always there in words.
- **Lectures** are stored once as a weekly rule. Each day's list is worked out when needed.
- **Database updates:** each change to the database is a numbered step in `db/open.ts`. A phone runs only the steps it has not had, so nothing is lost.
- **Shared address:** other apps live on the same domain. Every cache, database and setting here starts with `today-`, and nothing else is ever touched.

### Packages used in the app

- `react` and `react-dom` draw the screens.
- `idb` lets IndexedDB work with `await`.
- `@dnd-kit/core` and `@dnd-kit/sortable` handle dragging with touch and keyboard.
- `@fontsource-variable/figtree` and `@fontsource-variable/bricolage-grotesque` are the fonts, stored in the app so they work offline.
