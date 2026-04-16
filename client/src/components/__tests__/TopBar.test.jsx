import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';

// Mock the CSS import
vi.mock('../../styles/TopBar.css', () => ({}));

import TopBar from '../TopBar';

describe('TopBar', () => {
  it('renders the back button', () => {
    render(<TopBar onBack={() => {}} />);

    expect(screen.getByRole('button', { name: /back/i })).toBeInTheDocument();
  });

  it('renders the default "Annotate" title', () => {
    render(<TopBar onBack={() => {}} />);

    expect(screen.getByText('Annotate')).toBeInTheDocument();
  });

  it('renders a custom title when provided', () => {
    render(<TopBar onBack={() => {}} title="My Document" />);

    expect(screen.getByText('My Document')).toBeInTheDocument();
  });

  it('calls onBack when the back button is clicked', async () => {
    const onBack = vi.fn();
    const user = userEvent.setup();

    render(<TopBar onBack={onBack} />);

    await user.click(screen.getByRole('button', { name: /back/i }));
    expect(onBack).toHaveBeenCalledOnce();
  });

  it('renders the "More" kebab button', () => {
    render(<TopBar onBack={() => {}} />);

    expect(screen.getByRole('button', { name: /more/i })).toBeInTheDocument();
  });

  it('renders as a header element', () => {
    render(<TopBar onBack={() => {}} />);

    expect(screen.getByRole('banner')).toBeInTheDocument();
  });
});
