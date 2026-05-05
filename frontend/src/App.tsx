import { useState, useRef, useEffect } from 'react';
import { AnimatePresence } from 'framer-motion';
import type { InputMode, PendingOrder } from './types';
import { TerminalOutput, TerminalInput } from './components/Terminal';
import { AuthModal } from './components/Auth';
import useTerminal from './hooks/useTerminal';
import useAuth from './hooks/useAuth';
import useCart from './hooks/useCart';
import useProfile from './hooks/useProfile';
import useCommandHistory from './hooks/useCommandHistory';
import { handleSpecialInput, executeCommand } from './commands/registry';
import './index.css';

function App() {
  const [input, setInput] = useState('');
  const [inputMode, setInputMode] = useState<InputMode>('command');
  const [pendingOrder, setPendingOrder] = useState<PendingOrder | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const { history, setHistory, print, printLines, clear } = useTerminal();
  const auth = useAuth({ printLines, print });
  const cartHook = useCart();
  const profileHook = useProfile();
  const cmdHistory = useCommandHistory();

  useEffect(() => {
    if (!auth.showAuth) inputRef.current?.focus();
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history, auth.showAuth]);

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    const raw = input.trim();
    if (!raw) return;
    setInput('');

    const consumed = handleSpecialInput({
      inputMode, raw, print, printLines, setInputMode,
      addresses: profileHook.addresses, cart: cartHook.cart,
      pendingOrder, setPendingOrder,
      setName: profileHook.setName, setPhone: profileHook.setPhone,
      addAddress: profileHook.addAddress, clearCart: cartHook.clearCart,
    });
    if (consumed) return;

    cmdHistory.push(raw);
    print(`${auth.username || 'guest'}@termishop ~ % ${raw}`, 'text', 'text-white');

    await executeCommand({
      raw, print, printLines, setHistory,
      token: auth.token, username: auth.username,
      handleLogout: auth.handleLogout, openAuth: auth.openAuth,
      cart: cartHook.cart, productCache: cartHook.productCache,
      fetchProducts: cartHook.fetchProducts, addToCart: cartHook.addToCart,
      removeFromCart: cartHook.removeFromCart, cartTotal: cartHook.cartTotal,
      cartItemCount: cartHook.cartItemCount,
      profile: profileHook.profile, addresses: profileHook.addresses,
      removeAddress: profileHook.removeAddress,
      setInputMode, setPendingOrder, clear,
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent): void => {
    if (inputMode !== 'command') return;
    cmdHistory.handleKeyDown(e, setInput);
  };

  return (
    <>
      <div className="terminal" onClick={() => { if (!auth.showAuth) inputRef.current?.focus(); }}>
        <TerminalOutput history={history} bottomRef={bottomRef} />
        <TerminalInput
          input={input} setInput={setInput}
          onSubmit={handleSubmit} onKeyDown={handleKeyDown}
          disabled={auth.showAuth} username={auth.username}
          inputMode={inputMode} inputRef={inputRef}
        />
      </div>
      <AnimatePresence>
        {auth.showAuth && (
          <AuthModal mode={auth.authMode} onClose={() => auth.setShowAuth(false)}
            onLogin={auth.handleLogin} onRegister={auth.handleRegister} apiError={auth.authError} />
        )}
      </AnimatePresence>
    </>
  );
}

export default App;
