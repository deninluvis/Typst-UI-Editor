// Parts of a Typst source that are code, not prose, so the browser's spell checker can skip them.
// shortcut: a scanner, not Typst's parser; prose inside code arguments (e.g. a figure caption) is skipped too.

const STATEMENT = /^#(set|show|let|import|include|if|else|for|while|return|context)\b/
const OPEN = { '(': ')', '[': ']', '{': '}' }

// Index after the bracket group that starts at `i`, skipping strings; the text end if it never closes.
function closeGroup(text, i) {
  const stack = []
  for (let j = i; j < text.length; j++) {
    const c = text[j]
    if (c === '"') {
      j++
      while (j < text.length && text[j] !== '"') j += text[j] === '\\' ? 2 : 1
    } else if (OPEN[c]) stack.push(OPEN[c])
    else if (c === stack.at(-1)) {
      stack.pop()
      if (!stack.length) return j + 1
    }
  }
  return text.length
}

// End of a #expression: a name with dots, calls in (…) and {…}, but not trailing [content].
function exprEnd(text, i) {
  let j = i + 1
  if (text[j] === '(' || text[j] === '{') return closeGroup(text, j)
  for (;;) {
    const name = /^[\p{L}_][\p{L}\p{N}_-]*/u.exec(text.slice(j))
    if (!name) return j
    j += name[0].length
    while (text[j] === '(') j = closeGroup(text, j)
    if (text[j] === '.' && /[\p{L}_]/u.test(text[j + 1] ?? '')) j++
    else return j
  }
}

// → [[from, to]] in order.
export function codeRanges(text) {
  const out = []
  const until = (i, end, close) => {
    const k = text.indexOf(end, i + close)
    return k < 0 ? text.length : k + end.length
  }
  let i = 0
  while (i < text.length) {
    const rest = text.slice(i, i + 400)
    const after = text[i - 1] ?? ' '
    let end = -1
    if (text[i] === '\\') { i += 2; continue }
    if (rest.startsWith('//')) { i = until(i, '\n', 2) - 1; continue } // comments are prose
    if (rest.startsWith('/*')) { i = until(i, '*/', 2); continue }
    if (rest.startsWith('```')) end = until(i, '```', 3)
    else if (text[i] === '`') end = until(i, '`', 1)
    else if (text[i] === '$') end = until(i, '$', 1)
    else if (text[i] === '#' && STATEMENT.test(rest)) end = until(i, '\n', 0) - (text.indexOf('\n', i) < 0 ? 0 : 1)
    else if (text[i] === '#') end = exprEnd(text, i)
    else if (/\W/.test(after)) {
      const m = /^(<[\w.:-]+>|@[\w:-]+(?:\.[\w:-]+)*|https?:\/\/[^\s)\]]*[^\s)\].,;:!?])/.exec(rest)
      if (m) end = i + m[0].length
    }
    if (end > i + 1 || (end > i && text[i] !== '#')) {
      out.push([i, end])
      i = end
    } else i++
  }
  return out
}

// The document's language from its last `#set text(lang: "..")`, so the spell checker uses it; null if unset.
export const docLang = (source) => [...source.matchAll(/#set text\([^)]*\blang:\s*"([a-z]{2,3})"/g)].pop()?.[1] ?? null
