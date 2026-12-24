import { useEffect, useRef } from 'react'
import { basicSetup } from 'codemirror'
import { EditorView, hoverTooltip, keymap } from '@codemirror/view'
import { Compartment, EditorState, Prec } from '@codemirror/state'
import { HighlightStyle, StreamLanguage, syntaxHighlighting } from '@codemirror/language'
import { tags as t } from '@lezer/highlight'
import { lintGutter, setDiagnostics } from '@codemirror/lint'
import { typstSyntax } from '../lib/typstSyntax.js'
import { toEditorDiagnostics } from '../lib/diagnostics.js'
import { TOOLS } from '../data/tools.js'
import { completionsAt, hoverAt } from '../lib/complete.js'

const wrapping = new Compartment()
const wrapExt = (on) => (on ? EditorView.lineWrapping : [])

const completeTypst = (ctx) => completionsAt(ctx.state.doc.toString(), ctx.pos)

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
export default function SourceEditor({ viewRef, docId, value, diagnostics, lineWrap = true, lineNumbers = true, fontSize = 14, onChange, onCursor, onTool, onSave }) {
  const hostRef = useRef(null)
  const handlers = useRef({}) // latest callbacks, read by the editor's long-lived listeners
  handlers.current = { onChange, onCursor, onTool, onSave, lineWrap }

  function createState(doc) {
    const run = (fn) => () => (fn(), true)
    return EditorState.create({
      doc,
      extensions: [
        Prec.highest(keymap.of([
          ...TOOLS.filter((tool) => tool.key).map((tool) => ({ key: `Mod-${tool.key}`, run: run(() => handlers.current.onTool(tool)) })),
          { key: 'Mod-s', run: run(() => handlers.current.onSave()) },
        ])),
        basicSetup,
        lintGutter(),
        wrapping.of(wrapExt(handlers.current.lineWrap)),
        StreamLanguage.define(typstSyntax),
        syntaxHighlighting(highlight),
        typstHelp,
        EditorView.contentAttributes.of({ 'aria-label': 'Typst source', spellcheck: 'true' }),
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

  return <div className={`editor ${lineNumbers ? '' : 'no-numbers'}`} style={{ '--editor-font-size': `${fontSize}px` }} ref={hostRef} />
}
