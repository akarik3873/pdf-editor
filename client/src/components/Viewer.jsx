import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import TopBar from './TopBar';
import AnnotationToolbar from './AnnotationToolbar';
import BottomNav from './BottomNav';
import HorizontalPdfScroller from './HorizontalPdfScroller';
import PageIndicator from './PageIndicator';
import { useAnnotationTool } from '../tools/useAnnotationTool';
import { useAnnotations } from '../hooks/useAnnotations';
import { api } from '../api';
import '../styles/PdfViewer.css';

export default function Viewer() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { tool, selectTool, color, setColor } = useAnnotationTool();
  const { annotations, addAnnotation, updateAnnotation, removeAnnotation, undo, canUndo } = useAnnotations(id);
  const [doc, setDoc] = useState(null);
  const [url, setUrl] = useState(null);
  const [totalPages, setTotalPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [error, setError] = useState(null);
  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api.getDocument(id);
        if (cancelled) return;
        setDoc(res.document);
        setUrl(res.url);
      } catch (e) {
        if (!cancelled) setError(e.message);
      }
    })();
    return () => { cancelled = true; };
  }, [id]);

  return (
    <div className="app-shell">
      <TopBar onBack={() => navigate(-1)} title="Annotate" />
      <AnnotationToolbar
        tool={tool}
        onSelectTool={selectTool}
        color={color}
        onColorChange={setColor}
        onUndo={undo}
        canUndo={canUndo}
      />
      <main className="pdf-stage">
        {error ? (
          <div className="pdf-empty">
            <div className="pdf-empty__title">Couldn't load document</div>
            <div>{error}</div>
          </div>
        ) : (
          <HorizontalPdfScroller
            fileUrl={url}
            onPagesLoaded={setTotalPages}
            onActivePageChange={setCurrentPage}
            annotations={annotations}
            activeTool={tool}
            activeColor={color}
            onAddAnnotation={addAnnotation}
            onUpdateAnnotation={updateAnnotation}
            onRemoveAnnotation={removeAnnotation}
            selectedId={selectedId}
            onSelect={setSelectedId}
          />
        )}
        <PageIndicator current={currentPage} total={totalPages} />
      </main>
      <BottomNav active="ai" />
    </div>
  );
}
