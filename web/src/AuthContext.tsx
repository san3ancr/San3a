import { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  browserPopupRedirectResolver,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut as fbSignOut,
  type User,
} from 'firebase/auth';
import { auth } from './firebase';
import type { UserProfile, UserRole } from './types';

const REDIRECT_PENDING_KEY = 'san3a_google_redirect_pending';
const PENDING_ROLE_KEY = 'san3a_pending_role';
const SESSION_HINT_KEY = 'san3a_signed_in';
const PROFILE_CACHE_PREFIX = 'san3a_profile_';
const PROFILE_LOAD_TIMEOUT_MS = 4000;

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  hasSessionHint: boolean;
  checkingRedirect: boolean;
  signingIn: boolean;
  authError: string | null;
  signInWithGoogle: (preferredRole?: UserRole) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  getPendingRole: () => UserRole;
  clearPendingRole: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readCachedProfile(uid: string): UserProfile | null {
  try {
    const raw = localStorage.getItem(`${PROFILE_CACHE_PREFIX}${uid}`);
    return raw ? (JSON.parse(raw) as UserProfile) : null;
  } catch {
    return null;
  }
}

function writeCachedProfile(uid: string, profile: UserProfile | null) {
  try {
    const key = `${PROFILE_CACHE_PREFIX}${uid}`;
    if (profile) localStorage.setItem(key, JSON.stringify(profile));
    else localStorage.removeItem(key);
  } catch {
    // Ignore storage quota or private-mode errors.
  }
}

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

async function fetchProfileFromFirestore(uid: string): Promise<UserProfile | null> {
  const [{ doc, getDoc }, { db }] = await Promise.all([
    import('firebase/firestore'),
    import('./firestore'),
  ]);
  const snap = await Promise.race([
    getDoc(doc(db, 'users', uid)),
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('profile-timeout')), PROFILE_LOAD_TIMEOUT_MS)
    ),
  ]);
  return snap.exists() ? (snap.data() as UserProfile) : null;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasSessionHint, setHasSessionHint] = useState(() => {
    try {
      return localStorage.getItem(SESSION_HINT_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [checkingRedirect, setCheckingRedirect] = useState(() => {
    try {
      if (sessionStorage.getItem(REDIRECT_PENDING_KEY) !== '1') return false;
      const ref = document.referrer || '';
      return ref.includes('firebaseapp.com') || ref.includes('accounts.google.');
    } catch {
      return false;
    }
  });
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const profileSeqRef = useRef(0);
  const pendingLoadsRef = useRef(0);
  const initFlagsRef = useRef({ authState: false, redirect: !checkingRedirect });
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

  async function loadProfile(u: User, options?: { blockLoading?: boolean; markAuthReady?: boolean }) {
    const seq = ++profileSeqRef.current;
    const cached = readCachedProfile(u.uid);
    const shouldBlock = options?.blockLoading ?? !cached;

    if (cached && mountedRef.current) {
      setProfile(cached);
    }

    if (shouldBlock) {
      pendingLoadsRef.current += 1;
      setLoading(true);
    }

    if (options?.markAuthReady) {
      initFlagsRef.current.authState = true;
      syncLoadingState();
    }

    try {
      const fresh = await fetchProfileFromFirestore(u.uid);
      if (!mountedRef.current || seq !== profileSeqRef.current) return;
      setProfile(fresh);
      writeCachedProfile(u.uid, fresh);
    } catch (e) {
      if (!mountedRef.current || seq !== profileSeqRef.current) return;
      console.error('loadProfile error', e);
      if (!cached) setProfile(null);
    } finally {
      if (shouldBlock) {
        pendingLoadsRef.current = Math.max(0, pendingLoadsRef.current - 1);
      }
      syncLoadingState();
    }
  }

  useEffect(() => {
    mountedRef.current = true;

    let wasPendingRedirect = false;
    let cameFromAuthOrigin = false;
    try {
      wasPendingRedirect = sessionStorage.getItem(REDIRECT_PENDING_KEY) === '1';
      const ref = document.referrer || '';
      cameFromAuthOrigin = ref.includes('firebaseapp.com') || ref.includes('accounts.google.');
    } catch {
      wasPendingRedirect = false;
    }

    if (wasPendingRedirect) {
      (async () => {
        try {
          const result = await getRedirectResult(auth, browserPopupRedirectResolver);
          if (!mountedRef.current) return;
          try { sessionStorage.removeItem(REDIRECT_PENDING_KEY); } catch {}
          if (result?.user) {
            try { localStorage.setItem(SESSION_HINT_KEY, '1'); } catch {}
            setHasSessionHint(true);
            setUser(result.user);
            await loadProfile(result.user, { blockLoading: true });
          } else if (cameFromAuthOrigin && !auth.currentUser) {
            setAuthError(
              'تعذّر إكمال تسجيل الدخول عبر إعادة التوجيه (قد يحظر المتصفح النوافذ المنبثقة أو ملفات الارتباط الخارجية). يرجى السماح بالنوافذ المنبثقة لهذا الموقع ثم المحاولة مجددًا.'
            );
          }
        } catch (e) {
          try { sessionStorage.removeItem(REDIRECT_PENDING_KEY); } catch {}
          console.error('getRedirectResult error', e);
          if (mountedRef.current) setAuthError(mapAuthError(e));
        } finally {
          if (mountedRef.current) setCheckingRedirect(false);
          initFlagsRef.current.redirect = true;
          syncLoadingState();
        }
      })();
    }

    const unsub = onAuthStateChanged(auth, async (u) => {
      if (!mountedRef.current) return;
      if (u) {
        try { localStorage.setItem(SESSION_HINT_KEY, '1'); } catch {}
        setHasSessionHint(true);
        setUser(u);
        await loadProfile(u, { markAuthReady: true });
      } else {
        try { localStorage.removeItem(SESSION_HINT_KEY); } catch {}
        setHasSessionHint(false);
        profileSeqRef.current += 1;
        setUser(null);
        setProfile(null);
        initFlagsRef.current.authState = true;
        syncLoadingState();
      }
    });

    return () => {
      mountedRef.current = false;
      unsub();
    };
  }, []);

  function getPendingRole(): UserRole {
    try {
      const val = sessionStorage.getItem(PENDING_ROLE_KEY);
      return val === 'craftsman' ? 'craftsman' : 'customer';
    } catch {
      return 'customer';
    }
  }

  function clearPendingRole() {
    try {
      sessionStorage.removeItem(PENDING_ROLE_KEY);
    } catch {}
  }

  async function signInWithGoogle(preferredRole?: UserRole) {
    if (signingIn) return;
    setAuthError(null);
    setSigningIn(true);
    if (preferredRole) {
      try { sessionStorage.setItem(PENDING_ROLE_KEY, preferredRole); } catch {}
    }
    const provider = createGoogleProvider();

    try {
      const result = await signInWithPopup(auth, provider, browserPopupRedirectResolver);
      setUser(result.user);
      await loadProfile(result.user, { blockLoading: true });
    } catch (e) {
      const code = (e as { code?: string } | null)?.code || '';
      if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
        try {
          try { sessionStorage.setItem(REDIRECT_PENDING_KEY, '1'); } catch {}
          await signInWithRedirect(auth, provider, browserPopupRedirectResolver);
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
    clearPendingRole();
    try { localStorage.removeItem(SESSION_HINT_KEY); } catch {}
    setHasSessionHint(false);
    if (user) writeCachedProfile(user.uid, null);
    await fbSignOut(auth);
    setUser(null);
    setProfile(null);
  }

  async function refreshProfile() {
    if (user) await loadProfile(user, { blockLoading: true });
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        hasSessionHint,
        checkingRedirect,
        signingIn,
        authError,
        signInWithGoogle,
        signOut,
        refreshProfile,
        getPendingRole,
        clearPendingRole,
      }}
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
