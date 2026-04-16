import { useState } from 'react';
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

const PALETTE = [
  { value: '#f7d94c', label: 'Yellow' },
  { value: '#e23b3b', label: 'Red' },
  { value: '#2f8bff', label: 'Blue' },
  { value: '#4caf50', label: 'Green' },
  { value: '#ff9800', label: 'Orange' },
  { value: '#9c27b0', label: 'Purple' },
  { value: '#000000', label: 'Black' },
  { value: '#ffffff', label: 'White' },
];

const TOOLS_WITH_COLOR = new Set([TOOLS.HIGHLIGHT, TOOLS.UNDERLINE, TOOLS.STRIKE, TOOLS.TEXT, TOOLS.PEN]);

export default function AnnotationToolbar({ tool, onSelectTool, color, onColorChange, onUndo, canUndo = false }) {
  const [showPalette, setShowPalette] = useState(false);
  const showColorBtn = TOOLS_WITH_COLOR.has(tool);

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
            onClick={() => { onSelectTool(meta.id); setShowPalette(false); }}
          >
            <span className={meta.iconClass} aria-hidden="true">{meta.glyph}</span>
          </button>
        );
      })}

      {/* Color swatch */}
      {showColorBtn && (
        <div className="toolbar__color-wrap">
          <button
            type="button"
            className="toolbar__btn toolbar__btn--color"
            aria-label="Pick color"
            onClick={() => setShowPalette(v => !v)}
          >
            <span className="toolbar__color-dot" style={{ backgroundColor: color || '#f7d94c' }} />
          </button>
          {showPalette && (
            <div className="toolbar__palette">
              {PALETTE.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  className={`toolbar__swatch${color === c.value ? ' toolbar__swatch--active' : ''}`}
                  style={{ backgroundColor: c.value }}
                  aria-label={c.label}
                  onClick={() => { onColorChange(c.value); setShowPalette(false); }}
                />
              ))}
            </div>
          )}
        </div>
      )}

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
