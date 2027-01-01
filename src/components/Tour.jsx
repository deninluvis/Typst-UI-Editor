import { useState } from 'react'

// Four short hints on the first visit; never again once closed.
const HINTS = [
  ['Write here', 'Type your text in the editor. Use the buttons above for bold, headings, lists, math and more.'],
  ['See the result', 'The preview updates as you type. On a phone, tap Preview to see it.'],
  ['More tools', 'Templates, page setup, version history, sharing and export are in the toolbar (⋯ on a phone).'],
  ['Get your PDF', 'Tap Download PDF when you are done. Your documents stay in this browser: back them up from Settings now and then.'],
]

export default function Tour() {
  const [step, setStep] = useState(() => (localStorage.getItem('toured') ? -1 : 0))
  if (step < 0) return null
  const done = () => { localStorage.setItem('toured', '1'); setStep(-1) }
  const [title, text] = HINTS[step]
  return (
    <div className="tour" role="dialog" aria-label="Quick tour">
      <strong>{title}</strong>
      <p>{text}</p>
      <div>
        <span>{step + 1} / {HINTS.length}</span>
        <button className="link" onClick={done}>Skip</button>
        <button className="primary" onClick={() => (step + 1 < HINTS.length ? setStep(step + 1) : done())}>{step + 1 < HINTS.length ? 'Next' : 'Start writing'}</button>
      </div>
    </div>
  )
}
