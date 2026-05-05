import { useState } from 'react';
import { API_URL } from '../constants';
import type { HistoryItem, HistoryItemSeed } from '../types';

interface UseAuthDeps {
  printLines: (lines: HistoryItemSeed[]) => void;
  print: (content: string, type?: HistoryItem['type'], cls?: string) => void;
}

export interface UseAuthReturn {
  token: string | null;
  username: string | null;
  showAuth: boolean;
  authMode: 'login' | 'register';
  authError: string | null;
  setShowAuth: React.Dispatch<React.SetStateAction<boolean>>;
  handleLogin: (user: string, pass: string) => Promise<void>;
  handleRegister: (user: string, pass: string, email: string) => Promise<void>;
  handleLogout: () => void;
  openAuth: (mode: 'login' | 'register') => void;
}

/**
 * Manages authentication state (token, username) and login/register/logout.
 */
export default function useAuth({ printLines, print }: UseAuthDeps): UseAuthReturn {
  const [token, setToken] = useState<string | null>(null);
  const [username, setUsername] = useState<string | null>(null);
  const [showAuth, setShowAuth] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authError, setAuthError] = useState<string | null>(null);

  const handleLogin = async (user: string, pass: string): Promise<void> => {
    setAuthError(null);
    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: user, password: pass }),
      });
      const data = await res.json();
      if (res.ok) {
        setToken(data.token);
        setUsername(user);
        setShowAuth(false);
        printLines([
          { type: 'text', content: `  ✓ Authentication successful — welcome back, ${user}`, cls: 'text-amber' },
          { type: 'text', content: `  Token: ${(data.token as string).substring(0, 20)}…`, cls: 'text-muted' },
          { type: 'text', content: '' },
        ]);
      } else {
        setAuthError(data.error || 'Invalid credentials');
      }
    } catch {
      setAuthError('Connection failed. Is the API gateway running?');
    }
  };

  const handleRegister = async (user: string, pass: string, email: string): Promise<void> => {
    setAuthError(null);
    try {
      const res = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: user, password: pass, email }),
      });
      const data = await res.json();
      if (res.ok) {
        if (data.token) {
          setToken(data.token);
          setUsername(user);
        }
        setShowAuth(false);
        printLines([
          { type: 'text', content: `  ✓ Account created for [${user}]`, cls: 'text-amber' },
          { type: 'text', content: `  Email: ${email}`, cls: 'text-muted' },
          data.token
            ? { type: 'text', content: `  Token: ${(data.token as string).substring(0, 20)}…`, cls: 'text-muted' }
            : { type: 'text', content: '  ⚠ Token unavailable — use "login" to authenticate.', cls: 'text-red' },
          { type: 'text', content: '' },
        ]);
      } else {
        setAuthError(data.error || 'Registration failed');
      }
    } catch {
      setAuthError('Connection failed. Is the API gateway running?');
    }
  };

  const handleLogout = (): void => {
    if (token) {
      setToken(null);
      setUsername(null);
      print('  Session destroyed.', 'text', 'text-amber');
    } else {
      print('  No active session.', 'text', 'text-muted');
    }
  };

  const openAuth = (mode: 'login' | 'register'): void => {
    setAuthMode(mode);
    setShowAuth(true);
    setAuthError(null);
  };

  return {
    token,
    username,
    showAuth,
    authMode,
    authError,
    setShowAuth,
    handleLogin,
    handleRegister,
    handleLogout,
    openAuth,
  };
}
