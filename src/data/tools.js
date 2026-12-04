// Toolbar buttons: selected text (or placeholder) is placed between `before` and `after`.
// `key` is the Ctrl/Cmd shortcut.
export const TOOLS = [
  { label: 'B', before: '*', after: '*', placeholder: 'bold', key: 'b' },
  { label: 'I', before: '_', after: '_', placeholder: 'italic', key: 'i' },
  { label: 'H1', before: '\n= ', after: '\n', placeholder: 'Heading' },
  { label: 'H2', before: '\n== ', after: '\n', placeholder: 'Heading' },
  { label: '• List', before: '\n- ', after: '', placeholder: 'item' },
  { label: '1. List', before: '\n+ ', after: '', placeholder: 'item' },
  { label: '∑ Inline', before: '$', after: '$', placeholder: 'x^2' },
  { label: '∑ Block', before: '\n$ ', after: ' $\n', placeholder: 'x^2' },
  { label: 'Code', before: '`', after: '`', placeholder: 'code' },
  { label: 'Link', before: '#link("https://")[', after: ']', placeholder: 'text' },
  { label: 'Table', before: '\n#table(columns: 2,\n  [*A*], [*B*],\n  [', after: '], [2],\n)\n', placeholder: '1' },
  { label: 'Page break', before: '\n#pagebreak()\n', after: '', placeholder: '' },
]
