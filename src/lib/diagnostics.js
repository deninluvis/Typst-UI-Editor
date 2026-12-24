// Typst diagnostics ({ range: "line:col-line:col", 0-based; message; severity }) → CodeMirror lint ranges.

const parse = (range) => range.split('-').map((p) => p.split(':').map(Number))

export function toEditorDiagnostics(diags, text) {
  const lineStarts = [0]
  for (let i = 0; i < text.length; i++) if (text[i] === '\n') lineStarts.push(i + 1)
  const offset = ([line, col]) =>
    line >= lineStarts.length ? text.length : Math.min(lineStarts[line] + col, lineStarts[line + 1] ?? text.length)

  return diags.map((d) => {
    const [start, end] = parse(d.range)
    const from = offset(start)
    let to = Math.max(from, offset(end))
    if (to === from && to < text.length) to++ // zero-width ranges would be invisible
    return { from, to, severity: d.severity === 'warning' ? 'warning' : 'error', message: d.message }
  })
}

export const describe = (d) => `Line ${parse(d.range)[0][0] + 1}: ${d.message}`
