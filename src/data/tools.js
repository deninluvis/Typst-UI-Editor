// Toolbar buttons, shown in order and split into groups.
// Selected text (or placeholder) is placed between `before` and `after`. `key` is the Ctrl/Cmd shortcut.
export const TOOLS = [
  { group: 'text', title: 'Bold (Ctrl+B)', label: 'B', before: '*', after: '*', placeholder: 'bold', key: 'b' },
  { group: 'text', title: 'Italic (Ctrl+I)', label: 'I', before: '_', after: '_', placeholder: 'italic', key: 'i' },
  { group: 'text', title: 'Inline code', label: '</>', before: '`', after: '`', placeholder: 'code' },
  { group: 'heading', title: 'Heading 1', label: 'H1', before: '\n= ', after: '\n', placeholder: 'Heading' },
  { group: 'heading', title: 'Heading 2', label: 'H2', before: '\n== ', after: '\n', placeholder: 'Heading' },
  { group: 'list', title: 'Bullet list', label: '•', before: '\n- ', after: '', placeholder: 'item' },
  { group: 'list', title: 'Numbered list', label: '1.', before: '\n+ ', after: '', placeholder: 'item' },
  { group: 'insert', title: 'Inline math', label: '∑', before: '$', after: '$', placeholder: 'x^2' },
  { group: 'insert', title: 'Block math', label: '∑ ⏎', before: '\n$ ', after: ' $\n', placeholder: 'x^2' },
  { group: 'insert', title: 'Link', label: 'Link', before: '#link("https://")[', after: ']', placeholder: 'text' },
  { group: 'insert', title: 'Table', label: '▦', before: '\n#table(columns: 2,\n  [*A*], [*B*],\n  [', after: '], [2],\n)\n', placeholder: '1' },
  { group: 'insert', title: 'Page break', label: '⤓', before: '\n#pagebreak()\n', after: '', placeholder: '' },
]
