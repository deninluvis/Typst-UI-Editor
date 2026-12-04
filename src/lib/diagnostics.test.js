import { test } from 'node:test'
import assert from 'node:assert/strict'
import { describe as describeDiag, toEditorDiagnostics } from './diagnostics.js'

const diag = (range, message = 'boom') => ({ range, message, severity: 'error' })

test('maps 0-based line:col range to offsets', () => {
  assert.deepEqual(toEditorDiagnostics([diag('2:6-2:9', 'unknown variable: foo')], 'Hello\n= Title\nsome #foo text'), [
    { from: 20, to: 23, severity: 'error', message: 'unknown variable: foo' },
  ])
})

test('non-ASCII line', () => {
  const [d] = toEditorDiagnostics([diag('1:3-1:5')], 'é\nab #x')
  assert.deepEqual([d.from, d.to], [5, 7])
})

test('clamps out-of-range', () => {
  const [d] = toEditorDiagnostics([diag('9:0-9:4')], 'ab')
  assert.deepEqual([d.from, d.to], [2, 2])
})

test('empty range is widened to one character when possible', () => {
  const [d] = toEditorDiagnostics([diag('0:1-0:1')], 'abc')
  assert.deepEqual([d.from, d.to], [1, 2])
})

test('warnings keep their severity', () => {
  assert.equal(toEditorDiagnostics([{ range: '0:0-0:1', message: 'w', severity: 'warning' }], 'a')[0].severity, 'warning')
})

test('describe gives a 1-based line', () => {
  assert.equal(describeDiag(diag('2:6-2:9', 'unknown variable: foo')), 'Line 3: unknown variable: foo')
})
