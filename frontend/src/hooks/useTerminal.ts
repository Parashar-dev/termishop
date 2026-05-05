import { useState, useCallback } from 'react';
import { MOTD } from '../constants';
import type { HistoryItem, HistoryItemSeed } from '../types';

let idCounter = 0;
export const nextId = (): number => ++idCounter;

export interface UseTerminalReturn {
  history: HistoryItem[];
  setHistory: React.Dispatch<React.SetStateAction<HistoryItem[]>>;
  print: (content: string, type?: HistoryItem['type'], cls?: string) => void;
  printLines: (lines: HistoryItemSeed[]) => void;
  pushRaw: (item: HistoryItemSeed) => void;
  clear: () => void;
}

/**
 * Manages terminal history output (print / printLines / clear).
 */
export default function useTerminal(): UseTerminalReturn {
  const [history, setHistory] = useState<HistoryItem[]>(
    MOTD.map((h) => ({ ...h, id: nextId() }))
  );

  const print = useCallback((content: string, type: HistoryItem['type'] = 'text', cls = '') => {
    setHistory((prev) => [...prev, { type, content, cls, id: nextId() }]);
  }, []);

  const printLines = useCallback((lines: HistoryItemSeed[]) => {
    setHistory((prev) => [...prev, ...lines.map((l) => ({ ...l, id: nextId() }))]);
  }, []);

  const pushRaw = useCallback((item: HistoryItemSeed) => {
    setHistory((prev) => [...prev, { ...item, id: nextId() }]);
  }, []);

  const clear = useCallback(() => setHistory([]), []);

  return { history, setHistory, print, printLines, pushRaw, clear };
}
