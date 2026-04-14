import { useState, useCallback } from 'react';
import { TOOLS } from './toolTypes';

export function useAnnotationTool(initial = TOOLS.HIGHLIGHT) {
  const [tool, setTool] = useState(initial);
  const selectTool = useCallback((next) => setTool(next), []);
  return { tool, selectTool };
}
