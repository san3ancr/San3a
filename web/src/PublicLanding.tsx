import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import { CRAFT_ITEMS, WILAYAS } from './types';

export default function PublicLanding() {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [craft, setCraft] = useState('');
  const [wilaya, setWilaya] = useState('');

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (craft) params.set('craft', craft);
    if (wilaya) params.set('wilaya', wilaya);
    const qs = params.toString();
    navigate(qs ? `/login?${qs}` : '/login');
  }

  function pickCraft(craftName: string) {
    const params = new URLSearchParams();
    params.set('craft', craftName);
    if (wilaya) params.set('wilaya', wilaya);
    navigate(`/login?${params.toString()}`);
  }

  return (
    <div className="shell">
      <Navbar />

      <main>
        <section className="hero">
          <div className="container hero-content">
            <span className="pill-badge">🇩🇿 منصة الحرفيين والزبائن في الجزائر — 58 ولاية</span>
            <h1>ابحث عن الحرفي الموثوق في ولايتك وتواصل معه مباشرة</h1>
            <p className="hero-sub">
              «صنعة» تجمع أصحاب المهن والحرف بالزبائن في جميع ولايات الجزائر، بدون وسطاء ولا عمولة:
              تصفّح الصنعات، قارن التقييمات، واتصل هاتفيًا أو عبر واتساب فورًا.
            </p>

            <form className="search-box" onSubmit={handleSearch}>
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="ما الخدمة التي تبحث عنها؟ (مثال: تسرب ماء، دهان...)"
              />
              <select value={craft} onChange={(e) => setCraft(e.target.value)}>
                <option value="">كل الصنعات</option>
                {CRAFT_ITEMS.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.icon} {c.name}
                  </option>
                ))}
              </select>
              <select value={wilaya} onChange={(e) => setWilaya(e.target.value)}>
                <option value="">كل الولايات (58)</option>
                {WILAYAS.map((w) => (
                  <option key={w.code} value={w.name}>
                    {w.code} - {w.name}
                  </option>
                ))}
              </select>
              <button type="submit" className="btn primary search-submit">
                ابحث عن حرفي
              </button>
            </form>

            <div className="hero-cta-row">
              <Link to="/register?role=craftsman" className="btn primary">
                سجّل كصاحب صنعة مجانًا
              </Link>
              <Link to="/register?role=customer" className="btn ghost">
                إنشاء حساب زبون
              </Link>
              <Link to="/login" className="btn subtle">
                لديك حساب؟ تسجيل الدخول
              </Link>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="container">
            <div className="section-head">
              <h2>أبرز الصنعات والمهن</h2>
              <p>اختر الصنعة للوصول إلى الحرفيين المتاحين في ولايتك</p>
            </div>
            <div className="crafts-grid">
              {CRAFT_ITEMS.map((item) => (
                <button
                  key={item.name}
                  type="button"
                  className="craft-chip"
                  onClick={() => pickCraft(item.name)}
                >
                  <span className="craft-ico">{item.icon}</span>
                  <span>{item.name}</span>
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="section alt-bg">
          <div className="container">
            <div className="section-head">
              <h2>كيف يعمل موقع صنعة؟</h2>
              <p>تجربة واضحة لكلٍّ من الزبون وصاحب الصنعة</p>
            </div>
            <div className="two-col">
              <div className="info-card">
                <span className="role-tag">للزبون</span>
                <h3>اعثر على أفضل حرفي قريب منك</h3>
                <ol className="step-list">
                  <li>سجّل دخولك بسرعة بحساب Google في ثوانٍ.</li>
                  <li>اختر الصنعة والولاية وشاهد المتاحين الآن وتقييماتهم.</li>
                  <li>تواصل مباشرة بالاتصال الهاتفي أو واتساب دون أي عمولة.</li>
                </ol>
                <Link to="/register?role=customer" className="btn ghost">
                  ابدأ كزبون
                </Link>
              </div>

              <div className="info-card highlight">
                <span className="role-tag">لصاحب الصنعة</span>
                <h3>اعرض مهنتك لزبائن ولايتك</h3>
                <ol className="step-list">
                  <li>أنشئ حسابك وحدّد صنعتك وولاية عملك ورقم تواصلك.</li>
                  <li>تحكّم في حالتك (متاح / مشغول) في أي وقت بضغطة زر.</li>
                  <li>اجمع تقييمات الزبائن وشارك رابط ملفك لجذب المزيد من الأعمال.</li>
                </ol>
                <Link to="/register?role=craftsman" className="btn primary">
                  سجّل مهنتك الآن
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="container footer-inner">
          <span>© 2026 صنعة — دليل الحرفيين والمهن في الجزائر</span>
          <div className="footer-links">
            <Link to="/login">تسجيل الدخول</Link>
            <Link to="/register">إنشاء حساب</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
