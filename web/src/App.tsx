import { lazy, Suspense, useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link, useSearchParams } from 'react-router-dom';
import { AuthProvider } from './AuthContext';
import { useAuth } from './auth';
import GoogleButton from './components/GoogleButton';
import Navbar from './components/Navbar';
import PublicLanding from './PublicLanding';

const Home = lazy(() => import('./Home'));
const Register = lazy(() => import('./Register'));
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

function RootPage() {
  const { user, profile, loading, hasSessionHint } = useAuth();
  if (loading) {
    return hasSessionHint ? <DelayedLoading /> : <PublicLanding />;
  }
  if (!user) return <PublicLanding />;
  if (!isProfileComplete(profile)) return <Navigate to="/setup" replace />;
  return (
    <Suspense fallback={<DelayedLoading />}>
      <Home />
    </Suspense>
  );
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
  const [searchParams] = useSearchParams();
  const { user, profile, loading, checkingRedirect, signingIn, signInWithGoogle, authError } = useAuth();

  if (checkingRedirect) {
    return (
      <div className="shell">
        <Navbar />
        <div className="page center">جارٍ إكمال تسجيل الدخول...</div>
      </div>
    );
  }

  if (!loading && user) {
    if (!isProfileComplete(profile)) return <Navigate to="/setup" replace />;
    const qs = searchParams.toString();
    return <Navigate to={qs ? `/?${qs}` : '/'} replace />;
  }

  const chosenCraft = searchParams.get('craft');
  const chosenWilaya = searchParams.get('wilaya');

  return (
    <div className="shell">
      <Navbar />
      <main className="auth-wrapper">
        <div className="auth-card">
          <span className="pill-badge">تسجيل الدخول</span>
          <h1>أهلًا بعودتك إلى صنعة</h1>
          <p className="muted">
            {chosenCraft || chosenWilaya
              ? `سجّل الدخول لعرض الحرفيين${chosenCraft ? ` (${chosenCraft})` : ''}${chosenWilaya ? ` في ولاية ${chosenWilaya}` : ''}`
              : 'سجّل الدخول بحساب Google للوصول إلى الحرفيين وحسابك الشخصي'}
          </p>

          <GoogleButton
            label="تسجيل الدخول بحساب Google"
            loadingLabel="جارٍ تسجيل الدخول..."
            disabled={signingIn}
            onClick={() => signInWithGoogle()}
          />

          {authError && <p className="error">{authError}</p>}

          <p className="auth-switch">
            ليس لديك حساب؟ <Link to="/register">إنشاء حساب جديد</Link>
          </p>
        </div>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<RootPage />} />
          <Route path="/login" element={<Login />} />
          <Route
            path="/register"
            element={
              <Suspense fallback={<DelayedLoading />}>
                <Register />
              </Suspense>
            }
          />
          <Route path="/setup" element={<SetupRoute />} />
          <Route path="/profile" element={<Protected><Profile /></Protected>} />
          <Route path="/profile/edit" element={<Protected><Setup isEdit /></Protected>} />
          <Route path="/detail/:uid" element={<Protected><Detail /></Protected>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
