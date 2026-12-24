// Counts words in the text, ignoring lines that are Typst code (#set, #show, …).
export function wordCount(source) {
  return source.replace(/^\s*#.*$/gm, '').match(/[\p{L}\p{N}]+/gu)?.length ?? 0
}

// Pages (from the preview), words, characters of prose (no code lines, heading marks or line breaks), reading time at 200 words a minute.
export function docStats(source, pages) {
  const prose = source.replace(/^\s*#.*$/gm, '').replace(/^\s*=+\s*/gm, '').replace(/\n/g, '')
  const words = wordCount(source)
  return { pages, words, characters: prose.length, minutes: Math.max(1, Math.ceil(words / 200)) }
}
