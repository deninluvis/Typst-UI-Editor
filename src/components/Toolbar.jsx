import { Settings, Download, FolderOpen, FolderTree, Image, Shapes, Braces, Package, LayoutTemplate, PanelLeft, Pi, Save, Settings2, Search, History, Ellipsis, Share2 } from 'lucide-react'
import { TOOLS } from '../data/tools.js'
import { TEMPLATES } from '../data/templates.js'
import { keyLabel, toolName } from '../lib/shortcuts.js'

const MAC = /Mac|iPhone|iPad/.test(navigator.platform)

const ICON = { size: 17, strokeWidth: 2 }

export function IconButton({ title, icon: Icon, onClick }) {
  return (
    <button className="tool" title={title} aria-label={title} onClick={onClick}>
      <Icon {...ICON} />
    </button>
  )
}

function TemplateSelect({ onTemplate, onGallery, className, children }) {
  return (
    <label className={className} title="New from template">
      {children}
      <select aria-label="New from template" value="" onChange={(e) => (e.target.value === 'gallery' ? onGallery() : onTemplate(TEMPLATES[e.target.value]))}>
        <option value="" disabled>New from template</option>
        <option value="gallery">Browse with pictures…</option>
        {TEMPLATES.map((t, i) => <option key={t.name} value={i}>{t.name[0].toUpperCase() + t.name.slice(1)}</option>)}
      </select>
    </label>
  )
}

function ExportSelect({ onExport, className }) {
  return (
    <select className={className} aria-label="Export" title="Export as image, SVG, web page, or print" value="" onChange={(e) => onExport(e.target.value)}>
      <option value="" disabled>Export</option>
      <option value="png">PNG images</option>
      <option value="svg">SVG</option>
      <option value="html">Web page (.html)</option>
      <option value="print">Print…</option>
    </select>
  )
}

export default function Toolbar({ keys = {}, status, sidebarOpen, onToggleSidebar, onTool, onTemplate, onGallery, onOpen, onSave, onPageSetup, onFiles, onFind, onHistory, onShare, mathOpen, onToggleMath, drawOpen, onToggleDraw, scriptOpen, onToggleScript, onPackages, onImage, onDownload, onExport, onSettings }) {
  // Document-level actions: icons on wide screens, the More menu on phones.
  const actions = [
    { title: 'Open .typ file', icon: FolderOpen, onClick: onOpen },
    { title: 'Save .typ file (Ctrl+S)', icon: Save, onClick: onSave },
    { title: 'Page setup', icon: Settings2, onClick: onPageSetup },
    { title: 'Project files', icon: FolderTree, onClick: onFiles },
    { title: 'Find and replace (Ctrl+F)', icon: Search, onClick: onFind },
    { title: 'Version history', icon: History, onClick: onHistory },
    { title: 'Share as a link', icon: Share2, onClick: onShare },
    { title: 'Packages', icon: Package, onClick: onPackages },
  ]
  const closeMenu = (fn) => (...args) => { document.getElementById('more-menu')?.hidePopover?.(); fn(...args) }
  return (
    <header className="topbar">
      <button className="tool" title="Documents" aria-label="Documents" aria-expanded={sidebarOpen} onClick={onToggleSidebar}>
        <PanelLeft {...ICON} />
      </button>
      <span className="brand">Typst Editor</span>
      <button className="tool phone-only" title="More" aria-label="More" popoverTarget="more-menu">
        <Ellipsis {...ICON} />
      </button>
      <div id="more-menu" className="more-menu" popover="auto" role="menu" aria-label="More">
        <TemplateSelect className="menu-item" onTemplate={closeMenu(onTemplate)} onGallery={closeMenu(onGallery)}><LayoutTemplate {...ICON} /> New from template</TemplateSelect>
        {actions.map((a) => (
          <button key={a.title} className="menu-item" role="menuitem" onClick={closeMenu(a.onClick)}>
            <a.icon {...ICON} /> {a.title.replace(/ \(.*\)$/, '')}
          </button>
        ))}
        <label className="menu-item">
          <Download {...ICON} /> Export
          <ExportSelect onExport={closeMenu(onExport)} />
        </label>
      </div>
      <nav className="tools" aria-label="Toolbar">
        <span className="desktop-only">
          <TemplateSelect className="tool template" onTemplate={onTemplate} onGallery={onGallery}><LayoutTemplate {...ICON} /></TemplateSelect>
          {actions.map((a) => <IconButton key={a.title} {...a} />)}
          <span className="divider" />
        </span>
        {TOOLS.map((tool, i) => (
          <span key={tool.title} className="tool-wrap">
            {i > 0 && TOOLS[i - 1].group !== tool.group && <span className="divider" />}
            <IconButton title={keys[toolName(tool)] ? `${tool.title} (${keyLabel(keys[toolName(tool)], MAC)})` : tool.title} icon={tool.icon} onClick={() => onTool(tool)} />
          </span>
        ))}
        <button className={`tool ${mathOpen ? 'on' : ''}`} title="Math palette" aria-label="Math palette" aria-pressed={mathOpen} onClick={onToggleMath}>
          <Pi {...ICON} />
        </button>
        <button className={`tool ${drawOpen ? 'on' : ''}`} title="Draw & layout" aria-label="Draw and layout" aria-pressed={drawOpen} onClick={onToggleDraw}>
          <Shapes {...ICON} />
        </button>
        <button className={`tool ${scriptOpen ? 'on' : ''}`} title="Scripting" aria-label="Scripting" aria-pressed={scriptOpen} onClick={onToggleScript}>
          <Braces {...ICON} />
        </button>
        <IconButton title="Insert image" icon={Image} onClick={onImage} />
      </nav>
      <span className={`status ${status}`} role="status" title={status}>
        <span className="dot" />
        <span className="status-text">{{ saved: 'Saved', compiling: 'Compiling…', error: 'Error', unsaved: 'Not saved' }[status]}</span>
      </span>
      <ExportSelect className="picker export" onExport={onExport} />
      <button className="primary" onClick={onDownload}>
        <Download {...ICON} />
        <span><span className="long">Download </span>PDF</span>
      </button>
      <IconButton title="Settings" icon={Settings} onClick={onSettings} />
    </header>
  )
}
