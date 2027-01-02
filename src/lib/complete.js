import { findLabels } from './refs.js'
// Autocomplete and hover help from a built-in list of Typst functions plus the document's own #let names.
// shortcut: no type information (methods, parameters); Typst's language server is not available in the browser build.
import { TYPST_DOCS } from '../data/typstDocs.js'

const KEYWORDS = ['let', 'set', 'show', 'if', 'else', 'for', 'while', 'import', 'include', 'return', 'context', 'none', 'auto', 'true', 'false']

// Names bound by `let name` or `let name(…)` (not destructuring).
export const ownNames = (text) => [...new Set([...text.matchAll(/\blet\s+([A-Za-z_][\w-]*)/g)].map((m) => m[1]))]

// { from, options } for the identifier before pos when it follows # (or is inside code after #), else null.
export function completionsAt(text, pos, citeKeys = []) {
  // @ → labels in this document and citation keys (not e-mail addresses: no word character before @)
  const at = /(?<![\w.])@([\w:.-]*)$/.exec(text.slice(Math.max(0, pos - 100), pos))
  if (at) {
    const options = [...findLabels(text).map((label) => ({ label, type: 'constant', detail: 'label' })), ...citeKeys.map((label) => ({ label, type: 'text', detail: 'citation' }))]
      .filter((o) => o.label.startsWith(at[1]) && o.label !== at[1])
    return options.length ? { from: pos - at[1].length, options } : null
  }
  const m = /#([A-Za-z_][\w.-]*)$|(?<=#[^\n]*\(|#\{[^}]*)\b([A-Za-z_][\w.-]*)$/.exec(text.slice(Math.max(0, pos - 200), pos))
  const word = m?.[1] ?? m?.[2]
  if (!word) return null
  const own = ownNames(text).map((label) => ({ label, type: 'variable', detail: 'defined in this document' }))
  const builtin = Object.entries(TYPST_DOCS).map(([label, [detail, info]]) => ({ label, type: 'function', detail, info }))
  const kw = KEYWORDS.map((label) => ({ label, type: 'keyword' }))
  const options = [...own, ...builtin, ...kw].filter((o) => o.label.startsWith(word) && o.label !== word)
  return options.length ? { from: pos - word.length, options } : null
}

// { from, to, name, signature, description } for a documented name in code under pos, else null.
export function hoverAt(text, pos) {
  const start = text.slice(0, pos).match(/[\w.-]*$/)[0]
  const end = text.slice(pos).match(/^[\w-]*/)[0]
  const from = pos - start.length
  // only code: right after # or a dot, or called with (
  if (!/[#.]/.test(text[from - 1] ?? '') && text[pos + end.length] !== '(') return null
  // try the longest dotted name first: calc.round before round
  const name = (start + end).replace(/\.$/, '')
  for (let n = name; n; n = n.includes('.') ? n.slice(n.indexOf('.') + 1) : '') {
    const doc = TYPST_DOCS[n]
    if (doc) {
      const at = from + name.length - n.length
      return { from: at, to: at + n.length, name: n, signature: doc[0], description: doc[1] }
    }
  }
  return null
}
