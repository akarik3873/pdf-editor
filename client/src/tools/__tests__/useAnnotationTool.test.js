import { renderHook, act } from '@testing-library/react';
import { useAnnotationTool } from '../useAnnotationTool';
import { TOOLS } from '../toolTypes';

describe('useAnnotationTool', () => {
  it('defaults to HIGHLIGHT tool', () => {
    const { result } = renderHook(() => useAnnotationTool());
    expect(result.current.tool).toBe(TOOLS.HIGHLIGHT);
  });

  it('accepts a custom initial tool', () => {
    const { result } = renderHook(() => useAnnotationTool(TOOLS.PEN));
    expect(result.current.tool).toBe(TOOLS.PEN);
  });

  it('changes tool via selectTool', () => {
    const { result } = renderHook(() => useAnnotationTool());

    act(() => {
      result.current.selectTool(TOOLS.ERASER);
    });

    expect(result.current.tool).toBe(TOOLS.ERASER);
  });

  it('selectTool is stable across renders', () => {
    const { result, rerender } = renderHook(() => useAnnotationTool());
    const first = result.current.selectTool;
    rerender();
    expect(result.current.selectTool).toBe(first);
  });

  it('can cycle through all tools', () => {
    const { result } = renderHook(() => useAnnotationTool());

    for (const t of Object.values(TOOLS)) {
      act(() => result.current.selectTool(t));
      expect(result.current.tool).toBe(t);
    }
  });
});
