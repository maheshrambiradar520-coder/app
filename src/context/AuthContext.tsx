import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile as firebaseUpdateProfile,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isFirebaseConfigured,
  OperationType,
} from '../lib/firebase';

export type AccountRole = 'customer' | 'seller' | 'verified_store' | 'admin';

export interface AuthState {
  user: FirebaseUser | null;
  authReady: boolean;
  isAdmin: boolean;
  accountRole: AccountRole;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  authError: string | null;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<boolean>;
  signInWithEmail: (email: string, password: string) => Promise<boolean>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<boolean>;
  requestPasswordReset: (email: string) => Promise<boolean>;
  logout: () => Promise<void>;
  deleteAccount: () => Promise<boolean>;
}

const ADMIN_EMAIL = 'maheshrambiradar520@gmail.com';
const AuthContext = createContext<AuthState | null>(null);

function mapFirebaseAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  if (code === 'auth/popup-closed-by-user') return 'Sign-in window closed before completing.';
  if (code === 'auth/popup-blocked') return 'Popup blocked by browser. Please allow popups for ReWear AI.';
  if (code === 'auth/operation-not-allowed') {
    return 'Email/Password sign-in is not enabled yet in Firebase Console (Authentication → Sign-in method → enable Email/Password). Use Google Sign-In now.';
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Invalid email or password. Please check your credentials or use Google Sign-In.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'An account with this email already exists. Try signing in instead.';
  }
  if (code === 'auth/weak-password') {
    return 'Password must be at least 6 characters long.';
  }
  if (code === 'auth/requires-recent-login') {
    return 'For security, please sign out and sign in again before deleting your account.';
  }
  return err instanceof Error ? err.message : 'Authentication failed. Please try again.';
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [accountRole, setAccountRole] = useState<AccountRole>('customer');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const isAdmin = Boolean(
    user &&
      user.emailVerified &&
      (user.email?.toLowerCase() === ADMIN_EMAIL || accountRole === 'admin'),
  );

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setAuthReady(true);
      return;
    }

    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setUser(fbUser);
      if (fbUser && fbUser.emailVerified) {
        const userDocPath = `users/${fbUser.uid}`;
        try {
          const ref = doc(db, 'users', fbUser.uid);
          const snap = await getDoc(ref);
          if (snap.exists()) {
            const data = snap.data();
            const roleVal = (data.role as AccountRole) || 'customer';
            setAccountRole(roleVal);
          } else {
            const initialRole: AccountRole =
              fbUser.email?.toLowerCase() === ADMIN_EMAIL ? 'admin' : 'customer';
            await setDoc(ref, {
              uid: fbUser.uid,
              displayName: (fbUser.displayName || 'ReWear Member').slice(0, 80),
              email: (fbUser.email || '').slice(0, 160),
              photoURL: (fbUser.photoURL || '').slice(0, 500),
              role: initialRole,
              city: 'Bengaluru',
              area: 'Chickpet / Indiranagar',
              fashionGender: 'Menswear',
              undertone: 'Warm',
              preferredFit: 'Regular',
              monthlyBudget: 3500,
              preferredStyles: ['Old Money', 'Minimalist'],
              language: 'en',
              themePreference: 'light',
              onboardingCompleted: false,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            setAccountRole(initialRole);
          }
        } catch (err) {
          // Surface structured Firestore permission context cleanly without crashing guest session
          try {
            handleFirestoreError(err, OperationType.WRITE, userDocPath);
          } catch {
            // Logged by handleFirestoreError
          }
        }
      } else {
        setAccountRole('customer');
      }
      setAuthReady(true);
    });

    return () => unsub();
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      setAuthModalOpen(false);
      return true;
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err));
      return false;
    }
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    setAuthError(null);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      setAuthModalOpen(false);
      return true;
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err));
      return false;
    }
  }, []);

  const signUpWithEmail = useCallback(async (name: string, email: string, password: string) => {
    setAuthError(null);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      if (name.trim()) {
        await firebaseUpdateProfile(cred.user, { displayName: name.trim().slice(0, 80) });
      }
      setAuthModalOpen(false);
      return true;
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err));
      return false;
    }
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    setAuthError(null);
    if (!email.trim()) {
      setAuthError('Enter your email address first to receive a password reset link.');
      return false;
    }
    try {
      await sendPasswordResetEmail(auth, email.trim());
      return true;
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err));
      return false;
    }
  }, []);

  const logout = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
  }, []);

  const deleteAccount = useCallback(async () => {
    if (!auth.currentUser) return false;
    setAuthError(null);
    const uid = auth.currentUser.uid;
    try {
      await deleteDoc(doc(db, 'fitProfiles', uid)).catch(() => undefined);
      await deleteDoc(doc(db, 'wishlists', uid)).catch(() => undefined);
      await deleteDoc(doc(db, 'users', uid)).catch(() => undefined);
      await deleteUser(auth.currentUser);
      return true;
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err));
      return false;
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        isAdmin,
        accountRole,
        authModalOpen,
        setAuthModalOpen,
        authError,
        clearAuthError,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        requestPasswordReset,
        logout,
        deleteAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
