import { lazy, Suspense, useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './AuthContext';

const Home = lazy(() => import('./Home'));
const Setup = lazy(() => import('./Setup'));
const Detail = lazy(() => import('./Detail'));
const Profile = lazy(() => import('./Profile'));

function isProfileComplete(profile: ReturnType<typeof useAuth>['profile']) {
  return Boolean(profile && profile.name.trim() && profile.phone.trim());
}

function DelayedLoading({ text = 'جارٍ التحميل...', delayMs = 250 }: { text?: string; delayMs?: number }) {
  const [visible, setVisible] = useState(delayMs === 0);

  useEffect(() => {
    if (delayMs === 0) return;
    const id = window.setTimeout(() => setVisible(true), delayMs);
    return () => window.clearTimeout(id);
  }, [delayMs]);

  if (!visible) return null;
  return <div className="page center">{text}</div>;
}

function Protected({ children }: { children: React.ReactNode }) {
  const { user, profile, loading } = useAuth();
  if (loading) return <DelayedLoading />;
  if (!user) return <Navigate to="/login" replace />;
  if (!isProfileComplete(profile)) return <Navigate to="/setup" replace />;
  return <Suspense fallback={<DelayedLoading />}>{children}</Suspense>;
}

function SetupRoute() {
  const { user, profile, loading } = useAuth();
  if (loading) return <DelayedLoading />;
  if (!user) return <Navigate to="/login" replace />;
  if (isProfileComplete(profile)) return <Navigate to="/" replace />;
  return (
    <Suspense fallback={<DelayedLoading />}>
      <Setup />
    </Suspense>
  );
}

function Login() {
  const { user, profile, loading, checkingRedirect, signingIn, signInWithGoogle, authError } = useAuth();

  if (checkingRedirect) {
    return <DelayedLoading text="جارٍ إكمال تسجيل الدخول..." delayMs={0} />;
  }
  if (!loading && user) {
    return <Navigate to={isProfileComplete(profile) ? '/' : '/setup'} replace />;
  }

  return (
    <div className="page center">
      <h1>صنعة</h1>
      <p>سجّل الدخول للمتابعة</p>
      <button className="btn google" disabled={signingIn} onClick={() => signInWithGoogle()}>
        {signingIn ? 'جارٍ تسجيل الدخول...' : 'المتابعة بحساب Google'}
      </button>
      {authError && <p className="error" style={{ color: '#c62828', maxWidth: 420 }}>{authError}</p>}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/setup" element={<SetupRoute />} />
          <Route path="/" element={<Protected><Home /></Protected>} />
          <Route path="/detail/:uid" element={<Protected><Detail /></Protected>} />
          <Route path="/profile" element={<Protected><Profile /></Protected>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
