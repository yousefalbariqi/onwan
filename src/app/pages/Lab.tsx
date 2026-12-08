import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { usePageContext } from '../context/PageContext';
import { clearCreationSession, labCall, LAB_KEY, labKey } from '../lib/creationCloud';
import { useAuthSuccess } from '../lib/useAuthSuccess';
import type { AuthResponse } from '../lib/api';

// Owner's secret test entry. First visit: /x-lab#<key> (the key stays on this device).
// Without a valid key the page acts as if it does not exist.
export default function Lab() {
  const navigate = useNavigate();
  const { logout } = usePageContext();
  const onSuccess = useAuthSuccess();
  const [state, setState] = useState<'checking' | 'ok' | 'none'>('checking');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    const fromHash = decodeURIComponent(window.location.hash.slice(1));
    const key = fromHash || labKey();
    if (fromHash) window.history.replaceState(null, '', '/x-lab');
    if (!key) { setState('none'); return; }
    labCall('check', {}, key).then(() => { localStorage.setItem(LAB_KEY, key); setState('ok'); })
      .catch(() => { localStorage.removeItem(LAB_KEY); setState('none'); });
  }, []);
  if (state === 'none') return <Navigate to="/" replace />;
  const fresh = () => {
    setBusy('new'); logout(); clearCreationSession();
    try { sessionStorage.clear(); } catch { /* nothing to clear */ }
    navigate('/signup');
  };
  const existing = async () => {
    setBusy('existing'); setError('');
    try { logout(); onSuccess(await labCall<AuthResponse>('existing'), { keepDraft: false }); }
    catch (problem) { setError(problem instanceof Error ? problem.message : 'تعذر الدخول.'); setBusy(''); }
  };
  const btn = { display: 'block', width: '100%', padding: '18px', borderRadius: 16, border: 0, fontSize: 18, fontWeight: 700, marginTop: 14 } as const;
  return <main dir="rtl" style={{ minHeight: '100vh', background: '#F5F5F3', padding: '48px 20px', fontFamily: 'Tajawal, sans-serif' }}>
    <div style={{ maxWidth: 420, margin: '0 auto' }}>
      <h1 style={{ fontSize: 26, fontWeight: 800, margin: 0 }}>مختبر التجربة</h1>
      <p style={{ color: '#6b6d63', marginTop: 8 }}>بدون بريد ولا دفع. الحسابات تنتهي بـ ‎@onwan.test</p>
      {state === 'checking' ? <p>لحظة…</p> : <>
        <button type="button" style={{ ...btn, background: '#FF6B2C', color: '#fff' }} disabled={Boolean(busy)} onClick={fresh}>{busy === 'new' ? 'لحظة…' : 'تجربة مستخدم جديد'}</button>
        <button type="button" style={{ ...btn, background: '#111', color: '#fff' }} disabled={Boolean(busy)} onClick={() => void existing()}>{busy === 'existing' ? 'لحظة…' : 'تجربة مستخدم موجود'}</button>
        {error && <p role="alert" style={{ color: '#b42318', marginTop: 14 }}>{error}</p>}
        <button type="button" style={{ marginTop: 32, background: 'none', border: 0, color: '#8a8c81', textDecoration: 'underline' }} onClick={() => { localStorage.removeItem(LAB_KEY); navigate('/'); }}>إزالة المختبر من هذا الجهاز</button>
      </>}
    </div>
  </main>;
}
