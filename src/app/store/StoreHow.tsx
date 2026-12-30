import type { ReactNode } from 'react';
import type { StoreProductId } from '../../../shared/store';

// The idea in three drawings instead of a paragraph. Plain SVG, so they stay sharp at any size.
const INK = '#111', SKIN = '#d9a27c', SHADE = '#c98d66';
const Arm = ({ d, fill }: { d: string; fill: string }) => <g fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={d} stroke={INK} strokeWidth="35" /><path d={d} stroke={fill} strokeWidth="30" /></g>;

function Scene({ children }: { children: ReactNode }) {
  return <svg viewBox="0 0 440 310" aria-hidden="true" stroke={INK} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
    <defs><pattern id="st-shemagh" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="9" fill="#fff" stroke="none" /><path d="M0 0h4.5v4.5H0zM4.5 4.5H9V9H4.5z" fill="#d9483b" stroke="none" /></pattern></defs>
    {children}
  </svg>;
}

const Pass = ({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) => <g transform={`translate(${x} ${y}) scale(${scale})`}>
  <rect width="116" height="152" rx="10" fill="#fff" /><path d="M1.3 11a10 10 0 0 1 10-9.7h93.4a10 10 0 0 1 10 9.7v25H1.3z" fill="#ddd8d0" stroke="none" />
  <circle cx="19" cy="19" r="9.5" fill="#ff6b2c" stroke="none" /><path d="M66 19h36" strokeWidth="5" stroke="#8d867c" />
  <image href="/store/qr-yousef.svg" x="31" y="45" width="54" height="54" /><path d="M14 119h62" strokeWidth="8" /><path d="M14 136h38" strokeWidth="4.5" stroke="#a59d92" />
</g>;

const Man = ({ children }: { children: ReactNode }) => <g>
  <path d="M272 312c0-88 26-124 70-124s72 36 72 124z" fill="#fff" /><path d="M342 190v52M342 205h.01M342 222h.01" fill="none" stroke="#b9b1a6" />
  <path d="M328 150h28v36c-6 10-22 10-28 0z" fill={SHADE} />
  <path d="M308 106c0 32 14 55 34 55s34-23 34-55-14-42-34-42-34 10-34 42z" fill={SKIN} />
  <path d="M309 114c1 32 14 48 33 48s32-16 33-48c-5 14-12 15-20 14-6-3-20-3-26 0-8 1-15 0-20-14z" fill="#33261e" stroke="none" /><path d="M333 137q9 8 18 0" fill="none" stroke="#fff" strokeWidth="3.5" />
  <path d="M328 111h.01M356 111h.01" strokeWidth="6.5" /><path d="M322 101q6-4 12 0M350 101q6-4 12 0M342 112l-3 12h5" fill="none" />
  <path d="M302 102c-2-54 82-54 80 0 2 40 16 66 22 112-22 10-33-4-33-34 4-32 9-52 2-76-12-14-50-14-62 0-7 24-2 44 2 76 0 30-11 44-33 34 6-46 20-72 22-112z" fill="url(#st-shemagh)" />
  <path d="M302 90c16-16 64-16 80 0l1 14c-18-15-64-15-82 0z" fill={INK} /><path d="M304 96c18-14 58-14 76 0" stroke="#6b645b" strokeWidth="1.6" fill="none" />
  <Arm d="M300 268L264 236" fill="#fff" />{children}
</g>;

const Woman = () => <g>
  <path d="M20 312c0-84 28-120 74-120s76 36 76 120z" fill="#2b2724" />
  <path d="M54 118c-4-68 84-68 80 0 1 34 14 54 22 80-28 22-96 22-124 0 8-26 21-46 22-80z" fill="#21473d" />
  <path d="M68 116c0 26 11 43 26 43s26-17 26-43-11-34-26-34-26 8-26 34z" fill={SKIN} />
  <path d="M83 117h.01M107 117h.01" strokeWidth="6.5" /><path d="M77 107q6-4 11 0M101 107q6-4 11 0M96 118l3 10h-5M85 139q10 9 20 0" fill="none" />
  <path d="M60 150c14 24 54 28 72 6" fill="none" stroke="#4f7a6d" />
  <Arm d="M128 270L160 236" fill="#2b2724" />
  <circle cx="168" cy="226" r="14" fill={SKIN} />
  <g transform="rotate(7 168 180)"><rect x="142" y="134" width="50" height="92" rx="11" fill="#3b3733" /><rect x="148" y="140" width="21" height="21" rx="6" fill="#5b554e" /><circle cx="158.5" cy="150.5" r="5.5" fill={INK} /></g>
  <path d="M153 218q12-7 24 0M155 228q11-6 22 0" fill="none" strokeWidth="9" stroke={SKIN} />
</g>;

const Add = () => <Scene>
  <path d="M116 312c-6-54 6-96 34-112l140 0c30 22 32 66 24 112z" fill={SKIN} />
  <rect x="148" y="66" width="144" height="262" rx="24" fill={INK} /><rect x="156" y="74" width="128" height="250" rx="17" fill="#f2f1f7" stroke="none" /><rect x="198" y="81" width="44" height="12" rx="6" fill={INK} stroke="none" />
  <g className="st-how__drop"><Pass x={158} y={104} scale={1.06} /></g>
  <rect x="160" y="262" width="120" height="50" rx="10" fill="#21473d" /><rect x="160" y="278" width="120" height="50" rx="10" fill="#ff6b2c" />
  <path d="M292 214q26-6 30 14t-28 18M292 250q24-4 27 13t-26 16" fill={SKIN} /><path d="M148 226c-22-16-34 0-24 20l24 34z" fill={SKIN} />
  <path d="M352 86v76M330 142l22 24 22-24" fill="none" stroke="#ff6b2c" strokeWidth="10" /><path d="M66 118l16 8M58 158h18M72 200l14-9" stroke="#b7ac9d" strokeWidth="5" />
</Scene>;

const Scan = ({ nfc }: { nfc: boolean }) => <Scene>
  <Woman />
  <Man><circle cx="256" cy="232" r="14" fill={SKIN} />
    {nfc ? <g transform="rotate(-10 246 186)"><rect x="204" y="158" width="88" height="56" rx="9" fill={INK} /><circle cx="277" cy="173" r="4.5" fill="#ff6b2c" stroke="none" /><path d="M255 173h13" stroke="#fff" strokeWidth="4.5" /></g>
      : <><rect x="222" y="126" width="68" height="106" rx="13" fill={INK} /><rect x="228" y="132" width="56" height="94" rx="8" fill="#fff" stroke="none" /><image href="/store/qr-yousef.svg" x="233" y="148" width="46" height="46" /><path d="M238 209h36" strokeWidth="6" /></>}
    <path d="M243 226q12-6 25 1M245 237q12-5 22 1" fill="none" strokeWidth="9" stroke={SKIN} />
  </Man>
  {nfc ? <g className="st-how__beam" fill="none" stroke="#ff6b2c" strokeWidth="5"><path d="M203 168q-7 10 0 20M212 160q-13 17 0 34" /></g> : <path className="st-how__beam" d="M196 172L230 146v50z" fill="#ff6b2c" fillOpacity=".45" stroke="#ff6b2c" />}
</Scene>;

const bubble = (x: number, y: number, fill: string, d: ReactNode, r = 29) => <g transform={`translate(${x} ${y})`}><circle r={r} fill={fill} /><g transform="scale(1.35) translate(-12 -12)" fill="none" strokeWidth="2">{d}</g></g>;
const Open = () => <Scene>
  <path d="M148 96L92 76M146 178L74 186M292 118h34M294 200L360 208" stroke="#b7ac9d" strokeWidth="4" strokeDasharray="1 10" fill="none" />
  <rect x="146" y="22" width="148" height="306" rx="26" fill={INK} /><rect x="154" y="30" width="132" height="296" rx="19" fill="#f2f1eb" stroke="none" /><rect x="197" y="37" width="46" height="12" rx="6" fill={INK} stroke="none" />
  <clipPath id="st-face"><circle cx="220" cy="89" r="29" /></clipPath><image href="/store/owner.webp" x="191" y="60" width="58" height="58" clipPath="url(#st-face)" /><circle cx="220" cy="89" r="29" fill="none" />
  <path d="M184 136h72" strokeWidth="9" /><path d="M174 154h92" strokeWidth="4.5" stroke="#a59d92" />
  {[172, 210, 248].map((y, i) => <g key={y}><rect x="166" y={y} width="108" height="29" rx="8" fill={i ? '#fff' : INK} /><path d={`M194 ${y + 14.5}h52`} strokeWidth="6" stroke={i ? INK : '#fff'} /></g>)}
  {bubble(76, 70, '#25d366', <g stroke="#fff"><path d="M3 21l1.7-5A9 9 0 1 1 8 19.3z" /><path d="M9 8.5c0 4 2.5 6.5 6.5 6.5l.5-1.8-2.2-1-1 1c-1.3-.6-2-1.3-2.5-2.5l1-1-1-2.2z" fill="#fff" stroke="none" /></g>, 33)}
  {bubble(58, 188, '#fff', <><path d="M20 10c0 5-8 12-8 12s-8-7-8-12a8 8 0 0 1 16 0z" /><circle cx="12" cy="10" r="3" /></>)}
  {bubble(356, 116, '#ff6b2c', <><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><path d="M17.5 6.5h.01" /></>, 33)}
  {bubble(382, 212, '#fff', <><rect x="2" y="7" width="20" height="14" rx="2" /><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2M2 13h20" /></>)}
</Scene>;

const Parcel = () => <Scene>
  <path d="M96 138h248v150a16 16 0 0 1-16 16H112a16 16 0 0 1-16-16z" fill="#cfa983" />
  <g className="st-how__drop"><g transform="rotate(-7 220 110)"><rect x="126" y="48" width="188" height="118" rx="14" fill={INK} /><circle cx="286" cy="76" r="8" fill="#ff6b2c" stroke="none" /><path d="M246 76h24" stroke="#fff" strokeWidth="8" /><path d="M150 68q9 10 0 20M161 61q15 17 0 34" fill="none" stroke="#fff" strokeWidth="4.5" /></g></g>
  <path d="M96 178l124 44 124-44v110a16 16 0 0 1-16 16H112a16 16 0 0 1-16-16z" fill="#e0bf9c" /><path d="M96 138L62 108M344 138l34-30" strokeWidth="4" /><path d="M96 178l124 44 124-44" fill="none" />
  <rect x="254" y="250" width="62" height="34" rx="6" fill="#fff" /><path d="M266 262h38M266 273h22" strokeWidth="4" stroke="#8d867c" />
</Scene>;

export function How({ id }: { id: StoreProductId }) {
  const nfc = id === 'nfc-card';
  const steps: [ReactNode, string, string][] = [
    nfc ? [<Parcel />, 'توصلك بطاقتك', 'مربوطة بصفحتك وجاهزة'] : [<Add />, 'أضفها لمحفظتك', 'Apple Wallet أو Google Wallet'],
    [<Scan nfc={nfc} />, nfc ? 'قرّبها من أي جوال يدعم NFC' : 'العالم يمسحون رمزك', nfc ? 'لمسة وحدة' : 'بكاميرا الجوال، بدون تطبيق'],
    [<Open />, 'تنفتح لهم صفحتك', 'واتسابك وحساباتك وأعمالك'],
  ];
  return <section className="st-how" aria-labelledby="st-how-title"><h2 id="st-how-title">كيف تشتغل؟</h2>
    <ol>{steps.map(([art, title, text], index) => <li key={title}><div>{art}</div><b aria-hidden="true">{index + 1}</b><h3>{title}</h3><p>{text}</p></li>)}</ol></section>;
}
