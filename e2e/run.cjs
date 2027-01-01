// Runs every browser test against the built app (npm run build first) and fails if any check fails.
// Usage: npm run e2e [-- t7 t19]   (names of test files, without .cjs, to run only those)
const { spawn, spawnSync } = require('node:child_process')
const { readdirSync } = require('node:fs')
const path = require('node:path')

const only = process.argv.slice(2)
const tests = readdirSync(__dirname)
  .filter((f) => /^(full|t\d+)\.cjs$/.test(f) && (!only.length || only.includes(f.replace('.cjs', ''))))
  .sort((a, b) => (Number(a.match(/\d+/)?.[0]) || 0) - (Number(b.match(/\d+/)?.[0]) || 0))

const server = spawn('npx', ['vite', 'preview', '--port', '4173', '--strictPort'], { cwd: path.join(__dirname, '..'), stdio: 'ignore', detached: true }) // own process group, so the kill below also stops vite
let failed = 0
const up = async () => {
  for (let i = 0; i < 60; i++) {
    if (await fetch('http://localhost:4173').then((r) => r.ok, () => false)) return
    await new Promise((r) => setTimeout(r, 500))
  }
  throw new Error('vite preview did not start')
}
;(async () => {
try {
  await up()
  for (const file of tests) {
    const run = spawnSync(process.execPath, ['-r', path.join(__dirname, 'setup.cjs'), path.join(__dirname, file)], { encoding: 'utf8', timeout: 300000 })
    const out = (run.stdout ?? '') + (run.stderr ?? '')
    const passes = (out.match(/^PASS /gm) ?? []).length
    const fails = out.split('\n').filter((l) => l.startsWith('FAIL '))
    const crashed = run.status !== 0 || run.error
    console.log(`${fails.length || crashed ? '✗' : '✓'} ${file}: ${passes} passed${fails.length ? `, ${fails.length} failed` : ''}${crashed ? ' (crashed)' : ''}`)
    for (const l of fails) console.log('    ' + l)
    if (crashed) console.log(out.split('\n').filter((l) => /Error|at .*\.cjs/.test(l)).slice(0, 6).map((l) => '    ' + l).join('\n'))
    if (fails.length || crashed) failed++
  }
} finally {
  process.kill(-server.pid)
}
console.log(failed ? `\n${failed} of ${tests.length} test files failed` : `\nAll ${tests.length} test files passed`)
process.exit(failed ? 1 : 0)
})()
