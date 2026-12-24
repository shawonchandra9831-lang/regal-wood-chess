import { useCallback, useEffect, useRef, useState } from 'react';
import { PieceColor } from '@/types/chess';
import { TimeControlOption } from '@/types/gameSettings';

const timesFor = (control: TimeControlOption) => control === 'unlimited' ? null : control === '5min' ? 300 : 600;

// Keep fractional seconds: a series of quick AI turns must still cost time.
export function useGameClock(control: TimeControlOption, player: PieceColor, finished: boolean,
  onTimeout: (loser: PieceColor) => void, initial?: { whiteTime: number | null; blackTime: number | null }) {
  const [times, setTimes] = useState(() => ({
    white: initial ? initial.whiteTime : timesFor(control),
    black: initial ? initial.blackTime : timesFor(control),
  }));
  const remaining = useRef(times);
  const lastTick = useRef(Date.now());
  const timeout = useRef(onTimeout);
  timeout.current = onTimeout;
  const expired = useRef(false);

  const resetClock = useCallback((next: TimeControlOption) => {
    const value = timesFor(next);
    remaining.current = { white: value, black: value };
    expired.current = false;
    lastTick.current = Date.now();
    setTimes(remaining.current);
  }, []);

  useEffect(() => {
    lastTick.current = Date.now();
    if (control === 'unlimited' || finished) return;
    const tick = () => {
      const now = Date.now();
      const elapsed = Math.max(0, now - lastTick.current) / 1000;
      lastTick.current = now;
      const value = remaining.current[player];
      if (value === null || expired.current) return;
      const next = Math.max(0, Math.round((value - elapsed) * 1000) / 1000);
      remaining.current = { ...remaining.current, [player]: next };
      setTimes(remaining.current);
      if (next === 0) {
        expired.current = true;
        timeout.current(player);
      }
    };
    const interval = setInterval(tick, 100);
    return () => {
      clearInterval(interval);
      tick(); // Charge the final partial tick when a move ends the turn.
    };
  }, [control, player, finished]);

  return { whiteTime: times.white, blackTime: times.black, resetClock };
}