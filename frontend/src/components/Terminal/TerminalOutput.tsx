import { motion } from 'framer-motion';
import type { HistoryItem, TableData } from '../../types';

interface TerminalLineProps {
  item: HistoryItem;
}

/**
 * Renders a single history item (ascii banner, data table, or text line).
 */
export function TerminalLine({ item }: TerminalLineProps) {
  if (item.type === 'ascii') {
    return (
      <motion.pre
        className="ascii-banner"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6 }}
      >
        {item.content as string}
      </motion.pre>
    );
  }

  if (item.type === 'table') {
    const { headers, rows } = item.content as TableData;
    return (
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
      >
        <table className="data-table">
          <thead>
            <tr>
              {headers.map((h, i) => (
                <th key={i}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, ri) => (
              <tr key={ri}>
                {row.map((cell, ci) => (
                  <td key={ci}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </motion.div>
    );
  }

  return (
    <motion.div
      className={`output-line ${item.cls || ''}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.1 }}
    >
      {item.content as string}
    </motion.div>
  );
}

interface TerminalOutputProps {
  history: HistoryItem[];
  bottomRef: React.RefObject<HTMLDivElement | null>;
}

/**
 * Scrollable terminal output area — renders all history items.
 */
export default function TerminalOutput({ history, bottomRef }: TerminalOutputProps) {
  return (
    <div className="terminal-body">
      {history.map((item) => (
        <TerminalLine key={item.id} item={item} />
      ))}
      <div ref={bottomRef} />
    </div>
  );
}
