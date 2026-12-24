# Typst-UI-Editor

A browser-based document editor for [Typst](https://typst.app). Write Typst on the left, see a live preview on the right, and download the result as a PDF. Everything compiles in the browser; there is no server.

![Screenshot](docs/screenshot.png)

Dark mode follows your system setting, and on phones the editor sits above the preview.

## Features
- Live preview while you type, with a status dot: green = saved, amber = compiling, red = error
- Syntax highlighting, line numbers, search (`Ctrl/Cmd + F`) and undo in the editor (CodeMirror)
- Several documents in a sidebar; templates and opened files become new documents
- Click anywhere in the preview to jump to that section's heading in the source
- Install as an app (browser menu → *Install app*) and work offline
- Toolbar: bold, italic, code, headings, lists, inline/block math, link, table, page break, image
- Format bar: font, size, colour; underline, strikethrough, overline, highlight; superscript, subscript; small caps, upper/lower case; alignment and justify; line break, quote, footnote, term list; vertical/horizontal space; code blocks with a language
- Page setup dialog: paper, landscape, margins, columns, background, header/footer, page and heading numbering, font, size, language, hyphenation, paragraph spacing and indent, PDF title/author/keywords. It writes a `#set` block at the top of the document and warns about your own `#set` lines that override it
- Math palette (π button): templates (fraction, roots, powers, sum, integral, limit, matrix, vector, cases, binomial, accents, aligned lines) and symbols (Greek, operators, relations, arrows, sets & logic), equation numbering, and a live preview of the equation under the cursor
- Table builder (table button in the format bar): rows, columns, header row, merged cells, borders, header colour, alignment, caption and label
- Figures (image, table, code) with captions; label button (`<label>`), a Reference picker listing every label (`@label`), and Contents: table of contents, list of figures, list of tables
- Bibliography: add `.bib` (BibTeX) or `.yml` (Hayagriva) sources, cite with the Cite picker (`@key`), and insert the reference list in APA, IEEE, Chicago, MLA, Harvard, Vancouver, Nature, ACS or Springer style
- Project files dialog (folder-tree button): upload images, fonts (.ttf/.otf), data (CSV, JSON, YAML, TOML, XML), .bib and .typ files, insert each with one click (a CSV becomes a table), `#include` your other documents, and export or import the whole project as a .zip. Uploaded fonts appear in the Font picker after a reload
- Draw & layout panel (shapes button): rectangle, square, circle, ellipse, lines, polygons, curves; RGB colours, gradients, dashed/dotted/thick strokes, striped fills; box, block, grids, stack, columns, floating placement, padding; rotate, scale, mirror, move, skew
- Export menu: PNG images (one per page, zipped when there are several), SVG, web page (.html with the pages as SVG), and Print (prints the PDF)
- Sidebar tabs: Documents, Outline (click a heading to jump in the editor and the preview) and Pages (thumbnails)
- Status bar: pages, words, characters and reading time
- Packages dialog (box button): search Typst Universe and insert `#import "@preview/…"`. A package downloads the first time it is used and then works offline
- Scripting palette (braces button): variables, functions, set/show rules, templates, if/for/while, counters, state, context, query, measure
- Autocomplete after `#` (Typst functions and your own `#let` names) and hover help with each function's parameters
- Settings (gear button, top right): theme (system, light, dark), editor text size, line wrapping, line numbers; autosave on/off (off: Ctrl/Cmd + S keeps changes, with a warning before leaving) and preview delay; paper, font, size and language for new documents; storage used, export everything, clear all data; keyboard shortcuts; version and links
- Errors are underlined at the right place in the editor, with the line number in the message
- Templates: blank, welcome, letter, report, CV, paper
- Open and save `.typ` files; download PDF (named after the document's title)
- Images are kept in the browser, so they survive a reload
- Drag the divider (or focus it and use ← →) to resize the panes
- Preview zoom (50–200%)
- Shortcuts: `Ctrl/Cmd + B` bold, `Ctrl/Cmd + I` italic, `Ctrl/Cmd + S` save `.typ`
- Autosave, light and dark mode, phone layout

## Install as an app
Open the editor in Chrome, Edge or Safari and choose *Install app* (or *Add to Home Screen* on phones). After the first visit everything, including fonts, is cached, so it works offline.

## Run locally
1. Install [Node.js](https://nodejs.org) 20 or newer.
2. `npm install`
3. `npm run dev`, then open the printed address (usually http://localhost:5173).

Other commands: `npm test` (unit tests), `npm run build` (production build in `dist/`), `npm run lint`.

## Publish on GitHub Pages

`.github/workflows/deploy.yml` builds the app and publishes it on every push to `main`. One-time setup: in the repository's **Settings → Pages**, set **Source** to **GitHub Actions**. The site is then at `https://<user>.github.io/<repo>/`.

## Project structure
```
index.html                page shell
src/
  main.jsx                entry point
  App.jsx                 app state: document, images, preview, layout
  styles.css              all styles
  components/
    FormatBar.jsx         text formatting row (section 1)
    PageSetup.jsx         page & document setup dialog (section 2)
    MathPanel.jsx         math palette (section 3)
    FilesDialog.jsx       project files, other documents, zip export/import (section 6)
    PalettePanel.jsx      tabbed snippet palette: draw & layout (section 7), scripting (section 8)
    SettingsDialog.jsx    settings: appearance, saving, new documents, storage, shortcuts, about
    PackagesDialog.jsx    Typst Universe package browser (section 8)
    TableBuilder.jsx      table builder dialog (section 4)
    Toolbar.jsx           top bar: documents toggle, templates, open/save, formatting, status, PDF
    Sidebar.jsx           document list
    SourceEditor.jsx      CodeMirror editor + keyboard shortcuts
    Preview.jsx           rendered pages, click-to-jump, errors, word count, zoom
  lib/
    typst.js              Typst compiler (preview, PDF, image files, heading positions)
    typstSyntax.js        Typst syntax highlighting rules
    docs.js               document titles, new and removed documents
    store.js              saves documents and project files in IndexedDB (+ migration from localStorage)
    jump.js               maps a preview click to a source line
    pageSetup.js          dialog settings ⇄ the managed #set block
    math.js               where $…$ math is, and how palette items are inserted
    tables.js             table builder settings → Typst table / figure
    project.js            file kinds, insert snippets, font names, document paths, project .zip
    settings.js           settings storage, new-document text, storage usage
    complete.js           autocomplete and hover help
    packages.js           package list: newest versions, search, import line
    pages.js              page boxes, PNG rendering, web page export, heading outline
    bib.js                citation keys in .bib/.yml files, the #bibliography call
    refs.js               finds the <labels> in a document
    diagnostics.js        Typst errors → editor underlines and "Line N: …" messages
    wrap.js               puts toolbar markup around the selected text
    stats.js              word count
    files.js              download a file / open the file picker
    *.test.js             tests (npm test)
  data/
    tools.js              top-bar formatting buttons
    math.js               math symbols and templates
    format.js             format-bar tools, fonts, sizes, colours, code languages
    templates.js          loads every file in templates/
    templates/*.typ       document templates (number prefix = menu order)
public/                   app icon, manifest.webmanifest, sw.js (offline cache)
docs/                     screenshots, plans
```

To add a toolbar button, add one entry to `src/data/tools.js`. To add a template, drop a `.typ` file into `src/data/templates/`.

## Roadmap
Planned features, one section per Claude session: see [docs/ROADMAP.md](docs/ROADMAP.md).

## Notes
- The Typst compiler is a large download (~38 MB uncompressed), so the first load is slow. Enable gzip/brotli on your host.
- Documents and project files are stored in the browser's IndexedDB. The limit is set by the browser and the free disk space, usually far above the old 5 MB; Settings → Storage shows what is free. Data from older versions (localStorage) is moved over the first time the app opens.
- Browser storage belongs to one browser on one device, and clearing site data deletes it. Export everything (.zip) now and then as a backup.
- Fonts are fetched from `cdn.jsdelivr.net` and packages from `packages.typst.org` the first time, so an internet connection is needed then.
