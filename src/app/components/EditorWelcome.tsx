import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Download, X } from 'lucide-react';
import { usePageContext } from '../context/PageContext';
import { requestGoogleWalletLink, requestWalletPassLink } from '../lib/api';
import { prepareWalletLogo } from '../lib/walletArtwork';
import { pageUrl } from '../lib/site';

// The first thing a new customer sees in the editor (owner, 11 and 30 Dec 2026): what they
// bought is the card, so the card comes before any editing. «Design first» and ✕ both say
// where to find it later: «المشاركة» in the settings.
const isApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1);
const isAndroid = () => /Android/.test(navigator.userAgent);

export function EditorWelcome({ onClose }: { onClose: () => void }) {
  const { pageData } = usePageContext();
  const username = pageData.username || '';
  const url = username ? pageUrl(username) : '';
  const wallet = isApple() ? 'apple' : isAndroid() ? 'google' : null;
  const [qr, setQr] = useState('');
  const [busy, setBusy] = useState(false);
  const [opened, setOpened] = useState(false);
  const [later, setLater] = useState(false);
  const [problem, setProblem] = useState('');
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { box.current?.focus(); }, [later]);
  useEffect(() => {
    if (!url) return;
    QRCode.toDataURL(url, { width: 900, margin: 3, errorCorrectionLevel: 'H' }).then(setQr).catch(() => setProblem('تعذر تجهيز الباركود.'));
  }, [url]);
  const add = async () => {
    setBusy(true); setProblem('');
    try {
      const logo = pageData.profileImage; const hex = /^#[0-9a-f]{6}$/i;
      const link = wallet === 'google'
        ? await requestGoogleWalletLink(pageData.extractedColors?.find(color => hex.test(color)) || (hex.test(pageData.theme.buttonColor) ? pageData.theme.buttonColor : '#111111'))
        : logo ? await prepareWalletLogo(logo).then(art => requestWalletPassLink(undefined, art), () => requestWalletPassLink()) : await requestWalletPassLink();
      setOpened(true);
      window.location.assign(link);
    } catch (error) { setProblem(error instanceof Error ? error.message : 'تعذر تجهيز البطاقة. حاول مرة ثانية.'); }
    finally { setBusy(false); }
  };
  // Closing once shows where the card is kept; closing that opens the editor.
  const leave = () => { if (opened || later) onClose(); else setLater(true); };
  const button = 'flex min-h-12 w-full items-center justify-center gap-2 rounded-full text-[15px] font-bold';
  return <div dir="rtl" role="dialog" aria-modal="true" aria-labelledby="editor-welcome-title" className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-black/45 p-5" style={{ fontFamily: 'Cairo, sans-serif' }}
    onKeyDown={event => { if (event.key === 'Escape') leave(); }}>
    <div ref={box} tabIndex={-1} className="relative w-full max-w-sm rounded-[28px] bg-white p-6 text-center shadow-2xl outline-none">
      <button type="button" onClick={leave} aria-label="إغلاق" className="absolute left-3 top-3 flex h-11 w-11 items-center justify-center rounded-full text-[#5c5c5c] hover:bg-[#F2F1ED]"><X size={22} aria-hidden="true" /></button>
      {later ? <>
        <h2 id="editor-welcome-title" className="mt-8 text-xl font-extrabold text-[#111]">بطاقتك محفوظة لك</h2>
        <p className="mt-2 text-[15px] leading-7 text-[#333]">متى ما خلصت التصميم، تلقاها {wallet ? 'في الإعدادات تحت «المشاركة»' : 'في «المشاركة»'}.</p>
        <button type="button" onClick={onClose} className={`${button} mt-5 bg-[#111] text-white`}>تمام، ابدأ التصميم</button>
      </> : <>
        <h2 id="editor-welcome-title" className="mx-9 mt-2 text-xl font-extrabold text-[#111]">بطاقتك جاهزة</h2>
        <p className="mt-1 text-[15px] leading-7 text-[#333]">{wallet ? 'ضفها لمحفظة جوالك، وشاركها بمسحة.' : 'حمّل باركودها هنا. ولإضافتها لمحفظة جوالك، ادخل حسابك من الجوال.'}</p>
        <div className="mx-auto mt-4 w-full max-w-[260px] rounded-[20px] bg-[#111] p-4 text-white">
          <div className="flex items-center gap-3 text-right">
            {pageData.profileImage && <img src={pageData.profileImage} alt="" className="h-11 w-11 shrink-0 rounded-xl object-cover" />}
            <div className="min-w-0"><b className="block truncate text-[16px]">{pageData.name || 'صفحتك'}</b><span dir="ltr" className="block truncate text-right text-[12px] text-white/75">{url.replace(/^https?:\/\//, '')}</span></div>
          </div>
          <div className="mx-auto mt-4 h-36 w-36 overflow-hidden rounded-xl bg-white">{qr && <img src={qr} alt="باركود صفحتك" className="h-full w-full" />}</div>
        </div>
        <div className="mt-5 space-y-2.5">
          {wallet
            ? <button type="button" disabled={busy || !username} onClick={() => void add()} className={`${button} bg-[#111] text-white disabled:opacity-50`}>{busy ? 'نجهّز بطاقتك…' : opened ? 'افتح البطاقة مرة ثانية' : 'ضف البطاقة الآن'}</button>
            : <a href={qr || undefined} download={`onwan-${username}-qr.png`} aria-disabled={!qr} onClick={() => setOpened(true)} className={`${button} bg-[#111] text-white ${qr ? '' : 'pointer-events-none opacity-50'}`}><Download size={18} aria-hidden="true" />حمّل الباركود</a>}
          <button type="button" onClick={leave} className={`${button} bg-[#F2F1ED] text-[#111]`}>{opened ? 'ابدأ التصميم' : 'عدّل التصميم أول'}</button>
        </div>
        {problem && <p role="alert" className="mt-3 text-sm text-red-700">{problem}</p>}
      </>}
    </div>
  </div>;
}
