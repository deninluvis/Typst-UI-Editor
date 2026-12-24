// Project files: what kind each file is, what to insert for it, document paths for #include, and .zip export/import.
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'
import { docTitle } from './docs.js'
import { dataUrlBytes } from './files.js'

// The family name Typst matches in #set text(font: …): typographic family (name ID 16), else family (ID 1).
export function fontFamily(bytes) {
  try {
    const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
    const tag = (at) => String.fromCharCode(...bytes.subarray(at, at + 4))
    for (let i = 0; i < v.getUint16(4); i++) {
      if (tag(12 + 16 * i) !== 'name') continue
      const table = v.getUint32(12 + 16 * i + 8)
      const strings = table + v.getUint16(table + 4)
      const names = {}
      for (let j = 0; j < v.getUint16(table + 2); j++) {
        const r = table + 6 + 12 * j
        const [platform, id, len, off] = [v.getUint16(r), v.getUint16(r + 6), v.getUint16(r + 8), v.getUint16(r + 10)]
        if ((id !== 1 && id !== 16) || names[id]) continue
        const raw = bytes.subarray(strings + off, strings + off + len)
        names[id] = platform === 1 ? String.fromCharCode(...raw) : new TextDecoder('utf-16be').decode(raw)
      }
      return names[16] || names[1] || null
    }
  } catch {
    // not a font we can read
  }
  return null
}

export function fileKind(path) {
  const ext = path.split('.').pop().toLowerCase()
  if (['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp'].includes(ext)) return 'image'
  if (['ttf', 'otf'].includes(ext)) return 'font'
  if (ext === 'typ') return 'typst'
  if (ext === 'bib' || (['yml', 'yaml'].includes(ext) && !path.startsWith('/data/'))) return 'source'
  if (['csv', 'json', 'yml', 'yaml', 'toml', 'xml'].includes(ext)) return 'data'
  return 'other'
}

// Where an uploaded file goes. YAML uploaded here is data; Hayagriva sources come in through "Add sources".
export function folderFor(name) {
  const kind = fileKind(`/data/${name}`)
  return kind === 'image' ? '/images/' : kind === 'font' ? '/fonts/' : kind === 'data' ? '/data/' : '/'
}

const READERS = { csv: 'csv', json: 'json', yml: 'yaml', yaml: 'yaml', toml: 'toml', xml: 'xml' }

// Markup that uses the file. `family` is the font's name, for fonts.
export function insertFor(path, family) {
  const ext = path.split('.').pop().toLowerCase()
  switch (fileKind(path)) {
    case 'image': return `\n#image("${path}", width: 80%)\n`
    case 'font': return `#set text(font: "${family}")\n`
    case 'source': return `\n#bibliography("${path}")\n`
    case 'typst': return `\n#include "${path}"\n`
    case 'data': return ext === 'csv'
      ? `\n#let rows = csv("${path}")\n#table(columns: rows.first().len(), ..rows.flatten())\n`
      : `\n#let data = ${READERS[ext]}("${path}")\n`
    default: return `\n#read("${path}")\n`
  }
}

const slug = (text) => docTitle(text).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'untitled'

// Each document is available to the others at /<title-slug>.typ, for #include and #import.
export function docPaths(docs) {
  const seen = {}
  return Object.fromEntries(docs.map((d) => {
    const base = slug(d.text)
    seen[base] = (seen[base] ?? 0) + 1
    return [d.id, `/${base}${seen[base] > 1 ? `-${seen[base]}` : ''}.typ`]
  }))
}

// documents/<slug>.typ for every document, files/<path> for every project file.
export function projectZip(docs, files) {
  const paths = docPaths(docs)
  const entries = Object.fromEntries(docs.map((d) => [`documents${paths[d.id]}`, strToU8(d.text)]))
  for (const [path, url] of Object.entries(files)) entries[`files${path}`] = dataUrlBytes(url)
  return zipSync(entries)
}

// Paths whose last change is not in storage, after a save of the `changed` paths succeeded or failed.
export const stillUnsaved = (unsaved, changed, ok) =>
  [...unsaved.filter((p) => !changed.includes(p)), ...(ok ? [] : changed)]

function unzip(bytes) {
  try {
    return unzipSync(bytes)
  } catch {
    throw new Error('it is not a .zip file, or it is damaged')
  }
}

// → { docs: [text], files: { path: bytes } }. Loose .typ files count as documents, other loose files as files.
// Throws an Error whose message can be shown when there is nothing to import.
export function readProjectZip(bytes) {
  const out = { docs: [], files: {} }
  for (const [name, data] of Object.entries(unzip(bytes))) {
    if (name.endsWith('/')) continue
    if (name.endsWith('.typ') && !name.startsWith('files/')) out.docs.push(strFromU8(data))
    else out.files[`/${name.replace(/^files\//, '')}`] = data
  }
  if (!out.docs.length && !Object.keys(out.files).length) throw new Error('it has no files in it')
  return out
}
