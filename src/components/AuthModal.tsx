import { FormEvent, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { X, Mail, Lock, User as UserIcon, CheckCircle2, AlertCircle } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';

type AuthMode = 'signin' | 'signup' | 'forgot';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  initialMode?: AuthMode;
}

export function AuthModal({ open, onClose, initialMode = 'signin' }: AuthModalProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  if (!open) return null;

  function formatAuthError(err: unknown): string {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/operation-not-allowed') {
      return 'Email/Password sign-in is not enabled yet in Firebase Console. Please use Google Sign-In below, or enable Email/Password under Firebase Console → Authentication → Sign-in method.';
    }
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
      return 'Incorrect email or password. Please check your credentials.';
    }
    if (code === 'auth/user-not-found') {
      return 'No account found with this email.';
    }
    if (code === 'auth/email-already-in-use') {
      return 'This email is already registered. Try signing in instead.';
    }
    if (code === 'auth/weak-password') {
      return 'Password must be at least 6 characters.';
    }
    if (code === 'auth/popup-closed-by-user') {
      return 'Sign-in window was closed before completing.';
    }
    return err instanceof Error ? err.message : 'Authentication failed. Please try again.';
  }

  async function handleGoogleSignIn() {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
      onClose();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);

    try {
      if (mode === 'signin') {
        await signInWithEmailAndPassword(auth, email.trim(), password);
        onClose();
      } else if (mode === 'signup') {
        const cleanName = username.trim();
        if (cleanName.length < 2) {
          setError('Username must be at least 2 characters.');
          setBusy(false);
          return;
        }
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(cred.user, { displayName: cleanName });
        await sendEmailVerification(cred.user);
        setNotice('Account created! Please check your inbox and verify your email to unlock saving, chat, and friend features.');
      } else {
        await sendPasswordResetEmail(auth, email.trim());
        setNotice('Password reset link sent to your email.');
      }
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#021222]/80 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="neon-card rounded-2xl w-full max-w-md p-6 relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign in dialog"
          className="absolute top-4 right-4 w-9 h-9 rounded-lg bg-[#063256]/80 hover:bg-[#0d4d7c] text-sky-100 flex items-center justify-center cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <h2 id="auth-modal-title" className="font-display text-2xl font-bold text-white tracking-wide">
          {mode === 'signin' ? 'SIGN IN' : mode === 'signup' ? 'CREATE ACCOUNT' : 'RESET PASSWORD'}
        </h2>
        <p className="text-sm text-sky-100/75 mt-1">
          {mode === 'signin'
            ? 'Access your games, friends, coins, and live squad chat.'
            : mode === 'signup'
            ? 'Join Nexus Play and claim your starter 500 coins.'
            : 'Enter your registered email to receive a reset link.'}
        </p>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#031b31] border border-[#42BFF0]/25 mt-5">
          {(['signin', 'signup', 'forgot'] as AuthMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                setError('');
                setNotice('');
              }}
              className={`flex-1 py-2 px-2 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                mode === m ? 'bg-[#42BFF0] text-[#03213b]' : 'text-sky-100/75 hover:text-white'
              }`}
            >
              {m === 'signin' ? 'Sign In' : m === 'signup' ? 'Sign Up' : 'Forgot'}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 mt-4">
          {mode === 'signup' && (
            <label className="block">
              <span className="text-xs font-medium text-sky-100/80 mb-1 block">Username</span>
              <div className="search-glow flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#031b31] border border-[#42BFF0]/40">
                <UserIcon className="w-4 h-4 text-[#50D0E8] shrink-0" />
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={40}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="ShadowHunter"
                  className="bg-transparent text-sm text-white placeholder-sky-200/40 w-full outline-none"
                />
              </div>
            </label>
          )}

          <label className="block">
            <span className="text-xs font-medium text-sky-100/80 mb-1 block">Email</span>
            <div className="search-glow flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#031b31] border border-[#42BFF0]/40">
              <Mail className="w-4 h-4 text-[#50D0E8] shrink-0" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="player@example.com"
                className="bg-transparent text-sm text-white placeholder-sky-200/40 w-full outline-none"
              />
            </div>
          </label>

          {mode !== 'forgot' && (
            <label className="block">
              <span className="text-xs font-medium text-sky-100/80 mb-1 block">Password</span>
              <div className="search-glow flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#031b31] border border-[#42BFF0]/40">
                <Lock className="w-4 h-4 text-[#50D0E8] shrink-0" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="bg-transparent text-sm text-white placeholder-sky-200/40 w-full outline-none"
                />
              </div>
            </label>
          )}

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-[#F4474B]/15 border border-[#F4474B]/50 text-xs text-rose-100">
              <AlertCircle className="w-4 h-4 text-[#F4474B] shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {notice && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-[#50D0E8]/15 border border-[#50D0E8]/50 text-xs text-sky-50">
              <CheckCircle2 className="w-4 h-4 text-[#50D0E8] shrink-0 mt-0.5" />
              <span>{notice}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="coral-cta-btn w-full py-3 rounded-xl font-display font-bold tracking-wide text-sm cursor-pointer disabled:opacity-60"
          >
            {busy
              ? 'PLEASE WAIT...'
              : mode === 'signin'
              ? 'SIGN IN'
              : mode === 'signup'
              ? 'CREATE ACCOUNT'
              : 'SEND RESET LINK'}
          </button>
        </form>

        <div className="relative my-4 flex items-center gap-3">
          <div className="h-px flex-1 bg-[#42BFF0]/25" />
          <span className="text-[11px] font-medium text-sky-200/60">OR</span>
          <div className="h-px flex-1 bg-[#42BFF0]/25" />
        </div>

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={busy}
          className="sky-pill-btn w-full py-2.5 px-4 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#03213b" d="M21.8 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.5c-.2 1.3-1 2.4-2.1 3.1v2.6h3.4c2-1.8 3-4.6 3-7.6z" />
            <path fill="#03213b" d="M12 22c2.8 0 5.1-.9 6.8-2.4l-3.4-2.6c-.9.6-2.1 1-3.4 1-2.6 0-4.9-1.8-5.7-4.2H2.8v2.7C4.5 19.8 8 22 12 22z" />
            <path fill="#03213b" d="M6.3 13.8c-.2-.6-.3-1.2-.3-1.8s.1-1.2.3-1.8V7.5H2.8C2.1 8.9 1.7 10.4 1.7 12s.4 3.1 1.1 4.5l3.5-2.7z" />
            <path fill="#03213b" d="M12 6c1.5 0 2.9.5 3.9 1.5l2.9-2.9C17.1 2.9 14.8 2 12 2 8 2 4.5 4.2 2.8 7.5l3.5 2.7C7.1 7.8 9.4 6 12 6z" />
          </svg>
          Continue with Google
        </button>
      </div>
    </div>
  );
}
