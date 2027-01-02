# Typst-UI-Editor

A browser-based document editor for [Typst](https://typst.app). Write Typst on the left, see a live preview on the right, and download the result as a PDF. Everything compiles in the browser; there is no server.

> **Completely vibe-coded.** Every line of this app was written by an AI coding assistant (Claude Code) from plain-language requests; no code was written by hand.

![Screenshot](docs/screenshot.png)

More screenshots of every feature are in [docs/demo](docs/demo). Choose **New from template → Showcase** in the app to see them all in one document.

Dark mode follows your system setting. On phones, Edit and Preview tabs give each the whole screen.

## Features
- Live preview while you type, with a status dot: green = saved, amber = compiling, red = error
- Syntax highlighting, line numbers, undo and Find and replace (magnifier button or `Ctrl/Cmd + F`) in the editor (CodeMirror)
- Spell check on your text only: the browser's checker skips code, math, raw text, labels and links
- Version history (clock button): a version of each document is kept every 10 minutes while you write (up to 20); each shows what changed since (added lines in green, removed ones struck through); restore any of them, and Ctrl/Cmd + Z undoes a restore
- Paste from Word, Google Docs or web pages: bold, italic, underline, headings, lists, links and tables become Typst markup (Ctrl/Cmd + Shift + V pastes plain text)
- Template gallery: *New from template → Browse with pictures…* shows the first page of every template
- Bin: deleted documents can be restored for 30 days
- Search all documents from the Docs tab; pin documents to keep them at the top
- Outline: drag a heading, or use its up/down arrows, to move the whole section with its sub-headings
- `@` suggestions: typing `@` lists the document's labels and the citation keys of your sources
- Insert picker: today's date, page number, page count, signature line
- Spell check follows the document's language (`#set text(lang: "fr")`, from Page setup)
- Dark pages (moon button by the zoom): the preview pages turn dark while you write; the PDF stays white
- Phone layout: Edit / Preview tabs, formatting buttons on their own row, the rest in the ⋯ More menu, and bigger buttons on touch screens
- A bar offers to reload when a new version of the app has been published
- Backup reminder: after 7 days without a backup, a bar offers the project .zip in one tap (or *Remind me tomorrow*)
- Share as a link (share button): the document's text is compressed into the link itself, no server or account; whoever opens it gets their own copy. Images and other project files are not included
- A short tour on the first visit
- Errors in plain English for the common cases (unclosed brackets, unknown names, missing files or labels); click one to jump to its line
- Notes: write `// a note` anywhere; the Notes tab in the sidebar lists them and jumps to each one. They never appear in the PDF
- Word goal: click the word count in the status bar to set a goal for the document; a bar shows the progress
- Photos from a phone camera or gallery are shrunk to at most 2000 px (JPEG) before they go into the project
- Several documents in a sidebar; templates and opened files become new documents
- Click anywhere in the preview to jump to that section's heading in the source
- Install as an app (browser menu → *Install app*) and work offline
- Toolbar: bold, italic, code, headings, lists, inline/block math, link, table, page break, image
- Format bar: font, size, colour; underline, strikethrough, overline, highlight; superscript, subscript; small caps, upper/lower case; alignment and justify; line break, quote, footnote, term list; vertical/horizontal space; code blocks with a language
- Page setup dialog: paper, landscape, margins, columns, background, header/footer, page and heading numbering, font, size, language, hyphenation, paragraph spacing and indent, PDF title/author/keywords; a ready-made style (Classic, Modern, Minimal); *Justify all text*, *Centre headings* and *Centre title only*. It writes a `#set` block at the top of the document and warns about your own `#set` lines that override it
- Math palette (π button): templates (fraction, roots, powers, sum, integral, limit, matrix, vector, cases, binomial, accents, aligned lines) and symbols (Greek, operators, relations, arrows, sets & logic), equation numbering, and a live preview of the equation under the cursor
- Table builder (table button in the format bar): rows, columns, header row, merged cells, borders, header colour, alignment, caption and label
- Figures (image, table, code) with captions; label button (`<label>`), a Reference picker listing every label (`@label`), and Contents: table of contents, list of figures, list of tables
- Bibliography: add `.bib` (BibTeX) or `.yml` (Hayagriva) sources, cite with the Cite picker (`@key`), and insert the reference list in APA, IEEE, Chicago, MLA, Harvard, Vancouver, Nature, ACS or Springer style
- Project files dialog (folder-tree button): upload images, fonts (.ttf/.otf), data (CSV, JSON, YAML, TOML, XML), .bib and .typ files, insert each with one click (a CSV becomes a table), `#include` your other documents, and export or import the whole project as a .zip. Uploaded fonts appear in the Font picker after a reload
- Draw & layout panel (shapes button): rectangle, square, circle, ellipse, lines, polygons, curves; RGB colours, gradients, dashed/dotted/thick strokes, striped fills; box, block, grids, stack, columns, floating placement, padding; rotate, scale, mirror, move, skew
- Export menu: PNG images (one per page, zipped when there are several), SVG, web page (.html with the pages as SVG), and Print (prints the PDF)
- Sidebar tabs: Documents, Outline (click a heading to jump in the editor and the preview), Notes and Pages (thumbnails)
- Status bar: pages, words, characters and reading time
- Packages dialog (box button): search Typst Universe and insert `#import "@preview/…"`. A package downloads the first time it is used and then works offline
- Scripting palette (braces button): variables, functions, set/show rules, templates, if/for/while, counters, state, context, query, measure
- Autocomplete after `#` (Typst functions and your own `#let` names) and hover help with each function's parameters
- Settings (gear button, top right): theme (system, light, dark), editor text size, line wrapping, line numbers; autosave on/off (off: Ctrl/Cmd + S keeps changes, with a warning before leaving) and preview delay; autocomplete and hover help on/off, spell check on/off; paper, font, size and language for new documents; storage used, free space and whether the browser keeps it permanently, export everything, clear all data; your own key for each formatting button; version and links
- Errors are underlined at the right place in the editor, with the line number in the message
- Templates: blank, welcome, letter, report, CV, paper, invoice (with totals and tax), slides (16:9), showcase (every feature in one document), resume, recipe, school assignment, certificate, event invitation
- Open and save `.typ` files; download PDF (named after the document's title)
- Images are kept in the browser, so they survive a reload
- Drag the divider (or focus it and use ← →) to resize the panes
- Preview zoom (50–200%)
- Shortcuts: `Ctrl/Cmd + B` bold, `Ctrl/Cmd + I` italic (change them in Settings), `Ctrl/Cmd + S` save `.typ`
- Autosave, light and dark mode, phone layout

## Install as an app
Open the editor in Chrome, Edge or Safari and choose *Install app* (or *Add to Home Screen* on phones). After the first visit everything, including fonts, is cached, so it works offline.

## Run locally
1. Install [Node.js](https://nodejs.org) 20 or newer.
2. `npm install`
3. `npm run dev`, then open the printed address (usually http://localhost:5173).

Other commands: `npm test` (unit tests), `npm run build` (production build in `dist/`), `npm run lint`.

Browser tests: `npm run build`, then `npm run e2e` (all of them, about 15 minutes) or `npm run e2e -- t7 t22` (some). They drive the real app in Chromium; run `npx playwright install chromium` once first. Without access to the font CDN, set `E2E_FONTS` to a folder with the Typst font files. CI runs them on every pull request.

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
    SettingsDialog.jsx    settings: appearance, saving, writing help, new documents, storage, shortcuts, about
    HistoryDialog.jsx     earlier versions of a document, with Restore
    PackagesDialog.jsx    Typst Universe package browser (section 8)
    TableBuilder.jsx      table builder dialog (section 4)
    Tour.jsx              four hints on the first visit
    Toolbar.jsx           top bar: documents toggle, templates, open/save, find, history, formatting, status, PDF; More menu on phones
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
    shortcuts.js          your own keys for the formatting buttons
    spell.js              which parts of the source are code, so spell check skips them
    history.js            keeps earlier versions of a document
    update.js             notices a newly published version of the app
    complete.js           autocomplete and hover help
    packages.js           package list: newest versions, search, import line
    pages.js              page boxes, PNG rendering, web page export, heading outline
    bib.js                citation keys in .bib/.yml files, the #bibliography call
    refs.js               finds the <labels> in a document
    diagnostics.js        Typst errors → editor underlines, plain-English messages
    wrap.js               puts toolbar markup around the selected text (alignment and justify take whole lines)
    backup.js             when to show the backup reminder
    share.js              document text ⇄ share-link code
    image.js              shrinks large photos
    notes.js              lists the // notes in a document
    stats.js              word count
    files.js              download a file / open the file picker
    *.test.js             tests (npm test)
  data/
    tools.js              top-bar formatting buttons
    math.js               math symbols and templates
    format.js             format-bar tools, fonts, sizes, colours, code languages
    templates.js          loads every file in templates/
    templates/*.typ       document templates (number prefix = menu order)
e2e/                      browser tests (npm run e2e), fixtures, runner
public/                   app icon, manifest.webmanifest, sw.js (offline cache)
docs/                     screenshots, plans
```

To add a toolbar button, add one entry to `src/data/tools.js`. To add a template, drop a `.typ` file into `src/data/templates/`.

## Roadmap
Planned features, one section per Claude session: see [docs/ROADMAP.md](docs/ROADMAP.md).

## Notes
- The Typst compiler is a separate `.wasm` file (28 MB; GitHub Pages sends it gzip-compressed, 10.9 MB). The editor appears straight away and the preview starts once it has downloaded; after that it comes from the offline cache.
- Documents and project files are stored in the browser's IndexedDB. The limit is set by the browser and the free disk space, usually far above the old 5 MB; Settings → Storage shows what is free. Data from older versions (localStorage) is moved over the first time the app opens.
- Browser storage belongs to one browser on one device, and clearing site data deletes it. The app asks the browser to keep it permanently (Settings shows the answer). Export everything (.zip) now and then as a backup.
- Project files are stored as bytes; files saved by older versions as text are converted on the next start.
- Fonts are fetched from `cdn.jsdelivr.net` and packages from `packages.typst.org` the first time, so an internet connection is needed then.
