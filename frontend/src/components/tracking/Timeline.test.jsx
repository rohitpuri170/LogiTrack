import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import Timeline, { ProgressSteps } from './Timeline';

describe('Timeline', () => {
  it('lists events newest first', () => {
    const events = [
      { key: 1, status: 'CREATED', at: '2026-11-01T10:00:00' },
      { key: 2, status: 'PICKED_UP', at: '2026-11-02T10:00:00', note: 'Collected at depot' },
    ];
    render(<Timeline events={events} />);
    const items = screen.getAllByRole('listitem');
    expect(items[0]).toHaveTextContent('Picked up');
    expect(items[0]).toHaveTextContent('Collected at depot');
    expect(items[1]).toHaveTextContent('Created');
  });

  it('does not invent events when there are none', () => {
    render(<Timeline events={[]} />);
    expect(screen.getByText(/No tracking events recorded yet/)).toBeInTheDocument();
  });
});

describe('ProgressSteps', () => {
  it('shows every step of the normal path', () => {
    render(<ProgressSteps status="IN_WAREHOUSE" />);
    expect(screen.getAllByRole('listitem')).toHaveLength(5);
  });
  it('explains cancelled and failed shipments instead of a progress bar', () => {
    const { rerender } = render(<ProgressSteps status="CANCELLED" />);
    expect(screen.getByText(/was cancelled/)).toBeInTheDocument();
    rerender(<ProgressSteps status="FAILED_DELIVERY" />);
    expect(screen.getByText(/Delivery attempt failed/)).toBeInTheDocument();
  });
});
