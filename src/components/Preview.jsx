import { Moon, Sun, ZoomIn, ZoomOut } from 'lucide-react'

// Reports clicks as (y in SVG pt, top offset of each page) so the app can find the heading above it.
function pageClick(ev, onPageClick) {
  const svg = ev.currentTarget.querySelector('svg')
  if (!svg) return
  const y = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(svg.getScreenCTM().inverse()).y
  const offsets = [...svg.querySelectorAll('g.typst-page')].map((g) => Number(/translate\([^,]+,\s*([-\d.]+)/.exec(g.getAttribute('transform'))?.[1] ?? 0))
  onPageClick(y, offsets)
}

export default function Preview({ svg, error, problems = [], onProblem, zoom, onZoom, stats, goal, onGoal, dark, onDark, onPageClick }) {
  return (
    <section className="preview-pane">
      <div className="preview">
        {error && <pre className="error">{error}</pre>}
        {problems.length > 0 && (
          <ul className="error problems" aria-label="Problems">
            {problems.map((p, i) => (
              <li key={i}>
                <button onClick={() => onProblem(p.line)}>
                  <strong>Line {p.line + 1}{p.severity === 'warning' ? ' (warning)' : ''}:</strong> {p.text}
                  {p.text !== p.original && <small>{p.original}</small>}
                </button>
              </li>
            ))}
          </ul>
        )}
        {svg
          ? <div
              className={`pages ${dark ? 'dark' : ''}`}
              title="Click to jump to this section in the source"
              style={{ width: `${zoom}%` }}
              onClick={(ev) => pageClick(ev, onPageClick)}
              dangerouslySetInnerHTML={{ __html: svg }}
            />
          : !error && !problems.length && <p className="loading">Loading Typst…</p>}
      </div>
      <footer className="statusbar">
        <span className="stats">
          <span>{stats.pages} {stats.pages === 1 ? 'page' : 'pages'}</span>
          <button className="goal" title="Set a word goal" onClick={onGoal}>
            {goal ? `${stats.words} / ${goal} words` : `${stats.words} ${stats.words === 1 ? 'word' : 'words'}`}
            {goal > 0 && <progress max={goal} value={Math.min(stats.words, goal)} aria-label="Word goal progress" />}
          </button>
          <span>{stats.characters.toLocaleString()} characters</span>
          <span>{stats.minutes} min read</span>
        </span>
        <span className="zoom">
          <button className="tool" title={dark ? 'Light pages' : 'Dark pages (the PDF stays white)'} aria-label="Dark pages" aria-pressed={!!dark} onClick={onDark}>{dark ? <Sun size={15} /> : <Moon size={15} />}</button>
          <button className="tool" title="Zoom out" aria-label="Zoom out" onClick={() => onZoom(-10)} disabled={zoom <= 50}><ZoomOut size={15} /></button>
          <span>{zoom}%</span>
          <button className="tool" title="Zoom in" aria-label="Zoom in" onClick={() => onZoom(10)} disabled={zoom >= 200}><ZoomIn size={15} /></button>
        </span>
      </footer>
    </section>
  )
}
