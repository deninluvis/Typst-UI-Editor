// App settings, kept in localStorage under "settings".
import { DEFAULTS, applySetup } from './pageSetup.js'

export const SETTINGS_DEFAULTS = {
  theme: 'system', // system | light | dark
  editorFontSize: 14,
  lineWrap: true,
  lineNumbers: true,
  autosave: true,
  previewDelay: 300, // ms after the last keystroke
  assist: true, // autocomplete and hover help
  spellcheck: true, // the browser's spell checker, on prose only
  darkPreview: false, // show pages in dark colours (the PDF stays as it is)
  shortcuts: {}, // changed formatting shortcuts, see lib/shortcuts.js
  newDoc: { paper: DEFAULTS.paper, font: DEFAULTS.font, size: DEFAULTS.size, lang: DEFAULTS.lang },
}

export function loadSettings(storage) {
  let saved = {}
  try {
    saved = JSON.parse(storage.getItem('settings') ?? '{}') ?? {}
  } catch {
    // broken JSON: start from the defaults
  }
  return { ...SETTINGS_DEFAULTS, ...saved, newDoc: { ...SETTINGS_DEFAULTS.newDoc, ...saved.newDoc } }
}

export const saveSettings = (storage, settings) => storage.setItem('settings', JSON.stringify(settings))

// Text for a new blank document: empty, or the page-setup block when the defaults were changed.
export const newDocText = (newDoc) => applySetup('', { ...DEFAULTS, ...newDoc }).replace(/\n$/, '\n\n')

// Characters used by documents, project files (as stored) and the settings left in localStorage.
export function storageUsage(docs, files, storage) {
  const size = (texts) => texts.reduce((n, t) => n + t.length, 0)
  const stored = (url) => (/^data:[^,]*;base64,/.test(url) ? Math.round(((url.length - url.indexOf(',') - 1) * 3) / 4) : url.length) // kept as bytes
  const out = { documents: size(docs.map((d) => d.text)), files: Object.values(files).reduce((n, url) => n + stored(url), 0), other: 0 }
  for (let i = 0; i < storage.length; i++) out.other += storage.key(i).length + (storage.getItem(storage.key(i))?.length ?? 0)
  return { ...out, total: out.documents + out.files + out.other }
}

export function formatSize(n) {
  if (n > 0 && n < 1024) return 'under 1 KB'
  if (n < 1024 ** 2) return `${Math.round(n / 1024)} KB`
  return n < 1024 ** 3 ? `${(n / 1024 ** 2).toFixed(1)} MB` : `${(n / 1024 ** 3).toFixed(1)} GB`
}
