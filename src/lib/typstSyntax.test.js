import { test } from 'node:test'
import assert from 'node:assert/strict'
import { StringStream } from '@codemirror/language'
import { typstSyntax } from './typstSyntax.js'

function tokens(line, state = typstSyntax.startState()) {
  const stream = new StringStream(line, 2, 2)
  const out = []
  while (!stream.eol()) {
    const tok = typstSyntax.token(stream, state)
    if (tok) out.push([stream.current(), tok])
    stream.start = stream.pos
  }
  return out
}

test('heading line', () => assert.deepEqual(tokens('= Title'), [['= Title', 'heading']]))

test('strong and emphasis', () => {
  const t = tokens('a *b* _c_')
  assert.ok(t.some(([s, k]) => s === '*b*' && k === 'strong'))
  assert.ok(t.some(([s, k]) => s === '_c_' && k === 'emphasis'))
})

test('inline raw', () => assert.deepEqual(tokens('`x`'), [['`x`', 'monospace']]))

test('code call', () => assert.deepEqual(tokens('#set text(size: 11pt)')[0], ['#set', 'keyword']))

test('line comment', () => assert.deepEqual(tokens('// hi'), [['// hi', 'comment']]))

test('math', () => {
  const t = tokens('$x^2$')
  assert.ok(t.some(([s, k]) => s === '$' && k === 'keyword'))
  assert.ok(t.some(([, k]) => k === 'variableName'))
})

test('math stays open across lines', () => {
  const state = typstSyntax.startState()
  tokens('$ a +', state)
  assert.ok(tokens('b $', state).some(([, k]) => k === 'variableName'))
})

test('a heading at the start of a [content] block, as Typst reads it', () => {
  const t = tokens('#align(center)[= Test File]')
  assert.ok(t.some(([s, k]) => s === '= Test File' && k === 'heading'), JSON.stringify(t))
  assert.ok(!tokens('a [b = c]').some(([, k]) => k === 'heading'))
})
