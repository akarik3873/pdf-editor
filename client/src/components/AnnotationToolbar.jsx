import '../styles/AnnotationToolbar.css';
import { TOOLS } from '../tools/toolTypes';

const TOOL_META = [
  { id: TOOLS.SELECT,    label: 'Selection',      iconClass: 'ti ti--select',    glyph: '' },
  { id: TOOLS.HIGHLIGHT, label: 'Highlight',      iconClass: 'ti ti--highlight', glyph: 'A' },
  { id: TOOLS.UNDERLINE, label: 'Underline',      iconClass: 'ti ti--underline', glyph: 'A' },
  { id: TOOLS.STRIKE,    label: 'Strikethrough',  iconClass: 'ti ti--strike',    glyph: 'A' },
  { id: TOOLS.TEXT,      label: 'Text box',       iconClass: 'ti ti--text',      glyph: 'T' },
  { id: TOOLS.PEN,       label: 'Pen',            iconClass: 'ti ti--pen',       glyph: '\u270E' },
  { id: TOOLS.ERASER,    label: 'Eraser',         iconClass: 'ti ti--eraser',    glyph: '\u25AC' },
];

export default function AnnotationToolbar({ tool, onSelectTool, onUndo, canUndo = false }) {
  return (
    <div className="toolbar" role="toolbar" aria-label="Annotation tools">
      {TOOL_META.map((meta) => {
        const active = tool === meta.id;
        return (
          <button
            key={meta.id}
            type="button"
            className={`toolbar__btn${active ? ' toolbar__btn--active' : ''}`}
            aria-label={meta.label}
            aria-pressed={active}
            onClick={() => onSelectTool(meta.id)}
          >
            <span className={meta.iconClass} aria-hidden="true">{meta.glyph}</span>
          </button>
        );
      })}
      <span className="toolbar__divider" />
      <button
        type="button"
        className="toolbar__btn toolbar__btn--undo"
        aria-label="Undo"
        disabled={!canUndo}
        onClick={onUndo}
      >
        {'\u238C'}
      </button>
    </div>
  );
}
