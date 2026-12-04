# Typst-UI-Editor

A browser-based document editor for [Typst](https://typst.app). Write Typst on the left, see a live preview on the right, and download the result as a PDF. Everything compiles in the browser; there is no server.

![Screenshot](docs/screenshot.png)

Dark mode follows your system setting, and on phones the editor sits above the preview.

## Features
- Live preview while you type
- Toolbar: bold, italic, headings, lists, inline/block math, code, link, table, page break
- Shortcuts: `Ctrl/Cmd + B`, `Ctrl/Cmd + I`
- Download PDF
- Autosave in the browser (localStorage)
- Light and dark mode, phone layout

## Run locally
1. Install [Node.js](https://nodejs.org) 20 or newer.
2. `npm install`
3. `npm run dev`, then open the printed address (usually http://localhost:5173).

Other commands: `npm test` (unit tests), `npm run build` (production build in `dist/`), `npm run lint`.

## Project structure
```
index.html              page shell
src/
  main.jsx              entry point
  App.jsx               state: source text, preview, PDF download
  styles.css            all styles
  components/
    Toolbar.jsx         formatting buttons + Download PDF
    SourceEditor.jsx    text area + keyboard shortcuts
    Preview.jsx         rendered pages and error message
  lib/
    typst.js            Typst compiler (SVG preview, PDF export)
    wrap.js             inserts toolbar markup around the selection
    wrap.test.js        tests for wrap.js
  data/
    tools.js            toolbar button definitions
    starter.typ         document shown on first visit
docs/screenshot.png
```

To add a toolbar button, add one entry to `src/data/tools.js`.

## Notes
- The Typst compiler is a large download (~38 MB uncompressed), so the first load is slow. Enable gzip/brotli on your host.
- Fonts are fetched from `cdn.jsdelivr.net` on first load, so an internet connection is needed.
