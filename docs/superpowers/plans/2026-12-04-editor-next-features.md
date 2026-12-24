# Editor Next Features Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add syntax highlighting, multiple documents, click-preview-to-jump-to-source, and install-as-app/offline to the Typst editor.

**Architecture:** React + Vite app (see README "Project structure"). Pure logic goes in `src/lib/*.js` with `node --test` tests; UI in `src/components/`; `App.jsx` owns state. The plain `<textarea>` is replaced by CodeMirror 6. Documents move from one localStorage key to a list. Jump-to-source asks Typst for heading positions (`queryHeadings`) and maps the click to the nearest heading above it.

**Tech Stack:** React 19, Vite 8, `@myriaddreamin/typst-all-in-one.ts` 0.7.0, CodeMirror 6 (`codemirror`, `@codemirror/language`, `@codemirror/state`, `@codemirror/view`), lucide-react, Playwright (verification only, not a dependency).

**Spec:** No separate spec file. The binding request is the user's "Plan, then build all 4" for the suggestions: (1) syntax highlighting with CodeMirror, (2) several documents in a sidebar, (3) click in the preview to jump to the source, (4) install as an app (PWA) that works offline.

## Global Constraints
- Push only to branch `claude/typst-editor`; never to `main`.
- No new runtime dependencies besides the CodeMirror packages listed above.
- Keep the existing folder structure: pure logic + tests in `src/lib/`, UI in `src/components/`, data in `src/data/`.
- `npm test`, `npm run lint`, `npm run build` must all be clean at the end of every task.
- Never lose user text: the old single-document key `localStorage.doc` must be migrated, not dropped.
- Keyboard access and `aria-label`s on every new control.

## Review Focus
1. A returning user's document saved under the old `doc` key must appear after the upgrade → `docs.test.js: migrates old single doc`.
2. Deleting the current or the last remaining document must leave a usable document → `docs.test.js: deleting last doc leaves a blank one`.
3. After switching documents, Ctrl+Z must not bring back the other document's text → browser check in Task 2.
4. `=` lines inside ```` ``` ```` raw blocks must not count as headings when jumping → `jump.test.js: ignores headings in raw blocks`.
5. Clicking the preview while the source has an error must not crash or jump → browser check in Task 3.

---

### Task 1: Syntax highlighting with CodeMirror

**Files:**
- Create: `src/lib/typstSyntax.js`, `src/lib/typstSyntax.test.js`
- Modify: `src/components/SourceEditor.jsx` (rewrite), `src/App.jsx` (`applyTool`, editor props), `src/styles.css` (editor + syntax colours), `package.json`

**Interfaces:**
- Produces: `typstSyntax` — a StreamLanguage spec `{ startState(): {math, raw, comment}, token(stream, state): string|null }` in `src/lib/typstSyntax.js`.
- Produces: `<SourceEditor viewRef docId value onChange onTool onSave />`. `viewRef.current` is the `EditorView`. A new `docId` resets the editor (fresh undo history).
- Token names (must match `@codemirror/language` tags): `heading`, `strong`, `emphasis`, `monospace`, `keyword` (`#func`, list markers, `$`), `variableName` (math content), `string`, `comment`, `link` (`<label>`, `@ref`).

- [ ] **Step 1: Write failing tests** in `src/lib/typstSyntax.test.js`. A helper `tokens(line)` runs `typstSyntax.token` over `new StringStream(line, 2, 2)` and returns `[text, token]` pairs with null tokens dropped.
  - `= Title` → `[['= Title', 'heading']]`
  - `a *b* _c_` → includes `['*b*','strong']` and `['_c_','emphasis']`
  - `` `x` `` → `[['`x`','monospace']]`
  - `#set text(size: 11pt)` → first pair `['#set','keyword']`
  - `// hi` → `[['// hi','comment']]`
  - `$x^2$` → contains `['$','keyword']` and a `'variableName'` token
- [ ] **Step 2:** `npm test` → FAIL (module not found).
- [ ] **Step 3:** `npm install codemirror @codemirror/language @codemirror/state @codemirror/view`, then implement `typstSyntax`. The state carries open math, raw-block (```` ``` ````) and `/* */` comments across lines.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Rewrite `SourceEditor` with `basicSetup`, `EditorView.lineWrapping`, and `StreamLanguage.define(typstSyntax)`. Add a `HighlightStyle` whose colours are CSS variables `--syn-*` (light and dark values in `styles.css`). Add a `Prec.highest` keymap for `Mod-b`, `Mod-i` and `Mod-s`, and keep the latest callbacks in a ref. `App.applyTool` reads `view.state.selection.main` and runs `wrap()`. It dispatches only the changed range plus the new selection, so undo works.
- [ ] **Step 6:** Verify with `npm test && npm run lint && npm run build` (all clean). Then run the browser check `full.cjs`, updated to type into `.cm-content`: Bold wraps the selection, and Ctrl+Z restores the original.
- [ ] **Step 7:** Commit `feat: syntax highlighting with CodeMirror`.

### Task 2: Multiple documents

**Files:**
- Create: `src/lib/docs.js`, `src/lib/docs.test.js`, `src/components/Sidebar.jsx`
- Modify: `src/App.jsx`, `src/components/Toolbar.jsx` (sidebar toggle), `src/styles.css`

**Interfaces:**
- Consumes: `SourceEditor` `docId` prop (Task 1).
- Produces, in `src/lib/docs.js`:
  - `docTitle(text: string): string` returns the first heading's text, else the first non-code line (max 40 chars), else `'Untitled'`.
  - `newDoc(text = ''): {id: string, text: string, updated: number}`
  - `loadDocs(storage, fallbackText): {docs, currentId}`. It reads `docs`/`currentId`. If those are missing it migrates `storage.getItem('doc')`, and if that is missing too it uses one doc with `fallbackText`.
  - `saveDocs(storage, docs, currentId): void`
  - `removeDoc(docs, id): docs`. Never returns an empty list; it adds a blank doc if needed.
- Doc shape: `{ id, text, updated }` (ms timestamp).

- [ ] **Step 1: Write failing tests** in `src/lib/docs.test.js`, using a fake storage `{getItem, setItem}` backed by a `Map`:
  - `docTitle('#set x\n= Hello world\n')` → `'Hello world'`; `docTitle('')` → `'Untitled'`; `docTitle('just text')` → `'just text'`
  - `migrates old single doc`: storage `{doc: '= Old'}` → one doc with text `'= Old'`, and `currentId` equals its id
  - empty storage → one doc with the fallback text
  - `saveDocs` then `loadDocs` round-trips docs and currentId
  - `deleting last doc leaves a blank one`: `removeDoc([d], d.id)` → length 1, text `''`, new id
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implement `docs.js`. Ids are `Date.now().toString(36) + Math.random().toString(36).slice(2, 6)`, because `crypto.randomUUID` fails on plain-http LAN addresses.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** UI changes:
  - `Sidebar.jsx` lists documents newest first. The current one is highlighted. It has a "New document" button (Plus icon) and a delete button (Trash2 icon) on each document, which asks `confirm` first.
  - The toolbar gets a toggle (`PanelLeft` icon). The sidebar starts open when the screen is at least 761px wide; on phones it covers the panes.
  - Templates and Open file now create a new document instead of replacing the current one, so `replaceDocument` and its `confirm` go away.
  - Every edit updates `text` and `updated`.
- [ ] **Step 6:** Verify with `npm test && npm run lint && npm run build`. Then a browser check:
  - an old `doc` key is migrated
  - New → type → switch back → both texts are kept
  - after switching, Ctrl+Z does not bring in the other document's text
  - delete works
  - every template still compiles
- [ ] **Step 7:** Commit `feat: multiple documents with sidebar`.

### Task 3: Click preview to jump to source

**Files:**
- Create: `src/lib/jump.js`, `src/lib/jump.test.js`
- Modify: `src/lib/typst.js`, `src/components/Preview.jsx`, `src/App.jsx`

**Interfaces:**
- Consumes: `viewRef` (Task 1).
- Produces:
  - `queryHeadings(source: string): Promise<{page: number, y: number}[]>` in `typst.js`, going through the existing queue. It appends `QUERY_SNIPPET` and compiles `/query.typ` with `compiler.runWithWorld(... w.compile(); w.query({selector: '<__headings>', field: 'value'}))`, returning element `[0]`. (Verified in a spike: returns `[[{page, y}]]`; the outline title is excluded by `heading.where(outlined: true)`.)
  - `QUERY_SNIPPET = '\n#context [#metadata(query(heading.where(outlined: true)).map(h => { let p = h.location().position(); (page: p.page, y: p.y.pt()) })) <__headings>]'`
  - `headingIndexAt(headings, pageOffsets: number[], clickY: number): number` returns the index of the last heading whose absolute y (`pageOffsets[page-1] + y`) is ≤ `clickY + 4`, or `-1`.
  - `headingLine(source: string, index: number): number` returns the 1-based line of the `index`-th line matching `/^\s*=+\s/`, skipping lines inside ```` ``` ```` blocks. Returns 1 if `index < 0` or the heading isn't found.
- Page offsets come from the preview SVG: `g.typst-page` `transform="translate(0, Y)"` (pages are stacked with no gap; verified).

- [ ] **Step 1: Write failing tests** in `src/lib/jump.test.js`:
  - `headingIndexAt([{page:1,y:100},{page:2,y:50}], [0,842], 500)` → `0`; with clickY `900` → `1`; with clickY `10` → `-1`
  - `headingLine('a\n= One\nb\n== Two', 1)` → `4`
  - `ignores headings in raw blocks`: `headingLine('```\n= no\n```\n= Yes', 0)` → `4`
  - `headingLine('x', -1)` → `1`
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implement `jump.js` and `queryHeadings`.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** `Preview` passes `onPageClick(clickY, pageOffsets)`. `clickY` is in SVG units, from `new DOMPoint(clientX, clientY).matrixTransform(svg.getScreenCTM().inverse()).y`. `App.jumpToSource` calls `queryHeadings`, then `headingLine`, then places the CodeMirror cursor at that line's start with `scrollIntoView: true` and focuses the editor. A query error is ignored (no jump). Pages get `cursor: pointer` and the title text "Click to jump to this section in the source".
- [ ] **Step 6:** Verify with `npm test && npm run lint && npm run build`. Then a browser check: load the report template and click on the "Results" heading in the preview; the editor's cursor line should contain `= Results`. Then break the source and click: no crash.
- [ ] **Step 7:** Commit `feat: click preview to jump to source heading`.

### Task 4: Install as app + offline

**Files:**
- Create: `public/manifest.webmanifest`, `public/sw.js`, `public/icon.svg`, `public/icon-192.png`, `public/icon-512.png`
- Modify: `index.html` (manifest, theme-color, icon links), `src/main.jsx` (register SW in production only), `README.md`

**Interfaces:** none consumed or produced in JS.

- [ ] **Step 1:** Write the manifest: name `Typst Editor`, short_name `Typst`, `start_url: "."`, `display: "standalone"`, `theme_color: "#4f46e5"`, `background_color: "#ffffff"`, and icons 192/512 PNG plus the SVG. Render the PNGs from `icon.svg` with Playwright.
- [ ] **Step 2:** Write `sw.js` (cache name `typst-editor-v1`):
  - `install` calls skipWaiting; `activate` calls clients.claim
  - GET only
  - page loads (navigations) are network-first, falling back to the cached page
  - same-origin assets and `cdn.jsdelivr.net` fonts are cache-first and stored on first fetch
- [ ] **Step 3:** In `main.jsx`, add `if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js')`.
- [ ] **Step 4:** Verify with `npm run build`. Then a browser check against `vite preview`:
  - the manifest is linked, and the SW is controlling the page after one reload
  - `context.setOffline(true)` followed by a reload still renders the preview and downloads a PDF
- [ ] **Step 5:** Update the README features list, and add "Install: use the browser's Install app button; works offline after the first visit".
- [ ] **Step 6:** Commit `feat: installable PWA with offline support`.

### Final
- Re-run the full browser suite, retake the `docs/` screenshots, update the README structure, push to `claude/typst-editor`, then do a final whole-branch review.
