import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { doc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { useAuth } from './auth';
import Navbar from './components/Navbar';
import { db } from './firestore';
import { CRAFT_ITEMS, WILAYAS, EXPERIENCE_OPTIONS, normalizePhoneKey } from './types';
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
  const [experienceYears, setExperienceYears] = useState(profile?.experienceYears ?? 0);
  const [bio, setBio] = useState(profile?.bio || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    if (!name.trim()) { setError('أدخل الاسم'); return; }
    if (role === 'craftsman' && !craft) { setError('اختر الحرفة'); return; }
    if (role === 'craftsman' && !wilaya) { setError('اختر الولاية'); return; }

    const phoneValue = phone.trim();
    const whatsappValue = (whatsapp || phone).trim();
    const phoneKey = normalizePhoneKey(phoneValue);
    const whatsappKey = normalizePhoneKey(whatsappValue);
    if (phoneValue && !phoneKey) { setError('رقم الهاتف غير صالح'); return; }
    if (whatsappValue && !whatsappKey) { setError('رقم واتساب غير صالح'); return; }

    setSaving(true);
    setError(null);
    try {
      const now = Date.now();
      const ref = doc(db, 'users', user.uid);
      const keysToClaim = Array.from(new Set([phoneKey, whatsappKey].filter(Boolean)));

      await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        const current = snap.exists() ? (snap.data() as Partial<UserProfile>) : null;

        // Read key docs first (Firestore transaction rule: reads before writes).
        const keyRefs = keysToClaim.map((key) => ({ key, ref: doc(db, 'contactKeys', key) }));
        const keySnaps = [] as { key: string; ref: ReturnType<typeof doc>; snap: Awaited<ReturnType<typeof tx.get>> }[];
        for (const k of keyRefs) {
          keySnaps.push({ ...k, snap: await tx.get(k.ref) });
        }
        for (const k of keySnaps) {
          const owner = k.snap.exists() ? (k.snap.data() as { uid?: string }).uid : null;
          if (owner && owner !== user.uid) {
            throw new Error('duplicate-contact');
          }
        }

        const oldKeys = Array.from(new Set([current?.phoneKey, current?.whatsappKey].filter((v): v is string => typeof v === 'string' && v.length > 0)));
        const newKeySet = new Set(keysToClaim);

        const base = {
          uid: user.uid,
          name: name.trim(),
          phone: phoneValue,
          whatsapp: whatsappValue,
          phoneKey: phoneKey || '',
          whatsappKey: whatsappKey || '',
          role,
          craft: role === 'craftsman' ? craft : '',
          region: role === 'craftsman' ? wilaya : '',
          experienceYears: role === 'craftsman' ? experienceYears : 0,
          bio: bio.trim(),
        };

        if (current) {
          tx.set(ref, {
            ...base,
            available: typeof current.available === 'boolean' ? current.available : (profile?.available ?? true),
            createdAt: typeof current.createdAt === 'number' ? current.createdAt : (profile?.createdAt ?? now),
            ratingSum: typeof current.ratingSum === 'number' ? current.ratingSum : (profile?.ratingSum ?? 0),
            ratingCount: typeof current.ratingCount === 'number' ? current.ratingCount : (profile?.ratingCount ?? 0),
            latitude: typeof current.latitude === 'number' ? current.latitude : (profile?.latitude ?? 0),
            longitude: typeof current.longitude === 'number' ? current.longitude : (profile?.longitude ?? 0),
          }, { merge: false });
        } else {
          const newProfile: UserProfile = {
            ...base,
            available: true,
            createdAt: now,
            ratingSum: 0,
            ratingCount: 0,
            latitude: 0,
            longitude: 0,
          };
          tx.set(ref, newProfile);
        }

        for (const k of keySnaps) {
          tx.set(k.ref, { uid: user.uid, key: k.key, updatedAt: serverTimestamp() }, { merge: true });
        }
        for (const oldKey of oldKeys) {
          if (!newKeySet.has(oldKey)) {
            tx.delete(doc(db, 'contactKeys', oldKey));
          }
        }
      });

      clearPendingRole();
      await refreshProfile();
      navigate(isEdit ? '/profile' : '/', { replace: true });
    } catch (err) {
      console.error(err);
      const message = err instanceof Error ? err.message : '';
      const code = (err as { code?: string })?.code;
      if (message === 'duplicate-contact') {
        setError('رقم الهاتف أو واتساب مستخدم بالفعل في حساب آخر.');
      } else if (code === 'permission-denied') {
        setError('لا تملك صلاحية حفظ هذه البيانات. تأكد من تسجيل الدخول بالحساب الصحيح وأن قواعد Firestore المنشورة محدثة.');
      } else {
        setError('حدث خطأ، حاول مرة أخرى');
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
                  <span>سنوات الخبرة</span>
                  <select
                    value={experienceYears}
                    onChange={(e) => setExperienceYears(Number(e.target.value))}
                  >
                    {EXPERIENCE_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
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
