// Typst Universe package index (packages.typst.org/preview/index.json): newest versions, search, import line.
export const PACKAGE_INDEX = 'https://packages.typst.org/preview/index.json'

const newer = (a, b) => {
  const [x, y] = [a, b].map((v) => v.split('.').map(Number))
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]
  return false
}

export function latestPackages(index) {
  const best = new Map()
  for (const p of index) if (!best.has(p.name) || newer(p.version, best.get(p.name).version)) best.set(p.name, p)
  return [...best.values()].sort((a, b) => a.name.localeCompare(b.name))
}

export function searchPackages(list, query) {
  const q = query.trim().toLowerCase()
  if (!q) return list
  const inName = list.filter((p) => p.name.toLowerCase().includes(q))
  const inText = list.filter((p) => !inName.includes(p) && `${p.description ?? ''} ${(p.keywords ?? []).join(' ')}`.toLowerCase().includes(q))
  return [...inName, ...inText]
}

export const importLine = (p) => `#import "@preview/${p.name}:${p.version}": *`
