import { useCallback, useEffect, useRef, useState } from 'react';
import { createTurn } from './turn.js';

/** { turn: 'asking' | 'mine' | 'other', takeOver }. A browser without locks always reads. */
export function useTurn() {
  const [turn, setTurn] = useState(() => (navigator.locks ? 'asking' : 'mine'));
  const page = useRef(null);
  useEffect(() => {
    if (!navigator.locks) return;
    const mine = createTurn(navigator.locks, setTurn);
    page.current = mine;
    mine.join();
    return () => mine.leave();
  }, []);
  const takeOver = useCallback(() => page.current?.takeOver(), []);
  return { turn, takeOver };
}
