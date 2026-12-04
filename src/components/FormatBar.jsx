import { IconButton } from './Toolbar.jsx'
import { CODE_LANGS, COLORS, FONTS, FORMAT_TOOLS, SIZES, codeBlockTool, textTool } from '../data/format.js'

// A select that applies its choice once and then shows its label again.
function PickerSelect({ label, options, onPick, render = (o) => o }) {
  return (
    <select className="picker" aria-label={label} title={label} value="" onChange={(e) => onPick(e.target.value)}>
      <option value="" disabled>{label}</option>
      {options.map((o) => <option key={o} value={o}>{render(o)}</option>)}
    </select>
  )
}

export default function FormatBar({ onTool }) {
  return (
    <div className="formatbar" role="toolbar" aria-label="Text formatting">
      <PickerSelect label="Font" options={FONTS} onPick={(font) => onTool(textTool({ font }))} />
      <PickerSelect label="Size" options={SIZES} render={(s) => `${s} pt`} onPick={(size) => onTool(textTool({ size }))} />
      <PickerSelect label="Colour" options={COLORS} onPick={(fill) => onTool(textTool({ fill }))} />
      {FORMAT_TOOLS.map((tool, i) => (
        <span key={tool.title} className="tool-wrap">
          {(i === 0 || FORMAT_TOOLS[i - 1].group !== tool.group) && <span className="divider" />}
          <IconButton title={tool.title} icon={tool.icon} onClick={() => onTool(tool)} />
        </span>
      ))}
      <span className="divider" />
      <PickerSelect label="Code block" options={CODE_LANGS} onPick={(lang) => onTool(codeBlockTool(lang))} />
    </div>
  )
}
