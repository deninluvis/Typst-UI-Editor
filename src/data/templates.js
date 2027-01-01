// Every file in ./templates becomes a template; the number prefix sets the order.
const files = import.meta.glob('./templates/*.typ', { query: '?raw', import: 'default', eager: true })

export const TEMPLATES = Object.entries(files)
  .map(([path, text]) => ({ order: Number(path.match(/(\d+)-/)[1]), name: path.match(/\d+-(\w+)\.typ$/)[1], text }))
  .sort((a, b) => a.order - b.order)
  .map(({ name, text }) => ({ name, text }))
