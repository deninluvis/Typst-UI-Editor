import { BookPlus, Table, Tag } from 'lucide-react'
import { IconButton } from './Toolbar.jsx'
import { BIB_STYLES, CODE_LANGS, COLORS, CONTENTS, FIGURES, FONTS, FORMAT_TOOLS, QUICK, SIZES, codeBlockTool, insertTool, labelTool, textTool } from '../data/format.js'

// A select that applies its choice once and then shows its label again.
function PickerSelect({ label, options, onPick, render = (o) => o }) {
  return (
    <select className="picker" aria-label={label} title={label} value="" onChange={(e) => onPick(e.target.value)}>
      <option value="" disabled>{label}</option>
      {options.map((o) => <option key={o} value={o}>{render(o)}</option>)}
    </select>
  )
}

export default function FormatBar({ onTool, labels, onTable, extraFonts = [], citeKeys, hasSources, onAddSources, onBibliography }) {
  const styleName = Object.fromEntries(BIB_STYLES)
  return (
    <div className="formatbar" role="toolbar" aria-label="Text formatting">
      <PickerSelect label="Font" options={[...FONTS, ...extraFonts]} onPick={(font) => onTool(textTool({ font }))} />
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
      <span className="divider" />
      <IconButton title="Insert table" icon={Table} onClick={onTable} />
      <PickerSelect label="Figure" options={Object.keys(FIGURES)} onPick={(k) => onTool(insertTool(FIGURES[k]))} />
      <IconButton title="Add label" icon={Tag} onClick={() => onTool(labelTool)} />
      <PickerSelect label={labels.length ? 'Reference' : 'No labels yet'} options={labels} render={(l) => `@${l}`} onPick={(l) => onTool(insertTool(`@${l}`))} />
      <PickerSelect label="Contents" options={Object.keys(CONTENTS)} onPick={(k) => onTool(insertTool(CONTENTS[k]))} />
      <PickerSelect label="Insert" options={Object.keys(QUICK)} onPick={(k) => onTool(insertTool(QUICK[k]))} />
      <span className="divider" />
      <IconButton title="Add sources (.bib or .yml)" icon={BookPlus} onClick={onAddSources} />
      <PickerSelect label={citeKeys.length ? 'Cite' : 'No sources yet'} options={citeKeys} render={(k) => `@${k}`} onPick={(k) => onTool(insertTool(`@${k}`))} />
      {hasSources && <PickerSelect label="Bibliography" options={BIB_STYLES.map(([s]) => s)} render={(s) => styleName[s]} onPick={onBibliography} />}
    </div>
  )
}
