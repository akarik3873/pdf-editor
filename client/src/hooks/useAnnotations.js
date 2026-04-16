import { useState, useEffect, useCallback, useRef } from 'react';
import { api } from '../api';

export function useAnnotations(docId) {
  const [annotations, setAnnotations] = useState([]);
  const [loading, setLoading] = useState(true);
  const undoStack = useRef([]);
  const [canUndo, setCanUndo] = useState(false);
  const annotationsRef = useRef(annotations);
  annotationsRef.current = annotations;

  useEffect(() => {
    if (!docId) return;
    let cancelled = false;
    setLoading(true);
    (async () => {
      try {
        const res = await api.listAnnotations(docId);
        if (!cancelled) setAnnotations(res.annotations || []);
      } catch (e) {
        console.error('Failed to load annotations:', e);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [docId]);

  const pushUndo = useCallback((entry) => {
    undoStack.current.push(entry);
    setCanUndo(true);
  }, []);

  const addAnnotation = useCallback(async (annotation) => {
    try {
      const res = await api.createAnnotation(docId, annotation);
      const saved = res.annotation;
      setAnnotations(prev => [...prev, saved]);
      pushUndo({ action: 'add', annotation: saved });
      return saved;
    } catch (e) {
      console.error('Failed to create annotation:', e);
      return null;
    }
  }, [docId, pushUndo]);

  const updateAnnotation = useCallback(async (id, patch) => {
    const prev = annotationsRef.current.find(a => a.id === id);
    try {
      const res = await api.updateAnnotation(id, patch);
      const updated = res.annotation;
      setAnnotations(anns => anns.map(a => a.id === id ? updated : a));
      if (prev) pushUndo({ action: 'update', annotation: { ...prev } });
      return updated;
    } catch (e) {
      console.error('Failed to update annotation:', e);
      return null;
    }
  }, [pushUndo]);

  const removeAnnotation = useCallback(async (id) => {
    const prev = annotationsRef.current.find(a => a.id === id);
    try {
      await api.deleteAnnotation(id);
      setAnnotations(anns => anns.filter(a => a.id !== id));
      if (prev) pushUndo({ action: 'delete', annotation: { ...prev } });
    } catch (e) {
      console.error('Failed to delete annotation:', e);
    }
  }, [pushUndo]);

  const undo = useCallback(async () => {
    const entry = undoStack.current.pop();
    if (!entry) return;
    setCanUndo(undoStack.current.length > 0);

    switch (entry.action) {
      case 'add':
        try {
          await api.deleteAnnotation(entry.annotation.id);
          setAnnotations(anns => anns.filter(a => a.id !== entry.annotation.id));
        } catch (e) {
          console.error('Undo failed:', e);
        }
        break;
      case 'delete':
        try {
          const res = await api.createAnnotation(docId, {
            page: entry.annotation.page,
            tool: entry.annotation.tool,
            color: entry.annotation.color,
            data: entry.annotation.data,
          });
          setAnnotations(anns => [...anns, res.annotation]);
        } catch (e) {
          console.error('Undo failed:', e);
        }
        break;
      case 'update':
        try {
          const patch = {
            page: entry.annotation.page,
            tool: entry.annotation.tool,
            color: entry.annotation.color,
            data: entry.annotation.data,
          };
          const res = await api.updateAnnotation(entry.annotation.id, patch);
          setAnnotations(anns =>
            anns.map(a => a.id === entry.annotation.id ? res.annotation : a),
          );
        } catch (e) {
          console.error('Undo failed:', e);
        }
        break;
    }
  }, [docId]);

  return { annotations, loading, addAnnotation, updateAnnotation, removeAnnotation, undo, canUndo };
}
