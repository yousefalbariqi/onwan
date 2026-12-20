import { useEffect, useRef, useState, type CSSProperties } from 'react';
import QRCode from 'qrcode';
import { PageView } from '../components/PageView';
import { mergeWithDefaults, type PageData } from '../context/PageContext';

// «مختبر المشهد» (local only, /scene-lab), 17 Dec 2026: scene 2 of the home
// story. A paper card lies on the table, a phone scans its code and the real
// Onwan page rises out of the card. Scrolling drives the scene, built with CSS
// 3D only (no video, no 3D library) so the page stays sharp and light.

const PAGE: PageData = mergeWithDefaults({
  username: 'demo', name: 'اسمك', bio: 'مستشار · أساعد المشاريع تبني حضورها الرقمي', profileImage: '/home/hero-photo.jpg',
  theme: { id: 'scene', name: 'scene', background: '#f6f1e8', textColor: '#1c1a18', buttonColor: '#1c1a18', buttonTextColor: '#ffffff' },
  wallpaper: { type: 'color', value: '#f6f1e8' },
  profileStyle: { type: 'circle', fit: 'cover' },
  links: [
    { id: 'l1', title: 'تواصل عبر واتساب', url: 'https://wa.me/966500000000', platform: 'whatsapp' },
    { id: 'l2', title: 'أعمالي', url: 'https://example.com', platform: 'website' },
    { id: 'l3', title: 'إنستقرام', url: 'https://instagram.com/example', platform: 'instagram' },
  ],
} as Partial<PageData>);

const clamp = (v: number) => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0);
const STOPS = [0, 0.47, 1];
const range = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export default function SceneLab() {
  const [p, setP] = useState(0);
  const [qr, setQr] = useState('');

  useEffect(() => { QRCode.toDataURL('https://onwan.link', { margin: 0, width: 240, color: { dark: '#1c1a18', light: '#ffffff' } }).then(setQr); }, []);

  // Owner (17 Dec 2026): no scrolling; the scene moves one step at a time,
  // by swiping left/right, the arrows or the dots. Each step plays by itself.
  const [step, setStep] = useState(0);
  const shownRef = useRef(0);
  const go = (next: number) => setStep(Math.min(STOPS.length - 1, Math.max(0, next)));
  // ?p=0.5 freezes the scene at one moment (for screenshots).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.has('p')) { setP(clamp(Number(params.get('p')))); return; }
    const from = shownRef.current; const to = STOPS[step];
    const duration = 900 + Math.abs(to - from) * 1400; const start = performance.now(); let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      shownRef.current = mix(from, to, ease(t)); setP(shownRef.current);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [step]);
  useEffect(() => {
    const key = (event: KeyboardEvent) => { if (event.key === 'ArrowLeft') go(step + 1); if (event.key === 'ArrowRight') go(step - 1); };
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);
  }, [step]);
  // RTL: the next step lies to the left, so a swipe toward the right brings it.
  const swipe = useRef<number | null>(null);

  // Timeline: phone arrives (0–.32), scans (.32–.5), flash (.5), page rises (.5–.9).
  const arrive = ease(range(p, 0.05, 0.32));
  const scan = range(p, 0.3, 0.46);
  const flash = Math.max(0, 1 - Math.abs(p - 0.53) / 0.04);
  const rise = ease(range(p, 0.5, 0.9));
  const leave = ease(range(p, 0.5, 0.62));

  const card: CSSProperties = {
    transform: `translate(-50%, -50%) translateY(${mix(40, 150, rise)}px) rotateX(${mix(58, 66, rise)}deg) rotateZ(${mix(-14, -8, arrive)}deg) scale(${mix(1, 0.86, rise)})`,
    opacity: mix(1, 0, ease(range(p, 0.7, 0.92))),
  };
  const phone: CSSProperties = {
    transform: `translate(-50%, -50%) translate(${mix(260, -85, arrive) - leave * 260}px, ${mix(320, -90, arrive) - leave * 40}px) translateZ(60px) rotateX(${mix(30, 18, arrive)}deg) rotateZ(${mix(18, 6, arrive)}deg) scale(.78)`,
    opacity: 1 - leave,
  };
  const page: CSSProperties = {
    transform: `translate(-50%, -50%) translateY(${mix(60, 30, rise)}px) translateZ(${mix(0, 40, rise)}px) rotateX(${mix(50, 0, rise)}deg) scale(${mix(0.5, 0.92, rise)})`,
    opacity: range(p, 0.5, 0.56),
    filter: `blur(${mix(6, 0, range(p, 0.5, 0.66))}px)`,
  };

  const caption = p < 0.3 ? 'بطاقتك عليها رقم… وبس؟' : p < 0.52 ? 'امسح الرمز' : 'وتطلع صفحتك كاملة';

  return (
    <main dir="rtl" className="scene-lab" style={{ fontFamily: 'Tajawal, sans-serif' }}>
      <div>
        <div className="scene-lab__stage"
          onPointerDown={event => { swipe.current = event.clientX; }}
          onPointerUp={event => { if (swipe.current === null) return; const dx = event.clientX - swipe.current; swipe.current = null; if (Math.abs(dx) > 40) go(step + (dx > 0 ? 1 : -1)); }}>
          <p className="scene-lab__caption" key={caption}>{caption}</p>
          <div className="scene-lab__world">
            {/* The table shadow under the card gets softer as the page lifts. */}
            <div className="scene-lab__shadow" style={{ opacity: mix(0.5, 0.2, rise), transform: `translate(-50%, -50%) translateY(${mix(90, 190, rise)}px) scale(${mix(1, 0.8, rise)})` }} />
            <div className="scene-lab__card" style={card}>
              <div className="scene-lab__card-edge" />
              <div className="scene-lab__card-face">
                <div className="scene-lab__card-text">
                  <b>اسمك</b>
                  <span>مستشار</span>
                  <span dir="ltr" className="scene-lab__card-tel">05x xxx xxxx</span>
                </div>
                <div className="scene-lab__card-qr">
                  {qr && <img src={qr} alt="" />}
                  <i style={{ transform: `translateY(${mix(-2, 92, scan)}px)`, opacity: scan > 0 && scan < 1 ? 1 : 0 }} />
                </div>
                <div className="scene-lab__card-gloss" style={{ backgroundPosition: `${mix(120, -20, p)}% 0` }} />
              </div>
            </div>
            <div className="scene-lab__phone" style={phone}>
              <div className="scene-lab__phone-screen">
                <div className="scene-lab__finder" style={{ borderColor: scan >= 1 ? '#3ad07a' : 'rgba(255,255,255,0.9)' }} />
                <small>{scan >= 1 ? 'onwan.link' : 'وجّه الكاميرا للرمز'}</small>
              </div>
            </div>
            <div className="scene-lab__page" style={page}>
              <div className="scene-lab__page-inner"><PageView data={PAGE} variant="preview" /></div>
            </div>
          </div>
          <div className="scene-lab__flash" style={{ opacity: flash * 0.85 }} />
          <nav className="scene-lab__nav">
            <button type="button" aria-label="السابق" disabled={step === 0} onClick={() => go(step - 1)}>›</button>
            <span>{STOPS.map((_, i) => <i key={i} className={i === step ? 'is-on' : ''} onClick={() => go(i)} />)}</span>
            <button type="button" aria-label="التالي" disabled={step === STOPS.length - 1} onClick={() => go(step + 1)}>‹</button>
          </nav>
        </div>
      </div>
      <style>{CSS}</style>
    </main>
  );
}

const CSS = `
.scene-lab { background: radial-gradient(120% 80% at 50% 30%, #fbf7f0 0%, #efe7da 70%, #e6dccb 100%); min-height: 100vh; }
.scene-lab__stage { position: relative; height: 100vh; overflow: hidden; touch-action: pan-y; user-select: none; }
.scene-lab__caption { position: absolute; top: 5vh; left: 0; right: 0; text-align: center; font-size: clamp(22px, 5vw, 34px); font-weight: 800; color: #1c1a18; margin: 0; animation: scene-in .5s ease both; z-index: 5; }
@keyframes scene-in { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
.scene-lab__world { position: absolute; inset: 0; perspective: 1100px; perspective-origin: 50% 35%; transform-style: preserve-3d; }
.scene-lab__world > * { position: absolute; left: 50%; top: 56%; transform-style: preserve-3d; will-change: transform, opacity; }
.scene-lab__shadow { width: 340px; height: 120px; border-radius: 50%; background: radial-gradient(closest-side, rgba(60,40,20,.55), transparent); filter: blur(14px); }
.scene-lab__card { width: min(300px, 80vw); height: 180px; }
.scene-lab__card-edge { position: absolute; inset: 0; border-radius: 14px; background: #d9d2c5; transform: translateZ(-5px); }
.scene-lab__card-face { position: absolute; inset: 0; border-radius: 14px; background: linear-gradient(160deg, #ffffff 0%, #f7f4ee 100%); box-shadow: 0 1px 0 rgba(255,255,255,.9) inset, 0 0 0 1px rgba(0,0,0,.05); display: flex; align-items: center; justify-content: space-between; padding: 22px; overflow: hidden; }
.scene-lab__card-text { display: flex; flex-direction: column; gap: 6px; color: #1c1a18; }
.scene-lab__card-text b { font-size: 24px; }
.scene-lab__card-text span { font-size: 14px; color: #6b655c; }
.scene-lab__card-tel { font-family: ui-monospace, monospace; letter-spacing: .5px; text-align: right; }
.scene-lab__card-qr { position: relative; width: 96px; height: 96px; padding: 4px; background: #fff; border-radius: 8px; overflow: hidden; }
.scene-lab__card-qr img { width: 100%; height: 100%; display: block; image-rendering: pixelated; }
.scene-lab__card-qr i { position: absolute; left: 0; right: 0; top: 0; height: 3px; background: #ff6a2b; box-shadow: 0 0 12px 3px rgba(255,106,43,.6); }
.scene-lab__card-gloss { position: absolute; inset: 0; background: linear-gradient(105deg, transparent 35%, rgba(255,255,255,.75) 50%, transparent 65%); background-size: 250% 100%; mix-blend-mode: soft-light; pointer-events: none; }
.scene-lab__phone { width: 170px; height: 350px; border-radius: 34px; background: #16161a; padding: 9px; box-shadow: 0 40px 60px -20px rgba(30,20,10,.5), 0 0 0 1.5px #3a3a40 inset; }
.scene-lab__phone-screen { width: 100%; height: 100%; border-radius: 26px; background: linear-gradient(180deg, rgba(20,20,24,.35), rgba(20,20,24,.6)), #8c8476; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; color: #fff; }
.scene-lab__phone-screen small { font-size: 12px; font-weight: 700; background: rgba(0,0,0,.35); padding: 5px 10px; border-radius: 99px; }
.scene-lab__finder { width: 96px; height: 96px; border: 3px solid; border-radius: 18px; transition: border-color .2s; }
.scene-lab__page { width: 280px; border-radius: 30px; overflow: hidden; background: transparent; box-shadow: 0 50px 80px -30px rgba(30,20,10,.55), 0 0 0 1px rgba(0,0,0,.06); backface-visibility: hidden; }
.scene-lab__page-inner { width: 390px; zoom: .718; pointer-events: none; }
.scene-lab__flash { position: absolute; inset: 0; background: #fff; pointer-events: none; z-index: 6; }
.scene-lab__nav { position: absolute; bottom: 5vh; left: 0; right: 0; display: flex; align-items: center; justify-content: center; gap: 18px; z-index: 7; }
.scene-lab__nav button { width: 44px; height: 44px; border-radius: 50%; border: 0; background: #1c1a18; color: #fff; font-size: 26px; line-height: 1; cursor: pointer; }
.scene-lab__nav button:disabled { opacity: .2; cursor: default; }
.scene-lab__nav span { display: flex; gap: 8px; }
.scene-lab__nav i { width: 8px; height: 8px; border-radius: 99px; background: #c9bfae; cursor: pointer; transition: width .3s; }
.scene-lab__nav i.is-on { width: 24px; background: #ff6a2b; }
.scene-lab__hint { position: absolute; bottom: 5vh; left: 0; right: 0; text-align: center; font-size: 14px; color: #6b655c; }
`;
