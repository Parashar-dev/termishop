import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Lock, Unlock, ShieldAlert, UserPlus } from 'lucide-react';

const AUTH_ART = `  ╔═══════════════════════╗
  ║   ▄▀▀▀▄ ▄▀▀▀▄ ▄▀▀▀▄ ║
  ║   █ ▀ █ █   █ █   █ ║
  ║   ▀▀▀▀▀ ▀▀▀▀▀ ▀▀▀▀▀ ║
  ╚═══════════════════════╝`;

interface AuthModalProps {
  onClose: () => void;
  onLogin: (user: string, pass: string) => Promise<void>;
  onRegister: (user: string, pass: string, email: string) => Promise<void>;
  apiError: string | null;
  mode: 'login' | 'register';
}

export default function AuthModal({ onClose, onLogin, onRegister, apiError, mode: initialMode }: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode || 'login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const switchMode = (newMode: 'login' | 'register'): void => {
    setMode(newMode);
    setUsername('');
    setPassword('');
    setEmail('');
  };

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!username || !password) return;
    if (mode === 'register' && !email) return;

    setIsLoading(true);
    await new Promise((r) => setTimeout(r, 600));

    if (mode === 'login') {
      await onLogin(username, password);
    } else {
      await onRegister(username, password, email);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    const handler = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  return (
    <motion.div
      className="modal-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
      onClick={onClose}
    >
      <motion.div
        className="auth-window"
        initial={{ scale: 0.94, opacity: 0, y: 16 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.96, opacity: 0, y: -8 }}
        transition={{ type: 'spring', damping: 24, stiffness: 300 }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Titlebar */}
        <div className="auth-titlebar">
          <span className="auth-titlebar-text">Secure Authentication</span>
          <button className="auth-close" onClick={onClose} aria-label="Close">×</button>
        </div>

        {/* Tabs */}
        <div className="auth-tabs">
          <button
            className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
            onClick={() => switchMode('login')}
            type="button"
          >
            Login
          </button>
          <button
            className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
            onClick={() => switchMode('register')}
            type="button"
          >
            Register
          </button>
        </div>

        <div className="auth-body">
          <pre className="auth-ascii">{AUTH_ART}</pre>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="auth-user">Username</label>
              <input
                id="auth-user"
                type="text"
                className="auth-input"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="operator"
                autoFocus
                autoComplete="off"
                spellCheck={false}
                disabled={isLoading}
              />
            </div>

            {mode === 'register' && (
              <motion.div
                className="form-group"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                transition={{ duration: 0.2 }}
              >
                <label className="form-label" htmlFor="auth-email">Email</label>
                <input
                  id="auth-email"
                  type="email"
                  className="auth-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="user@example.com"
                  disabled={isLoading}
                />
              </motion.div>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="auth-pass">Passphrase</label>
              <input
                id="auth-pass"
                type="password"
                className="auth-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                disabled={isLoading}
              />
            </div>

            {apiError && (
              <motion.div
                className="auth-error"
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
              >
                <ShieldAlert size={14} />
                <span>{apiError}</span>
              </motion.div>
            )}

            <button
              type="submit"
              className="auth-button"
              disabled={!username || !password || (mode === 'register' && !email) || isLoading}
            >
              {isLoading ? (
                <><Unlock size={15} /> Processing…</>
              ) : mode === 'login' ? (
                <><Lock size={15} /> Authenticate</>
              ) : (
                <><UserPlus size={15} /> Create Account</>
              )}
            </button>
          </form>
        </div>
      </motion.div>
    </motion.div>
  );
}
