import { useState } from 'react';

export interface UseCommandHistoryReturn {
  push: (cmd: string) => void;
  handleKeyDown: (e: React.KeyboardEvent, setInput: (v: string) => void) => void;
}

/**
 * Arrow-key command history cycling.
 */
export default function useCommandHistory(): UseCommandHistoryReturn {
  const [cmdHistory, setCmdHistory] = useState<string[]>([]);
  const [cmdIdx, setCmdIdx] = useState(-1);

  const push = (cmd: string): void => {
    setCmdHistory((prev) => [cmd, ...prev]);
    setCmdIdx(-1);
  };

  const handleKeyDown = (e: React.KeyboardEvent, setInput: (v: string) => void): void => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (cmdHistory.length > 0) {
        const next = Math.min(cmdIdx + 1, cmdHistory.length - 1);
        setCmdIdx(next);
        setInput(cmdHistory[next]!);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (cmdIdx > 0) {
        const next = cmdIdx - 1;
        setCmdIdx(next);
        setInput(cmdHistory[next]!);
      } else {
        setCmdIdx(-1);
        setInput('');
      }
    }
  };

  return { push, handleKeyDown };
}
