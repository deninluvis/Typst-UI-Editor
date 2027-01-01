import { test } from 'node:test'
import assert from 'node:assert/strict'
import { backupDue, BACKUP_EVERY } from './backup.js'
import { decodeShare, encodeShare } from './share.js'
import { fitSize } from './image.js'
import { friendly } from './diagnostics.js'
import { notesOf } from './notes.js'

const DAY = 864e5
test('backup reminder after 7 days of work without a backup, not while snoozed', () => {
  assert.equal(BACKUP_EVERY, 7 * DAY)
  const t = 100 * DAY
  assert.equal(backupDue({ now: t, lastBackup: t - 8 * DAY, firstSeen: 0, snoozedUntil: 0, hasWork: true }), true)
  assert.equal(backupDue({ now: t, lastBackup: t - 2 * DAY, firstSeen: 0, snoozedUntil: 0, hasWork: true }), false)
  assert.equal(backupDue({ now: t, lastBackup: 0, firstSeen: t - 8 * DAY, snoozedUntil: 0, hasWork: true }), true, 'never backed up: counts from first visit')
  assert.equal(backupDue({ now: t, lastBackup: 0, firstSeen: t - 8 * DAY, snoozedUntil: t + DAY, hasWork: true }), false)
  assert.equal(backupDue({ now: t, lastBackup: 0, firstSeen: 0, snoozedUntil: 0, hasWork: false }), false)
})

test('share links round-trip any text and are URL-safe', () => {
  const text = '= Hello 👋\n\n$x^2$ & "quotes" / + ?#\n'.repeat(20)
  const code = encodeShare(text)
  assert.match(code, /^[A-Za-z0-9_-]+$/)
  assert.ok(code.length < text.length, 'compressed')
  assert.equal(decodeShare(code), text)
  assert.equal(decodeShare('not*valid'), null)
})

test('large photos shrink to fit 2000 px, small ones keep their size', () => {
  assert.deepEqual(fitSize(4000, 3000, 2000), { width: 2000, height: 1500 })
  assert.deepEqual(fitSize(3000, 4000, 2000), { width: 1500, height: 2000 })
  assert.deepEqual(fitSize(800, 600, 2000), { width: 800, height: 600 })
})

test('common Typst errors in plain English, unknown ones unchanged', () => {
  assert.match(friendly('unclosed delimiter'), /opened a bracket/)
  assert.match(friendly('unknown variable: foo'), /doesn't know "foo"/)
  assert.match(friendly('file not found (searched at /images/cat.png)'), /cat\.png.*Project files/)
  assert.match(friendly('label `<intro>` does not exist in the document'), /no <intro> label/)
  assert.equal(friendly('something new'), 'something new')
})

test('notes are // comments, not URLs or the page-setup block', () => {
  const doc = '// page-setup {"a":1} — x\n#set page()\n// end page-setup\n= Title // fix wording\n#link("https://x.org")\n// TODO: add figure\n'
  assert.deepEqual(notesOf(doc).map((n) => [n.line, n.text]), [[4, 'fix wording'], [6, 'TODO: add figure']])
  assert.equal(notesOf(doc)[1].pos, doc.indexOf('// TODO'))
})
