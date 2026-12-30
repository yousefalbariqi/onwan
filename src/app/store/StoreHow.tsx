import type { ReactNode } from 'react';
import type { StoreProductId } from '../../../shared/store';

// The idea in three drawings instead of a paragraph. Plain SVG, so they stay sharp at any size.
const INK = '#111', SKIN = '#d9a27c', SHADE = '#c98d66';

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

// A limb is a thick outlined line.
const Limb = ({ d, fill, w }: { d: string; fill: string; w: number }) => <g fill="none"><path d={d} stroke={INK} strokeWidth={w + 5.2} /><path d={d} stroke={fill} strokeWidth={w} /></g>;
const Face = ({ x, hair }: { x: number; hair: string }) => <g transform={`translate(${x} 0)`}>
  <path d="M-16 168h32v36c-6 13-26 13-32 0z" fill={SHADE} />
  <path d="M-31 112c0 42 11 68 31 68s31-26 31-68c0-24-12-38-31-38s-31 14-31 38z" fill={SKIN} />
  <path d="M31 112c0 42-11 67-30 67 13-14 19-40 19-67z" fill={SHADE} fillOpacity=".45" stroke="none" />
  <path d="M-13 119h.01M14 119h.01" strokeWidth="7" /><path d="M-20 107q7-5 14 0M7 107q7-5 14 0" fill="none" stroke={hair} strokeWidth="4" /><path d="M1 118l-4 15q3 3 8 1" fill="none" />
</g>;

const Host = ({ children }: { children: ReactNode }) => <g>
  <path d="M264 314c2-64 18-92 50-101l24-7h26l24 7c32 9 46 38 48 101z" fill="#fff" /><path d="M436 314c-2-63-16-92-48-101 17 26 22 60 20 101z" fill="#e9e3da" stroke="none" />
  <Face x={351} hair="#2a1e17" />
  <path d="M320 126c1 34 11 54 31 54s30-20 31-54c-4 13-8 18-14 18-7-6-27-6-34 0-6 0-10-5-14-18z" fill="#2a1e17" stroke="none" /><path d="M342 151q9 8 19 0z" fill="#fff" stroke="none" />
  <path d="M331 199c9 13 31 13 40 0l2 13c-11 15-33 15-44 0z" fill="#fff" /><path d="M351 224v88" fill="none" stroke="#c9c1b6" /><path d="M351 236h.01M351 256h.01M351 276h.01" stroke="#8d867c" strokeWidth="5" />
  <path d="M312 92c-2 42-10 84-24 116 12 11 26 13 36 7 3-30 1-60-3-88z" fill="url(#st-shemagh)" /><path d="M390 92c2 42 12 88 28 124-14 12-30 13-41 6-2-34 0-66 4-95z" fill="url(#st-shemagh)" />
  <path d="M310 106c-6-66 88-66 82 0-1 9-5 16-10 20-1-26-13-37-31-33-18-4-30 7-31 33-5-4-9-11-10-20z" fill="url(#st-shemagh)" />
  <g fill="none"><path d="M314 81c18-15 56-15 74 0" strokeWidth="9" /><path d="M312 92c18-15 60-15 78 0" strokeWidth="9" /><path d="M317 85c17-12 51-12 68 0" stroke="#7a7268" strokeWidth="1.6" /></g>
  <Limb d="M309 246L288 300L259 262" fill="#fff" w={35} /><circle cx="312" cy="243" r="21" fill="#fff" stroke="none" /><path d="M296 232q8 14 5 32M243 268l24-19" fill="none" stroke="#c9c1b6" />
  <path d="M238 242q0-20 18-20t20 20l-4 14q-12 10-26 2z" fill={SKIN} />{children}
</g>;

const Guest = () => <g>
  <path d="M6 314c2-64 18-92 48-101l24-7h28l24 7c32 9 46 38 48 101z" fill="#21473d" /><path d="M6 314c2-63 16-92 46-101-15 28-20 60-18 101z" fill="#17352d" stroke="none" />
  <path d="M50 216c-6-30 12-42 42-42s48 12 42 42c-9 18-22 27-42 27s-33-9-42-27z" fill="#17352d" />
  <path d="M61 108c-1 14 0 24 5 32l8-4V104z" fill="#2a1e17" /><circle cx="61" cy="130" r="9" fill={SKIN} />
  <Face x={93} hair="#2a1e17" />
  <path d="M84 150q12 14 25 0z" fill="#fff" /><path d="M81 145c7-6 24-6 31 0" fill="none" stroke="#2a1e17" strokeWidth="4.5" /><path d="M90 170q7 7 14 0" fill="none" stroke="#2a1e17" strokeWidth="6" />
  <path d="M60 106c-6-60 70-66 73-6z" fill="#ff6b2c" /><path d="M94 58c-9 12-12 28-12 44" fill="none" stroke="#c2410c" /><circle cx="94" cy="58" r="4" fill="#ff6b2c" />
  <path d="M74 102c22-13 48-14 62-6 13 3 22 9 26 16-14 5-32 3-45-1-15-4-29-6-43-2z" fill="#d9531a" /><g transform="rotate(-4 112 79)"><rect x="100" y="70" width="24" height="16" rx="4" fill="#fff" /><path d="M106 80h8" strokeWidth="3" /></g>
  <path d="M78 236v30M107 236v30" fill="none" stroke="#efe6da" strokeWidth="4.5" />
  <Limb d="M138 246L146 302L164 262" fill="#21473d" w={35} /><circle cx="135" cy="243" r="21" fill="#21473d" stroke="none" /><path d="M149 250l27 13" fill="none" stroke="#17352d" strokeWidth="4" />
  <g transform="rotate(5 172 184)"><path d="M146 206q-10 22 4 42 14 8 28-2l4-40z" fill={SKIN} /><rect x="146" y="130" width="54" height="106" rx="12" fill="#3b3733" /><path d="M192 133c5 2 8 5 8 10v82c0 6-3 9-8 10z" fill="#24211e" stroke="none" /><rect x="152" y="137" width="24" height="24" rx="7" fill="#5b554e" /><circle cx="160" cy="145" r="4.4" fill={INK} /><circle cx="169" cy="154" r="4.4" fill={INK} />
    {[194, 209, 224].map((y, i) => <Limb key={y} d={`M147 ${y}h${25 - i * 3}`} fill={SKIN} w={10.5} />)}</g>
</g>;

const Add = () => <Scene>
  <path d="M154 208c-28 16-42 44-40 106h180c22-30 26-66 12-116z" fill={SHADE} />
  {[190, 216, 242, 267].map((y, i) => <Limb key={y} d={`M284 ${y}h${[18, 22, 20, 14][i]}`} fill={SKIN} w={20} />)}
  <rect x="148" y="40" width="144" height="290" rx="25" fill={INK} /><rect x="156" y="48" width="128" height="276" rx="18" fill="#f2f1f7" stroke="none" /><path d="M264 48c12 0 20 8 20 18v258h-30z" fill="#e6e4ef" stroke="none" /><rect x="198" y="55" width="44" height="12" rx="6" fill={INK} stroke="none" />
  <g className="st-how__drop"><Pass x={158} y={80} scale={1.06} /></g>
  <rect x="160" y="242" width="120" height="60" rx="10" fill="#21473d" /><path d="M174 256h30" stroke="#fff" strokeWidth="4.5" /><rect x="160" y="268" width="120" height="60" rx="10" fill="#ff6b2c" /><path d="M174 283h42" stroke="#fff" strokeWidth="4.5" />
  <path d="M112 314c0-28 6-46 20-60 12-14 16-28 24-38 10-10 22-2 19 11-4 18-12 32-20 42-6 12-6 28-6 45z" fill={SKIN} /><path d="M160 222q7-6 10 2-2 8-7 12" fill="#edc3a3" strokeWidth="1.8" />
  <path d="M352 96v72M331 149l21 23 21-23" fill="none" stroke="#ff6b2c" strokeWidth="10" /><path d="M78 92l16 9M68 134h19M82 176l15-9" stroke="#b7ac9d" strokeWidth="5" />
</Scene>;

const Scan = ({ nfc }: { nfc: boolean }) => <Scene>
  <Guest />
  <Host>{nfc
    ? <><g transform="rotate(-8 250 196)"><rect x="212" y="164" width="92" height="60" rx="9" fill={INK} /><circle cx="289" cy="179" r="5" fill="#ff6b2c" stroke="none" /><path d="M264 179h15" stroke="#fff" strokeWidth="5" /></g><Limb d="M272 246Q280 230 268 214" fill={SKIN} w={13} /></>
    : <><rect x="222" y="120" width="70" height="118" rx="14" fill={INK} /><rect x="228" y="126" width="58" height="106" rx="9" fill="#fff" stroke="none" /><path d="M243 138h28" strokeWidth="5" stroke="#a59d92" /><image href="/store/qr-yousef.svg" x="233" y="150" width="48" height="48" />
      {[192, 207, 222].map(y => <Limb key={y} d={`M220 ${y}h5`} fill={SKIN} w={10.5} />)}<Limb d="M284 246Q296 226 282 210" fill={SKIN} w={13} /></>}
  </Host>
  {nfc ? <g className="st-how__beam" fill="none" stroke="#ff6b2c" strokeWidth="5.5"><path d="M205 176q8 12 0 24" /></g>
    : <g className="st-how__beam"><path d="M181 150L230 147v54z" fill="#ff6b2c" fillOpacity=".28" stroke="none" /><path d="M230 158v-11h11M273 147h11v11M284 190v11h-11M241 201h-11v-11" fill="none" stroke="#ff6b2c" strokeWidth="4.5" /></g>}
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
