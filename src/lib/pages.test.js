import { test } from 'node:test'
import assert from 'node:assert/strict'
import { forRaster, outlineOf, pageBoxes, standaloneHtml } from './pages.js'
import { docStats } from './stats.js'

const SVG = '<svg class="typst-doc" viewBox="0 0 596 1684"><g class="typst-page" transform="translate(0, 0)" data-tid="a" data-page-width="596" data-page-height="842"></g>' +
  '<g class="typst-page" transform="translate(0, 842)" data-tid="b" data-page-width="596" data-page-height="842.5"></g></svg>'

test('page boxes from the preview SVG', () => {
  assert.deepEqual(pageBoxes(SVG), [{ y: 0, width: 596, height: 842 }, { y: 842, width: 596, height: 842.5 }])
  assert.deepEqual(pageBoxes(''), [])
})

test('raster copy drops the text-selection layer and scripts, keeps the rest', () => {
  assert.equal(forRaster('<svg><script>if (a < b && c) {}</script><g>z</g></svg>'), '<svg><g>z</g></svg>')
  assert.equal(forRaster('<svg><g>x</g><foreignObject width="1"><h5:div>t</h5:div></foreignObject><g>y</g></svg>'), '<svg><g>x</g><g>y</g></svg>')
})

test('standalone web page wraps the SVG with the title escaped', () => {
  const html = standaloneHtml('A <b> & C', '<svg></svg>')
  assert.match(html, /^<!DOCTYPE html>/)
  assert.match(html, /<title>A &lt;b&gt; &amp; C<\/title>/)
  assert.ok(html.includes('<svg></svg>'))
})

test('outline: headings outside raw blocks with level, text and line', () => {
  const src = '#set page()\n= Intro <intro>\ntext\n```\n= not a heading\n```\n== Details\n=no space'
  assert.deepEqual(outlineOf(src), [{ level: 1, text: 'Intro', line: 2 }, { level: 2, text: 'Details', line: 7 }])
})

test('document statistics', () => {
  const s = docStats('#set text(size: 11pt)\n= Hello world\nOne two three.', 3)
  assert.deepEqual(s, { pages: 3, words: 5, characters: 25, minutes: 1 })
  assert.equal(docStats('word '.repeat(450), 1).minutes, 3)
})
