import { $typst } from '@myriaddreamin/typst-all-in-one.ts'

// The compiler handles one job at a time, so every call waits for the previous one.
let queue = Promise.resolve()
const enqueue = (job) => (queue = queue.catch(() => {}).then(job))

export const renderSvg = (source) => enqueue(() => $typst.svg({ mainContent: source }))
export const renderPdf = (source) => enqueue(() => $typst.pdf({ mainContent: source }))
// Makes a file (e.g. an image) available to the document at `path`, like "/images/cat.png".
// `bytes` may be a Promise; it is awaited inside the queue so later compiles see the file.
export const addFile = (path, bytes) => enqueue(async () => $typst.mapShadow(path, await bytes))
