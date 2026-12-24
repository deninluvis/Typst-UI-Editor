// Where math ($…$) is in the source, and how palette items are inserted there.
// shortcut: `$` inside // comments is still counted; parse with Typst if that matters.

function dollars(text) {
  const out = []
  let raw = false
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '`') raw = !raw
    else if (!raw && text[i] === '$' && text[i - 1] !== '\\') out.push(i)
  }
  return out
}

// The equation containing pos: { from (opening $), to (after closing $ or end of text), body } or null.
export function mathAt(text, pos) {
  const d = dollars(text)
  for (let i = 0; i < d.length; i += 2) {
    const close = d[i + 1]
    const to = close === undefined ? text.length : close + 1
    if (pos > d[i] && pos < to) return { from: d[i], to, body: text.slice(d[i] + 1, close ?? text.length) }
  }
  return null
}

export const inMath = (text, pos) => mathAt(text, pos) !== null

// Templates wrap the selection; outside math they bring their own $…$.
export const mathTool = (tool, inside) =>
  inside ? { before: tool.before, after: tool.after, placeholder: tool.placeholder }
    : { before: `$${tool.before}`, after: `${tool.after}$`, placeholder: tool.placeholder }

// prevChar: the character before the cursor, so names don't run into the previous word (alphax).
export const symbolTool = (name, inside, prevChar) => ({
  before: inside ? `${/[\s($]/.test(prevChar || ' ') ? '' : ' '}${name} ` : `$${name}$`,
  after: '',
  placeholder: '',
})
