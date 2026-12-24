# Section 1: Text & Paragraph Formatting Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** A second toolbar row ("format bar") for Typst text and paragraph features, plus compile errors shown at the right line in the editor.

**Architecture:** Format actions are wrap tools (`{before, after, placeholder}`), the same as the existing toolbar, so `applyTool` and `wrap()` are reused. Tools that take a value (font, size, colour, language) are built by pure functions in `src/data/format.js`. Errors: when a render fails, `queryDiagnostics(source)` compiles with `diagnostics: 'full'`, which returns `{range: "line:col-line:col" (0-based), message}`. `src/lib/diagnostics.js` turns that into CodeMirror ranges, and `@codemirror/lint` underlines them.

**Spec:** `docs/ROADMAP.md` section 1.

## Global Constraints
- Push only to `claude/typst-editor`.
- New dependency allowed: `@codemirror/lint` (CodeMirror family) only.
- Fonts offered are the ones Typst loads in the browser: `Libertinus Serif` (default), `New Computer Modern`, `DejaVu Sans Mono`. Custom fonts belong to Section 6.
- Colours use Typst's named colours: `black, gray, red, maroon, orange, yellow, olive, green, teal, aqua, blue, navy, purple, fuchsia`.
- Every control has an `aria-label` and a `title`.

## Review Focus
1. Every format tool must produce Typst that compiles → browser check applies each tool to a word and expects status "Saved".
2. An error on a line with multi-byte characters (é, emoji) must still underline the right characters → `diagnostics.test.js: non-ASCII line`.
3. Error ranges past the end of the document (stale diagnostics after an edit) must not crash CodeMirror → `diagnostics.test.js: clamps out-of-range`.
4. Fixing the error must remove the underline → browser check.
5. Format bar on phones: it scrolls sideways and doesn't overflow the page → screenshot check.

---

### Task 1: Format tool builders
**Files:** Create `src/data/format.js`, `src/data/format.test.js`.
**Produces:**
- `FORMAT_TOOLS` — wrap tools with `{ group, title, icon, before, after, placeholder }`:
  - underline `#underline[`…`]`, strike `#strike[`, overline `#overline[`, highlight `#highlight[`
  - superscript `#super[`, subscript `#sub[`, smallcaps `#smallcaps[`, upper `#upper[`, lower `#lower[`
  - align left/center/right `#align(left|center|right)[`, justify `#par(justify: true)[`
  - line break: before `' \\\n'`, nothing after, empty placeholder
  - quote `#quote(block: true, attribution: [Author])[`, footnote `#footnote[`
  - term list `'\n/ Term: '` with placeholder `'description'`
  - vertical space `'\n#v(1em)\n'`, horizontal space `'#h(1em)'` (no placeholder)
- `FONTS`, `SIZES = [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 32, 36]`, `COLORS`, `CODE_LANGS = ['python', 'javascript', 'typescript', 'rust', 'c', 'cpp', 'java', 'go', 'bash', 'json', 'html', 'css', 'sql', 'typst']`
- `textTool({ font?, size?, fill? })` → `{ before: '#text(font: "X")[' | '#text(size: 14pt)[' | '#text(fill: red)[', after: ']', placeholder: 'text' }`
- `codeBlockTool(lang)` → `{ before: '\n```' + lang + '\n', after: '\n```\n', placeholder: 'code' }`

- [ ] Write tests: exact `before` strings for `textTool({size: 14})`, `textTool({fill: 'red'})`, `textTool({font: 'New Computer Modern'})`, and `codeBlockTool('python')`. Every `FORMAT_TOOLS` entry has a title, an icon and string before/after. Run → FAIL.
- [ ] Implement, then run → PASS. Commit `feat(format): format tool builders`.

### Task 2: Diagnostics mapping
**Files:** Create `src/lib/diagnostics.js`, `src/lib/diagnostics.test.js`; modify `src/lib/typst.js`.
**Produces:**
- `toEditorDiagnostics(diags, text)` → `[{ from, to, severity, message }]`. Character offsets come from the 0-based `line:col` range and are clamped to `[0, text.length]`. When `from === to`, `to = from + 1` if possible.
- `describe(diag)` → `"Line 3: unknown variable: foo"` (1-based line).
- `queryDiagnostics(source)` in `typst.js` → the diagnostics array (queued; compiles `/diag.typ` with `{ diagnostics: 'full' }`).

- [ ] Tests:
  - `"2:6-2:9"` on `'Hello\n= Title\nsome #foo text'` → from 20, to 23
  - non-ASCII line: `'é\nab #x'` with `"1:3-1:5"` → from 5, to 7
  - `clamps out-of-range`: `"9:0-9:4"` on `'ab'` → from 2, to 2
  - `describe` gives `"Line 3: unknown variable: foo"`

  Run → FAIL.
- [ ] Implement, then run → PASS. Commit `feat(format): diagnostics mapping`.

### Task 3: Format bar + inline errors
**Files:** Create `src/components/FormatBar.jsx`; modify `src/App.jsx`, `src/components/SourceEditor.jsx` (add `diagnostics` prop and the `lintGutter`), `src/styles.css`, `README.md`, `docs/ROADMAP.md`.
- FormatBar row under the top bar: font, size, colour and code-language selects that apply on change and then reset; then the `FORMAT_TOOLS` buttons, grouped with dividers.
- App: on render error, call `queryDiagnostics`, then store `diagnostics`. The error box shows `describe()` lines instead of the raw dump. Clear on success.
- SourceEditor: on `diagnostics` change, `view.dispatch(setDiagnostics(view.state, toEditorDiagnostics(diagnostics, doc)))`.
- [ ] Browser check:
  - every FORMAT_TOOL, plus each select, applied to the word `word` compiles
  - an error underlines `foo` and the error box says `Line 1: unknown variable: foo`
  - fixing the error removes the underline
  - the regression suites still pass
- [ ] Screenshots (desktop, phone). Tick Section 1 in the ROADMAP, update the README, commit, push.
