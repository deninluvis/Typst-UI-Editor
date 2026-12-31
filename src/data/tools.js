import { Bold, Code, Heading1, Heading2, Italic, Link, List, ListOrdered, SeparatorHorizontal, Sigma, SquareSigma, Table } from 'lucide-react'

// Formatting buttons, shown in order and split into groups.
// Selected text (or placeholder) is placed between `before` and `after`. `key` is the default Ctrl/Cmd shortcut
// (Settings can change it, see lib/shortcuts.js).
export const TOOLS = [
  { group: 'text', title: 'Bold', icon: Bold, before: '*', after: '*', placeholder: 'bold', key: 'b' },
  { group: 'text', title: 'Italic', icon: Italic, before: '_', after: '_', placeholder: 'italic', key: 'i' },
  { group: 'text', title: 'Inline code', icon: Code, before: '`', after: '`', placeholder: 'code' },
  { group: 'heading', title: 'Heading 1', icon: Heading1, before: '\n= ', after: '\n', placeholder: 'Heading' },
  { group: 'heading', title: 'Heading 2', icon: Heading2, before: '\n== ', after: '\n', placeholder: 'Heading' },
  { group: 'list', title: 'Bullet list', icon: List, before: '\n- ', after: '', placeholder: 'item' },
  { group: 'list', title: 'Numbered list', icon: ListOrdered, before: '\n+ ', after: '', placeholder: 'item' },
  { group: 'insert', title: 'Inline math', icon: Sigma, before: '$', after: '$', placeholder: 'x^2' },
  { group: 'insert', title: 'Block math', icon: SquareSigma, before: '\n$ ', after: ' $\n', placeholder: 'x^2' },
  { group: 'insert', title: 'Link', icon: Link, before: '#link("https://")[', after: ']', placeholder: 'text' },
  { group: 'insert', title: 'Table', icon: Table, before: '\n#table(columns: 2,\n  [*A*], [*B*],\n  [', after: '], [2],\n)\n', placeholder: '1' },
  { group: 'insert', title: 'Page break', icon: SeparatorHorizontal, before: '\n#pagebreak()\n', after: '', placeholder: '' },
]
