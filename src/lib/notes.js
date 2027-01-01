// `// comments` in a document, listed as notes. Skips URLs (https://) and the page-setup block.
export function notesOf(text) {
  const notes = []
  let pos = 0
  let inSetup = false
  text.split('\n').forEach((line, i) => {
    if (line.startsWith('// page-setup ')) inSetup = true
    const m = !inSetup && /(^|[^:/])\/\/\s*(.*)$/.exec(line)
    if (m && m[2].trim()) notes.push({ line: i + 1, text: m[2].trim(), pos: pos + m.index + m[1].length })
    if (line.startsWith('// end page-setup')) inSetup = false
    pos += line.length + 1
  })
  return notes
}
