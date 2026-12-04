import { useEffect, useRef } from 'react'
import { basicSetup } from 'codemirror'
import { EditorView, keymap } from '@codemirror/view'
import { EditorState, Prec } from '@codemirror/state'
import { HighlightStyle, StreamLanguage, syntaxHighlighting } from '@codemirror/language'
import { tags as t } from '@lezer/highlight'
import { typstSyntax } from '../lib/typstSyntax.js'
import { TOOLS } from '../data/tools.js'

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
export default function SourceEditor({ viewRef, docId, value, onChange, onTool, onSave }) {
  const hostRef = useRef(null)
  const handlers = useRef({}) // latest callbacks, read by the editor's long-lived listeners
  handlers.current = { onChange, onTool, onSave }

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
        EditorView.lineWrapping,
        StreamLanguage.define(typstSyntax),
        syntaxHighlighting(highlight),
        EditorView.contentAttributes.of({ 'aria-label': 'Typst source', spellcheck: 'true' }),
        EditorView.updateListener.of((u) => u.docChanged && handlers.current.onChange(u.state.doc.toString())),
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

  return <div className="editor" ref={hostRef} />
}
