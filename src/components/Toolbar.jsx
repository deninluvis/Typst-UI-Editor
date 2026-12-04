import { TOOLS } from '../data/tools.js'

export default function Toolbar({ onTool, onDownload }) {
  return (
    <header className="topbar">
      <span className="brand">Typst Editor</span>
      <nav className="tools" aria-label="Formatting">
        {TOOLS.map((tool, i) => (
          <span key={tool.title} className="tool-wrap">
            {i > 0 && TOOLS[i - 1].group !== tool.group && <span className="divider" />}
            <button className="tool" title={tool.title} aria-label={tool.title} onClick={() => onTool(tool)}>
              {tool.label}
            </button>
          </span>
        ))}
      </nav>
      <button className="primary" onClick={onDownload}>Download PDF</button>
    </header>
  )
}
