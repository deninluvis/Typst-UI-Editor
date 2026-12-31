// Keyboard shortcuts for the formatting tools. Settings keep only changes: { [tool name]: key, or '' for none }.
// Keys use CodeMirror's names, e.g. "Mod-Shift-k" (Mod = Ctrl, or Cmd on a Mac).

const RESERVED = {
  'Mod-s': 'Save', 'Mod-z': 'Undo', 'Mod-Shift-z': 'Redo', 'Mod-y': 'Redo', 'Mod-f': 'Find', 'Mod-a': 'Select all',
  'Mod-c': 'Copy', 'Mod-x': 'Cut', 'Mod-v': 'Paste', 'Mod-/': 'Comment', 'Mod-Enter': 'New line',
}

export const toolName = (tool) => tool.title.replace(/ \(.*\)$/, '')

// → { [tool name]: key or null }
export function shortcutsFor(tools, custom = {}) {
  return Object.fromEntries(tools.map((t) => {
    const name = toolName(t)
    const key = name in custom ? custom[name] : t.key && `Mod-${t.key}`
    return [name, key || null]
  }))
}

export function keyFromEvent(e) {
  if (!(e.ctrlKey || e.metaKey) || ['Control', 'Meta', 'Shift', 'Alt'].includes(e.key) || e.key.length !== 1) return null
  return ['Mod', e.altKey && 'Alt', e.shiftKey && 'Shift', e.key.toLowerCase()].filter(Boolean).join('-')
}

// → { custom } with the key moved to `name`, or { error } when the editor needs that key.
export function assignShortcut(tools, custom, name, key) {
  if (RESERVED[key]) return { error: `${keyLabel(key, false)} is already ${RESERVED[key]}. Choose another key.` }
  const next = { ...custom, [name]: key }
  for (const [other, k] of Object.entries(shortcutsFor(tools, custom))) if (k === key && other !== name) next[other] = ''
  return { custom: next }
}

export const keyLabel = (key, mac) =>
  key.split('-').map((p) => (p === 'Mod' ? (mac ? '⌘' : 'Ctrl') : p.length === 1 ? p.toUpperCase() : p)).join(' + ')
