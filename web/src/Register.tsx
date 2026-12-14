import { useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { useAuth } from './AuthContext';
import GoogleButton from './components/GoogleButton';
import Navbar from './components/Navbar';
import type { UserRole } from './types';

export default function Register() {
  const [searchParams] = useSearchParams();
  const initialRole: UserRole = searchParams.get('role') === 'craftsman' ? 'craftsman' : 'customer';
  const [selectedRole, setSelectedRole] = useState<UserRole>(initialRole);
  const { user, profile, loading, checkingRedirect, signingIn, signInWithGoogle, authError } = useAuth();

  if (checkingRedirect) {
    return (
      <div className="shell">
        <Navbar />
        <div className="page center">جارٍ إكمال إنشاء الحساب...</div>
      </div>
    );
  }

  if (!loading && user) {
    const complete = Boolean(profile && profile.name.trim() && profile.phone.trim());
    return <Navigate to={complete ? '/' : '/setup'} replace />;
  }

  return (
    <div className="shell">
      <Navbar />
      <main className="auth-wrapper">
        <div className="auth-card wide">
          <span className="pill-badge">إنشاء حساب جديد</span>
          <h1>انضم إلى منصة صنعة</h1>
          <p className="muted">اختر نوع حسابك أولًا ثم تابع بحساب Google</p>

          <div className="role-cards">
            <button
              type="button"
              className={selectedRole === 'craftsman' ? 'role-card active' : 'role-card'}
              onClick={() => setSelectedRole('craftsman')}
            >
              <span className="role-emoji">🛠️</span>
              <strong>صاحب صنعة / مهنة</strong>
              <small>سجّل مهنتك وولاية عملك ليصل إليك الزبائن مباشرة مجانًا.</small>
            </button>

            <button
              type="button"
              className={selectedRole === 'customer' ? 'role-card active' : 'role-card'}
              onClick={() => setSelectedRole('customer')}
            >
              <span className="role-emoji">🔍</span>
              <strong>زبون</strong>
              <small>ابحث عن الحرفيين في ولايتك، قارن التقييمات، وتواصل فورًا.</small>
            </button>
          </div>

          <GoogleButton
            label={selectedRole === 'craftsman' ? 'إنشاء حساب حرفي عبر Google' : 'إنشاء حساب زبون عبر Google'}
            loadingLabel="جارٍ إنشاء الحساب..."
            disabled={signingIn}
            onClick={() => signInWithGoogle(selectedRole)}
          />

          {authError && <p className="error">{authError}</p>}

          <p className="auth-switch">
            لديك حساب بالفعل؟ <Link to="/login">تسجيل الدخول</Link>
          </p>
        </div>
      </main>
    </div>
  );
}
