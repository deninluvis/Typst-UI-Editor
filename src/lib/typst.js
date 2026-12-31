import { $typst, TypstSnippet } from '@myriaddreamin/typst.ts/contrib/snippet'
import { FetchPackageRegistry } from '@myriaddreamin/typst.ts/fs/package'
import compilerWasm from '@myriaddreamin/typst-ts-web-compiler/wasm?url'
import rendererWasm from '@myriaddreamin/typst-ts-renderer/wasm?url'

// The compiler (about 28 MB) and renderer are separate .wasm files, fetched as soon as this module loads,
// so the page can draw while they download, and the browser compiles them as they stream in.
const compilerModule = fetch(compilerWasm)
const rendererModule = fetch(rendererWasm)
$typst.setCompilerInitOptions({ getModule: () => compilerModule })
$typst.setRendererInitOptions({ getModule: () => rendererModule })

// The compiler handles one job at a time, so every call waits for the previous one.
let queue = Promise.resolve()
const enqueue = (job) => (queue = queue.catch(() => {}).then(job))

export const renderSvg = (source) => enqueue(() => $typst.svg({ mainContent: source }))
export const renderPdf = (source) => enqueue(() => $typst.pdf({ mainContent: source }))
// Makes a file (e.g. an image) available to the document at `path`, like "/images/cat.png".
// `bytes` may be a Promise; it is awaited inside the queue so later compiles see the file.
export const addFile = (path, bytes) => enqueue(async () => $typst.mapShadow(path, await bytes))
export const removeFile = (path) => enqueue(() => $typst.unmapShadow(path))
// Packages (#import "@preview/…") are downloaded once and kept in the Cache API, so documents using them work offline.
// The compiler downloads with synchronous requests, which a service worker never sees, so the cache lives here.
const PACKAGE_CACHE = 'typst-packages'
const packages = new Map() // tarball URL → bytes
const download = FetchPackageRegistry.prototype.pullPackageData
FetchPackageRegistry.prototype.pullPackageData = function (spec) {
  const url = this.resolvePath(spec)
  if (packages.has(url)) return packages.get(url)
  let bytes
  try {
    bytes = download.call(this, spec)
  } catch {
    return undefined // offline: Typst reports the package as not found
  }
  if (bytes) {
    packages.set(url, bytes)
    globalThis.caches?.open(PACKAGE_CACHE).then((c) => c.put(url, new Response(bytes))).catch(() => {})
  }
  return bytes
}

let started = false
// Call once, before anything else: Typst reads fonts and the package registry when the compiler starts.
// `fonts`: uploaded font files as bytes.
export function startCompiler(fonts) {
  if (started) return
  started = true
  if (fonts.length) $typst.use(TypstSnippet.preloadFonts(fonts))
  $typst.use(TypstSnippet.fetchPackageRegistry()) // explicit: any font provider switches the default registry off
  enqueue(async () => {
    try {
      const cache = await caches.open(PACKAGE_CACHE)
      for (const req of await cache.keys()) packages.set(req.url, new Uint8Array(await (await cache.match(req)).arrayBuffer()))
    } catch {
      // no Cache API (insecure context): packages are downloaded each session
    }
  })
}

// Appended to the document to record where each outline heading lands: [{ page, y }] with y in pt.
const QUERY_SNIPPET =
  '\n#context [#metadata(query(heading.where(outlined: true)).map(h => { let p = h.location().position(); (page: p.page, y: p.y.pt()) })) <__headings>]'

export const queryHeadings = (source) =>
  enqueue(async () => {
    const compiler = await $typst.getCompiler()
    compiler.addSource('/query.typ', source + QUERY_SNIPPET)
    return compiler.runWithWorld({ mainFilePath: '/query.typ' }, async (world) => {
      const { hasError } = await world.compile()
      if (hasError) throw new Error('document has errors')
      return (await world.query({ selector: '<__headings>', field: 'value' }))[0]
    })
  })

// Structured errors and warnings for the editor: [{ range: "line:col-line:col" (0-based), message, severity }].
export const queryDiagnostics = (source) =>
  enqueue(async () => {
    const compiler = await $typst.getCompiler()
    compiler.addSource('/diag.typ', source)
    const result = await compiler.runWithWorld({ mainFilePath: '/diag.typ' }, (world) => world.compile({ diagnostics: 'full' }))
    return result.diagnostics ?? []
  })
