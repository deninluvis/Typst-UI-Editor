import { useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import Toolbar from './components/Toolbar.jsx'
import SourceEditor from './components/SourceEditor.jsx'
import Preview from './components/Preview.jsx'
import Sidebar from './components/Sidebar.jsx'
import FormatBar from './components/FormatBar.jsx'
import PageSetup from './components/PageSetup.jsx'
import TableBuilder from './components/TableBuilder.jsx'
import FilesDialog from './components/FilesDialog.jsx'
import { docPaths, fileKind, folderFor, fontFamily, insertFor, projectZip, readProjectZip, stillUnsaved } from './lib/project.js'
import { findLabels } from './lib/refs.js'
import MathPanel from './components/MathPanel.jsx'
import PalettePanel from './components/PalettePanel.jsx'
import PackagesDialog from './components/PackagesDialog.jsx'
import SettingsDialog from './components/SettingsDialog.jsx'
import HistoryDialog from './components/HistoryDialog.jsx'
import { SearchQuery, findNext, openSearchPanel, setSearchQuery } from '@codemirror/search'
import { isolateHistory } from '@codemirror/commands'
import { editDoc } from './lib/history.js'
import { entryScript, newVersionReady } from './lib/update.js'
import { shortcutsFor } from './lib/shortcuts.js'
import { TOOLS } from './data/tools.js'
import { loadSettings, newDocText, saveSettings } from './lib/settings.js'
import { DRAW_GROUPS } from './data/draw.js'
import { SCRIPT_GROUPS } from './data/scripting.js'
import { mathAt, mathTool, symbolTool } from './lib/math.js'
import { DEFAULTS, applySetup, conflicts, minimalChange, readSetup } from './lib/pageSetup.js'
import { addFile, startCompiler, removeFile, queryDiagnostics, queryHeadings, renderPdf, renderSvg } from './lib/typst.js'
import { friendly, line as diagLine } from './lib/diagnostics.js'
import { backupDue } from './lib/backup.js'
import { decodeShare, encodeShare } from './lib/share.js'
import { shrinkImage } from './lib/image.js'
import Tour from './components/Tour.jsx'
import TemplateGallery from './components/TemplateGallery.jsx'
import { purgeBin } from './lib/bin.js'
import { docLang } from './lib/spell.js'
import { moveSection } from './lib/sections.js'
import { headingIndexAt, headingLine } from './lib/jump.js'
import { wrap } from './lib/wrap.js'
import { docStats } from './lib/stats.js'
import { outlineOf, pageBoxes, rasterPage, standaloneHtml } from './lib/pages.js'
import { zipSync } from 'fflate'
import { X } from 'lucide-react'
import { bytesDataUrl, dataUrlBytes, dataUrlText, download, pickFile, readDataUrl } from './lib/files.js'
import { bibKeys, bibliographyCall } from './lib/bib.js'
import { docTitle, newDoc, removeDoc } from './lib/docs.js'

// Message for a failed save. `what` says what is at risk.
const saveProblem = (e, what, advice) =>
  `${e.name === 'QuotaExceededError' ? 'Browser storage is full' : `Saving failed (${e.message})`}: ${what}. ${advice}`

// `store` is the opened browser storage (lib/store.js).
export default function App({ store }) {
  const [{ docs, currentId }, setState] = useState({ docs: store.docs, currentId: store.currentId })
  const latest = useRef({ docs, currentId }) // never behind the last change, unlike the rendered state
  const setStore = (change) => setState((latest.current = change(latest.current)))
  const currentText = () => latest.current.docs.find((d) => d.id === latest.current.currentId).text
  const source = docs.find((d) => d.id === currentId).text
  const setSource = (text) => {
    if (text === currentText()) return // the editor was given text from another tab
    setStore((s) => ({ ...s, docs: s.docs.map((d) => (d.id === s.currentId ? editDoc(d, text, Date.now()) : d)) }))
  }
  const [sidebarOpen, setSidebarOpen] = useState(() => matchMedia('(min-width: 761px)').matches)
  // Project files (images, sources, fonts, data) as data URLs so they survive a reload: { "/images/cat.png": "data:…" }.
  const [files, setFiles] = useState(store.files)
  const sources = Object.keys(files).filter((p) => /\.(bib|ya?ml)$/i.test(p) && !p.startsWith('/data/'))
  const citeKeys = useMemo(
    () => [...new Set(sources.flatMap((p) => bibKeys(dataUrlText(files[p]), p.endsWith('.bib') ? 'bib' : 'yml')))],
    [files], // eslint-disable-line react-hooks/exhaustive-deps
  )
  const [svg, setSvg] = useState('')
  const [error, setError] = useState('')
  const [diagnostics, setDiagnostics] = useState([])
  const [saveError, setSaveError] = useState(store.error) // kept apart from compile errors so a good compile cannot hide it
  const [unsaved, setUnsaved] = useState({ paths: [], cause: null }) // project files whose last change was not kept
  const fileError = unsaved.paths.length
    ? saveProblem(unsaved.cause, `changes to ${unsaved.paths.join(', ')} are lost after a reload`, 'Export the project (.zip) to keep them.')
    : ''
  const [importError, setImportError] = useState('')
  const [conflictNote, setConflictNote] = useState('') // shown until another document is opened
  const [pulls, setPulls] = useState(0) // times another tab changed the documents
  const [status, setStatus] = useState('compiling')
  const [zoom, setZoom] = useState(100)
  const [setupOpen, setSetupOpen] = useState(false)
  const [tableOpen, setTableOpen] = useState(false)
  const [filesOpen, setFilesOpen] = useState(false)
  const [fontsPending, setFontsPending] = useState(false)
  const families = useMemo(
    () => Object.fromEntries(Object.keys(files).filter((p) => fileKind(p) === 'font').map((p) => [p, fontFamily(dataUrlBytes(files[p]))])),
    [files],
  )
  const paths = docPaths(docs)
  const [mathOpen, setMathOpen] = useState(false)
  const [drawOpen, setDrawOpen] = useState(false)
  const [scriptOpen, setScriptOpen] = useState(false)
  const [packagesOpen, setPackagesOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [updateReady, setUpdateReady] = useState(false) // a newer deploy is on the server
  const [settings, setSettings] = useState(() => loadSettings(localStorage))
  const keys = shortcutsFor(TOOLS, settings.shortcuts)
  const [dirty, setDirty] = useState(false) // changes not yet kept, when autosave is off
  const loaded = useRef(false)
  const clearing = useRef(false)
  const writing = useRef(0) // saves still on their way to storage
  const [cursor, setCursor] = useState(0)
  const [eqSvg, setEqSvg] = useState('')
  const equation = mathOpen ? mathAt(source, cursor) : null
  const [split, setSplit] = useState(() => Number(localStorage.getItem('split')) || 50)
  const [pane, setPane] = useState('editor') // phones show one pane at a time
  const [backupBar, setBackupBar] = useState(() => {
    if (!localStorage.getItem('firstSeen')) localStorage.setItem('firstSeen', Date.now())
    return backupDue({ now: Date.now(), lastBackup: Number(localStorage.getItem('lastBackup')), firstSeen: Number(localStorage.getItem('firstSeen')), snoozedUntil: Number(localStorage.getItem('backupSnooze')), hasWork: store.docs.some((d) => d.text.trim()) })
  })
  const [bin, setBin] = useState(() => purgeBin(store.bin, Date.now())) // deleted documents, kept 30 days
  const [pinned, setPinned] = useState(() => JSON.parse(localStorage.getItem('pinned') ?? '[]'))
  const [galleryOpen, setGalleryOpen] = useState(false)
  const [goals, setGoals] = useState(() => JSON.parse(localStorage.getItem('goals') ?? '{}')) // word goal per document id
  const viewRef = useRef(null)
  const panesRef = useRef(null)

  // Runs once, before the first compile is queued, so saved files are ready.
  useEffect(() => {
    startCompiler(Object.keys(families).map((p) => dataUrlBytes(files[p])))
    for (const [path, url] of Object.entries(files)) addFile(path, dataUrlBytes(url))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Opening a share link adds the shared text as a new document, then clears the link.
  useEffect(() => {
    if (!location.hash.startsWith('#share=')) return
    const text = decodeShare(location.hash.slice(7))
    history.replaceState(null, '', location.pathname + location.search)
    if (text) addDocument(text)
    else alert('This share link is damaged. Ask for it to be sent again.')
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Other documents can be #include-d; they only change while open or in another tab.
  useEffect(() => {
    for (const d of docs) if (d.id !== currentId) addFile(paths[d.id], new TextEncoder().encode(d.text))
  }, [currentId, docs.length, pulls]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setStatus('compiling')
    let live = true // ignore results for text that has changed since
    const t = setTimeout(() => {
      renderSvg(source).then(
        (out) => live && (setSvg(out), setError(''), setDiagnostics([]), setStatus('saved')),
        async (e) => { // keep last good preview visible
          const diags = await queryDiagnostics(source).catch(() => [])
          if (!live) return
          setDiagnostics(diags)
          setError(diags.length ? '' : String(e))
          setStatus('error')
        },
      )
    }, settings.previewDelay)
    return () => { clearTimeout(t); live = false }
  }, [source, files]) // eslint-disable-line react-hooks/exhaustive-deps

  async function keepDocs() {
    writing.current++
    try {
      await store.saveDocs(docs, currentId)
      setSaveError('')
      if (latest.current.docs === docs) setDirty(false) // else there are newer changes already
    } catch (e) {
      setSaveError(saveProblem(e, 'recent changes are not saved', 'Save a .typ file, then delete documents or files you no longer need.'))
    } finally {
      writing.current--
    }
  }
  useEffect(() => {
    if (settings.autosave) keepDocs()
    else if (loaded.current) setDirty(!store.isSaved(docs, currentId))
    loaded.current = true
  }, [docs, currentId, settings.autosave]) // eslint-disable-line react-hooks/exhaustive-deps

  // Looks for a new deploy when the tab comes back into view, and every 30 minutes.
  useEffect(() => {
    const current = entryScript(document.head.innerHTML)
    const check = () => document.visibilityState === 'visible' && newVersionReady(current).then((ready) => ready && setUpdateReady(true))
    document.addEventListener('visibilitychange', check)
    const timer = setInterval(check, 30 * 60 * 1000)
    return () => { document.removeEventListener('visibilitychange', check); clearInterval(timer) }
  }, [])

  // Shows what other tabs saved, also in the open document.
  useEffect(() => store.listen(() => latest.current.docs, (merged, conflict) => {
    if (clearing.current) return
    if (conflict) setConflictNote('A document was also changed in another tab. Both versions are kept in the document list.')
    const before = latest.current.currentId
    const text = currentText()
    // Rendered at once, so that the editor below shows the current document.
    flushSync(() => {
      setPulls((n) => n + 1)
      setStore((s) => {
        const left = merged.length ? merged : [newDoc()]
        return { docs: left, currentId: left.some((d) => d.id === s.currentId) ? s.currentId : left[0].id }
      })
    })
    if (latest.current.currentId !== before || currentText() === text) return
    const view = viewRef.current
    view.dispatch({ changes: minimalChange(view.state.doc.toString(), currentText()) })
  }), []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const warn = (e) => {
      if (!clearing.current && (dirty || saveError || fileError || writing.current)) e.preventDefault()
    }
    addEventListener('beforeunload', warn)
    return () => removeEventListener('beforeunload', warn)
  }, [dirty, saveError, fileError])

  useEffect(() => {
    try {
      saveSettings(localStorage, settings)
    } catch {
      // preferences only; the documents' own save reports a full storage
    }
    if (settings.theme === 'system') delete document.documentElement.dataset.theme
    else document.documentElement.dataset.theme = settings.theme
  }, [settings])

  async function clearAllData() {
    if (!confirm('Delete all documents, project files, downloaded packages and settings from this browser? Export everything first if you want to keep them. This cannot be undone.')) return
    clearing.current = true
    await store.saveDocs(docs, currentId).catch(() => {}) // let running saves finish, or they would write after the clear
    try {
      await store.clear()
    } catch (e) {
      clearing.current = false
      return setSaveError(`The data could not be cleared (${e.message}). Reload the page and try again.`)
    }
    localStorage.clear()
    globalThis.caches?.delete('typst-packages')
    location.reload()
  }
  useEffect(() => {
    try {
      localStorage.setItem('split', split)
    } catch {
      // layout preference only; losing it is harmless
    }
  }, [split])

  function applyTool(tool) {
    const view = viewRef.current
    const { from, to } = view.state.selection.main
    const doc = view.state.doc.toString()
    const r = wrap(doc, from, to, tool)
    view.dispatch({
      changes: minimalChange(doc, r.text), // block tools can grow past the selection
      selection: { anchor: r.selStart, head: r.selEnd },
      scrollIntoView: true,
    })
    view.focus()
  }

  async function jumpToSource(clickY, pageOffsets) {
    let headings
    try {
      headings = await queryHeadings(source)
    } catch {
      return // source has errors: stay where we are
    }
    const view = viewRef.current
    const line = view.state.doc.line(Math.min(headingLine(source, headingIndexAt(headings, pageOffsets, clickY)), view.state.doc.lines))
    setPane('editor')
    view.dispatch({ selection: { anchor: line.from }, scrollIntoView: true })
    view.focus()
  }

  // Live preview of the equation under the cursor while the math palette is open.
  useEffect(() => {
    setEqSvg('')
    if (!equation) return
    let live = true
    const t = setTimeout(() => {
      renderSvg('#set page(width: auto, height: auto, margin: 8pt)\n#set text(size: 16pt)\n$' + equation.body + '$')
        .then((out) => live && setEqSvg(out), () => {})
    }, 250)
    return () => { clearTimeout(t); live = false }
  }, [equation?.body]) // eslint-disable-line react-hooks/exhaustive-deps

  // Math palette items: decided from the live editor state, so the cursor position is exact.
  function insertMath(makeTool) {
    const { state } = viewRef.current
    const pos = state.selection.main.from
    const text = state.doc.toString()
    applyTool(makeTool(mathAt(text, pos) !== null, text[pos - 1]))
  }

  // Rewrites the managed #set block through the editor, so the change can be undone.
  function changeSetup(settings) {
    const view = viewRef.current
    const doc = view.state.doc.toString()
    view.dispatch({ changes: minimalChange(doc, applySetup(doc, settings ?? DEFAULTS)) })
  }

  // Through the editor, so Ctrl+Z undoes it; the current text is kept as a version first.
  function restoreVersion(text) {
    setHistoryOpen(false)
    setPane('editor')
    setStore((s) => ({ ...s, docs: s.docs.map((d) => (d.id === s.currentId ? editDoc(d, d.text, Date.now(), true) : d)) }))
    const view = viewRef.current
    // Its own undo step, even right after typing.
    view.dispatch({ changes: minimalChange(view.state.doc.toString(), text), annotations: isolateHistory.of('full') })
    view.focus()
  }

  function findAndReplace() {
    setPane('editor')
    openSearchPanel(viewRef.current)
  }

  function backUp() {
    download(projectZip(docs, files), 'typst-project.zip', 'application/zip')
    localStorage.setItem('lastBackup', Date.now())
    setBackupBar(false)
  }

  function snoozeBackup() {
    localStorage.setItem('backupSnooze', Date.now() + 864e5)
    setBackupBar(false)
  }

  // A link with the document's text inside it (compressed); opening it adds a copy. Project files are not included.
  async function shareDoc() {
    const url = `${location.origin}${location.pathname}#share=${encodeShare(source)}`
    if (url.length > 8000 && !confirm(`This link is ${url.length.toLocaleString()} characters long. Some chat apps cut long links. Share it anyway?`)) return
    const note = Object.keys(files).length ? ' Images and other project files are not included in the link.' : ''
    if (navigator.share) {
      try { await navigator.share({ title: docTitle(source), url }) } catch { /* the person closed the share sheet */ }
      return
    }
    try {
      await navigator.clipboard.writeText(url)
      alert('Link copied. Anyone who opens it gets their own copy of this document.' + note)
    } catch {
      prompt('Copy this link:', url)
    }
  }

  function setGoal() {
    const answer = prompt('Word goal for this document (empty for none):', goals[currentId] ?? '')
    if (answer === null) return
    const next = { ...goals, [currentId]: Number(answer) > 0 ? Math.round(Number(answer)) : undefined }
    localStorage.setItem('goals', JSON.stringify(next))
    setGoals(next)
  }

  function goToPos(pos) {
    const view = viewRef.current
    setPane('editor')
    view.dispatch({ selection: { anchor: Math.min(pos, view.state.doc.length) }, scrollIntoView: true })
    view.focus()
  }

  const goToLine = (i) => goToPos(viewRef.current.state.doc.line(Math.min(i + 1, viewRef.current.state.doc.lines)).from)

  function addDocument(text) {
    const doc = newDoc(text)
    setStore((s) => ({ docs: [doc, ...s.docs], currentId: doc.id }))
  }

  function keepBin(next) {
    setBin(next)
    store.saveBin(next).catch((e) => setSaveError(saveProblem(e, 'the bin was not saved', 'Deleted documents may come back after a reload.')))
  }

  // Deleting moves a document to the bin; it can be restored for 30 days.
  function deleteDocument(id) {
    keepBin([{ ...docs.find((d) => d.id === id), deleted: Date.now() }, ...bin])
    setStore((s) => {
      const left = removeDoc(s.docs, id)
      return { docs: left, currentId: left.some((d) => d.id === s.currentId) ? s.currentId : left[0].id }
    })
  }

  function restoreFromBin(id) {
    const { deleted, ...doc } = bin.find((d) => d.id === id) // eslint-disable-line no-unused-vars
    keepBin(bin.filter((d) => d.id !== id))
    setStore((s) => ({ docs: [doc, ...s.docs.filter((d) => d.id !== id)], currentId: doc.id }))
  }

  function deleteForever(id) {
    if (confirm(`Delete "${docTitle(bin.find((d) => d.id === id).text)}" for good? This cannot be undone.`)) keepBin(bin.filter((d) => d.id !== id))
  }

  function togglePin(id) {
    const next = pinned.includes(id) ? pinned.filter((p) => p !== id) : [...pinned, id]
    localStorage.setItem('pinned', JSON.stringify(next))
    setPinned(next)
  }

  // Opens a document from the search box and highlights the first match.
  function openSearchResult(id, query) {
    flushSync(() => setStore((s) => ({ ...s, currentId: id })))
    const view = viewRef.current
    setPane('editor')
    openSearchPanel(view)
    view.dispatch({ effects: setSearchQuery.of(new SearchQuery({ search: query, caseSensitive: false })) })
    findNext(view)
  }

  // Outline: move a heading's whole section before heading `to`; one undo step.
  function moveSectionTo(from, to) {
    const view = viewRef.current
    view.dispatch({ changes: minimalChange(view.state.doc.toString(), moveSection(view.state.doc.toString(), from, to)), annotations: isolateHistory.of('full') })
  }

  async function openFile() {
    addDocument(await (await pickFile('.typ,.txt')).text())
  }

  const fileName = (ext) => `${docTitle(source).replace(/[^\p{L}\p{N}-]+/gu, '_')}.${ext}`
  const saveFile = () => download(source, fileName('typ'), 'text/plain')

  // Adds files to the project at `${folder}<name>` and keeps them for the next visit. Returns the paths.
  async function storeFiles(list, folder = '/') {
    const added = {}
    for (const file of list) added[(folder ?? folderFor(file.name)) + file.name.replace(/[^\w.-]/g, '_')] = await readDataUrl(file)
    return saveFiles(added)
  }

  // Adds { path: dataUrl } to the project.
  async function saveFiles(added, removed = []) {
    for (const [path, url] of Object.entries(added)) addFile(path, dataUrlBytes(url))
    for (const path of removed) removeFile(path)
    const next = { ...files, ...added }
    for (const path of removed) delete next[path]
    if (Object.keys(added).some((p) => fileKind(p) === 'font')) setFontsPending(true)
    setFiles(next)
    setImportError('')
    const changed = [...Object.keys(added), ...removed]
    writing.current++
    try {
      await store.saveFiles(added, removed)
      setUnsaved((u) => ({ ...u, paths: stillUnsaved(u.paths, changed, true) }))
    } catch (e) {
      setUnsaved((u) => ({ paths: stillUnsaved(u.paths, changed, false), cause: e }))
    } finally {
      writing.current--
    }
    return Object.keys(added)
  }

  async function insertImage() {
    const [path] = await storeFiles([await shrinkImage(await pickFile('image/png,image/jpeg,image/gif,image/svg+xml,image/webp'))], '/images/')
    applyTool({ before: `\n#image("${path}", width: 80%)\n`, after: '', placeholder: '' })
  }

  const addSources = async () => storeFiles([await pickFile('.bib,.yml,.yaml')])
  const uploadFiles = async () => storeFiles(await pickFile('', true), null)

  function insertFile(path) {
    setFilesOpen(false)
    applyTool({ before: insertFor(path, families[path]), after: '', placeholder: '' })
  }

  function deleteFile(path) {
    if (confirm(`Delete ${path}? Documents that use it will show an error.`)) saveFiles({}, [path])
  }

  async function importProject() {
    const file = await pickFile('.zip')
    let zip
    try {
      zip = readProjectZip(new Uint8Array(await file.arrayBuffer()))
    } catch (e) {
      return setImportError(`${file.name} was not imported: ${e.message}. Nothing was changed.`)
    }
    saveFiles(Object.fromEntries(Object.entries(zip.files).map(([p, bytes]) => [p, bytesDataUrl(bytes)])))
    const added = zip.docs.map((text) => newDoc(text))
    if (added.length) setStore((s) => ({ docs: [...added, ...s.docs], currentId: added[0].id }))
  }
  const insertBibliography = (style) =>
    applyTool({ before: `\n${bibliographyCall(sources, style)}\n`, after: '', placeholder: '' })

  // Scrolls the preview so that `y` (pt from the top of the whole document) is near the top.
  function scrollPreview(y) {
    const el = document.querySelector('.preview')
    const page = el?.querySelector('.pages svg')
    if (!page) return
    const scale = page.getBoundingClientRect().height / page.viewBox.baseVal.height
    el.scrollTop += page.getBoundingClientRect().top - el.getBoundingClientRect().top + y * scale - 16
  }

  async function goToHeading(i) {
    const view = viewRef.current
    const line = view.state.doc.line(Math.min(outlineOf(source)[i].line, view.state.doc.lines))
    view.dispatch({ selection: { anchor: line.from }, scrollIntoView: true })
    const h = (await queryHeadings(source).catch(() => []))[i]
    if (h) scrollPreview(pageBoxes(svg)[h.page - 1].y + h.y)
  }

  async function exportAs(kind) {
    if (kind === 'print') return printPdf()
    if (!svg) return setError('Nothing to export yet: fix the errors first.')
    if (kind === 'svg') return download(svg, fileName('svg'), 'image/svg+xml')
    if (kind === 'html') return download(standaloneHtml(docTitle(source), svg), fileName('html'), 'text/html')
    const boxes = pageBoxes(svg)
    const pngs = await Promise.all(boxes.map((box) => rasterPage(svg, box, 2).then((b) => b.arrayBuffer()).then((b) => new Uint8Array(b))))
    if (pngs.length === 1) return download(pngs[0], fileName('png'), 'image/png')
    const base = fileName('png').replace(/\.png$/, '')
    download(zipSync(Object.fromEntries(pngs.map((png, i) => [`${base}-${i + 1}.png`, png]))), `${base}-pages.zip`, 'application/zip')
  }

  // Prints the PDF through a hidden frame, so page breaks are Typst's own.
  async function printPdf() {
    try {
      const url = URL.createObjectURL(new Blob([await renderPdf(source)], { type: 'application/pdf' }))
      const frame = Object.assign(document.createElement('iframe'), { src: url, className: 'print-frame', title: 'Print' })
      frame.onload = () => {
        try {
          frame.contentWindow.print()
        } catch {
          window.open(url) // the browser's PDF viewer has its own print button
        }
        setTimeout(() => { frame.remove(); URL.revokeObjectURL(url) }, 60000)
      }
      document.body.append(frame)
    } catch (e) {
      setError(String(e))
    }
  }

  async function downloadPdf() {
    try {
      download(await renderPdf(source), fileName('pdf'), 'application/pdf')
    } catch (e) {
      setError(String(e))
    }
  }

  function startResize(ev) {
    ev.currentTarget.setPointerCapture(ev.pointerId)
    const move = (e) => {
      const r = panesRef.current.getBoundingClientRect()
      setSplit(Math.min(80, Math.max(20, ((e.clientX - r.left) / r.width) * 100)))
    }
    ev.target.addEventListener('pointermove', move)
    ev.target.addEventListener('pointerup', () => ev.target.removeEventListener('pointermove', move), { once: true })
  }

  function resizeWithKeys(ev) {
    const step = { ArrowLeft: -5, ArrowRight: 5 }[ev.key]
    if (step) setSplit((s) => Math.min(80, Math.max(20, s + step)))
  }

  return (
    <div className="app">
      <Toolbar
        keys={keys}
        status={saveError || fileError || dirty ? 'unsaved' : status}
        onTool={applyTool}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((o) => !o)}
        onTemplate={(t) => addDocument(t.text)}
        onGallery={() => setGalleryOpen(true)}
        onOpen={openFile}
        onSave={saveFile}
        onPageSetup={() => setSetupOpen(true)}
        onFiles={() => setFilesOpen(true)}
        onFind={findAndReplace}
        onHistory={() => setHistoryOpen(true)}
        onShare={shareDoc}
        mathOpen={mathOpen}
        onToggleMath={() => setMathOpen((o) => !o)}
        drawOpen={drawOpen}
        onToggleDraw={() => setDrawOpen((o) => !o)}
        scriptOpen={scriptOpen}
        onToggleScript={() => setScriptOpen((o) => !o)}
        onPackages={() => setPackagesOpen(true)}
        onImage={insertImage}
        onDownload={downloadPdf}
        onExport={exportAs}
        onSettings={() => setSettingsOpen(true)}
      />
      <FormatBar
        onTool={applyTool}
        labels={findLabels(source)}
        onTable={() => setTableOpen(true)}
        extraFonts={[...new Set(Object.values(families).filter(Boolean))]}
        citeKeys={citeKeys}
        hasSources={sources.length > 0}
        onAddSources={addSources}
        onBibliography={insertBibliography}
      />
      {drawOpen && <PalettePanel label="Draw and layout" groups={DRAW_GROUPS} onTool={applyTool} onClose={() => setDrawOpen(false)} />}
      {scriptOpen && <PalettePanel label="Scripting" groups={SCRIPT_GROUPS} onTool={applyTool} onClose={() => setScriptOpen(false)} />}
      <SettingsDialog
        open={settingsOpen}
        settings={settings}
        docs={docs}
        files={files}
        onChange={setSettings}
        onExportAll={backUp}
        onClearAll={clearAllData}
        onClose={() => setSettingsOpen(false)}
      />
      <HistoryDialog open={historyOpen} doc={docs.find((d) => d.id === currentId)} current={source} onRestore={restoreVersion} onClose={() => setHistoryOpen(false)} />
      <PackagesDialog
        open={packagesOpen}
        onInsert={(line) => { setPackagesOpen(false); applyTool({ before: `${line}\n`, after: '', placeholder: '' }) }}
        onClose={() => setPackagesOpen(false)}
      />
      {mathOpen && (
        <MathPanel
          inside={!!equation}
          previewSvg={eqSvg}
          numbering={readSetup(source).equationNumbering}
          onTemplate={(tool) => insertMath((inside) => mathTool(tool, inside))}
          onSymbol={(name) => insertMath((inside, prev) => symbolTool(name, inside, prev))}
          onNumbering={(on) => changeSetup({ ...readSetup(source), equationNumbering: on })}
          onClose={() => setMathOpen(false)}
        />
      )}
      <FilesDialog
        open={filesOpen}
        files={files}
        families={families}
        docs={docs}
        paths={paths}
        currentId={currentId}
        fontsPending={fontsPending}
        error={[importError, fileError].filter(Boolean).join('\n\n')}
        onUpload={uploadFiles}
        onInsert={insertFile}
        onDelete={deleteFile}
        onExport={backUp}
        onImport={importProject}
        onClose={() => { setFilesOpen(false); setImportError('') }}
      />
      <TableBuilder
        open={tableOpen}
        onInsert={(code) => { setTableOpen(false); applyTool({ before: `\n${code}\n`, after: '', placeholder: '' }) }}
        onClose={() => setTableOpen(false)}
      />
      <PageSetup
        open={setupOpen}
        settings={readSetup(source)}
        conflicts={conflicts(source)}
        onChange={changeSetup}
        onClose={() => setSetupOpen(false)}
      />
      {updateReady && (
        <div className="update-bar" role="status">
          A new version of the editor is available.
          <button className="link" onClick={() => location.reload()}>Reload now</button>
          <button className="tool" aria-label="Later" title="Later" onClick={() => setUpdateReady(false)}><X size={16} /></button>
        </div>
      )}
      {backupBar && (
        <div className="update-bar" role="status">
          Your documents are saved only in this browser. Keep a copy somewhere safe.
          <button className="link" onClick={backUp}>Back up now (.zip)</button>
          <button className="tool" aria-label="Remind me tomorrow" title="Remind me tomorrow" onClick={snoozeBackup}><X size={16} /></button>
        </div>
      )}
      <Tour />
      <TemplateGallery open={galleryOpen} onPick={(t) => { setGalleryOpen(false); addDocument(t.text) }} onClose={() => setGalleryOpen(false)} />
      <div className="pane-tabs phone-only" role="tablist" aria-label="View">
        <button role="tab" aria-selected={pane === 'editor'} onClick={() => setPane('editor')}>Edit</button>
        <button role="tab" aria-selected={pane === 'preview'} onClick={() => setPane('preview')}>Preview</button>
      </div>
      <div className="body">
        {sidebarOpen && (
          <Sidebar
            docs={docs}
            currentId={currentId}
            onSelect={(id) => {
            setStore((s) => ({ ...s, currentId: id }))
            setConflictNote('')
            if (!matchMedia('(min-width: 761px)').matches) setSidebarOpen(false) // sidebar covers the editor on phones
          }}
            onNew={() => addDocument(newDocText(settings.newDoc))}
            onDelete={deleteDocument}
            bin={bin}
            onRestore={restoreFromBin}
            onDeleteForever={deleteForever}
            pinned={pinned}
            onPin={togglePin}
            onSearchResult={openSearchResult}
            onMoveSection={moveSectionTo}
            outline={outlineOf(source)}
            source={source}
            onNote={goToPos}
            svg={svg}
            onHeading={goToHeading}
            onPage={(i) => scrollPreview(pageBoxes(svg)[i].y)}
          />
        )}
        <main className="panes" data-pane={pane} ref={panesRef} style={{ '--split': `${split}%` }}>
          <SourceEditor viewRef={viewRef} docId={currentId} value={source} diagnostics={diagnostics} lineWrap={settings.lineWrap} lineNumbers={settings.lineNumbers} fontSize={settings.editorFontSize} assist={settings.assist} spellcheck={settings.spellcheck} lang={docLang(source)} citeKeys={citeKeys} keys={keys} onCursor={setCursor} onChange={setSource} onTool={applyTool} onSave={settings.autosave ? saveFile : keepDocs} />
          <div
            className="resizer"
            role="separator"
            aria-label="Resize panes"
            aria-orientation="vertical"
            aria-valuenow={Math.round(split)}
            tabIndex={0}
            onPointerDown={startResize}
            onKeyDown={resizeWithKeys}
          />
          <Preview
            svg={svg}
            error={[saveError, conflictNote, fileError, error].filter(Boolean).join('\n\n')}
            zoom={zoom}
            onZoom={(d) => setZoom((z) => Math.min(200, Math.max(50, z + d)))}
            stats={docStats(source, pageBoxes(svg).length)}
            goal={goals[currentId]}
            dark={settings.darkPreview}
            onDark={() => setSettings({ ...settings, darkPreview: !settings.darkPreview })}
            onGoal={setGoal}
            problems={diagnostics.map((d) => ({ line: diagLine(d), text: friendly(d.message), original: d.message, severity: d.severity }))}
            onProblem={goToLine}
            onPageClick={jumpToSource}
          />
        </main>
      </div>
    </div>
  )
}
