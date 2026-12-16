import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, collection, query, orderBy, onSnapshot, setDoc } from 'firebase/firestore';
import { db } from './firestore';
import { useAuth } from './auth';
import Navbar from './components/Navbar';
import { formatExperienceLabel, formatWhatsappUrl, formatWilayaLabel } from './types';
import type { UserProfile, Review } from './types';

export default function Detail() {
  const { uid } = useParams();
  const navigate = useNavigate();
  const { user, profile: me } = useAuth();
  const [p, setP] = useState<UserProfile | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [stars, setStars] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState(false);
  const hasPrefilledRef = useRef(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!uid) return;
    const unsubP = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          setP(snap.data() as UserProfile);
          setLoadError(false);
        } else {
          setLoadError(true);
        }
      },
      (err) => {
        console.error('Detail profile snapshot error', err);
        setLoadError(true);
      }
    );
    const q = query(collection(db, 'users', uid, 'reviews'), orderBy('createdAt', 'desc'));
    const unsubR = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as Review);
        setReviews(list);
        // Only prefill the form on the first snapshot for this profile/user.
        if (!hasPrefilledRef.current && user) {
          const mine = list.find((r) => r.userId === user.uid);
          if (mine) {
            setStars(mine.rating);
            setComment(mine.comment || '');
          }
          hasPrefilledRef.current = true;
        }
      },
      (err) => {
        console.error('Detail reviews snapshot error', err);
      }
    );
    return () => {
      unsubP();
      unsubR();
    };
  }, [uid, user]);

  async function submit() {
    if (!user || !uid || user.uid === uid) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      // Write only the review. A Cloud Function recalculates the aggregates,
      // so clients cannot tamper with ratingSum/ratingCount.
      const reviewRef = doc(db, 'users', uid, 'reviews', user.uid);
      await setDoc(reviewRef, {
        userId: user.uid,
        userName: me?.name || 'مستخدم',
        rating: stars,
        comment: comment.trim(),
        createdAt: Date.now(),
      });
    } catch (err: any) {
      console.error('submit review error', err);
      setSubmitError(err?.message || 'تعذّر إرسال التقييم');
    } finally {
      setSubmitting(false);
    }
  }

  async function shareProfile() {
    if (!p) return;
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${p.name} — ${p.craft}`,
          text: `تواصل مع ${p.name} (${p.craft} في ولاية ${p.region}) عبر منصة صنعة`,
          url,
        });
        return;
      } catch {
        // Fallback to copy if share sheet dismissed or unsupported.
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {}
  }

  const ratingCount = reviews.length || p?.ratingCount || 0;
  const ratingSum = reviews.length
    ? reviews.reduce((sum, r) => sum + Number(r.rating || 0), 0)
    : p?.ratingSum || 0;

  if (!p || loadError) {
    return (
      <div className="shell">
        <Navbar />
        <div className="page center">
          {loadError ? 'تعذّر تحميل الملف الشخصي. تأكد من صحة الرابط أو حاول لاحقًا.' : 'جارٍ التحميل...'}
        </div>
      </div>
    );
  }

  return (
    <div className="shell">
      <Navbar />
      <main className="page detail-page">
        <button type="button" className="link" onClick={() => navigate('/')}>
          → رجوع إلى القائمة
        </button>

        <div className="card profile-card">
          <div className="card-top">
            <div className="avatar lg">{p.name.trim().slice(0, 1) || 'ص'}</div>
            <span className={p.available ? 'badge ok' : 'badge busy'}>
              {p.available ? 'متاح الآن' : 'مشغول'}
            </span>
          </div>

          <h2>{p.name}</h2>
          <p className="craft-line">
            <strong>{p.craft}</strong> • {formatExperienceLabel(p.experienceYears)} • ولاية{' '}
            {formatWilayaLabel(p.region)}
          </p>
          {p.bio && <p className="bio-full">{p.bio}</p>}
          <p className="rating">
            ⭐ {ratingCount ? (ratingSum / ratingCount).toFixed(1) : 'لا تقييمات'} ({ratingCount})
          </p>

          <div className="actions">
            <a href={`tel:${p.phone}`} className="btn call">
              اتصال مباشر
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
              مراسلة واتساب
            </a>
            <button type="button" className="btn ghost" onClick={shareProfile}>
              {copied ? 'تم نسخ الرابط ✓' : 'مشاركة'}
            </button>
          </div>
        </div>

        <section className="reviews-section">
          <h3>التقييمات والمراجعات</h3>
          {user && user.uid !== uid && (
            <div className="card review-form">
              <p>قيّم هذا الحرفي</p>
              <div className="stars" role="group" aria-label="التقييم من 1 إلى 5 نجوم">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-label={`${n} نجوم`}
                    aria-pressed={stars === n}
                    className="star-button"
                    onClick={() => setStars(n)}
                    style={{ color: n <= stars ? '#F5A623' : '#ccc' }}
                  >
                    ★
                  </button>
                ))}
              </div>
              <textarea
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="اكتب تعليقك عن التجربة (اختياري)"
              />
              {submitError && <p className="error">{submitError}</p>}
              <button type="button" className="btn primary" disabled={submitting} onClick={submit}>
                {submitting ? 'جارٍ الإرسال...' : 'حفظ التقييم'}
              </button>
            </div>
          )}

          {reviews.length === 0 ? (
            <p className="muted">لا توجد مراجعات بعد.</p>
          ) : (
            <div className="reviews-list">
              {reviews.map((r) => (
                <div key={r.userId || r.createdAt} className="card review-item">
                  <div className="review-head">
                    <strong>{r.userName}</strong>
                    <span className="review-stars">{'★'.repeat(r.rating)}</span>
                  </div>
                  {r.comment && <p>{r.comment}</p>}
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
