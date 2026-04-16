import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';

// Mock the CSS import
vi.mock('../../styles/BottomNav.css', () => ({}));

import BottomNav from '../BottomNav';

const NAV_ITEMS = ['Library', 'Search', 'AI', 'Reader', 'News'];

describe('BottomNav', () => {
  it('renders all navigation items', () => {
    render(<BottomNav onSelect={() => {}} />);

    for (const label of NAV_ITEMS) {
      expect(screen.getByRole('button', { name: label })).toBeInTheDocument();
    }
  });

  it('renders as a nav element with aria-label', () => {
    render(<BottomNav onSelect={() => {}} />);

    expect(screen.getByRole('navigation', { name: 'Primary' })).toBeInTheDocument();
  });

  it('marks the active item with aria-current="page"', () => {
    render(<BottomNav active="search" onSelect={() => {}} />);

    const searchBtn = screen.getByRole('button', { name: 'Search' });
    expect(searchBtn).toHaveAttribute('aria-current', 'page');
  });

  it('does not set aria-current on inactive items', () => {
    render(<BottomNav active="ai" onSelect={() => {}} />);

    const libraryBtn = screen.getByRole('button', { name: 'Library' });
    expect(libraryBtn).not.toHaveAttribute('aria-current');
  });

  it('defaults to "ai" as the active tab', () => {
    render(<BottomNav onSelect={() => {}} />);

    const aiBtn = screen.getByRole('button', { name: 'AI' });
    expect(aiBtn).toHaveAttribute('aria-current', 'page');
  });

  it('calls onSelect with the item id when a nav button is clicked', async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();

    render(<BottomNav onSelect={onSelect} />);

    await user.click(screen.getByRole('button', { name: 'Library' }));
    expect(onSelect).toHaveBeenCalledWith('grid');

    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(onSelect).toHaveBeenCalledWith('search');

    await user.click(screen.getByRole('button', { name: 'AI' }));
    expect(onSelect).toHaveBeenCalledWith('ai');

    await user.click(screen.getByRole('button', { name: 'Reader' }));
    expect(onSelect).toHaveBeenCalledWith('book');

    await user.click(screen.getByRole('button', { name: 'News' }));
    expect(onSelect).toHaveBeenCalledWith('news');
  });

  it('renders the AI button with a special "ai" variant styling', () => {
    render(<BottomNav onSelect={() => {}} />);

    const aiBtn = screen.getByRole('button', { name: 'AI' });
    expect(aiBtn).toHaveClass('bottomnav__btn--ai');
  });

  it('does not throw when onSelect is undefined and a button is clicked', async () => {
    const user = userEvent.setup();

    render(<BottomNav />);

    // Should not throw
    await user.click(screen.getByRole('button', { name: 'Library' }));
  });
});
