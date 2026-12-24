// Labels (<name>) defined in the document, for the reference picker.
// shortcut: labels inside comments are still listed; parse with Typst if that matters.
export function findLabels(source) {
  const text = source
    .replace(/```[\s\S]*?```/g, '')
    .replace(/`[^`\n]*`/g, '')
    .replace(/(?<!\\)\$[\s\S]*?(?<!\\)\$/g, '')
  return [...new Set([...text.matchAll(/(?<!\\)<([A-Za-z_][\w:.-]*)>/g)].map((m) => m[1]))]
}
