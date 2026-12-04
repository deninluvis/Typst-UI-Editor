import { ZoomIn, ZoomOut } from 'lucide-react'

export default function Preview({ svg, error, zoom, onZoom, words }) {
  return (
    <section className="preview-pane">
      <div className="preview">
        {error && <pre className="error">{error}</pre>}
        {svg
          ? <div className="pages" style={{ width: `${zoom}%` }} dangerouslySetInnerHTML={{ __html: svg }} />
          : <p className="loading">Loading Typst…</p>}
      </div>
      <footer className="statusbar">
        <span>{words} {words === 1 ? 'word' : 'words'}</span>
        <span className="zoom">
          <button className="tool" title="Zoom out" aria-label="Zoom out" onClick={() => onZoom(-10)} disabled={zoom <= 50}><ZoomOut size={15} /></button>
          <span>{zoom}%</span>
          <button className="tool" title="Zoom in" aria-label="Zoom in" onClick={() => onZoom(10)} disabled={zoom >= 200}><ZoomIn size={15} /></button>
        </span>
      </footer>
    </section>
  )
}
