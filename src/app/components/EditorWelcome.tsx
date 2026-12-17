import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download, PartyPopper, Share2, WalletCards } from 'lucide-react';
import { usePageContext } from '../context/PageContext';
import { requestWalletPassLink } from '../lib/api';
import { prepareWalletLogo } from '../lib/walletArtwork';
import { pageUrl } from '../lib/site';

// Shown once when a new customer lands in the editor after the chat (owner,
// 11 Dec 2026): the page is live, the editor is theirs, and the right keepsake
// for their phone — Apple Wallet on an iPhone, the QR code elsewhere.
const isIPhone = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1);

export function EditorWelcome({ onClose }: { onClose: () => void }) {
  const { pageData } = usePageContext();
  const username = pageData.username || '';
  const url = username ? pageUrl(username) : '';
  const apple = isIPhone();
  const [qr, setQr] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  useEffect(() => {
    if (apple || !url) return;
    QRCode.toDataURL(url, { width: 900, margin: 3, errorCorrectionLevel: 'H' }).then(setQr).catch(() => setProblem('تعذر تجهيز الباركود.'));
  }, [apple, url]);
  const addToWallet = async () => {
    setBusy(true); setProblem('');
    try {
      const logo = pageData.profileImage;
      const passUrl = logo ? await prepareWalletLogo(logo).then(art => requestWalletPassLink(undefined, art), () => requestWalletPassLink()) : await requestWalletPassLink();
      window.location.assign(passUrl);
    } catch (error) { setProblem(error instanceof Error ? error.message : 'تعذر تجهيز بطاقة Apple Wallet.'); }
    finally { setBusy(false); }
  };
  const button = 'flex min-h-12 w-full items-center justify-center gap-2 rounded-full text-[15px] font-bold';
  return <div dir="rtl" role="dialog" aria-modal="true" aria-labelledby="editor-welcome-title" className="fixed inset-0 z-[80] flex items-center justify-center bg-black/45 p-5" style={{ fontFamily: 'Cairo, sans-serif' }}>
    <div className="w-full max-w-sm rounded-[28px] bg-white p-6 text-center shadow-2xl">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#FFF0E8] text-[#ff6b2c]"><PartyPopper size={28} aria-hidden="true" /></span>
      <h2 id="editor-welcome-title" className="mt-3 text-xl font-extrabold text-[#111]">صفحتك منشورة 🎉</h2>
      {url && <p className="mt-1 text-sm text-[#737373]" dir="ltr">{url.replace(/^https?:\/\//, '')}</p>}
      <p className="mt-3 text-[15px] leading-7 text-[#333]">المحرر الحين بين يديك، عدّل صفحتك بأي وقت وتنحفظ لك.</p>
      <div className="mt-5 space-y-2.5">
        {apple
          ? <button type="button" disabled={busy || !username} onClick={() => void addToWallet()} className={`${button} bg-[#111] text-white disabled:opacity-50`}><WalletCards size={19} aria-hidden="true" />{busy ? 'جارٍ تجهيز البطاقة…' : 'أضف صفحتك لـ Apple Wallet'}</button>
          : <>{qr && <img src={qr} alt="باركود صفحتك" className="mx-auto h-40 w-40 rounded-xl border border-[#eee]" />}
            <a href={qr || undefined} download={`onwan-${username}-qr.png`} aria-disabled={!qr} className={`${button} bg-[#111] text-white ${qr ? '' : 'pointer-events-none opacity-50'}`}><Download size={18} aria-hidden="true" />حمّل الباركود</a></>}
        <button type="button" onClick={onClose} className={`${button} bg-[#F2F1ED] text-[#111]`}>ابدأ التعديل</button>
      </div>
      {problem && <p role="alert" className="mt-3 text-sm text-red-700">{problem}</p>}
      <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-[#737373]"><Share2 size={14} aria-hidden="true" />تلقاها دائمًا في «مشاركة»</p>
    </div>
  </div>;
}
