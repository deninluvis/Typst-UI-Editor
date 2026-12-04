# Roadmap: UI for every Typst feature

Anything Typst supports can already be typed into the editor. This roadmap adds **buttons, menus and dialogs** so each feature can be used without memorising the syntax.

Each section fits in one Claude session. Before building a section, Claude asks for approval. A finished section is pushed to `claude/typst-editor` and ticked here.

**How to start a section in a new session:** "Build section N from docs/ROADMAP.md".

Every section follows the same steps: plan → tests first → build → browser check → push → tick the box.

---

## Done already
- [x] Editor with syntax highlighting, live preview, PDF export, autosave
- [x] Basic toolbar: bold, italic, inline code, headings, lists, inline/block math, link, table, page break, image
- [x] Templates, multiple documents, open/save `.typ`, zoom, word count, click-to-jump, install as app / offline

## Sections

- [x] **1. Text & paragraph formatting** — done (format bar, inline errors)
  - Font family, size and colour pickers
  - Underline, strikethrough, overline, highlight, superscript, subscript, small caps, upper/lower case
  - Alignment (left, centre, right, justify) and line break
  - Quotes (`#quote`), footnotes (`#footnote`), term lists (`/ Term: description`)
  - Code blocks with a language picker
  - Spacing helpers (`#v`, `#h`)
  - Errors shown at the right line in the editor (red underline plus the message on hover)

- [x] **2. Page & document setup** — done (Page setup dialog) (a settings panel that writes the `#set` lines at the top)
  - Paper size, orientation, margins, columns, page background colour
  - Header, footer, page numbering style
  - Heading numbering (`1.`, `1.1`, `I.`, …)
  - Paragraph: justify, line spacing, first-line indent, spacing between paragraphs
  - Language and hyphenation
  - Document title, author and keywords (stored in the PDF)

- [x] **3. Math** — done (π math palette)
  - Symbol palette: Greek letters, operators, arrows, relations, sets
  - Insert templates: fraction, root, power and index, sum, integral, limit, matrix, vector, cases, binomial
  - Accents and alignment (`&`, `\`)
  - Equation numbering on or off
  - A small live preview of the equation under the cursor

- [x] **4. Tables, figures & cross-references** — done (table builder, Figure / Reference / Contents pickers)
  - Table builder dialog: rows, columns, header row, merged cells (colspan/rowspan), borders, cell colours, alignment
  - Figures with captions for an image, table or code block
  - Labels (`<name>`) and a reference picker (`@name`) listing every label in the document
  - Table of contents (`#outline`), list of figures and list of tables

- [x] **5. Bibliography & citations** — done (Add sources, Cite and Bibliography pickers)
  - Upload `.bib` (BibTeX) or `.yml` (Hayagriva) files
  - Citation picker that searches your sources and inserts `@key`
  - Bibliography style picker (APA, IEEE, Chicago, MLA, …) and where the list is placed

- [x] **6. Project files, assets & data** — done (Project files dialog; other documents are included instead of a file tree)
  - A file tree per document: several `.typ` files with `#include` and `#import`
  - Asset manager: images and **custom font upload**
  - Data files: CSV, JSON, YAML, TOML and XML, with a "CSV → table" helper
  - Export or import a whole project as a `.zip`

- [x] **7. Drawing, colours & layout** — done (Draw & layout panel)
  - Shapes: rectangle, square, circle, ellipse, line, polygon, curve
  - Colours, gradients, strokes (dashed, thickness) and fill patterns
  - Layout boxes: `box`, `block`, `grid`, `stack`, `columns`, `place` (floating), `pad`, `align`
  - Transforms: rotate, scale, move

- [x] **8. Scripting & packages** — done (Packages dialog, Scripting palette, autocomplete and hover help from a built-in list: typst.ts 0.7 has no language server)
  - Typst Universe package browser: search and insert `#import "@preview/…"`. The packages download online and are cached for offline use.
  - Snippets for `#let` variables and functions, `#set`/`#show` rules, `#for`/`#if`, `counter`, `state` and `context`
  - Autocomplete and hover help for functions in the editor, if typst.ts supports it (check at the start of the section)

- [x] **9. Export & navigation** — done (Export menu, Outline and Pages tabs, stats). HTML is a web page of the SVG pages: typst.ts 0.7 does not return Typst's own HTML output
  - Export pages as PNG or SVG, and HTML (experimental in Typst)
  - Print
  - Page thumbnails sidebar and an outline of headings to jump between
  - Document statistics: pages, words, characters, reading time

## Order
Sections 1–4 are the most useful for everyday documents. Sections 5–6 matter for academic and larger projects; 7–9 are for advanced use. Any section can be built on its own; only section 5 works better after section 6 (both upload files).
