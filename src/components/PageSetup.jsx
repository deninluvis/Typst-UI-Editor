import { useEffect, useRef } from 'react'
import { TriangleAlert, X } from 'lucide-react'
import { COLORS, FONTS } from '../data/format.js'

export const PAPERS = [['a4', 'A4'], ['a5', 'A5'], ['a3', 'A3'], ['us-letter', 'US Letter'], ['us-legal', 'US Legal'], ['presentation-16-9', 'Slides 16:9'], ['presentation-4-3', 'Slides 4:3']]
const PAGE_NUMBERS = [['', 'None'], ['1', '1, 2, 3'], ['1 / 1', '1 / 10'], ['i', 'i, ii, iii'], ['I', 'I, II, III'], ['a', 'a, b, c']]
const HEADING_NUMBERS = [['', 'None'], ['1.', '1. 2. 3.'], ['1.1', '1.1, 1.2'], ['1.a', '1.a, 1.b'], ['I.', 'I. II. III.'], ['A.', 'A. B. C.']]
export const LANGS = ['en', 'de', 'fr', 'es', 'it', 'pt', 'nl', 'sv', 'da', 'nb', 'fi', 'pl', 'cs', 'ru', 'uk', 'tr', 'el', 'ar', 'he', 'zh', 'ja', 'ko']
export const langName = new Intl.DisplayNames(['en'], { type: 'language' })

// Applies every change immediately; the preview updates while the dialog is open.
export default function PageSetup({ open, settings, conflicts, onChange, onClose }) {
  const ref = useRef(null)
  useEffect(() => {
    const d = ref.current
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  const set = (key, value) => onChange({ ...settings, [key]: value })
  const num = (key, { min, max, step, unit, allowEmpty }) => (
    <input
      type="number" min={min} max={max} step={step} value={settings[key]}
      placeholder={allowEmpty ? 'auto' : undefined} aria-label={`${key} in ${unit}`}
      onChange={(e) => set(key, e.target.value === '' ? (allowEmpty ? '' : settings[key]) : Number(e.target.value))}
    />
  )
  const select = (key, options) => (
    <select value={settings[key]} onChange={(e) => set(key, key === 'columns' || key === 'size' ? Number(e.target.value) : e.target.value)}>
      {options.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
    </select>
  )
  const text = (key, placeholder) => <input type="text" value={settings[key]} placeholder={placeholder} onChange={(e) => set(key, e.target.value)} />
  const check = (key) => <input type="checkbox" checked={settings[key]} onChange={(e) => set(key, e.target.checked)} />

  return (
    <dialog ref={ref} className="setup" aria-labelledby="setup-title" onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      <header>
        <h2 id="setup-title">Page setup</h2>
        <button className="tool" aria-label="Close" title="Close" onClick={onClose}><X size={18} /></button>
      </header>
      {conflicts.length > 0 && (
        <p className="setup-warning">
          <TriangleAlert size={16} />
          <span>This document has its own {conflicts.map((c) => `#set ${c.rule} (line ${c.line})`).join(', ')}. Those lines come later, so they override the matching settings here.</span>
        </p>
      )}
      <div className="setup-grid">
        <fieldset>
          <legend>Page</legend>
          <label>Style {select('style', [['', 'None'], ['classic', 'Classic'], ['modern', 'Modern'], ['minimal', 'Minimal']])}</label>
          <label>Paper {select('paper', PAPERS)}</label>
          <label className="check">{check('flipped')} Landscape</label>
          <label>Margin (cm) {num('margin', { min: 0, max: 10, step: 0.5, unit: 'cm', allowEmpty: true })}</label>
          <label>Columns {select('columns', [[1, '1'], [2, '2'], [3, '3']])}</label>
          <label>Background {select('fill', [['', 'None'], ...COLORS.map((c) => [c, c])])}</label>
        </fieldset>
        <fieldset>
          <legend>Header & footer</legend>
          <label>Header text {text('header', 'e.g. Annual report')}</label>
          <label>Footer text {text('footer', 'e.g. Confidential')}</label>
          <label>Page numbers {select('numbering', PAGE_NUMBERS)}</label>
          <label>Heading numbers {select('headingNumbering', HEADING_NUMBERS)}</label>
          <label className="check">{check('centerHeadings')} Centre headings</label>
          <label className="check">{check('centerTitle')} Centre title only (level-1 headings)</label>
        </fieldset>
        <fieldset>
          <legend>Text</legend>
          <label>Font {select('font', FONTS.map((f) => [f, f]))}</label>
          <label>Size (pt) {num('size', { min: 6, max: 72, step: 0.5, unit: 'pt' })}</label>
          <label>Language {select('lang', LANGS.map((l) => [l, langName.of(l)]))}</label>
          <label className="check">{check('hyphenate')} Hyphenate words</label>
        </fieldset>
        <fieldset>
          <legend>Paragraphs</legend>
          <label className="check">{check('justify')} Justify all text</label>
          <label>Line spacing (em) {num('leading', { min: 0, max: 3, step: 0.05, unit: 'em' })}</label>
          <label>First-line indent (em) {num('indent', { min: 0, max: 5, step: 0.5, unit: 'em' })}</label>
          <label>Paragraph spacing (em) {num('spacing', { min: 0, max: 5, step: 0.1, unit: 'em' })}</label>
        </fieldset>
        <fieldset className="wide">
          <legend>Document (saved in the PDF)</legend>
          <label>Title {text('title', 'Document title')}</label>
          <label>Author {text('author', 'Your name')}</label>
          <label>Keywords {text('keywords', 'comma, separated')}</label>
        </fieldset>
      </div>
      <footer>
        <button className="link" onClick={() => onChange(null)}>Reset to defaults</button>
        <button className="primary" onClick={onClose}>Done</button>
      </footer>
    </dialog>
  )
}
