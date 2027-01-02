// Pasted HTML (Word, Google Docs, web pages) → Typst markup. Returns null when there is no formatting
// worth converting (plain text, or code), so the editor pastes the plain text as usual.
// shortcut: merged table cells, text boxes, images and colours are dropped; extend when people ask.

const SKIP = new Set(['HEAD', 'STYLE', 'SCRIPT', 'META', 'TITLE', 'O:P', 'XML'])
const RICH = /^(B|STRONG|I|EM|U|S|STRIKE|DEL|A|H[1-6]|UL|OL|TABLE|BR)$/

const kids = (n) => Array.from(n.childNodes ?? []) // a NodeList in the browser
const styleOf = (el) => (el.getAttribute?.('style') ?? '').toLowerCase()
const isBold = (el) => /^(B|STRONG)$/.test(el.tagName) ? !/font-weight:\s*(normal|[1-5]00)/.test(styleOf(el)) : /font-weight:\s*(bold|[6-9]00)/.test(styleOf(el))
const isItalic = (el) => /^(I|EM)$/.test(el.tagName) || /font-style:\s*italic/.test(styleOf(el))
const escape = (t) => t.replace(/[\\*_#$@<`[\]]/g, (c) => `\\${c}`)
const wrapIf = (on, mark, inner) => (on && inner.trim() ? `${mark}${inner}${mark}` : inner)

function hasRich(node) {
  return kids(node).some((n) => n.nodeType === 1 && (RICH.test(n.tagName) || isBold(n) || isItalic(n) || /MsoListParagraph/.test(n.getAttribute('class') ?? '') || hasRich(n)))
}

function codeOnly(node) {
  const text = (n) => (n.nodeType === 3 ? n.nodeValue : kids(n).map(text).join(''))
  const code = (n) => (n.nodeType === 1 && /^(PRE|CODE)$/.test(n.tagName) ? text(n) : n.nodeType === 1 ? kids(n).map(code).join('') : '')
  const all = text(node).trim()
  return all && code(node).trim().length >= all.length * 0.8
}

function inline(node, depth) {
  return kids(node).map((n) => convert(n, depth)).join('')
}

function convert(n, depth = 0) {
  if (n.nodeType === 3) return escape(n.nodeValue.replace(/\s+/g, ' '))
  if (n.nodeType !== 1 || SKIP.has(n.tagName) || /mso-list:\s*ignore/.test(styleOf(n))) return ''
  const tag = n.tagName
  const heading = /^H([1-6])$/.exec(tag)
  if (heading) return `\n\n${'='.repeat(Number(heading[1]))} ${inline(n, depth).trim()}\n\n`
  if (tag === 'BR') return ' \\\n'
  if (tag === 'UL' || tag === 'OL') {
    const mark = tag === 'UL' ? '-' : '+'
    const items = kids(n).filter((c) => c.nodeType === 1 && c.tagName === 'LI')
    return `\n${depth ? '' : '\n'}${items.map((li) => `${'  '.repeat(depth)}${mark} ${inline(li, depth + 1).trim()}`).join('\n')}\n${depth ? '' : '\n'}`
  }
  if (tag === 'TABLE') {
    const rows = []
    const walk = (el) => kids(el).forEach((c) => c.nodeType === 1 && (c.tagName === 'TR' ? rows.push(kids(c).filter((d) => d.nodeType === 1 && /^T[DH]$/.test(d.tagName))) : walk(c)))
    walk(n)
    const cols = Math.max(1, ...rows.map((r) => r.length))
    return `\n\n#table(columns: ${cols},\n${rows.map((r) => `  ${r.map((c) => `[${inline(c, depth).trim()}]`).join(', ')},`).join('\n')}\n)\n\n`
  }
  if (tag === 'P' && /MsoListParagraph/.test(n.getAttribute('class') ?? '')) return `\n- ${inline(n, depth).trim()}\n`
  let inner = inline(n, depth)
  if (tag === 'A' && n.getAttribute('href')) inner = `#link("${n.getAttribute('href').replace(/["\\]/g, '\\$&')}")[${inner}]`
  if (tag === 'U') inner = `#underline[${inner}]`
  if (/^(S|STRIKE|DEL)$/.test(tag)) inner = `#strike[${inner}]`
  inner = wrapIf(isItalic(n), '_', wrapIf(isBold(n), '*', inner))
  return /^(P|DIV|LI|BLOCKQUOTE)$/.test(tag) ? `\n\n${inner.trim()}\n\n` : inner
}

export function htmlToTypst(body) {
  if (!hasRich(body) || codeOnly(body)) return null
  return convert(body)
    .split('\n').map((l) => l.replace(/[ \t]+$/, '')).map((l) => (/^ +([-+] |\[)/.test(l) ? l : l.trimStart())).join('\n') // keep list and table-row indents
    .replace(/\n{3,}/g, '\n\n')
    .replace(/(^[-+] .*)\n\n(?=[-+] )/gm, '$1\n') // Word list paragraphs come one per <p>
    .trim()
}
