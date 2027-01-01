// Line-by-line differences between two texts (longest common subsequence).
export function lineDiff(before, after) {
  const a = before.split('\n')
  const b = after.split('\n')
  if (a.length * b.length > 4e6) return [...a.map((line) => ({ type: 'del', line })), ...b.map((line) => ({ type: 'add', line }))] // too big to compare: all changed
  const lcs = Array.from({ length: a.length + 1 }, () => new Uint32Array(b.length + 1))
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) lcs[i][j] = a[i] === b[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1])
  const out = []
  let i = 0
  let j = 0
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) { out.push({ type: 'same', line: a[i] }); i++; j++ }
    else if (j < b.length && (i === a.length || lcs[i][j + 1] >= lcs[i + 1][j])) out.push({ type: 'add', line: b[j++] })
    else out.push({ type: 'del', line: a[i++] })
  }
  return out
}
