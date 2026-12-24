// Citation keys in a .bib (BibTeX) or .yml (Hayagriva) source file, for the Cite picker.
export function bibKeys(text, ext) {
  const re = ext === 'bib' ? /@(\w+)\s*\{\s*([^,\s{}]+)\s*,/g : /^()([^\s#:][^:]*):\s*$/gm
  return [...text.matchAll(re)].filter((m) => !/^(string|comment|preamble)$/i.test(m[1])).map((m) => m[2].trim())
}

export const bibliographyCall = (paths, style) =>
  `#bibliography(${paths.length === 1 ? `"${paths[0]}"` : `(${paths.map((p) => `"${p}"`).join(', ')})`}, style: "${style}")`
