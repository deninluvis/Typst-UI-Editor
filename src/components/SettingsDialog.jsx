import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'

// App settings. For now only "About"; more settings go in their own fieldsets here.
export default function SettingsDialog({ open, onClose }) {
  const ref = useRef(null)
  useEffect(() => {
    const d = ref.current
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  return (
    <dialog ref={ref} className="setup settings" aria-labelledby="settings-title" onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      <header>
        <h2 id="settings-title">Settings</h2>
        <button className="tool" aria-label="Close" title="Close" onClick={onClose}><X size={18} /></button>
      </header>
      <div className="setup-grid">
        <fieldset className="wide">
          <legend>About</legend>
          <label>Version <output aria-label="App version">{__APP_VERSION__}</output></label>
          <label>Typst compiler <output>Typst 0.13 (typst.ts {__TYPST_TS_VERSION__})</output></label>
        </fieldset>
      </div>
      <footer>
        <span />
        <button className="primary" onClick={onClose}>Done</button>
      </footer>
    </dialog>
  )
}
