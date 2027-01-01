import { test } from 'node:test'
import assert from 'node:assert/strict'
import { htmlToTypst } from './paste.js'
import { lineDiff } from './diff.js'
import { moveSection, siblingTarget } from './sections.js'
import { purgeBin, BIN_DAYS } from './bin.js'
import { docLang } from './spell.js'
import { completionsAt } from './complete.js'

// Tiny stand-in for DOM nodes: h('b', {style: ...}, 'text', h(...))
const h = (tag, attrs = {}, ...kids) => ({
  nodeType: 1, tagName: tag.toUpperCase(), getAttribute: (k) => attrs[k] ?? null,
  // like a browser NodeList: indexable and iterable, but no map/filter/some
  childNodes: (({ length, ...rest }) => ({ length, ...rest, [Symbol.iterator]: Array.prototype[Symbol.iterator] }))({ ...kids.map((k) => (typeof k === 'string' ? { nodeType: 3, nodeValue: k } : k)), length: kids.length }),
})
const body = (...kids) => h('body', {}, ...kids)

test('paste: Word-style formatting becomes Typst markup', () => {
  const out = htmlToTypst(body(
    h('h1', {}, 'Report'),
    h('p', {}, 'Some ', h('b', {}, 'bold'), ' and ', h('em', {}, 'italic'), ' text with a ', h('a', { href: 'https://typst.app' }, 'link'), '.'),
    h('ul', {}, h('li', {}, 'one'), h('li', {}, 'two', h('ul', {}, h('li', {}, 'nested')))),
    h('ol', {}, h('li', {}, 'first')),
  ))
  assert.equal(out, '= Report\n\nSome *bold* and _italic_ text with a #link("https://typst.app")[link].\n\n- one\n- two\n  - nested\n\n+ first')
})

test('paste: Google Docs styles (font-weight in spans) and escaping of Typst characters', () => {
  const out = htmlToTypst(body(h('b', { style: 'font-weight:normal;', id: 'docs-internal-guid-1' },
    h('p', {}, h('span', { style: 'font-weight:700' }, 'Price'), ' is $5 #1 *now* @home'),
    h('p', {}, h('span', { style: 'font-style:italic' }, 'Thanks')))))
  assert.equal(out, '*Price* is \\$5 \\#1 \\*now\\* \\@home\n\n_Thanks_')
})

test('paste: tables, line breaks, and Word list paragraphs', () => {
  assert.equal(htmlToTypst(body(h('table', {}, h('tr', {}, h('th', {}, 'A'), h('th', {}, 'B')), h('tr', {}, h('td', {}, '1'), h('td', {}, '2'))))),
    '#table(columns: 2,\n  [A], [B],\n  [1], [2],\n)')
  assert.equal(htmlToTypst(body(h('p', {}, 'line one', h('br'), 'line two'))), 'line one \\\nline two')
  assert.equal(htmlToTypst(body(h('p', { class: 'MsoListParagraphCxSpFirst' }, h('span', { style: 'mso-list:Ignore' }, '·'), 'Item'))), '- Item')
})

test('paste: plain text or code stays a plain paste (null)', () => {
  assert.equal(htmlToTypst(body(h('p', {}, 'just text'))), null)
  assert.equal(htmlToTypst(body(h('pre', {}, h('code', {}, '#set page(a4)')))), null)
})

test('line diff marks added and removed lines', () => {
  assert.deepEqual(lineDiff('a\nb\nc', 'a\nc\nd'), [
    { type: 'same', line: 'a' }, { type: 'del', line: 'b' }, { type: 'same', line: 'c' }, { type: 'add', line: 'd' },
  ])
})

const doc = '#set page()\n= A\na text\n== A1\nx\n= B\nb text\n= C\nc text'
test('moving a section carries its sub-headings', () => {
  // outline: 0 A, 1 A1, 2 B, 3 C
  assert.equal(moveSection(doc, 2, 0), '#set page()\n= B\nb text\n= A\na text\n== A1\nx\n= C\nc text')
  assert.equal(moveSection(doc, 0, 4), '#set page()\n= B\nb text\n= C\nc text\n= A\na text\n== A1\nx')
  assert.equal(moveSection(doc, 0, 1), doc, 'into its own section: no change')
})

test('up/down targets are same-level siblings', () => {
  assert.equal(siblingTarget(doc, 2, -1), 0)
  assert.equal(siblingTarget(doc, 0, 1), 3, 'down past B: insert before C')
  assert.equal(siblingTarget(doc, 3, 1), null, 'last one cannot move down')
  assert.equal(siblingTarget(doc, 1, -1), null, 'first sub-heading cannot leave its parent')
})

test('bin keeps documents for 30 days', () => {
  const now = 100 * 864e5
  assert.equal(BIN_DAYS, 30)
  assert.deepEqual(purgeBin([{ id: 'a', deleted: now - 29 * 864e5 }, { id: 'b', deleted: now - 31 * 864e5 }], now).map((d) => d.id), ['a'])
})

test('spell-check language comes from #set text(lang)', () => {
  assert.equal(docLang('#set text(size: 11pt, lang: "fr")\n= Bonjour'), 'fr')
  assert.equal(docLang('= Hello'), null)
})

test('@ suggests labels and citation keys', () => {
  const text = '= Intro <intro>\n$x$ <eq1>\nSee @in'
  const r = completionsAt(text, text.length, ['knuth84'])
  assert.deepEqual(r.options.map((o) => o.label), ['intro'])
  const all = completionsAt('x <a>\n@', 7, ['k1'])
  assert.deepEqual(all.options.map((o) => o.label), ['a', 'k1'])
  assert.equal(completionsAt('mail me at me@ex', 16, []), null, 'not in e-mail addresses')
})
