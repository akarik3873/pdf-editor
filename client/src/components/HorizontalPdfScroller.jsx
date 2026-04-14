import { useEffect, useRef, useState } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';

// Use the worker shipped in the package. Vite will turn this into a static URL.
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

export default function HorizontalPdfScroller({ fileUrl, onPagesLoaded, onActivePageChange }) {
  const scrollerRef = useRef(null);
  const pageRefs = useRef([]);
  const [numPages, setNumPages] = useState(0);
  const [pageHeight, setPageHeight] = useState(0);

  useEffect(() => {
    function measure() {
      if (scrollerRef.current) {
        // leave padding breathing room
        setPageHeight(scrollerRef.current.clientHeight - 32);
      }
    }
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  // Track which page is most visible
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el || !onActivePageChange || !numPages) return;
    function onScroll() {
      const mid = el.scrollLeft + el.clientWidth / 2;
      let best = 1;
      let bestDist = Infinity;
      for (let i = 0; i < pageRefs.current.length; i += 1) {
        const node = pageRefs.current[i];
        if (!node) continue;
        const center = node.offsetLeft + node.offsetWidth / 2;
        const d = Math.abs(center - mid);
        if (d < bestDist) {
          bestDist = d;
          best = i + 1;
        }
      }
      onActivePageChange(best);
    }
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, [numPages, onActivePageChange]);

  function handleLoad(pdf) {
    setNumPages(pdf.numPages);
    pageRefs.current = Array(pdf.numPages).fill(null);
    onPagesLoaded && onPagesLoaded(pdf.numPages);
  }

  if (!fileUrl) {
    return (
      <div className="pdf-empty">
        <div className="pdf-empty__title">No document loaded</div>
        <div>Upload a PDF from the Library to start annotating.</div>
      </div>
    );
  }

  return (
    <div className="pdf-scroller" ref={scrollerRef} data-testid="pdf-scroller">
      <Document file={fileUrl} onLoadSuccess={handleLoad} loading="Loading PDF...">
        {Array.from({ length: numPages }, (_, i) => (
          <div
            key={`page_${i + 1}`}
            className="pdf-page-card"
            ref={(n) => { pageRefs.current[i] = n; }}
          >
            <Page
              pageNumber={i + 1}
              height={pageHeight || 600}
              renderAnnotationLayer={false}
              renderTextLayer
            />
          </div>
        ))}
      </Document>
    </div>
  );
}
