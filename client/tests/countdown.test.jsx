import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { LiveCountdown } from '../src/components/LiveCountdown.jsx';

describe('LiveCountdown Component', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-01T10:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('ticks every second and transitions cleanly to Expired when deadline passes', () => {
    // 5 seconds in the future
    const requiredBy = '2026-12-01T10:00:05.000Z';
    render(<LiveCountdown requiredBy={requiredBy} />);

    const timer = screen.getByRole('timer');
    expect(timer).toHaveTextContent('00:00:05');
    expect(timer).toHaveAttribute('aria-live', 'polite');

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(screen.getByRole('timer')).toHaveTextContent('00:00:03');

    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(screen.getByRole('status', { name: /deadline expired/i })).toHaveTextContent('Expired');
  });

  it('formats multi-day deadlines cleanly and shows Expired for null/past timestamps', () => {
    const multiDay = '2026-12-03T12:30:00.000Z'; // 2d 2h 30m
    const { rerender } = render(<LiveCountdown requiredBy={multiDay} />);
    expect(screen.getByRole('timer')).toHaveTextContent('2d 2h 30m');

    rerender(<LiveCountdown requiredBy={null} />);
    expect(screen.getByRole('status')).toHaveTextContent('Expired');
  });
});
