// Moving a heading's section (the heading, its text and its sub-headings) within the document.
import { outlineOf } from './pages.js'

// [first line, end line) of section i, 0-based lines.
function range(outline, i, lineCount) {
  const end = outline.findIndex((h, k) => k > i && h.level <= outline[i].level)
  return [outline[i].line - 1, end < 0 ? lineCount : outline[end].line - 1, end < 0 ? outline.length : end]
}

// Moves section `from` to just before heading `to` (outline.length = the end). Inside itself: unchanged.
export function moveSection(text, from, to) {
  const outline = outlineOf(text)
  const lines = text.split('\n')
  const [start, end, after] = range(outline, from, lines.length)
  if (to >= from && to <= after) return text
  const block = lines.slice(start, end)
  const at = to < outline.length ? outline[to].line - 1 : lines.length
  const rest = [...lines.slice(0, start), ...lines.slice(end)]
  const insertAt = at > start ? at - block.length : at
  rest.splice(insertAt, 0, ...block)
  return rest.join('\n')
}

// Where section i goes for "move up" (-1) or "move down" (+1) past a same-level sibling; null if it can't.
export function siblingTarget(text, i, dir) {
  const outline = outlineOf(text)
  const level = outline[i].level
  if (dir < 0) {
    for (let k = i - 1; k >= 0; k--) {
      if (outline[k].level < level) return null
      if (outline[k].level === level) return k
    }
    return null
  }
  const next = range(outline, i, Infinity)[2]
  if (next >= outline.length || outline[next].level !== level) return null
  return range(outline, next, Infinity)[2]
}
