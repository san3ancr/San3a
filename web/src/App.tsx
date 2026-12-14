import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './AuthContext';
import Home from './Home';
import Setup from './Setup';
import Detail from './Detail';
import Profile from './Profile';

function isProfileComplete(profile: ReturnType<typeof useAuth>['profile']) {
  return Boolean(profile && profile.name.trim() && profile.phone.trim());
}

function Protected({ children }: { children: React.ReactNode }) {
  const { user, profile, loading } = useAuth();
  if (loading) return <div className="page center">جارٍ التحميل...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (!isProfileComplete(profile)) return <Navigate to="/setup" replace />;
  return <>{children}</>;
}

function SetupRoute() {
  const { user, profile, loading } = useAuth();
  if (loading) return <div className="page center">جارٍ التحميل...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (isProfileComplete(profile)) return <Navigate to="/" replace />;
  return <Setup />;
}

function Login() {
  const { user, profile, loading, signingIn, signInWithGoogle, authError } = useAuth();

  if (loading) return <div className="page center">جارٍ التحقق من الجلسة...</div>;
  if (user) {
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
