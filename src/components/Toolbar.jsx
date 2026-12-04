import { TOOLS } from '../data/tools.js'

export default function Toolbar({ onTool, onDownload }) {
  return (
    <header className="toolbar">
      {TOOLS.map((tool) => (
        <button key={tool.label} onClick={() => onTool(tool)}>{tool.label}</button>
      ))}
      <button className="primary" onClick={onDownload}>Download PDF</button>
    </header>
  )
}
