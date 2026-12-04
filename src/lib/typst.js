import { $typst } from '@myriaddreamin/typst-all-in-one.ts'

// The compiler handles one job at a time, so every call waits for the previous one.
let queue = Promise.resolve()
const enqueue = (job) => (queue = queue.catch(() => {}).then(job))

export const renderSvg = (source) => enqueue(() => $typst.svg({ mainContent: source }))
export const renderPdf = (source) => enqueue(() => $typst.pdf({ mainContent: source }))
