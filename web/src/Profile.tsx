import { useState } from 'react';
import { Link } from 'react-router-dom';
import { doc, updateDoc } from 'firebase/firestore';
import { useAuth } from './auth';
import Navbar from './components/Navbar';
import { db } from './firestore';
import { formatExperienceLabel, formatWilayaLabel } from './types';

export default function Profile() {
  const { profile, signOut, refreshProfile } = useAuth();
  const [updating, setUpdating] = useState(false);

  async function toggleAvailability() {
    if (!profile || updating) return;
    setUpdating(true);
    try {
      await updateDoc(doc(db, 'users', profile.uid), { available: !profile.available });
      await refreshProfile();
    } finally {
      setUpdating(false);
    }
  }

  if (!profile) return <div className="page center">جارٍ التحميل...</div>;

  return (
    <div className="shell">
      <Navbar />
      <main className="page">
        <div className="profile-wrap">
          <div className="card profile-card">
            <div className="card-top">
              <div className="avatar lg">{profile.name.trim().slice(0, 1) || 'ص'}</div>
              <span className="role-tag">
                {profile.role === 'craftsman' ? '🛠️ حساب صاحب صنعة' : '🔍 حساب زبون'}
              </span>
            </div>

            <h2>{profile.name}</h2>

            {profile.role === 'craftsman' && (
              <div className="profile-details">
                <p>
                  <strong>الصنعة:</strong> {profile.craft}
                </p>
                <p>
                  <strong>ولاية العمل:</strong> {formatWilayaLabel(profile.region)}
                </p>
                <p>
                  <strong>سنوات الخبرة:</strong> {formatExperienceLabel(profile.experienceYears)}
                </p>
                {profile.bio && (
                  <p>
                    <strong>نبذة:</strong> {profile.bio}
                  </p>
                )}
                <p>
                  <strong>التقييم:</strong> ⭐{' '}
                  {profile.ratingCount ? (profile.ratingSum / profile.ratingCount).toFixed(1) : 'لا تقييمات'}{' '}
                  ({profile.ratingCount})
                </p>
                <button type="button" className="btn ghost" disabled={updating} onClick={toggleAvailability}>
                  {profile.available ? 'الحالة: متاح الآن (اضغط للإيقاف)' : 'الحالة: مشغول (اضغط للتفعيل)'}
                </button>
              </div>
            )}

            <div className="profile-details">
              <p>
                <strong>الهاتف:</strong> <span dir="ltr">{profile.phone}</span>
              </p>
              {profile.whatsapp && (
                <p>
                  <strong>واتساب:</strong> <span dir="ltr">{profile.whatsapp}</span>
                </p>
              )}
            </div>

            <div className="actions">
              <Link to="/profile/edit" className="btn primary">
                تعديل الملف الشخصي
              </Link>
              <button type="button" className="btn danger" onClick={() => signOut()}>
                تسجيل الخروج
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
