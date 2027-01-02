import { useEffect, useRef } from 'react'
import { basicSetup } from 'codemirror'
import { Decoration, EditorView, ViewPlugin, hoverTooltip, keymap } from '@codemirror/view'
import { Compartment, EditorState, Prec } from '@codemirror/state'
import { HighlightStyle, StreamLanguage, syntaxHighlighting } from '@codemirror/language'
import { tags as t } from '@lezer/highlight'
import { lintGutter, setDiagnostics } from '@codemirror/lint'
import { typstSyntax } from '../lib/typstSyntax.js'
import { toEditorDiagnostics } from '../lib/diagnostics.js'
import { TOOLS } from '../data/tools.js'
import { completionsAt, hoverAt } from '../lib/complete.js'
import { codeRanges } from '../lib/spell.js'
import { htmlToTypst } from '../lib/paste.js'
import { toolName } from '../lib/shortcuts.js'

const wrapping = new Compartment()
const assisting = new Compartment()
const spelling = new Compartment()
const toolKeys = new Compartment()
const wrapExt = (on) => (on ? EditorView.lineWrapping : [])

let citeKeysNow = [] // citation keys of the project's .bib/.yml files, for @ suggestions (one editor per page)
const completeTypst = (ctx) => completionsAt(ctx.state.doc.toString(), ctx.pos, citeKeysNow)

const typstHelp = [
  // one function object: CodeMirror matches running completions to their source by identity
  EditorState.languageData.of(() => [{ autocomplete: completeTypst }]),
  hoverTooltip((view, pos) => {
    const h = hoverAt(view.state.doc.toString(), pos)
    if (!h) return null
    return {
      pos: h.from, end: h.to, above: true,
      create: () => {
        const dom = Object.assign(document.createElement('div'), { className: 'hover-help' })
        dom.append(Object.assign(document.createElement('code'), { textContent: h.signature }), Object.assign(document.createElement('p'), { textContent: h.description }))
        return { dom }
      },
    }
  }),
]

// The browser's spell checker skips code, math and raw text, and checks only the prose.
const noSpell = Decoration.mark({ attributes: { spellcheck: 'false' } })
const skipCode = ViewPlugin.fromClass(class {
  constructor(view) { this.decorations = this.build(view) }
  update(u) { if (u.docChanged) this.decorations = this.build(u.view) }
  build(view) { return Decoration.set(codeRanges(view.state.doc.toString()).map(([a, b]) => noSpell.range(a, b))) }
}, { decorations: (v) => v.decorations })
// `lang`: the document's language, so the browser checks spelling in it (if it has that dictionary).
const spellExt = (on, lang) => [EditorView.contentAttributes.of({ spellcheck: on ? 'true' : 'false', ...(lang && { lang }) }), on ? skipCode : []]

// Formatted text from Word, Google Docs or web pages arrives as Typst markup. Ctrl+Shift+V still pastes plain text.
const richPaste = EditorView.domEventHandlers({
  paste(e, view) {
    const html = e.clipboardData?.getData('text/html')
    const typst = html && htmlToTypst(new DOMParser().parseFromString(html, 'text/html').body)
    if (!typst) return false
    e.preventDefault()
    view.dispatch(view.state.replaceSelection(typst), { scrollIntoView: true, userEvent: 'input.paste' })
    return true
  },
})

const highlight = HighlightStyle.define([
  { tag: t.heading, color: 'var(--syn-heading)', fontWeight: '700' },
  { tag: t.strong, fontWeight: '700' },
  { tag: t.emphasis, fontStyle: 'italic' },
  { tag: t.monospace, color: 'var(--syn-raw)' },
  { tag: t.keyword, color: 'var(--syn-keyword)' },
  { tag: t.variableName, color: 'var(--syn-math)' },
  { tag: t.string, color: 'var(--syn-string)' },
  { tag: t.comment, color: 'var(--syn-comment)', fontStyle: 'italic' },
  { tag: t.link, color: 'var(--syn-link)' },
])

// `viewRef.current` is the CodeMirror EditorView. A new `docId` loads `value` with a fresh undo history.
// `keys`: { [tool name]: CodeMirror key or null }, from lib/shortcuts.js.
export default function SourceEditor({ viewRef, docId, value, diagnostics, lineWrap = true, lineNumbers = true, fontSize = 14, assist = true, spellcheck = true, lang = null, citeKeys = [], keys = {}, onChange, onCursor, onTool, onSave }) {
  const hostRef = useRef(null)
  citeKeysNow = citeKeys
  const handlers = useRef({}) // latest callbacks, read by the editor's long-lived listeners
  handlers.current = { onChange, onCursor, onTool, onSave, lineWrap, assist, spellcheck, lang, keys }

  const run = (fn) => () => (fn(), true)
  const toolKeymap = (keys) => Prec.highest(keymap.of(
    TOOLS.filter((tool) => keys[toolName(tool)]).map((tool) => ({ key: keys[toolName(tool)], run: run(() => handlers.current.onTool(tool)) })),
  ))

  function createState(doc) {
    const h = handlers.current
    return EditorState.create({
      doc,
      extensions: [
        toolKeys.of(toolKeymap(h.keys)),
        Prec.highest(keymap.of([{ key: 'Mod-s', run: run(() => handlers.current.onSave()) }])),
        basicSetup,
        lintGutter(),
        wrapping.of(wrapExt(h.lineWrap)),
        StreamLanguage.define(typstSyntax),
        syntaxHighlighting(highlight),
        assisting.of(h.assist ? typstHelp : []),
        spelling.of(spellExt(h.spellcheck, h.lang)),
        richPaste,
        EditorView.contentAttributes.of({ 'aria-label': 'Typst source' }),
        EditorView.updateListener.of((u) => {
          if (u.docChanged) handlers.current.onChange(u.state.doc.toString())
          if (u.docChanged || u.selectionSet) handlers.current.onCursor?.(u.state.selection.main.head)
        }),
      ],
    })
  }

  useEffect(() => {
    const view = new EditorView({ state: createState(value), parent: hostRef.current })
    viewRef.current = view
    return () => view.destroy()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    viewRef.current?.setState(createState(value)) // always: two docs can have the same text but not the same undo history
  }, [docId]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const view = viewRef.current
    view.dispatch(setDiagnostics(view.state, toEditorDiagnostics(diagnostics, view.state.doc.toString())))
  }, [diagnostics, docId]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    viewRef.current.dispatch({ effects: wrapping.reconfigure(wrapExt(lineWrap)) })
  }, [lineWrap]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    viewRef.current.dispatch({ effects: [
      assisting.reconfigure(assist ? typstHelp : []),
      spelling.reconfigure(spellExt(spellcheck, lang)),
      toolKeys.reconfigure(toolKeymap(keys)),
    ] })
  }, [assist, spellcheck, lang, JSON.stringify(keys)]) // eslint-disable-line react-hooks/exhaustive-deps

  return <div className={`editor ${lineNumbers ? '' : 'no-numbers'}`} style={{ '--editor-font-size': `${fontSize}px` }} ref={hostRef} />
}
