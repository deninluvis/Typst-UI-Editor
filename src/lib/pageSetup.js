// Page setup dialog ⇄ a managed block of #set lines at the top of the document.
// The block's first line stores the changed settings as JSON so the dialog can read them back.

export const DEFAULTS = {
  paper: 'a4', flipped: false, margin: '', columns: 1, fill: '',
  header: '', footer: '', numbering: '', headingNumbering: '',
  font: 'Libertinus Serif', size: 11, lang: 'en', hyphenate: false,
  justify: false, leading: 0.65, indent: 0, spacing: 1.2,
  title: '', author: '', keywords: '', equationNumbering: false, centerHeadings: false, centerTitle: false, style: '',
}

const START = '// page-setup '
const END = '// end page-setup'
const BLOCK = /^\/\/ page-setup (\{.*\}).*\n[\s\S]*?^\/\/ end page-setup\n?/m

const str = (v) => `"${String(v).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`
const changed = (s, key) => s[key] !== DEFAULTS[key] && s[key] !== '' && s[key] != null

function setLine(rule, args) {
  const list = args.filter(Boolean)
  return list.length ? `#set ${rule}(${list.join(', ')})` : null
}

// Ready-made looks: plain Typst rules, written first so the dialog's own choices below override them.
export const STYLES = {
  classic: ['#set par(justify: true, first-line-indent: 1.2em, spacing: 0.65em)', '#show heading: set text(weight: "regular")', '#show heading: smallcaps'],
  modern: ['#set text(font: "New Computer Modern")', '#show heading: set text(fill: rgb("#4f46e5"))', '#set par(spacing: 1.4em)'],
  minimal: ['#set page(margin: 3cm)', '#set text(size: 10pt)', '#show heading: set text(size: 1.1em, weight: "semibold")'],
}

export function buildSetup(s) {
  const c = (key) => changed(s, key)
  const footerWithNumber = c('footer') && c('numbering')
  const lines = [
    ...(STYLES[s.style] ?? []),
    setLine('page', [
      c('paper') && `paper: ${str(s.paper)}`,
      c('flipped') && 'flipped: true',
      c('margin') && `margin: ${s.margin}cm`,
      c('columns') && `columns: ${s.columns}`,
      c('fill') && `fill: ${s.fill}`,
      c('header') && `header: ${str(s.header)}`,
      footerWithNumber
        ? `footer: context { ${str(s.footer)}; h(1fr); counter(page).display(${str(s.numbering)}, both: ${s.numbering.includes('/')}) }`
        : c('footer') && `footer: ${str(s.footer)}`,
      !footerWithNumber && c('numbering') && `numbering: ${str(s.numbering)}`,
    ]),
    setLine('text', [
      c('font') && `font: ${str(s.font)}`,
      c('size') && `size: ${s.size}pt`,
      c('lang') && `lang: ${str(s.lang)}`,
      c('hyphenate') && 'hyphenate: true',
    ]),
    setLine('par', [
      c('justify') && 'justify: true',
      c('leading') && `leading: ${s.leading}em`,
      c('indent') && `first-line-indent: ${s.indent}em`,
      c('spacing') && `spacing: ${s.spacing}em`,
    ]),
    setLine('heading', [c('headingNumbering') && `numbering: ${str(s.headingNumbering)}`]),
    c('centerHeadings') && '#show heading: align.with(center)',
    c('centerTitle') && '#show heading.where(level: 1): align.with(center)',
    setLine('math.equation', [c('equationNumbering') && 'numbering: "(1)"']),
    setLine('document', [
      c('title') && `title: ${str(s.title)}`,
      c('author') && `author: ${str(s.author)}`,
      c('keywords') && `keywords: (${s.keywords.split(',').map((k) => k.trim()).filter(Boolean).map(str).join(', ')}${s.keywords.includes(',') ? '' : ','})`,
    ]),
  ].filter(Boolean)
  return lines.join('\n')
}

export function readSetup(source) {
  const m = BLOCK.exec(source)
  return { ...DEFAULTS, ...(m ? JSON.parse(m[1]) : {}) }
}

export function applySetup(source, settings) {
  const body = source.replace(BLOCK, '')
  const lines = buildSetup(settings)
  if (!lines) return body
  const saved = Object.fromEntries(Object.keys(DEFAULTS).filter((k) => changed(settings, k)).map((k) => [k, settings[k]]))
  return `${START}${JSON.stringify(saved)} — edit with the Page setup button\n${lines}\n${END}\n${body}`
}

// #set rules outside the managed block; they come later, so they override the dialog.
export function conflicts(source) {
  const m = BLOCK.exec(source)
  const skipUntil = m ? m.index + m[0].length : 0
  const out = []
  let pos = 0
  source.split('\n').forEach((line, i) => {
    const rule = pos >= skipUntil && /^\s*#set\s+(page|text|par|heading|document)\b/.exec(line)?.[1]
    if (rule) out.push({ rule, line: i + 1 })
    pos += line.length + 1
  })
  return out
}

// Smallest single replacement turning a into b (keeps the cursor and undo history sensible).
export function minimalChange(a, b) {
  let start = 0
  while (start < a.length && start < b.length && a[start] === b[start]) start++
  let endA = a.length
  let endB = b.length
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA--
    endB--
  }
  return { from: start, to: endA, insert: b.slice(start, endB) }
}
