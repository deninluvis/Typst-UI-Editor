import { test } from 'node:test'
import assert from 'node:assert/strict'
import { importLine, latestPackages, searchPackages } from './packages.js'

const INDEX = [
  { name: 'cetz', version: '0.2.2', description: 'Drawing with Typst', keywords: ['draw'] },
  { name: 'cetz', version: '0.10.0', description: 'Drawing with Typst, newer', keywords: ['draw'] },
  { name: 'cetz', version: '0.9.1', description: 'old', keywords: [] },
  { name: 'tablex', version: '0.0.8', description: 'More powerful tables', keywords: ['table'] },
  { name: 'fletcher', version: '0.5.1', description: 'Diagrams with arrows, built on cetz', keywords: ['diagram'] },
]

test('keeps the newest version of each package (numeric, not text, order)', () => {
  const list = latestPackages(INDEX)
  assert.deepEqual(list.map((p) => `${p.name}:${p.version}`), ['cetz:0.10.0', 'fletcher:0.5.1', 'tablex:0.0.8'])
})

test('search: name matches first, then description and keywords; empty query lists all', () => {
  const list = latestPackages(INDEX)
  assert.deepEqual(searchPackages(list, 'cetz').map((p) => p.name), ['cetz', 'fletcher'])
  assert.deepEqual(searchPackages(list, 'TABLE').map((p) => p.name), ['tablex'])
  assert.equal(searchPackages(list, '').length, 3)
})

test('import line', () => {
  assert.equal(importLine({ name: 'cetz', version: '0.10.0' }), '#import "@preview/cetz:0.10.0": *')
})
