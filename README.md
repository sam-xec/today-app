# Today

My day at a glance: when I work, which lectures I have, whether I train, and the 3 things that matter most. It installs on a phone, works offline, and keeps all data on the device.

Live at https://sam-xec.github.io/today-app/

## Run it

You need Node 24.

    npm install
    npm run dev

To check everything before committing:

    npm run check
    npx playwright install chromium webkit   # first time only
    npm run e2e

## Deploy it

Push to `main`. GitHub Actions runs the checks and, if they pass, publishes to GitHub Pages.

## How the code is organised

- `src/domain/` holds the logic as plain functions, with tests. It knows nothing about React or storage.
- `src/db/` saves and loads data with IndexedDB. Each change to the database is a numbered step, so updates keep existing data.
- `sw/sw.js` saves the app's files on the device so it opens offline.
- `src/screens/` has a folder for each tab, and `src/components/` has the pieces they share.
- `src/App.tsx` picks which screen to show from the address.

The idea behind it: screens only display things, and decisions live in `domain/`, where they are easy to test.
