import { useState, useCallback } from 'react';
import { TOOLS } from './toolTypes';

const DEFAULT_COLORS = {
  [TOOLS.HIGHLIGHT]: '#f7d94c',
  [TOOLS.UNDERLINE]: '#e23b3b',
  [TOOLS.STRIKE]: '#e23b3b',
  [TOOLS.TEXT]: '#2f8bff',
  [TOOLS.PEN]: '#e23b3b',
  [TOOLS.SELECT]: null,
  [TOOLS.ERASER]: null,
};

export function useAnnotationTool(initial = TOOLS.HIGHLIGHT) {
  const [tool, setTool] = useState(initial);
  const [colorMap, setColorMap] = useState({ ...DEFAULT_COLORS });

  const selectTool = useCallback((next) => setTool(next), []);

  const color = colorMap[tool] || null;

  const setColor = useCallback((newColor) => {
    setColorMap(prev => ({ ...prev, [tool]: newColor }));
  }, [tool]);

  return { tool, selectTool, color, setColor };
}
