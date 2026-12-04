import { test } from 'node:test'
import assert from 'node:assert/strict'
import { bibKeys, bibliographyCall } from './bib.js'

test('BibTeX keys, skipping @string, @comment and @preamble', () => {
  const bib = '@string{j = "J"}\n@article{knuth84,\n title={A}}\n@Book{ lamport:94 , title={B}}\n@comment{x,}\n@preamble{"p"}'
  assert.deepEqual(bibKeys(bib, 'bib'), ['knuth84', 'lamport:94'])
})

test('Hayagriva keys are the top-level YAML keys', () => {
  const yml = '# sources\nharry:\n  type: Book\n  title: Harry\nelectronic:\n  type: Web\n  parent:\n    title: X\n'
  assert.deepEqual(bibKeys(yml, 'yml'), ['harry', 'electronic'])
})

test('bibliography call lists every source file and the style', () => {
  assert.equal(bibliographyCall(['refs.bib'], 'ieee'), '#bibliography("refs.bib", style: "ieee")')
  assert.equal(bibliographyCall(['a.bib', 'b.yml'], 'apa'), '#bibliography(("a.bib", "b.yml"), style: "apa")')
})
