import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, CheckCircle2, KeyRound, Loader2, Mail, ShieldCheck, User, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { EDITORIAL_EASE } from './MotionPrimitives';

export const AuthModal: React.FC = () => {
  const {
    authModalOpen,
    setAuthModalOpen,
    authError,
    clearAuthError,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    requestPasswordReset,
  } = useAuth();

  const [mode, setMode] = useState<'signin' | 'signup' | 'reset'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const handleClose = () => {
    clearAuthError();
    setResetSent(false);
    setAuthModalOpen(false);
  };

  const handleGoogle = async () => {
    setSubmitting(true);
    await signInWithGoogle();
    setSubmitting(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAuthError();
    setResetSent(false);
    setSubmitting(true);
    if (mode === 'reset') {
      const ok = await requestPasswordReset(email);
      if (ok) setResetSent(true);
    } else if (mode === 'signup') {
      await signUpWithEmail(name, email, password);
    } else {
      await signInWithEmail(email, password);
    }
    setSubmitting(false);
  };

  return (
    <AnimatePresence>
      {authModalOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) handleClose();
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Sign in to ReWear AI"
        >
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
            className="w-full max-w-md rounded-3xl bg-[#F8F7F4] dark:bg-[#1A1A1A] text-[#111111] dark:text-[#F5F5F5] border border-[#111111]/12 dark:border-[#2E2E2E] shadow-2xl overflow-hidden"
          >
            <div className="px-6 py-5 border-b border-[#111111]/10 dark:border-[#2E2E2E] flex items-center justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-widest text-[#176B4D] dark:text-[#C5A46D]">
                  ReWear AI · Cloud Sync
                </p>
                <h2 className="font-editorial text-2xl font-medium mt-0.5">
                  {mode === 'signin'
                    ? 'Sign in to your Atelier'
                    : mode === 'signup'
                      ? 'Create your ReWear account'
                      : 'Reset your password'}
                </h2>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close sign in dialog"
                className="p-2 rounded-full hover:bg-[#111111]/6 dark:hover:bg-white/8 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Primary Google Sign-In */}
              <button
                type="button"
                disabled={submitting}
                onClick={handleGoogle}
                className="w-full py-3 px-4 rounded-xl bg-[#111111] dark:bg-[#F5F5F5] text-[#F8F7F4] dark:text-[#111111] text-sm font-semibold flex items-center justify-center gap-2.5 hover:opacity-92 transition-opacity disabled:opacity-50"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="currentColor"
                      d="M21.35 11.1H12v2.92h5.35c-.23 1.24-.94 2.3-2 3.01v2.5h3.24c1.9-1.75 2.99-4.32 2.99-7.38 0-.35-.03-.7-.08-1.05z"
                    />
                    <path
                      fill="currentColor"
                      d="M12 22c2.7 0 4.96-.9 6.62-2.44l-3.24-2.5c-.9.6-2.04.96-3.38.96-2.6 0-4.81-1.76-5.6-4.12H3.06v2.58A9.99 9.99 0 0 0 12 22z"
                    />
                    <path
                      fill="currentColor"
                      d="M6.4 13.9a5.98 5.98 0 0 1 0-3.8V7.52H3.06a9.99 9.99 0 0 0 0 8.96l3.34-2.58z"
                    />
                    <path
                      fill="currentColor"
                      d="M12 5.98c1.47 0 2.79.5 3.83 1.5l2.87-2.87C16.95 2.98 14.69 2 12 2a9.99 9.99 0 0 0-8.94 5.52l3.34 2.58c.79-2.36 3-4.12 5.6-4.12z"
                    />
                  </svg>
                )}
                Continue with Google (Recommended)
              </button>

              <div className="flex items-center gap-3 text-[11px] text-[#5F5F5F] dark:text-[#A3A3A3]">
                <div className="flex-1 h-px bg-[#111111]/10 dark:bg-[#2E2E2E]" />
                <span>or email credentials</span>
                <div className="flex-1 h-px bg-[#111111]/10 dark:bg-[#2E2E2E]" />
              </div>

              {authError && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-700 dark:text-red-300 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{authError}</span>
                </div>
              )}

              {resetSent && (
                <div className="p-3 rounded-xl bg-[#176B4D]/12 border border-[#176B4D]/35 text-xs text-[#176B4D] dark:text-[#9BE3C6] flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>Password reset link requested for {email}. Check your inbox.</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3">
                {mode === 'signup' && (
                  <div>
                    <label htmlFor="auth-name" className="block text-xs font-semibold mb-1">
                      Full Name
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-45" />
                      <input
                        id="auth-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Aarav Sharma"
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white dark:bg-[#121212] border border-[#111111]/15 dark:border-[#2E2E2E] text-sm"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label htmlFor="auth-email" className="block text-xs font-semibold mb-1">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-45" />
                    <input
                      id="auth-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white dark:bg-[#121212] border border-[#111111]/15 dark:border-[#2E2E2E] text-sm"
                    />
                  </div>
                </div>

                {mode !== 'reset' && (
                  <div>
                    <label htmlFor="auth-password" className="block text-xs font-semibold mb-1">
                      Password
                    </label>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-45" />
                      <input
                        id="auth-password"
                        type="password"
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Minimum 6 characters"
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white dark:bg-[#121212] border border-[#111111]/15 dark:border-[#2E2E2E] text-sm"
                      />
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 rounded-xl bg-[#176B4D] text-white text-sm font-semibold hover:bg-[#135A40] transition-colors disabled:opacity-50"
                >
                  {mode === 'signin'
                    ? 'Sign In with Email'
                    : mode === 'signup'
                      ? 'Create Account'
                      : 'Send Password Reset Email'}
                </button>
              </form>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5F5F5F] dark:text-[#A3A3A3]">
                {mode === 'signin' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        clearAuthError();
                        setMode('signup');
                      }}
                      className="hover:underline font-medium"
                    >
                      Need an account? Sign up
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        clearAuthError();
                        setMode('reset');
                      }}
                      className="hover:underline"
                    >
                      Forgot password?
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      clearAuthError();
                      setMode('signin');
                    }}
                    className="hover:underline font-medium"
                  >
                    Back to Sign In
                  </button>
                )}
              </div>

              <div className="p-3 rounded-xl bg-[#EFECE4]/70 dark:bg-[#121212] border border-[#111111]/8 dark:border-[#2E2E2E] text-[11px] text-[#5F5F5F] dark:text-[#A3A3A3] flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-[#176B4D] dark:text-[#C5A46D] shrink-0 mt-0.5" />
                <span>
                  Google Sign-In syncs your private wardrobe, Fit Profile, orders, and rentals directly to Cloud Firestore. Email/Password login requires enabling Email/Password in Firebase Authentication console.
                </span>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
