import { useEffect, useRef, useState } from 'react'
import { ExternalLink, X } from 'lucide-react'
import { FONTS, SIZES } from '../data/format.js'
import { TOOLS } from '../data/tools.js'
import { LANGS, PAPERS, langName } from './PageSetup.jsx'
import { SETTINGS_DEFAULTS, formatSize, storageUsage } from '../lib/settings.js'
import { assignShortcut, keyFromEvent, keyLabel, shortcutsFor, toolName } from '../lib/shortcuts.js'

const MAC = /Mac|iPhone|iPad/.test(navigator.platform)
const mod = MAC ? '⌘' : 'Ctrl'
const SHORTCUTS = [
  [`${mod} + S`, 'Save: download the .typ file, or save to the browser when autosave is off'],
  [`${mod} + F`, 'Find and replace in the editor'],
  [`${mod} + Z / ${mod} + Shift + Z`, 'Undo / redo'],
  ['Ctrl + Space', 'Show autocomplete'],
  [`${mod} + /`, 'Comment or uncomment the line'],
  ['Alt + ↑ / ↓', 'Move the line up or down'],
  ['Tab / Shift + Tab', 'Indent / unindent the selection'],
  ['← / → on the divider', 'Resize the editor and preview'],
  ['Esc', 'Close a dialog or the autocomplete list'],
]

export default function SettingsDialog({ open, settings, docs, files, onChange, onExportAll, onClearAll, onClose }) {
  const ref = useRef(null)
  const [free, setFree] = useState(null) // bytes the browser still allows; null = it does not say
  const [kept, setKept] = useState(null) // the browser promised not to clear this site's data; null = unknown
  const [recording, setRecording] = useState(null) // tool name waiting for its new key
  const [keyError, setKeyError] = useState('')
  const keys = shortcutsFor(TOOLS, settings.shortcuts)
  const usage = open && storageUsage(docs, files, localStorage)
  useEffect(() => {
    const d = ref.current
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
    // Missing on plain-http addresses other than localhost.
    if (open) navigator.storage?.estimate?.().then((e) => setFree(Math.max(0, e.quota - e.usage)), () => {})
    if (open) navigator.storage?.persisted?.().then(setKept, () => {})
  }, [open])

  const set = (key, value) => onChange({ ...settings, [key]: value })
  const setNew = (key, value) => onChange({ ...settings, newDoc: { ...settings.newDoc, [key]: value } })
  // While recording, the next Ctrl/Cmd key press becomes the tool's shortcut; Esc cancels.
  function record(name, e) {
    if (e.key === 'Escape') {
      e.preventDefault() // keep the dialog open
      return setRecording(null)
    }
    const key = keyFromEvent(e)
    if (!key) return
    e.preventDefault()
    const result = assignShortcut(TOOLS, settings.shortcuts, name, key)
    if (result.error) return setKeyError(result.error)
    set('shortcuts', result.custom)
    setRecording(null)
    setKeyError('')
  }

  const check = (key, label) => (
    <label className="check"><input type="checkbox" checked={settings[key]} onChange={(e) => set(key, e.target.checked)} /> {label}</label>
  )

  return (
    <dialog ref={ref} className="setup settings" aria-labelledby="settings-title" onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      <header>
        <h2 id="settings-title">Settings</h2>
        <button className="tool" aria-label="Close" title="Close" onClick={onClose}><X size={18} /></button>
      </header>
      <div className="setup-grid">
        <fieldset>
          <legend>Appearance</legend>
          <label>Theme
            <select aria-label="Theme" value={settings.theme} onChange={(e) => set('theme', e.target.value)}>
              <option value="system">Same as system</option><option value="light">Light</option><option value="dark">Dark</option>
            </select>
          </label>
          <label>Editor text size
            <select aria-label="Editor text size" value={settings.editorFontSize} onChange={(e) => set('editorFontSize', Number(e.target.value))}>
              {[12, 13, 14, 15, 16, 18, 20, 22].map((n) => <option key={n} value={n}>{n} px</option>)}
            </select>
          </label>
          {check('lineWrap', 'Wrap long lines')}
          {check('lineNumbers', 'Show line numbers')}
        </fieldset>
        <fieldset>
          <legend>Saving &amp; preview</legend>
          {check('autosave', 'Autosave in this browser')}
          <p className="settings-hint">{settings.autosave ? 'Every change is kept automatically.' : `Changes are kept when you press ${mod} + S. You are warned before leaving with unsaved changes.`}</p>
          <label>Preview delay
            <select aria-label="Preview delay" value={settings.previewDelay} onChange={(e) => set('previewDelay', Number(e.target.value))}>
              {[100, 300, 500, 1000, 2000].map((n) => <option key={n} value={n}>{n < 1000 ? `${n} ms` : `${n / 1000} s`}{n === SETTINGS_DEFAULTS.previewDelay ? ' (default)' : ''}</option>)}
            </select>
          </label>
          <p className="settings-hint">How long the preview waits after you stop typing. Longer is smoother for big documents.</p>
        </fieldset>
        <fieldset>
          <legend>Writing help</legend>
          {check('assist', 'Autocomplete and hover help')}
          <p className="settings-hint">Suggests Typst functions as you type and explains them when you point at them.</p>
          {check('spellcheck', 'Spell check')}
          <p className="settings-hint">Uses your browser's spell checker on the text, not on code, math or links.</p>
        </fieldset>
        <fieldset>
          <legend>New documents</legend>
          <label>Paper
            <select aria-label="New document paper" value={settings.newDoc.paper} onChange={(e) => setNew('paper', e.target.value)}>
              {PAPERS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
          <label>Font
            <select aria-label="New document font" value={settings.newDoc.font} onChange={(e) => setNew('font', e.target.value)}>
              {FONTS.map((f) => <option key={f}>{f}</option>)}
            </select>
          </label>
          <label>Text size
            <select aria-label="New document text size" value={settings.newDoc.size} onChange={(e) => setNew('size', Number(e.target.value))}>
              {SIZES.map((s) => <option key={s} value={s}>{s} pt</option>)}
            </select>
          </label>
          <label>Language
            <select aria-label="New document language" value={settings.newDoc.lang} onChange={(e) => setNew('lang', e.target.value)}>
              {LANGS.map((l) => <option key={l} value={l}>{langName.of(l)}</option>)}
            </select>
          </label>
          <p className="settings-hint">Used by the + button in Documents. Templates keep their own setup.</p>
        </fieldset>
        <fieldset>
          <legend>Storage</legend>
          {usage && (
            <dl className="usage" aria-label="Storage used">
              <dt>Documents</dt><dd>{formatSize(usage.documents)}</dd>
              <dt>Project files</dt><dd>{formatSize(usage.files)}</dd>
              <dt>Settings and layout</dt><dd>{formatSize(usage.other)}</dd>
              <dt>Total</dt><dd><b>{formatSize(usage.total)}</b></dd>
              {free !== null && <><dt>Free in this browser</dt><dd>about {formatSize(free)}</dd></>}
              {kept !== null && <><dt>Kept permanently</dt><dd>{kept ? 'Yes' : 'No'}</dd></>}
            </dl>
          )}
          {kept === false && <p className="settings-hint">The browser may clear your documents when the device runs low on space. Installing the app (Add to Home Screen) usually keeps them; export a .zip now and then to be safe.</p>}
          <button className="link" onClick={onExportAll}>Export everything (.zip)</button>
          <button className="link danger" onClick={onClearAll}>Clear all data…</button>
        </fieldset>
        <fieldset className="wide">
          <legend>Keyboard shortcuts</legend>
          <p className="settings-hint">Click Change, then press the new keys (with {mod}). A key used by another tool moves here.</p>
          <table className="shortcuts" aria-label="Formatting shortcuts">
            <tbody>
              {TOOLS.map((t) => {
                const name = toolName(t)
                return (
                  <tr key={name}>
                    <td>{keys[name] ? <kbd>{keyLabel(keys[name], MAC)}</kbd> : <span className="muted">None</span>}</td>
                    <td>{name}</td>
                    <td>
                      <button className="link" aria-label={`Change ${name} shortcut`} onClick={() => { setRecording(name); setKeyError('') }} onKeyDown={(e) => recording === name && record(name, e)} onBlur={() => recording === name && setRecording(null)}>
                        {recording === name ? 'Press keys… (Esc to cancel)' : 'Change'}
                      </button>
                      {keys[name] && recording !== name && <button className="link" aria-label={`Remove ${name} shortcut`} onClick={() => set('shortcuts', { ...settings.shortcuts, [name]: '' })}>Remove</button>}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {keyError && <p className="settings-hint key-error" role="alert">{keyError}</p>}
          <table className="shortcuts">
            <tbody>{SHORTCUTS.map(([keys, what]) => <tr key={keys}><td><kbd>{keys}</kbd></td><td>{what}</td></tr>)}</tbody>
          </table>
        </fieldset>
        <fieldset className="wide">
          <legend>About</legend>
          <label>Version <output aria-label="App version">{__APP_VERSION__}</output></label>
          <label>Typst compiler <output>Typst 0.13 (typst.ts {__TYPST_TS_VERSION__})</output></label>
          <a className="link" href="https://typst.app/docs" target="_blank" rel="noreferrer">Typst documentation <ExternalLink size={13} /></a>
          <a className="link" href="https://github.com/deninluvis/Typst-UI-Editor" target="_blank" rel="noreferrer">Project on GitHub <ExternalLink size={13} /></a>
        </fieldset>
      </div>
      <footer>
        <button className="link" onClick={() => onChange(SETTINGS_DEFAULTS)}>Reset settings</button>
        <button className="primary" onClick={onClose}>Done</button>
      </footer>
    </dialog>
  )
}
