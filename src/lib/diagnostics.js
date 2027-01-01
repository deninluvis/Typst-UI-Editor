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

// Common Typst messages in plain English; anything else is shown as Typst wrote it.
const FRIENDLY = [
  [/^unclosed delimiter/, () => 'You opened a bracket, quote or $ but never closed it.'],
  [/^unexpected closing (bracket|brace|paren)|^unexpected end of/, () => 'There is a closing bracket without an opening one, or the line ends too early.'],
  [/^unknown variable: (.+)/, (m) => `Typst doesn't know "${m[1]}". Check the spelling, or define it first with #let.`],
  [/^file not found \(searched at (.+)\)/, (m) => `The file ${m[1]} isn't there. Add it in Project files, or check the name.`],
  [/^label `<(.+)>` does not exist/, (m) => `There is no <${m[1]}> label to refer to. Add <${m[1]}> after a heading, figure or equation.`],
  [/^expected (expression|content|comma)/, (m) => `Something is missing here: Typst expected ${m[1] === 'comma' ? 'a comma' : 'a value'}.`],
  [/^unknown font family: (.+)/, (m) => `The font "${m[1]}" isn't available. Upload it in Project files, or pick another.`],
  [/^(the character `.+`|unexpected argument)/, () => 'An argument here is not allowed. Check the function\'s options in the hover help.'],
]

export function friendly(message) {
  for (const [re, say] of FRIENDLY) {
    const m = re.exec(message)
    if (m) return say(m)
  }
  return message
}

export const line = (d) => parse(d.range)[0][0]
