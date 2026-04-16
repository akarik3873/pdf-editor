import { useState, useRef, useCallback, useEffect } from 'react';
import { TOOLS } from '../tools/toolTypes';
import '../styles/AnnotationOverlay.css';

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

function getPoint(e, svgEl) {
  const r = svgEl.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
}

function buildPath(points, w, h) {
  if (points.length < 2) return '';
  const pts = points.map(p => ({ x: p.x * w, y: p.y * h }));
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i].x + pts[i + 1].x) / 2;
    const my = (pts[i].y + pts[i + 1].y) / 2;
    d += ` Q ${pts[i].x} ${pts[i].y} ${mx} ${my}`;
  }
  d += ` L ${pts[pts.length - 1].x} ${pts[pts.length - 1].y}`;
  return d;
}

function hitRect(pt, r) {
  return pt.x >= r.x && pt.x <= r.x + r.width && pt.y >= r.y && pt.y <= r.y + r.height;
}

function hitPoints(pt, points, tolerance) {
  return points.some(p => Math.abs(p.x - pt.x) < tolerance && Math.abs(p.y - pt.y) < tolerance);
}

function hitTest(pt, ann) {
  const d = ann.data;
  switch (ann.tool) {
    case 'highlight':
    case 'underline':
    case 'strike':
      return (d.rects || []).some(r => hitRect(pt, r));
    case 'pen':
      return hitPoints(pt, d.points || [], 0.02);
    case 'text':
      return hitRect(pt, { x: d.x, y: d.y, width: d.width || 0.2, height: d.height || 0.05 });
    default:
      return false;
  }
}

function translateAnnotation(ann, dx, dy) {
  const data = { ...ann.data };
  switch (ann.tool) {
    case 'highlight':
    case 'underline':
    case 'strike':
      data.rects = (data.rects || []).map(r => ({
        ...r, x: r.x + dx, y: r.y + dy,
      }));
      break;
    case 'pen':
      data.points = (data.points || []).map(p => ({ x: p.x + dx, y: p.y + dy }));
      break;
    case 'text':
      data.x = (data.x || 0) + dx;
      data.y = (data.y || 0) + dy;
      break;
  }
  return data;
}

/* ------------------------------------------------------------------ */
/*  Render individual annotations                                      */
/* ------------------------------------------------------------------ */

function RenderAnnotation({ ann, width, height, isSelected, interactive }) {
  const id = ann.id;
  const d = ann.data;
  const pointerEvents = interactive ? 'auto' : 'none';
  const cls = `annotation-shape${isSelected ? ' annotation--selected' : ''}`;

  switch (ann.tool) {
    case 'highlight':
      return (d.rects || []).map((r, i) => (
        <rect key={`${id}-${i}`} data-annotation-id={id}
          x={r.x * width} y={r.y * height}
          width={r.width * width} height={r.height * height}
          fill={ann.color || '#f7d94c'} opacity={0.35}
          className={cls} style={{ pointerEvents }} />
      ));
    case 'underline':
      return (d.rects || []).map((r, i) => (
        <line key={`${id}-${i}`} data-annotation-id={id}
          x1={r.x * width} y1={(r.y + r.height) * height}
          x2={(r.x + r.width) * width} y2={(r.y + r.height) * height}
          stroke={ann.color || '#e23b3b'} strokeWidth={2}
          className={cls} style={{ pointerEvents }} />
      ));
    case 'strike':
      return (d.rects || []).map((r, i) => (
        <line key={`${id}-${i}`} data-annotation-id={id}
          x1={r.x * width} y1={(r.y + r.height / 2) * height}
          x2={(r.x + r.width) * width} y2={(r.y + r.height / 2) * height}
          stroke={ann.color || '#e23b3b'} strokeWidth={2}
          className={cls} style={{ pointerEvents }} />
      ));
    case 'pen': {
      const path = buildPath(d.points || [], width, height);
      return path ? (
        <path key={id} data-annotation-id={id} d={path}
          stroke={ann.color || '#e23b3b'} strokeWidth={d.strokeWidth || 2}
          fill="none" strokeLinecap="round" strokeLinejoin="round"
          className={cls} style={{ pointerEvents }} />
      ) : null;
    }
    case 'text': {
      const w = Math.max((d.width || 0.2) * width, 40);
      const h = Math.max((d.height || 0.05) * height, 20);
      return (
        <foreignObject key={id} data-annotation-id={id}
          x={d.x * width} y={d.y * height} width={w} height={h}
          className={cls} style={{ pointerEvents, overflow: 'visible' }}>
          <div xmlns="http://www.w3.org/1999/xhtml" style={{
            color: ann.color || '#2f8bff',
            fontSize: `${(d.fontSize || 0.02) * height}px`,
            fontFamily: 'inherit', whiteSpace: 'pre-wrap', wordBreak: 'break-word',
          }}>
            {d.text}
          </div>
        </foreignObject>
      );
    }
    default:
      return null;
  }
}

/* ------------------------------------------------------------------ */
/*  Main overlay component                                             */
/* ------------------------------------------------------------------ */

export default function AnnotationOverlay({
  pageNumber, width, height,
  annotations, activeTool, activeColor,
  onAddAnnotation, onUpdateAnnotation, onRemoveAnnotation,
  selectedId, onSelect,
}) {
  const svgRef = useRef(null);
  const [drawing, setDrawing] = useState(null);
  const [textInput, setTextInput] = useState(null);
  const [dragState, setDragState] = useState(null);
  const textRef = useRef(null);
  const pointsRef = useRef([]);

  const pageAnnotations = annotations.filter(a => a.page === pageNumber);
  const isInteractive = activeTool === TOOLS.ERASER || activeTool === TOOLS.SELECT;

  /* ---- pointer handlers ---- */

  const handlePointerDown = useCallback((e) => {
    const svg = svgRef.current;
    if (!svg) return;
    e.preventDefault();
    svg.setPointerCapture(e.pointerId);
    const pt = getPoint(e, svg);

    switch (activeTool) {
      case TOOLS.HIGHLIGHT:
      case TOOLS.UNDERLINE:
      case TOOLS.STRIKE:
        setDrawing({ tool: activeTool, sx: pt.x, sy: pt.y, ex: pt.x, ey: pt.y });
        break;
      case TOOLS.PEN:
        pointsRef.current = [pt];
        setDrawing({ tool: TOOLS.PEN, points: [pt] });
        break;
      case TOOLS.TEXT:
        setTextInput({ x: pt.x, y: pt.y });
        break;
      case TOOLS.ERASER: {
        const tgt = e.target.closest('[data-annotation-id]');
        if (tgt) onRemoveAnnotation(tgt.dataset.annotationId);
        break;
      }
      case TOOLS.SELECT: {
        const tgt = e.target.closest('[data-annotation-id]');
        if (tgt) {
          const aid = tgt.dataset.annotationId;
          onSelect?.(aid);
          const ann = pageAnnotations.find(a => a.id === aid);
          if (ann) setDragState({ id: aid, startPt: pt, data: ann.data, tool: ann.tool });
        } else {
          onSelect?.(null);
        }
        break;
      }
    }
  }, [activeTool, pageAnnotations, onRemoveAnnotation, onSelect]);

  const handlePointerMove = useCallback((e) => {
    const svg = svgRef.current;
    if (!svg) return;
    const pt = getPoint(e, svg);

    if (drawing) {
      switch (drawing.tool) {
        case TOOLS.HIGHLIGHT:
        case TOOLS.UNDERLINE:
        case TOOLS.STRIKE:
          setDrawing(prev => ({ ...prev, ex: pt.x, ey: pt.y }));
          break;
        case TOOLS.PEN:
          pointsRef.current.push(pt);
          setDrawing(prev => ({ ...prev, points: [...pointsRef.current] }));
          break;
      }
    }

    if (dragState) {
      const dx = pt.x - dragState.startPt.x;
      const dy = pt.y - dragState.startPt.y;
      setDragState(prev => ({ ...prev, dx, dy }));
    }

    if (activeTool === TOOLS.ERASER && e.buttons === 1) {
      const tgt = document.elementFromPoint(e.clientX, e.clientY);
      const annEl = tgt?.closest?.('[data-annotation-id]');
      if (annEl) onRemoveAnnotation(annEl.dataset.annotationId);
    }
  }, [drawing, dragState, activeTool, onRemoveAnnotation]);

  const handlePointerUp = useCallback(async (e) => {
    const svg = svgRef.current;
    if (svg && e) svg.releasePointerCapture(e.pointerId);

    if (drawing) {
      const defaultColors = {
        [TOOLS.HIGHLIGHT]: '#f7d94c',
        [TOOLS.UNDERLINE]: '#e23b3b',
        [TOOLS.STRIKE]: '#e23b3b',
        [TOOLS.PEN]: '#e23b3b',
      };
      switch (drawing.tool) {
        case TOOLS.HIGHLIGHT:
        case TOOLS.UNDERLINE:
        case TOOLS.STRIKE: {
          const x = Math.min(drawing.sx, drawing.ex);
          const y = Math.min(drawing.sy, drawing.ey);
          const w = Math.abs(drawing.ex - drawing.sx);
          const h = Math.abs(drawing.ey - drawing.sy);
          if (w > 0.005 && h > 0.005) {
            await onAddAnnotation({
              page: pageNumber, tool: drawing.tool,
              color: activeColor || defaultColors[drawing.tool],
              data: { rects: [{ x, y, width: w, height: h }] },
            });
          }
          break;
        }
        case TOOLS.PEN: {
          if (pointsRef.current.length > 1) {
            await onAddAnnotation({
              page: pageNumber, tool: TOOLS.PEN,
              color: activeColor || '#e23b3b',
              data: { points: [...pointsRef.current], strokeWidth: 2 },
            });
          }
          pointsRef.current = [];
          break;
        }
      }
      setDrawing(null);
    }

    if (dragState && (dragState.dx || dragState.dy)) {
      const newData = translateAnnotation(
        { tool: dragState.tool, data: dragState.data },
        dragState.dx || 0, dragState.dy || 0,
      );
      await onUpdateAnnotation(dragState.id, { data: newData });
    }
    setDragState(null);
  }, [drawing, dragState, pageNumber, activeColor, onAddAnnotation, onUpdateAnnotation]);

  /* ---- text submit ---- */

  const handleTextSubmit = useCallback(async (text) => {
    if (text?.trim() && textInput) {
      await onAddAnnotation({
        page: pageNumber, tool: TOOLS.TEXT,
        color: activeColor || '#2f8bff',
        data: { x: textInput.x, y: textInput.y, text: text.trim(), fontSize: 0.02, width: 0.25, height: 0.06 },
      });
    }
    setTextInput(null);
  }, [textInput, pageNumber, activeColor, onAddAnnotation]);

  useEffect(() => {
    if (textInput && textRef.current) textRef.current.focus();
  }, [textInput]);

  /* ---- keyboard delete ---- */

  useEffect(() => {
    if (!selectedId) return;
    function onKey(e) {
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT') return;
        onRemoveAnnotation(selectedId);
        onSelect?.(null);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedId, onRemoveAnnotation, onSelect]);

  /* ---- render preview ---- */

  function renderPreview() {
    if (!drawing) return null;
    const col = activeColor;
    switch (drawing.tool) {
      case TOOLS.HIGHLIGHT: {
        const x = Math.min(drawing.sx, drawing.ex) * width;
        const y = Math.min(drawing.sy, drawing.ey) * height;
        const w = Math.abs(drawing.ex - drawing.sx) * width;
        const h = Math.abs(drawing.ey - drawing.sy) * height;
        return <rect x={x} y={y} width={w} height={h} fill={col || '#f7d94c'} opacity={0.35} className="annotation-preview" />;
      }
      case TOOLS.UNDERLINE: {
        const x = Math.min(drawing.sx, drawing.ex) * width;
        const y2 = Math.max(drawing.sy, drawing.ey) * height;
        const w = Math.abs(drawing.ex - drawing.sx) * width;
        return <line x1={x} y1={y2} x2={x + w} y2={y2} stroke={col || '#e23b3b'} strokeWidth={2} className="annotation-preview" />;
      }
      case TOOLS.STRIKE: {
        const x = Math.min(drawing.sx, drawing.ex) * width;
        const my = ((drawing.sy + drawing.ey) / 2) * height;
        const w = Math.abs(drawing.ex - drawing.sx) * width;
        return <line x1={x} y1={my} x2={x + w} y2={my} stroke={col || '#e23b3b'} strokeWidth={2} className="annotation-preview" />;
      }
      case TOOLS.PEN: {
        const d = buildPath(drawing.points, width, height);
        return d ? <path d={d} stroke={col || '#e23b3b'} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" className="annotation-preview" /> : null;
      }
      default:
        return null;
    }
  }

  /* ---- render drag-moved annotations ---- */

  function renderWithDragOffset(ann) {
    if (dragState && dragState.id === ann.id && (dragState.dx || dragState.dy)) {
      const movedAnn = {
        ...ann,
        data: translateAnnotation(ann, dragState.dx || 0, dragState.dy || 0),
      };
      return <RenderAnnotation key={ann.id} ann={movedAnn} width={width} height={height} isSelected={selectedId === ann.id} interactive={isInteractive} />;
    }
    return <RenderAnnotation key={ann.id} ann={ann} width={width} height={height} isSelected={selectedId === ann.id} interactive={isInteractive} />;
  }

  const cursorMap = {
    [TOOLS.SELECT]: 'default',
    [TOOLS.HIGHLIGHT]: 'crosshair',
    [TOOLS.UNDERLINE]: 'crosshair',
    [TOOLS.STRIKE]: 'crosshair',
    [TOOLS.TEXT]: 'text',
    [TOOLS.PEN]: 'crosshair',
    [TOOLS.ERASER]: 'not-allowed',
  };

  return (
    <div className="annotation-overlay" style={{ width, height }}>
      <svg ref={svgRef} className="annotation-svg" width={width} height={height}
        style={{ cursor: cursorMap[activeTool] || 'default' }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}>
        {/* Invisible hit target so the SVG captures pointer events even when empty */}
        <rect x={0} y={0} width={width} height={height} fill="transparent" />
        {pageAnnotations.map(renderWithDragOffset)}
        {renderPreview()}

        {/* selection handles */}
        {selectedId && (() => {
          const ann = pageAnnotations.find(a => a.id === selectedId);
          if (!ann) return null;
          const d = ann.data;
          let bx, by, bw, bh;
          switch (ann.tool) {
            case 'highlight': case 'underline': case 'strike': {
              const rects = d.rects || [];
              if (!rects.length) return null;
              bx = Math.min(...rects.map(r => r.x));
              by = Math.min(...rects.map(r => r.y));
              bw = Math.max(...rects.map(r => r.x + r.width)) - bx;
              bh = Math.max(...rects.map(r => r.y + r.height)) - by;
              break;
            }
            case 'pen': {
              const pts = d.points || [];
              if (!pts.length) return null;
              bx = Math.min(...pts.map(p => p.x));
              by = Math.min(...pts.map(p => p.y));
              bw = Math.max(...pts.map(p => p.x)) - bx;
              bh = Math.max(...pts.map(p => p.y)) - by;
              break;
            }
            case 'text':
              bx = d.x; by = d.y;
              bw = d.width || 0.2; bh = d.height || 0.05;
              break;
            default: return null;
          }
          const pad = 4;
          return (
            <rect className="annotation-selection-box"
              x={bx * width - pad} y={by * height - pad}
              width={bw * width + pad * 2} height={bh * height + pad * 2}
              fill="none" stroke="var(--accent-blue, #2f8bff)"
              strokeWidth={1.5} strokeDasharray="4 3" rx={3}
              style={{ pointerEvents: 'none' }} />
          );
        })()}
      </svg>

      {textInput && (
        <div className="annotation-text-input" style={{ left: textInput.x * width, top: textInput.y * height }}>
          <textarea ref={textRef} className="annotation-text-input__field"
            placeholder="Type here..."
            onBlur={(e) => handleTextSubmit(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleTextSubmit(e.target.value); }
              if (e.key === 'Escape') setTextInput(null);
            }} />
        </div>
      )}
    </div>
  );
}
