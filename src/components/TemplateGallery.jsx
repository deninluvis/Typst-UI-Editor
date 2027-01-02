import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { TEMPLATES } from '../data/templates.js'
import { renderSvg } from '../lib/typst.js'

const pictures = new Map() // template name → SVG, made once per visit
const title = (name) => name[0].toUpperCase() + name.slice(1)

// Every template with a picture of its first page. Pictures are made one at a time when the gallery opens.
export default function TemplateGallery({ open, onPick, onClose }) {
  const ref = useRef(null)
  const [, redraw] = useState(0)
  useEffect(() => {
    const d = ref.current
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
    if (!open) return
    let live = true
    ;(async () => {
      for (const t of TEMPLATES) {
        if (!live) return
        if (pictures.has(t.name)) continue
        pictures.set(t.name, await renderSvg(t.text).catch(() => ''))
        redraw((n) => n + 1)
      }
    })()
    return () => { live = false }
  }, [open])

  return (
    <dialog ref={ref} className="setup gallery" aria-labelledby="gallery-title" onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      <header>
        <h2 id="gallery-title">New from template</h2>
        <button className="tool" aria-label="Close" title="Close" onClick={onClose}><X size={18} /></button>
      </header>
      <ul className="gallery-grid">
        {TEMPLATES.map((t) => (
          <li key={t.name}>
            <button onClick={() => onPick(t)} aria-label={`New ${title(t.name)} document`}>
              <span className="gallery-picture" dangerouslySetInnerHTML={{ __html: pictures.get(t.name) ?? '' }} />
              <span>{title(t.name)}</span>
            </button>
          </li>
        ))}
      </ul>
    </dialog>
  )
}
