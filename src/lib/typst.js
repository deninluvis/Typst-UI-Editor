import { $typst, TypstSnippet } from '@myriaddreamin/typst-all-in-one.ts'

// The compiler handles one job at a time, so every call waits for the previous one.
let queue = Promise.resolve()
const enqueue = (job) => (queue = queue.catch(() => {}).then(job))

export const renderSvg = (source) => enqueue(() => $typst.svg({ mainContent: source }))
export const renderPdf = (source) => enqueue(() => $typst.pdf({ mainContent: source }))
// Makes a file (e.g. an image) available to the document at `path`, like "/images/cat.png".
// `bytes` may be a Promise; it is awaited inside the queue so later compiles see the file.
export const addFile = (path, bytes) => enqueue(async () => $typst.mapShadow(path, await bytes))
export const removeFile = (path) => enqueue(() => $typst.unmapShadow(path))
// Uploaded fonts. Typst reads fonts once, when the compiler starts, so call this before anything else.
export const preloadFonts = (list) => list.length && $typst.use(TypstSnippet.preloadFonts(list))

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
