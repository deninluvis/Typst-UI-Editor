// App settings, kept in localStorage under "settings".
import { DEFAULTS, applySetup } from './pageSetup.js'

export const SETTINGS_DEFAULTS = {
  theme: 'system', // system | light | dark
  editorFontSize: 14,
  lineWrap: true,
  lineNumbers: true,
  autosave: true,
  previewDelay: 300, // ms after the last keystroke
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

// Characters used in storage (keys and values), split into documents, project files and the rest.
export function storageUsage(storage) {
  const out = { documents: 0, files: 0, other: 0, total: 0 }
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i)
    const n = key.length + (storage.getItem(key)?.length ?? 0)
    out[key === 'docs' ? 'documents' : key === 'images' ? 'files' : 'other'] += n
    out.total += n
  }
  return out
}
