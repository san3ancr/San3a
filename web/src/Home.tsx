import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from './firestore';
import Navbar from './components/Navbar';
import type { UserProfile } from './types';
import { CRAFT_ITEMS, formatExperienceLabel, formatWhatsappUrl, formatWilayaLabel, WILAYAS } from './types';

export default function Home() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState(() => searchParams.get('q') || '');
  const [craft, setCraft] = useState<string>(() => searchParams.get('craft') || '');
  const [wilaya, setWilaya] = useState<string>(() => searchParams.get('wilaya') || '');
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  useEffect(() => {
    const qy = query(collection(db, 'users'), where('role', '==', 'craftsman'));
    const unsub = onSnapshot(
      qy,
      (snap) => {
        setItems(snap.docs.map((d) => d.data() as UserProfile));
        setError(null);
        setLoading(false);
      },
      (err) => {
        console.error('Home craftsmen snapshot error', err);
        setError('تعذّر تحميل قائمة الحرفيين. تحقق من الاتصال أو صلاحيات Firestore.');
        setLoading(false);
      }
    );
    return () => unsub();
  }, []);

  function syncUrl(nextQ: string, nextCraft: string, nextWilaya: string) {
    const next = new URLSearchParams();
    if (nextQ.trim()) next.set('q', nextQ.trim());
    if (nextCraft) next.set('craft', nextCraft);
    if (nextWilaya) next.set('wilaya', nextWilaya);
    setSearchParams(next, { replace: true });
  }

  function resetFilters() {
    setQ('');
    setCraft('');
    setWilaya('');
    setOnlyAvailable(false);
    setSearchParams({}, { replace: true });
  }

  const filtered = items
    .filter((p) => {
      if (onlyAvailable && !p.available) return false;
      if (craft && p.craft !== craft) return false;
      if (wilaya && p.region !== wilaya) return false;
      if (q.trim()) {
        const needle = q.trim().toLowerCase();
        if (![p.name, p.craft, p.region, p.bio || ''].some((v) => v.toLowerCase().includes(needle))) {
          return false;
        }
      }
      return true;
    })
    .sort((a, b) => {
      const ra = a.ratingCount ? a.ratingSum / a.ratingCount : 0;
      const rb = b.ratingCount ? b.ratingSum / b.ratingCount : 0;
      return (b.available ? 1 : 0) - (a.available ? 1 : 0) || rb - ra || a.name.localeCompare(b.name);
    });

  const hasFilters = Boolean(q.trim() || craft || wilaya || onlyAvailable);

  return (
    <div className="shell">
      <Navbar />
      <main className="page">
        <div className="dir-header">
          <div>
            <h1>ابحث عن حرفي في ولايتك</h1>
            <p className="muted">تواصل مباشرة مع أصحاب الصنعات عبر الهاتف أو واتساب</p>
          </div>
          {!loading && !error && <span className="count-pill">{filtered.length} حرفي</span>}
        </div>

        <div className="filters-panel">
          <input
            value={q}
            onChange={(e) => {
              const v = e.target.value;
              setQ(v);
              syncUrl(v, craft, wilaya);
            }}
            placeholder="ابحث بالاسم أو الصنعة أو الولاية..."
          />
          <select
            value={craft}
            onChange={(e) => {
              const v = e.target.value;
              setCraft(v);
              syncUrl(q, v, wilaya);
            }}
          >
            <option value="">كل الصنعات</option>
            {CRAFT_ITEMS.map((c) => (
              <option key={c.name} value={c.name}>
                {c.icon} {c.name}
              </option>
            ))}
          </select>
          <select
            value={wilaya}
            onChange={(e) => {
              const v = e.target.value;
              setWilaya(v);
              syncUrl(q, craft, v);
            }}
          >
            <option value="">كل الولايات (58)</option>
            {WILAYAS.map((w) => (
              <option key={w.code} value={w.name}>
                {w.code} - {w.name}
              </option>
            ))}
          </select>
          <label className="toggle-pill">
            <input
              type="checkbox"
              checked={onlyAvailable}
              onChange={(e) => setOnlyAvailable(e.target.checked)}
            />
            <span>المتاحون فقط</span>
          </label>
          {hasFilters && (
            <button type="button" className="btn subtle" onClick={resetFilters}>
              مسح الفلاتر
            </button>
          )}
        </div>

        {loading ? (
          <p className="muted">جارٍ تحميل الحرفيين...</p>
        ) : error ? (
          <p className="error">{error}</p>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <h3>لا توجد نتائج مطابقة لبحثك حاليًا</h3>
            <p className="muted">جرّب تغيير الصنعة أو اختيار ولاية قريبة، أو أعد ضبط الفلاتر.</p>
            <div className="actions" style={{ justifyContent: 'center' }}>
              {hasFilters && (
                <button type="button" className="btn primary" onClick={resetFilters}>
                  عرض جميع الحرفيين
                </button>
              )}
              <Link to="/profile/edit" className="btn ghost">
                هل أنت حرفي؟ سجّل مهنتك
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid">
            {filtered.map((p) => (
              <div
                key={p.uid}
                className="card craftsman-card"
                onClick={() => navigate(`/detail/${p.uid}`)}
              >
                <div className="card-top">
                  <div className="avatar">{p.name.trim().slice(0, 1) || 'ص'}</div>
                  <span className={p.available ? 'badge ok' : 'badge busy'}>
                    {p.available ? 'متاح الآن' : 'مشغول'}
                  </span>
                </div>
                <div className="info">
                  <h3>{p.name}</h3>
                  <p className="craft-line">
                    <strong>{p.craft}</strong> • {formatExperienceLabel(p.experienceYears)} • ولاية{' '}
                    {formatWilayaLabel(p.region)}
                  </p>
                  {p.bio && <p className="bio-snippet">{p.bio}</p>}
                  <p className="rating">
                    ⭐ {p.ratingCount ? (p.ratingSum / p.ratingCount).toFixed(1) : 'جديد'} ({p.ratingCount})
                  </p>
                </div>
                <div className="actions" onClick={(e) => e.stopPropagation()}>
                  <a href={`tel:${p.phone}`} className="btn call">
                    اتصال
                  </a>
                  <a
                    href={formatWhatsappUrl(p.whatsapp || p.phone)}
                    target="_blank"
                    rel="noreferrer"
                    className="btn wa"
                    onClick={(e) => {
                      if (!formatWhatsappUrl(p.whatsapp || p.phone)) e.preventDefault();
                    }}
                    aria-disabled={!formatWhatsappUrl(p.whatsapp || p.phone)}
                  >
                    واتساب
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
