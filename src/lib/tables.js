// Table builder spec → Typst table markup (optionally wrapped in a figure with caption and label).

export const emptyTable = (rows, cols) => ({
  rows, cols,
  cells: Array.from({ length: rows }, () => Array(cols).fill('')),
  header: true, spans: {}, stroke: 'all', headerFill: '', align: 'left', caption: '', label: '',
})

// Cell text is markup: *bold* and _italic_ still work; characters that start code or references are escaped.
export const escapeCell = (text) => text.replace(/[\\[\]#$@<>]/g, '\\$&')

const clamp = (v, max) => Math.max(1, Math.min(Number(v) || 1, max))

export function buildTable(t) {
  const covered = new Set()
  const rowsOut = []
  for (let r = 0; r < t.rows; r++) {
    const items = []
    for (let c = 0; c < t.cols; c++) {
      if (covered.has(`${r},${c}`)) continue
      const span = t.spans?.[`${r},${c}`] ?? {}
      const colspan = clamp(span.colspan, t.cols - c)
      const rowspan = t.header && r === 0 ? 1 : clamp(span.rowspan, t.rows - r)
      for (let dr = 0; dr < rowspan; dr++) for (let dc = 0; dc < colspan; dc++) if (dr || dc) covered.add(`${r + dr},${c + dc}`)
      const text = escapeCell(t.cells[r]?.[c] ?? '')
      const body = t.header && r === 0 && text ? `[*${text}*]` : `[${text}]`
      const args = [colspan > 1 && `colspan: ${colspan}`, rowspan > 1 && `rowspan: ${rowspan}`].filter(Boolean)
      items.push(args.length ? `table.cell(${args.join(', ')})${body}` : body)
    }
    rowsOut.push(items)
  }

  const lines = [`columns: ${t.cols},`]
  if (t.align && t.align !== 'left') lines.push(`align: ${t.align},`)
  if (t.stroke === 'none') lines.push('stroke: none,')
  if (t.stroke === 'horizontal') lines.push('stroke: (x: none),')
  if (t.headerFill) lines.push(`fill: (x, y) => if y == 0 { ${t.headerFill}.lighten(70%) },`)
  rowsOut.forEach((items, r) => {
    if (!items.length) return
    lines.push(t.header && r === 0 ? `table.header(${items.join(', ')}),` : `${items.join(', ')},`)
  })

  const label = t.label.trim().replace(/[^\w:.-]+/g, '-')
  if (!t.caption.trim() && !label) return `#table(\n${lines.map((l) => `  ${l}`).join('\n')}\n)`
  return [
    '#figure(',
    '  table(',
    ...lines.map((l) => `    ${l}`),
    '  ),',
    ...(t.caption.trim() ? [`  caption: [${escapeCell(t.caption.trim())}],`] : []),
    `)${label ? ` <${label}>` : ''}`,
  ].join('\n')
}
