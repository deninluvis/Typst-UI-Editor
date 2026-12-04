// Pages of the preview SVG (for PNG export, thumbnails and scrolling) and the heading outline of the source.

// [{ y, width, height }] in pt for each g.typst-page.
export const pageBoxes = (svg) =>
  [...svg.matchAll(/<g class="typst-page" transform="translate\([^,]+,\s*([-\d.]+)\)"[^>]*data-page-width="([\d.]+)" data-page-height="([\d.]+)"/g)]
    .map(([, y, width, height]) => ({ y: Number(y), width: Number(width), height: Number(height) }))

// An SVG drawn as an image must be strict XML and free of HTML: drop the text-selection layer and the script.
export const forRaster = (svg) => svg.replace(/<(foreignObject|script)[\s\S]*?<\/\1>/g, '')

const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

export const standaloneHtml = (title, svg) => `<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(title)}</title>
<style>body{margin:0;background:#e5e7eb}svg{display:block;max-width:900px;width:100%;height:auto;margin:24px auto;background:#fff}</style>
</head><body>${svg}</body></html>
`

// [{ level, text, line }] for every `=` heading outside ``` raw blocks (same rule as jump.js headingLine).
export function outlineOf(source) {
  let raw = false
  const out = []
  source.split('\n').forEach((l, i) => {
    if (/^\s*```/.test(l)) raw = !raw
    const m = !raw && /^\s*(=+)\s+(.*?)\s*(<[\w:.-]+>)?\s*$/.exec(l)
    if (m) out.push({ level: m[1].length, text: m[2], line: i + 1 })
  })
  return out
}

// One page as a PNG Blob, `scale` pixels per pt. Browser only.
export async function rasterPage(svg, box, scale) {
  const url = URL.createObjectURL(new Blob([forRaster(svg)], { type: 'image/svg+xml' }))
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(box.width * scale), height: Math.round(box.height * scale) })
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(img, 0, box.y, box.width, box.height, 0, 0, canvas.width, canvas.height)
    return await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
  } finally {
    URL.revokeObjectURL(url)
  }
}
