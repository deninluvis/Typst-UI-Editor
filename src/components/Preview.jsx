import { ZoomIn, ZoomOut } from 'lucide-react'

// Reports clicks as (y in SVG pt, top offset of each page) so the app can find the heading above it.
function pageClick(ev, onPageClick) {
  const svg = ev.currentTarget.querySelector('svg')
  if (!svg) return
  const y = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(svg.getScreenCTM().inverse()).y
  const offsets = [...svg.querySelectorAll('g.typst-page')].map((g) => Number(/translate\([^,]+,\s*([-\d.]+)/.exec(g.getAttribute('transform'))?.[1] ?? 0))
  onPageClick(y, offsets)
}

export default function Preview({ svg, error, zoom, onZoom, stats, onPageClick }) {
  return (
    <section className="preview-pane">
      <div className="preview">
        {error && <pre className="error">{error}</pre>}
        {svg
          ? <div
              className="pages"
              title="Click to jump to this section in the source"
              style={{ width: `${zoom}%` }}
              onClick={(ev) => pageClick(ev, onPageClick)}
              dangerouslySetInnerHTML={{ __html: svg }}
            />
          : !error && <p className="loading">Loading Typst…</p>}
      </div>
      <footer className="statusbar">
        <span className="stats">
          <span>{stats.pages} {stats.pages === 1 ? 'page' : 'pages'}</span>
          <span>{stats.words} {stats.words === 1 ? 'word' : 'words'}</span>
          <span>{stats.characters.toLocaleString()} characters</span>
          <span>{stats.minutes} min read</span>
        </span>
        <span className="zoom">
          <button className="tool" title="Zoom out" aria-label="Zoom out" onClick={() => onZoom(-10)} disabled={zoom <= 50}><ZoomOut size={15} /></button>
          <span>{zoom}%</span>
          <button className="tool" title="Zoom in" aria-label="Zoom in" onClick={() => onZoom(10)} disabled={zoom >= 200}><ZoomIn size={15} /></button>
        </span>
      </footer>
    </section>
  )
}
