import { test } from 'node:test'
import assert from 'node:assert/strict'
import { headingIndexAt, headingLine } from './jump.js'

const headings = [{ page: 1, y: 100 }, { page: 2, y: 50 }]
const offsets = [0, 842]

test('click below first heading on page 1', () => assert.equal(headingIndexAt(headings, offsets, 500), 0))
test('click on page 2 below its heading', () => assert.equal(headingIndexAt(headings, offsets, 900), 1))
test('click above every heading', () => assert.equal(headingIndexAt(headings, offsets, 10), -1))
test('click on the heading text itself counts', () => assert.equal(headingIndexAt(headings, offsets, 98), 0))

test('line of second heading', () => assert.equal(headingLine('a\n= One\nb\n== Two', 1), 4))
test('ignores headings in raw blocks', () => assert.equal(headingLine('```\n= no\n```\n= Yes', 0), 4))
test('no heading means line 1', () => assert.equal(headingLine('x', -1), 1))
test('missing heading means line 1', () => assert.equal(headingLine('= A', 5), 1))
