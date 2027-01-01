import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULTS, applySetup, buildSetup, conflicts, minimalChange, readSetup } from './pageSetup.js'

const s = (o) => ({ ...DEFAULTS, ...o })

test('defaults produce no block', () => assert.equal(buildSetup(DEFAULTS), ''))

test('page line with only changed values', () => {
  assert.match(buildSetup(s({ paper: 'a5', flipped: true, margin: 1.5, columns: 2 })), /^#set page\(paper: "a5", flipped: true, margin: 1.5cm, columns: 2\)$/m)
})

test('numbering and header', () => {
  const out = buildSetup(s({ header: 'My "Report"', numbering: '1 / 1' }))
  assert.match(out, /#set page\(header: "My \\"Report\\"", numbering: "1 \/ 1"\)/)
})

test('footer with numbering puts both in the footer', () => {
  assert.match(buildSetup(s({ footer: 'Draft', numbering: '1' })), /footer: context \{ "Draft"; h\(1fr\); counter\(page\)\.display\("1", both: false\) \}/)
})

test('text, par, heading and document lines', () => {
  const out = buildSetup(s({ font: 'New Computer Modern', size: 12, lang: 'de', hyphenate: true, justify: true, leading: 0.8, indent: 1, spacing: 1.5, headingNumbering: '1.1', title: 'T', author: 'A', keywords: 'x, y' }))
  assert.match(out, /^#set text\(font: "New Computer Modern", size: 12pt, lang: "de", hyphenate: true\)$/m)
  assert.match(out, /^#set par\(justify: true, leading: 0\.8em, first-line-indent: 1em, spacing: 1\.5em\)$/m)
  assert.match(out, /^#set heading\(numbering: "1\.1"\)$/m)
  assert.match(out, /^#set document\(title: "T", author: "A", keywords: \("x", "y"\)\)$/m)
})

test('apply inserts at the top, read gets settings back', () => {
  const doc = applySetup('= Hi\n', s({ paper: 'a5' }))
  assert.ok(doc.startsWith('// page-setup'))
  assert.ok(doc.endsWith('= Hi\n'))
  assert.deepEqual(readSetup(doc), s({ paper: 'a5' }))
})

test('apply replaces an existing block', () => {
  const once = applySetup('= Hi\n', s({ paper: 'a5' }))
  const twice = applySetup(once, s({ paper: 'a3' }))
  assert.equal(twice.match(/page-setup/g).length, 2) // start and end markers once
  assert.equal(readSetup(twice).paper, 'a3')
})

test('back to defaults removes the block', () => {
  assert.equal(applySetup(applySetup('= Hi\n', s({ paper: 'a5' })), DEFAULTS), '= Hi\n')
})

test('no block reads as defaults', () => assert.deepEqual(readSetup('= Hi'), DEFAULTS))

test('conflicts lists #set rules outside the block', () => {
  const doc = applySetup('#set page(paper: "a4")\n= Hi\n#set text(size: 9pt)\n', s({ paper: 'a5' }))
  assert.deepEqual(conflicts(doc).map((c) => c.rule), ['page', 'text'])
  assert.ok(conflicts(doc)[0].line > 3)
})

test('minimal change keeps common prefix and suffix', () => {
  assert.deepEqual(minimalChange('abcXYZdef', 'abcQdef'), { from: 3, to: 6, insert: 'Q' })
  assert.deepEqual(minimalChange('same', 'same'), { from: 4, to: 4, insert: '' })
})

test('equation numbering line', () => {
  assert.match(buildSetup(s({ equationNumbering: true })), /^#set math\.equation\(numbering: "\(1\)"\)$/m)
  assert.equal(DEFAULTS.equationNumbering, false)
})

test('centre headings writes a show rule after the heading numbering', () => {
  assert.match(buildSetup(s({ headingNumbering: '1.', centerHeadings: true })), /^#set heading\(numbering: "1\."\)\n#show heading: align\.with\(center\)$/m)
  assert.ok(!buildSetup(DEFAULTS).includes('#show'))
})

test('centre title only centres level-1 headings', () => {
  assert.match(buildSetup(s({ centerTitle: true })), /^#show heading\.where\(level: 1\): align\.with\(center\)$/m)
})

test('a style comes first, so the dialog\'s own choices override it', () => {
  const out = buildSetup(s({ style: 'modern', font: 'Libertinus Serif', size: 12 }))
  assert.ok(out.startsWith('#set text(font: "New Computer Modern")'), out)
  assert.ok(out.indexOf('size: 12pt') > out.indexOf('New Computer Modern'))
  for (const style of ['classic', 'modern', 'minimal']) assert.ok(buildSetup(s({ style })).length > 0)
})
