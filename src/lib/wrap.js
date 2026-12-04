// Wraps text[start, end) in tool.before/after; returns the new text and the range to re-select.
export function wrap(text, start, end, { before, after, placeholder }) {
  const inner = text.slice(start, end) || placeholder
  const selStart = start + before.length
  return {
    text: text.slice(0, start) + before + inner + after + text.slice(end),
    selStart,
    selEnd: selStart + inner.length,
  }
}
