import { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  GoogleAuthProvider,
  signOut as fbSignOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from './firebase';
import type { UserProfile } from './types';

const REDIRECT_PENDING_KEY = 'san3a_google_redirect_pending';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  signingIn: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function mapAuthError(err: unknown): string {
  const code = (err as { code?: string } | null)?.code || '';
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'تم إلغاء تسجيل الدخول بحساب Google.';
    case 'auth/popup-blocked':
      return 'المتصفح حظر نافذة تسجيل الدخول المنبثقة. يرجى السماح بالنوافذ المنبثقة أو المحاولة مرة أخرى.';
    case 'auth/unauthorized-domain':
      return 'هذا النطاق غير مصرّح له في إعدادات Firebase Auth (Authorized domains).';
    case 'auth/operation-not-allowed':
      return 'تسجيل الدخول بحساب Google غير مفعّل في إعدادات Firebase Authentication.';
    case 'auth/network-request-failed':
      return 'تعذّر الاتصال بالشبكة. تحقق من الاتصال بالإنترنت وحاول مرة أخرى.';
    case 'auth/web-storage-unsupported':
      return 'المتصفح يعطّل التخزين المؤقت أو ملفات الارتباط المطلوبة لتسجيل الدخول.';
    case 'auth/account-exists-with-different-credential':
      return 'يوجد حساب مسجّل مسبقًا بنفس البريد الإلكتروني بطريقة دخول مختلفة.';
    default: {
      const msg = (err as { message?: string } | null)?.message;
      return msg || 'تعذّر تسجيل الدخول بحساب Google.';
    }
  }
}

function createGoogleProvider() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  return provider;
}

function prewarmPopupResolver() {
  try {
    const internal = auth as unknown as {
      _popupRedirectResolver?: {
        _initialize?: (a: typeof auth) => Promise<unknown>;
        _originValidation?: (a: typeof auth) => Promise<unknown>;
      };
    };
    internal._popupRedirectResolver?._initialize?.(auth).catch(() => {});
    internal._popupRedirectResolver?._originValidation?.(auth).catch(() => {});
  } catch {
    // Best-effort warmup only; ignore internal SDK shape differences.
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const profileSeqRef = useRef(0);
  const pendingLoadsRef = useRef(0);
  const initFlagsRef = useRef({ authState: false, redirect: false });
  const mountedRef = useRef(true);

  function syncLoadingState() {
    if (!mountedRef.current) return;
    if (
      initFlagsRef.current.authState &&
      initFlagsRef.current.redirect &&
      pendingLoadsRef.current === 0
    ) {
      setLoading(false);
    }
  }

  async function loadProfile(u: User) {
    const seq = ++profileSeqRef.current;
    pendingLoadsRef.current += 1;
    setLoading(true);
    try {
      const snap = await getDoc(doc(db, 'users', u.uid));
      if (!mountedRef.current || seq !== profileSeqRef.current) return;
      setProfile(snap.exists() ? (snap.data() as UserProfile) : null);
    } catch (e) {
      if (!mountedRef.current || seq !== profileSeqRef.current) return;
      console.error('loadProfile error', e);
      setProfile(null);
    } finally {
      pendingLoadsRef.current = Math.max(0, pendingLoadsRef.current - 1);
      syncLoadingState();
    }
  }

  useEffect(() => {
    mountedRef.current = true;
    prewarmPopupResolver();

    (async () => {
      let wasPendingRedirect = false;
      try {
        wasPendingRedirect = sessionStorage.getItem(REDIRECT_PENDING_KEY) === '1';
      } catch {
        wasPendingRedirect = false;
      }

      try {
        const result = await getRedirectResult(auth);
        if (!mountedRef.current) return;
        if (result?.user) {
          try { sessionStorage.removeItem(REDIRECT_PENDING_KEY); } catch {}
          setUser(result.user);
          await loadProfile(result.user);
        } else if (wasPendingRedirect) {
          try { sessionStorage.removeItem(REDIRECT_PENDING_KEY); } catch {}
          if (!auth.currentUser) {
            setAuthError(
              'تعذّر إكمال تسجيل الدخول عبر إعادة التوجيه (قد يحظر المتصفح النوافذ المنبثقة أو ملفات الارتباط الخارجية). يرجى السماح بالنوافذ المنبثقة لهذا الموقع ثم المحاولة مجددًا.'
            );
          }
        }
      } catch (e) {
        try { sessionStorage.removeItem(REDIRECT_PENDING_KEY); } catch {}
        console.error('getRedirectResult error', e);
        if (mountedRef.current) setAuthError(mapAuthError(e));
      } finally {
        initFlagsRef.current.redirect = true;
        syncLoadingState();
      }
    })();

    const unsub = onAuthStateChanged(auth, async (u) => {
      if (!mountedRef.current) return;
      if (u) {
        setUser(u);
        await loadProfile(u);
      } else {
        profileSeqRef.current += 1;
        setUser(null);
        setProfile(null);
      }
      initFlagsRef.current.authState = true;
      syncLoadingState();
    });

    return () => {
      mountedRef.current = false;
      unsub();
    };
  }, []);

  async function signInWithGoogle() {
    if (signingIn) return;
    setAuthError(null);
    setSigningIn(true);
    const provider = createGoogleProvider();

    try {
      const result = await signInWithPopup(auth, provider);
      setUser(result.user);
      await loadProfile(result.user);
    } catch (e) {
      const code = (e as { code?: string } | null)?.code || '';
      if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
        try {
          try { sessionStorage.setItem(REDIRECT_PENDING_KEY, '1'); } catch {}
          await signInWithRedirect(auth, provider);
          return;
        } catch (redirectErr) {
          try { sessionStorage.removeItem(REDIRECT_PENDING_KEY); } catch {}
          console.error('signInWithRedirect fallback error', redirectErr);
          setAuthError(mapAuthError(redirectErr));
        }
      } else {
        console.error('signInWithGoogle error', e);
        setAuthError(mapAuthError(e));
      }
    } finally {
      setSigningIn(false);
    }
  }

  async function signOut() {
    setAuthError(null);
    profileSeqRef.current += 1;
    await fbSignOut(auth);
    setUser(null);
    setProfile(null);
  }

  async function refreshProfile() {
    if (user) await loadProfile(user);
  }

  return (
    <AuthContext.Provider
      value={{ user, profile, loading, signingIn, authError, signInWithGoogle, signOut, refreshProfile }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth outside provider');
  return ctx;
}
