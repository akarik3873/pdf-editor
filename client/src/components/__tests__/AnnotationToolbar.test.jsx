import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';

// Mock the CSS import
vi.mock('../../styles/AnnotationToolbar.css', () => ({}));

import AnnotationToolbar from '../AnnotationToolbar';
import { TOOLS } from '../../tools/toolTypes';

const ALL_TOOL_LABELS = [
  'Selection',
  'Highlight',
  'Underline',
  'Strikethrough',
  'Text box',
  'Pen',
  'Eraser',
];

describe('AnnotationToolbar', () => {
  it('renders all tool buttons', () => {
    render(
      <AnnotationToolbar
        tool={TOOLS.SELECT}
        onSelectTool={() => {}}
        onUndo={() => {}}
      />
    );

    for (const label of ALL_TOOL_LABELS) {
      expect(screen.getByRole('button', { name: label })).toBeInTheDocument();
    }
  });

  it('renders the undo button', () => {
    render(
      <AnnotationToolbar
        tool={TOOLS.SELECT}
        onSelectTool={() => {}}
        onUndo={() => {}}
      />
    );

    expect(screen.getByRole('button', { name: 'Undo' })).toBeInTheDocument();
  });

  it('highlights the active tool with aria-pressed', () => {
    render(
      <AnnotationToolbar
        tool={TOOLS.HIGHLIGHT}
        onSelectTool={() => {}}
        onUndo={() => {}}
      />
    );

    const highlightBtn = screen.getByRole('button', { name: 'Highlight' });
    expect(highlightBtn).toHaveAttribute('aria-pressed', 'true');

    // Other tools should not be pressed
    const selectBtn = screen.getByRole('button', { name: 'Selection' });
    expect(selectBtn).toHaveAttribute('aria-pressed', 'false');
  });

  it('applies the active CSS class to the selected tool', () => {
    render(
      <AnnotationToolbar
        tool={TOOLS.PEN}
        onSelectTool={() => {}}
        onUndo={() => {}}
      />
    );

    const penBtn = screen.getByRole('button', { name: 'Pen' });
    expect(penBtn).toHaveClass('toolbar__btn--active');

    const selectBtn = screen.getByRole('button', { name: 'Selection' });
    expect(selectBtn).not.toHaveClass('toolbar__btn--active');
  });

  it('calls onSelectTool with the tool id when a tool button is clicked', async () => {
    const onSelectTool = vi.fn();
    const user = userEvent.setup();

    render(
      <AnnotationToolbar
        tool={TOOLS.SELECT}
        onSelectTool={onSelectTool}
        onUndo={() => {}}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Pen' }));
    expect(onSelectTool).toHaveBeenCalledWith(TOOLS.PEN);

    await user.click(screen.getByRole('button', { name: 'Highlight' }));
    expect(onSelectTool).toHaveBeenCalledWith(TOOLS.HIGHLIGHT);
  });

  it('calls onUndo when the undo button is clicked', async () => {
    const onUndo = vi.fn();
    const user = userEvent.setup();

    render(
      <AnnotationToolbar
        tool={TOOLS.SELECT}
        onSelectTool={() => {}}
        onUndo={onUndo}
        canUndo={true}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(onUndo).toHaveBeenCalledOnce();
  });

  it('disables the undo button when canUndo is false', () => {
    render(
      <AnnotationToolbar
        tool={TOOLS.SELECT}
        onSelectTool={() => {}}
        onUndo={() => {}}
        canUndo={false}
      />
    );

    expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled();
  });

  it('enables the undo button when canUndo is true', () => {
    render(
      <AnnotationToolbar
        tool={TOOLS.SELECT}
        onSelectTool={() => {}}
        onUndo={() => {}}
        canUndo={true}
      />
    );

    expect(screen.getByRole('button', { name: 'Undo' })).toBeEnabled();
  });

  it('renders a toolbar with proper aria-label', () => {
    render(
      <AnnotationToolbar
        tool={TOOLS.SELECT}
        onSelectTool={() => {}}
        onUndo={() => {}}
      />
    );

    expect(screen.getByRole('toolbar', { name: 'Annotation tools' })).toBeInTheDocument();
  });
});
