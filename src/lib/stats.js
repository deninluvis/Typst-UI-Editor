// Counts words in the text, ignoring lines that are Typst code (#set, #show, …).
export function wordCount(source) {
  return source.replace(/^\s*#.*$/gm, '').match(/[\p{L}\p{N}]+/gu)?.length ?? 0
}
