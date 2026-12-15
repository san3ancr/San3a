import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { useAuth } from './auth';
import Navbar from './components/Navbar';
import { db } from './firestore';
import { CRAFT_ITEMS, WILAYAS } from './types';
import type { UserProfile, UserRole } from './types';

export default function Setup({ isEdit = false }: { isEdit?: boolean }) {
  const { user, profile, refreshProfile, signOut, getPendingRole, clearPendingRole } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState<UserRole>(profile?.role || getPendingRole());
  const [name, setName] = useState(profile?.name || user?.displayName || '');
  const [phone, setPhone] = useState(profile?.phone || user?.phoneNumber || '');
  const [whatsapp, setWhatsapp] = useState(profile?.whatsapp || '');
  const [craft, setCraft] = useState(profile?.craft || '');
  const [wilaya, setWilaya] = useState(profile?.region || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    if (!name.trim()) {
      setError('أدخل الاسم الكامل');
      return;
    }
    const authPhone = user.phoneNumber || '';
    const finalPhone = authPhone || phone;
    if (!finalPhone.trim()) {
      setError('أدخل رقم الهاتف');
      return;
    }
    if (role === 'craftsman' && !craft) {
      setError('اختر الصنعة أو المهنة');
      return;
    }
    if (role === 'craftsman' && !wilaya) {
      setError('اختر ولاية العمل');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const ref = doc(db, 'users', user.uid);
      const snap = await getDoc(ref);

      if (!snap.exists()) {
        // First-time profile: create with neutral/server-owned defaults.
        const newProfile: UserProfile = {
          uid: user.uid,
          name: name.trim(),
          phone: finalPhone.trim(),
          whatsapp: (whatsapp || finalPhone).trim(),
          role,
          craft: role === 'craftsman' ? craft : '',
          region: role === 'craftsman' ? wilaya : '',
          available: true,
          createdAt: Date.now(),
          ratingSum: 0,
          ratingCount: 0,
          latitude: 0,
          longitude: 0,
          bio: role === 'craftsman' ? bio.trim() : '',
        };
        await setDoc(ref, newProfile);
      } else {
        // Existing profile: update only user-editable fields so Firestore rules
        // can reject tampering with ratings/ownership/server-owned fields.
        const server = snap.data() as Partial<UserProfile>;
        await setDoc(
          ref,
          {
            name: name.trim(),
            phone: finalPhone.trim(),
            whatsapp: (whatsapp || finalPhone).trim(),
            role,
            craft: role === 'craftsman' ? craft : '',
            region: role === 'craftsman' ? wilaya : '',
            available: server.available ?? profile?.available ?? true,
            bio: role === 'craftsman' ? bio.trim() : '',
          },
          { merge: true }
        );
      }

      clearPendingRole();
      await refreshProfile();
      navigate(isEdit ? '/profile' : '/', { replace: true });
    } catch (err: any) {
      console.error('profile save error', err);
      const code = err?.code as string | undefined;
      if (code === 'permission-denied') {
        setError('لا تملك صلاحية حفظ هذه البيانات. تأكد من تسجيل الدخول، وإذا استمرت المشكلة فالقواعد على الخادم تحتاج نشر التحديثات.');
      } else {
        setError(err?.message || 'تعذّر الحفظ، حاول مرة أخرى');
      }
    } finally {
      setSaving(false);
    }
  }

  const showPhone = !user?.phoneNumber;

  return (
    <div className="shell">
      <Navbar />
      <main className="page setup-page">
        <div className="card setup-card">
          <div className="setup-head">
            <div>
              <h1>{isEdit ? 'تعديل الملف الشخصي' : 'أكمل ملفك في صنعة'}</h1>
              <p className="muted">
                {role === 'craftsman'
                  ? 'أدخل صنعتك وولاية عملك ليتمكن الزبائن من إيجادك والتواصل معك'
                  : 'أدخل اسمك ورقم هاتفك للبدء في البحث عن الحرفيين'}
              </p>
            </div>
            {isEdit ? (
              <button type="button" className="btn subtle" onClick={() => navigate('/profile')}>
                رجوع
              </button>
            ) : (
              <button type="button" className="link" onClick={() => signOut()}>
                تغيير الحساب
              </button>
            )}
          </div>

          <form className="form" onSubmit={save}>
            <div className="role-row">
              <button
                type="button"
                className={role === 'craftsman' ? 'role active' : 'role'}
                onClick={() => setRole('craftsman')}
              >
                🛠️ صاحب صنعة / مهنة
              </button>
              <button
                type="button"
                className={role === 'customer' ? 'role active' : 'role'}
                onClick={() => setRole('customer')}
              >
                🔍 زبون
              </button>
            </div>

            <label className="field">
              <span>الاسم الكامل</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="مثال: أحمد بن علي"
              />
            </label>

            {showPhone && (
              <label className="field">
                <span>رقم الهاتف</span>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="مثال: 0550123456"
                  dir="ltr"
                />
              </label>
            )}

            <label className="field">
              <span>رقم الواتساب (اختياري)</span>
              <input
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="يُستخدم رقم الهاتف تلقائيًا إذا تُرك فارغًا"
                dir="ltr"
              />
            </label>

            {role === 'craftsman' && (
              <>
                <label className="field">
                  <span>الصنعة / المهنة</span>
                  <select value={craft} onChange={(e) => setCraft(e.target.value)}>
                    <option value="">اختر الصنعة</option>
                    {CRAFT_ITEMS.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.icon} {c.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="field">
                  <span>ولاية العمل</span>
                  <select value={wilaya} onChange={(e) => setWilaya(e.target.value)}>
                    <option value="">اختر الولاية (01 - 58)</option>
                    {WILAYAS.map((w) => (
                      <option key={w.code} value={w.name}>
                        {w.code} - {w.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="field">
                  <span>نبذة مختصرة عن خدماتك وخبرتك (اختياري)</span>
                  <textarea
                    rows={3}
                    maxLength={220}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="مثال: خبرة 8 سنوات في صيانة الكهرباء المنزلية والتجارية مع ضمان العمل..."
                  />
                </label>
              </>
            )}

            {error && <p className="error">{error}</p>}
            <button type="submit" className="btn primary" disabled={saving}>
              {saving ? 'جارٍ الحفظ...' : isEdit ? 'حفظ التعديلات' : 'حفظ ومتابعة'}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
