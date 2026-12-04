import { useEffect, useRef, useState } from 'react'
import Toolbar from './components/Toolbar.jsx'
import SourceEditor from './components/SourceEditor.jsx'
import Preview from './components/Preview.jsx'
import { renderPdf, renderSvg } from './lib/typst.js'
import { wrap } from './lib/wrap.js'
import STARTER from './data/starter.typ?raw'

export default function App() {
  const [source, setSource] = useState(() => localStorage.getItem('doc') ?? STARTER)
  const [svg, setSvg] = useState('')
  const [error, setError] = useState('')
  const textRef = useRef(null)

  useEffect(() => {
    localStorage.setItem('doc', source)
    const t = setTimeout(() => {
      renderSvg(source).then(
        (out) => { setSvg(out); setError('') },
        (e) => setError(String(e)), // keep last good preview visible
      )
    }, 300)
    return () => clearTimeout(t)
  }, [source])

  function applyTool(tool) {
    const el = textRef.current
    const r = wrap(source, el.selectionStart, el.selectionEnd, tool)
    setSource(r.text)
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(r.selStart, r.selEnd)
    })
  }

  async function downloadPdf() {
    try {
      const pdf = await renderPdf(source)
      const url = URL.createObjectURL(new Blob([pdf], { type: 'application/pdf' }))
      Object.assign(document.createElement('a'), { href: url, download: 'document.pdf' }).click()
      URL.revokeObjectURL(url)
    } catch (e) {
      setError(String(e))
    }
  }

  return (
    <div className="app">
      <Toolbar onTool={applyTool} onDownload={downloadPdf} />
      <main className="panes">
        <SourceEditor textRef={textRef} value={source} onChange={setSource} onTool={applyTool} />
        <Preview svg={svg} error={error} />
      </main>
    </div>
  )
}
