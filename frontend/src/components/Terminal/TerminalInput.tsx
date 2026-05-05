import type { InputMode } from '../../types';

/**
 * Returns the prompt label for special input modes, or null for default prompt.
 */
function getPromptLabel(inputMode: InputMode): string | null {
  switch (inputMode) {
    case 'select_address': return 'address# ▸';
    case 'upi':            return 'UPI ID ▸';
    case 'confirm_pay':    return 'confirm ▸';
    case 'profile_name':   return 'name ▸';
    case 'profile_phone':  return 'phone ▸';
    case 'add_address':    return 'address ▸';
    default:               return null;
  }
}

interface TerminalInputProps {
  input: string;
  setInput: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
  disabled: boolean;
  username: string | null;
  inputMode: InputMode;
  inputRef: React.RefObject<HTMLInputElement | null>;
}

/**
 * The input bar pinned at the bottom of the terminal.
 */
export default function TerminalInput({
  input,
  setInput,
  onSubmit,
  onKeyDown,
  disabled,
  username,
  inputMode,
  inputRef,
}: TerminalInputProps) {
  const specialPrompt = getPromptLabel(inputMode);
  const promptUser = username || 'guest';

  return (
    <form className="input-area" onSubmit={onSubmit}>
      {specialPrompt ? (
        <span className="prompt">
          <span className="path">{specialPrompt}</span>
        </span>
      ) : (
        <span className="prompt">
          <span className="host">{promptUser}</span>
          <span className="at">@</span>
          <span className="host">termishop</span>
          {' '}
          <span className="path">~</span>
          {' '}
          <span className="dollar">%</span>
        </span>
      )}
      <div className="input-wrapper" onClick={() => inputRef.current?.focus()}>
        <input
          ref={inputRef}
          className="sr-only"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKeyDown}
          disabled={disabled}
          autoFocus
          autoComplete="off"
          spellCheck={false}
          aria-label="Terminal input"
        />
        <span className="input-mirror">{input}</span>
        <span className="block-cursor" />
      </div>
    </form>
  );
}
