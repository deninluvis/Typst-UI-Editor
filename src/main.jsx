import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'
import App from './App.jsx'
import { TEMPLATES } from './data/templates.js'
import { openStore } from './lib/store.js'

const store = await openStore(indexedDB, localStorage, TEMPLATES.find((t) => t.name === 'welcome').text, new BroadcastChannel('typst-editor'))

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App store={store} />
  </StrictMode>,
)

// Asks the browser not to delete documents when the device runs low on space. Some browsers decide by themselves.
navigator.storage?.persist?.().catch(() => {})

// Offline support. Dev builds skip it so edits are never served from cache.
if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js')
