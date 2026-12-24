import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useGameClock } from './useGameClock';

describe('timed matches', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(0); });
  afterEach(() => vi.useRealTimers());
  it('charges the AI even when each turn is shorter than one second', () => {
    const { result, rerender } = renderHook(({ player }: { player: 'white' | 'black' }) =>
      useGameClock('5min', player, false, vi.fn()), { initialProps: { player: 'black' } });
    act(() => vi.advanceTimersByTime(550));
    rerender({ player: 'white' });
    expect(result.current.blackTime).toBeCloseTo(299.45);
    act(() => vi.advanceTimersByTime(400));
    rerender({ player: 'black' });
    act(() => vi.advanceTimersByTime(550));
    rerender({ player: 'white' });
    expect(result.current.blackTime).toBeCloseTo(298.9);
    expect(result.current.whiteTime).toBeCloseTo(299.6);
  });
  it('ends a match at zero, not one second later', () => {
    const onTimeout = vi.fn();
    const { result } = renderHook(() => useGameClock('5min', 'black', false, onTimeout,
      { whiteTime: 300, blackTime: 0.5 }));
    act(() => vi.advanceTimersByTime(500));
    expect(result.current.blackTime).toBe(0);
    expect(onTimeout).toHaveBeenCalledWith('black');
    expect(onTimeout).toHaveBeenCalledTimes(1);
  });
  it('does not run unlimited or finished matches', () => {
    const { result } = renderHook(() => useGameClock('unlimited', 'black', false, vi.fn()));
    const done = renderHook(() => useGameClock('10min', 'white', true, vi.fn()));
    act(() => vi.advanceTimersByTime(3000));
    expect(result.current.blackTime).toBeNull();
    expect(done.result.current.whiteTime).toBe(600);
  });
  it('resets both clocks for a new match', () => {
    const { result } = renderHook(() => useGameClock('5min', 'white', false, vi.fn()));
    act(() => vi.advanceTimersByTime(1500));
    act(() => result.current.resetClock('5min'));
    expect(result.current.whiteTime).toBe(300);
    expect(result.current.blackTime).toBe(300);
  });
});