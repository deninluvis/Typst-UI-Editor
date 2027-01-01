const isHeading = (line) => /^\s*=+\s/.test(line)

// For block tools (alignment, justify): the selection grown to whole lines. With only a cursor, the
// paragraph around it (lines up to a blank line); a heading line is a block of its own.
function blockRange(text, start, end) {
  const lineStart = (i) => text.lastIndexOf('\n', i - 1) + 1
  const lineEnd = (i) => (text.indexOf('\n', i) < 0 ? text.length : text.indexOf('\n', i))
  if (end > start && text[end - 1] === '\n') end-- // a selection ending at a line start leaves that line out
  let from = lineStart(start)
  let to = lineEnd(end)
  if (start === end && text.slice(from, to).trim() && !isHeading(text.slice(from, to))) {
    for (let up = from; up > 0;) {
      const above = text.slice(lineStart(up - 1), up - 1)
      if (!above.trim() || isHeading(above)) break
      up = from = lineStart(up - 1)
    }
    while (to < text.length) {
      const below = text.slice(to + 1, lineEnd(to + 1))
      if (!below.trim() || isHeading(below)) break
      to = lineEnd(to + 1)
    }
  }
  return [from, to]
}

// Wraps text[start, end) in tool.before/after; returns the new text and the range to re-select.
// `tool.lines`: the tool works on whole lines (see blockRange), so `= Heading` ends up inside it.
export function wrap(text, start, end, { before, after, placeholder, lines }) {
  if (lines) [start, end] = blockRange(text, start, end)
  const inner = text.slice(start, end) || placeholder
  const selStart = start + before.length
  return {
    text: text.slice(0, start) + before + inner + after + text.slice(end),
    selStart,
    selEnd: selStart + inner.length,
  }
}
