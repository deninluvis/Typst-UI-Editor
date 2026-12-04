import { test } from 'node:test'
import assert from 'node:assert/strict'
import { findLabels } from './refs.js'

test('finds labels in order without duplicates', () => {
  assert.deepEqual(findLabels('= Intro <intro>\n#figure(x) <fig:a>\nsee @intro <intro>'), ['intro', 'fig:a'])
})

test('ignores raw blocks and math comparisons', () => {
  assert.deepEqual(findLabels('```\n<nope>\n```\n$a < b > c$ `<raw>` real <yes>'), ['yes'])
})
