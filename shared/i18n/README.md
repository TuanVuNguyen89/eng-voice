# Interface text

`en.json` and `vi.json` hold every string of the web app and the mobile app, grouped by screen
(`talk.*`, `notebook.*`…). Plurals use i18next suffixes: English needs `_one` and `_other`,
Vietnamese only `_other`.

`npm run check:i18n` (in `frontend/`) fails when code uses a key that one of the files lacks.
