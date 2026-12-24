import { Settings, Download, FolderOpen, FolderTree, Image, Shapes, Braces, Package, LayoutTemplate, PanelLeft, Pi, Save, Settings2 } from 'lucide-react'
import { TOOLS } from '../data/tools.js'
import { TEMPLATES } from '../data/templates.js'

const ICON = { size: 17, strokeWidth: 2 }

export function IconButton({ title, icon: Icon, onClick }) {
  return (
    <button className="tool" title={title} aria-label={title} onClick={onClick}>
      <Icon {...ICON} />
    </button>
  )
}

export default function Toolbar({ status, sidebarOpen, onToggleSidebar, onTool, onTemplate, onOpen, onSave, onPageSetup, onFiles, mathOpen, onToggleMath, drawOpen, onToggleDraw, scriptOpen, onToggleScript, onPackages, onImage, onDownload, onExport, onSettings }) {
  return (
    <header className="topbar">
      <button className="tool" title="Documents" aria-label="Documents" aria-expanded={sidebarOpen} onClick={onToggleSidebar}>
        <PanelLeft {...ICON} />
      </button>
      <span className="brand">Typst Editor</span>
      <nav className="tools" aria-label="Toolbar">
        <label className="tool template" title="New from template">
          <LayoutTemplate {...ICON} />
          <select
            aria-label="New from template"
            value=""
            onChange={(e) => onTemplate(TEMPLATES[e.target.value])}
          >
            <option value="" disabled>New from template</option>
            {TEMPLATES.map((t, i) => <option key={t.name} value={i}>{t.name[0].toUpperCase() + t.name.slice(1)}</option>)}
          </select>
        </label>
        <IconButton title="Open .typ file" icon={FolderOpen} onClick={onOpen} />
        <IconButton title="Save .typ file (Ctrl+S)" icon={Save} onClick={onSave} />
        <IconButton title="Page setup" icon={Settings2} onClick={onPageSetup} />
        <IconButton title="Project files" icon={FolderTree} onClick={onFiles} />
        <span className="divider" />
        {TOOLS.map((tool, i) => (
          <span key={tool.title} className="tool-wrap">
            {i > 0 && TOOLS[i - 1].group !== tool.group && <span className="divider" />}
            <IconButton title={tool.title} icon={tool.icon} onClick={() => onTool(tool)} />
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
        <IconButton title="Packages" icon={Package} onClick={onPackages} />
        <IconButton title="Insert image" icon={Image} onClick={onImage} />
      </nav>
      <span className={`status ${status}`} role="status" title={status}>
        <span className="dot" />
        <span className="status-text">{{ saved: 'Saved', compiling: 'Compiling…', error: 'Error', unsaved: 'Not saved' }[status]}</span>
      </span>
      <select className="picker export" aria-label="Export" title="Export as image, SVG, web page, or print" value="" onChange={(e) => onExport(e.target.value)}>
        <option value="" disabled>Export</option>
        <option value="png">PNG images</option>
        <option value="svg">SVG</option>
        <option value="html">Web page (.html)</option>
        <option value="print">Print…</option>
      </select>
      <button className="primary" onClick={onDownload}>
        <Download {...ICON} />
        <span><span className="long">Download </span>PDF</span>
      </button>
      <IconButton title="Settings" icon={Settings} onClick={onSettings} />
    </header>
  )
}
