import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';

import PageIndicator from '../PageIndicator';

describe('PageIndicator', () => {
  it('displays the correct "X of Y" page count text', () => {
    render(<PageIndicator current={3} total={10} />);

    expect(screen.getByText('3 of 10')).toBeInTheDocument();
  });

  it('displays page 1 of 1 for single-page documents', () => {
    render(<PageIndicator current={1} total={1} />);

    expect(screen.getByText('1 of 1')).toBeInTheDocument();
  });

  it('renders nothing when total is 0', () => {
    const { container } = render(<PageIndicator current={0} total={0} />);

    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing when total is undefined', () => {
    const { container } = render(<PageIndicator current={1} total={undefined} />);

    expect(container).toBeEmptyDOMElement();
  });

  it('has aria-live="polite" for accessibility', () => {
    render(<PageIndicator current={2} total={5} />);

    const indicator = screen.getByText('2 of 5');
    expect(indicator).toHaveAttribute('aria-live', 'polite');
  });
});
