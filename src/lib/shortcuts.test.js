import { test } from 'node:test'
import assert from 'node:assert/strict'
import { assignShortcut, keyFromEvent, keyLabel, shortcutsFor } from './shortcuts.js'

const TOOLS = [{ title: 'Bold', key: 'b' }, { title: 'Italic', key: 'i' }, { title: 'Link' }]

test('tools keep their default keys unless changed or cleared', () => {
  assert.deepEqual(shortcutsFor(TOOLS, {}), { Bold: 'Mod-b', Italic: 'Mod-i', Link: null })
  assert.deepEqual(shortcutsFor(TOOLS, { Link: 'Mod-k', Italic: '' }), { Bold: 'Mod-b', Italic: null, Link: 'Mod-k' })
})

test('a key press becomes a CodeMirror key name; it needs Ctrl or Cmd', () => {
  assert.equal(keyFromEvent({ key: 'k', ctrlKey: true }), 'Mod-k')
  assert.equal(keyFromEvent({ key: 'K', metaKey: true, shiftKey: true }), 'Mod-Shift-k')
  assert.equal(keyFromEvent({ key: '1', ctrlKey: true, altKey: true }), 'Mod-Alt-1')
  assert.equal(keyFromEvent({ key: 'k' }), null)
  assert.equal(keyFromEvent({ key: 'Control', ctrlKey: true }), null)
})

test('giving a tool a key takes it from any other tool', () => {
  assert.deepEqual(assignShortcut(TOOLS, {}, 'Link', 'Mod-b'), { custom: { Link: 'Mod-b', Bold: '' } })
})

test('keys the editor already uses are refused', () => {
  assert.match(assignShortcut(TOOLS, {}, 'Link', 'Mod-s').error, /Save/)
  assert.match(assignShortcut(TOOLS, {}, 'Link', 'Mod-z').error, /Undo/)
})

test('labels use Ctrl or the Mac command sign', () => {
  assert.equal(keyLabel('Mod-Shift-k', false), 'Ctrl + Shift + K')
  assert.equal(keyLabel('Mod-b', true), '⌘ + B')
})
