import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';

export default function Navbar() {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  async function handleSignOut() {
    await signOut();
    navigate('/', { replace: true });
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand">
          <span className="brand-mark">ص</span>
          <span className="brand-text">
            <strong>صنعة</strong>
            <small>دليل الحرفيين في الجزائر</small>
          </span>
        </Link>

        <nav className="nav-actions">
          {!user ? (
            <>
              {location.pathname !== '/login' && (
                <Link to="/login" className="btn ghost">
                  تسجيل الدخول
                </Link>
              )}
              {location.pathname !== '/register' && (
                <Link to="/register" className="btn primary">
                  إنشاء حساب
                </Link>
              )}
            </>
          ) : (
            <>
              <Link to="/" className="nav-link">
                الحرفيون
              </Link>
              {profile?.name && profile?.phone ? (
                <Link to="/profile" className="btn ghost">
                  حسابي ({profile.name.split(' ')[0]})
                </Link>
              ) : (
                <Link to="/setup" className="btn primary">
                  أكمل ملفك
                </Link>
              )}
              <button type="button" className="btn subtle" onClick={handleSignOut}>
                خروج
              </button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
