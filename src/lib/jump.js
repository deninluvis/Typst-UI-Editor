// Maps a click in the preview to a heading, and that heading to its line in the source.

// headings: [{ page, y }] in pt, from queryHeadings. pageOffsets: top of each page in the preview SVG.
// Returns the index of the last heading at or above clickY (4pt slack for clicks on the heading text), or -1.
export function headingIndexAt(headings, pageOffsets, clickY) {
  let found = -1
  headings.forEach((h, i) => {
    if (pageOffsets[h.page - 1] + h.y <= clickY + 4) found = i
  })
  return found
}

// 1-based line of the index-th `=` heading, skipping ``` raw blocks. Line 1 if not found.
// shortcut: headings made with #heading(...) or inside /* */ comments are not matched; parse with Typst if that matters.
export function headingLine(source, index) {
  let raw = false
  let count = 0
  const lines = source.split('\n')
  for (let i = 0; i < lines.length; i++) {
    if (/^\s*```/.test(lines[i])) raw = !raw
    else if (!raw && /^\s*=+\s/.test(lines[i]) && count++ === index) return i + 1
  }
  return 1
}
