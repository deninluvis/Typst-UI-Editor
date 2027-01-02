import {
  AlignCenter, AlignJustify, AlignLeft, AlignRight, Asterisk, BookA, CaseLower, CaseSensitive, CaseUpper,
  Highlighter, MoveHorizontal, MoveVertical, Quote, Strikethrough, Subscript, Superscript, Underline, WrapText, Baseline,
} from 'lucide-react'

// Fonts Typst loads in the browser. Custom fonts come with the asset manager (roadmap section 6).
// Quick inserts: the format bar's Insert picker.
export const QUICK = {
  "Today's date": '#datetime.today().display("[day] [month repr:long] [year]")',
  'Page number': '#context counter(page).display()',
  'Page count': '#context counter(page).final().first()',
  'Signature line': '\n#v(2em)\n#line(length: 6cm)\nName\n',
}

export const FONTS = ['Libertinus Serif', 'New Computer Modern', 'DejaVu Sans Mono']
export const SIZES = [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 32, 36]
// Typst's built-in colour names.
export const COLORS = ['black', 'gray', 'red', 'maroon', 'orange', 'yellow', 'olive', 'green', 'teal', 'aqua', 'blue', 'navy', 'purple', 'fuchsia']
export const CODE_LANGS = ['python', 'javascript', 'typescript', 'rust', 'c', 'cpp', 'java', 'go', 'bash', 'json', 'html', 'css', 'sql', 'typst']

// One of font / size / fill → a tool that wraps the selection in #text(...)[...].
export function textTool({ font, size, fill }) {
  const arg = font ? `font: "${font}"` : size ? `size: ${size}pt` : `fill: ${fill}`
  return { before: `#text(${arg})[`, after: ']', placeholder: 'text' }
}

export const codeBlockTool = (lang) => ({ before: `\n\`\`\`${lang}\n`, after: '\n```\n', placeholder: 'code' })

const wrapIn = (fn) => ({ before: `#${fn}[`, after: ']', placeholder: 'text' })

export const FORMAT_TOOLS = [
  { group: 'deco', title: 'Underline', icon: Underline, ...wrapIn('underline') },
  { group: 'deco', title: 'Strikethrough', icon: Strikethrough, ...wrapIn('strike') },
  { group: 'deco', title: 'Overline', icon: Baseline, ...wrapIn('overline') },
  { group: 'deco', title: 'Highlight', icon: Highlighter, ...wrapIn('highlight') },
  { group: 'script', title: 'Superscript', icon: Superscript, ...wrapIn('super') },
  { group: 'script', title: 'Subscript', icon: Subscript, ...wrapIn('sub') },
  { group: 'case', title: 'Small caps', icon: CaseSensitive, ...wrapIn('smallcaps') },
  { group: 'case', title: 'UPPERCASE', icon: CaseUpper, ...wrapIn('upper') },
  { group: 'case', title: 'lowercase', icon: CaseLower, ...wrapIn('lower') },
  { group: 'align', title: 'Align left', icon: AlignLeft, before: '#align(left)[\n', after: '\n]', placeholder: 'text', lines: true },
  { group: 'align', title: 'Align centre', icon: AlignCenter, before: '#align(center)[\n', after: '\n]', placeholder: 'text', lines: true },
  { group: 'align', title: 'Align right', icon: AlignRight, before: '#align(right)[\n', after: '\n]', placeholder: 'text', lines: true },
  { group: 'align', title: 'Justify', icon: AlignJustify, before: '#[\n#set par(justify: true)\n', after: '\n]', placeholder: 'text', lines: true },
  { group: 'block', title: 'Line break', icon: WrapText, before: ' \\\n', after: '', placeholder: '' },
  { group: 'block', title: 'Quote', icon: Quote, before: '#quote(block: true, attribution: [Author])[', after: ']', placeholder: 'quote' },
  { group: 'block', title: 'Footnote', icon: Asterisk, before: '#footnote[', after: ']', placeholder: 'note' },
  { group: 'block', title: 'Term list', icon: BookA, before: '\n/ Term: ', after: '', placeholder: 'description' },
  { group: 'space', title: 'Vertical space', icon: MoveVertical, before: '\n#v(1em)\n', after: '', placeholder: '' },
  { group: 'space', title: 'Horizontal space', icon: MoveHorizontal, before: '#h(1em)', after: '', placeholder: '' },
]

// Figures with a caption and a label, ready to reference with @label.
export const FIGURES = {
  'Image figure': '\n#figure(\n  rect(width: 80%, height: 3cm, fill: luma(230)),\n  caption: [Caption],\n) <fig:name>\n',
  'Table figure': '\n#figure(\n  table(columns: 2, [*A*], [*B*], [1], [2]),\n  caption: [Caption],\n) <tab:name>\n',
  'Code figure': '\n#figure(\n  ```python\n  print("hello")\n  ```,\n  caption: [Caption],\n) <code:name>\n',
}

export const CONTENTS = {
  'Table of contents': '\n#outline()\n',
  'List of figures': '\n#outline(title: [List of Figures], target: figure.where(kind: image))\n',
  'List of tables': '\n#outline(title: [List of Tables], target: figure.where(kind: table))\n',
}

// Bibliography styles built into Typst: [style name, label].
export const BIB_STYLES = [
  ['apa', 'APA'], ['ieee', 'IEEE'], ['chicago-author-date', 'Chicago (author-date)'], ['chicago-notes', 'Chicago (notes)'],
  ['mla', 'MLA'], ['harvard-cite-them-right', 'Harvard'], ['vancouver', 'Vancouver'], ['nature', 'Nature'],
  ['american-chemical-society', 'ACS'], ['springer-basic-author-date', 'Springer'],
]

export const insertTool = (text) => ({ before: text, after: '', placeholder: '' })
export const labelTool = { before: ' <', after: '>', placeholder: 'label' }
