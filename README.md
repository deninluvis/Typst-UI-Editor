# Typst-UI-Editor

A browser-based document editor for [Typst](https://typst.app). Write Typst on the left, see a live preview on the right, and download the result as a PDF. Everything compiles in the browser; there is no server.

![Screenshot](docs/screenshot.png)

Dark mode follows your system setting, and on phones the editor sits above the preview.

## Features
- Live preview while you type, with a status dot: green = saved, amber = compiling, red = error
- Toolbar: bold, italic, code, headings, lists, inline/block math, link, table, page break, image
- Templates: blank, welcome, letter, report, CV, paper
- Open and save `.typ` files; download PDF
- Images are kept in the browser, so they survive a reload
- Drag the divider (or focus it and use ← →) to resize the panes
- Preview zoom (50–200%) and word count
- Shortcuts: `Ctrl/Cmd + B` bold, `Ctrl/Cmd + I` italic, `Ctrl/Cmd + S` save `.typ`
- Autosave, light and dark mode, phone layout

## Run locally
1. Install [Node.js](https://nodejs.org) 20 or newer.
2. `npm install`
3. `npm run dev`, then open the printed address (usually http://localhost:5173).

Other commands: `npm test` (unit tests), `npm run build` (production build in `dist/`), `npm run lint`.

## Project structure
```
index.html                page shell
src/
  main.jsx                entry point
  App.jsx                 app state: document, images, preview, layout
  styles.css              all styles
  components/
    Toolbar.jsx           top bar: templates, open/save, formatting, status, PDF
    SourceEditor.jsx      text area + keyboard shortcuts
    Preview.jsx           rendered pages, errors, word count, zoom
  lib/
    typst.js              Typst compiler (preview, PDF, image files)
    wrap.js               puts toolbar markup around the selected text
    stats.js              word count
    files.js              download a file / open the file picker
    *.test.js             tests (npm test)
  data/
    tools.js              formatting buttons
    templates.js          loads every file in templates/
    templates/*.typ       document templates (number prefix = menu order)
docs/                     screenshots
```

To add a toolbar button, add one entry to `src/data/tools.js`. To add a template, drop a `.typ` file into `src/data/templates/`.

## Notes
- The Typst compiler is a large download (~38 MB uncompressed), so the first load is slow. Enable gzip/brotli on your host.
- Images are stored in the browser's localStorage (about 5 MB in total). Larger images still work until the page is reloaded.
- Fonts are fetched from `cdn.jsdelivr.net` on first load, so an internet connection is needed.
