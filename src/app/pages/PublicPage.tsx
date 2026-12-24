import { createPortal } from 'react-dom';
import { PreviewContinue } from '../components/PreviewContinue';
import { journeyPath } from '../lib/journey';
import { useEffect, useState } from 'react';
import { ArrowRight, Check, Copy, Flag, MoreVertical, Share, SquarePlus, UserPlus, X } from 'lucide-react';
import { useNavigate, useParams } from 'react-router';
import { PageData, mergeWithDefaults, usePageContext } from '../context/PageContext';
import { editorPreview } from '../lib/editorPreview';
import { PageView } from '../components/PageView';
import { fetchPublicPage, reportPage } from '../lib/api';
import PartnerStorefront from '../partner/PartnerStorefront';
import { getCustomHost, getSubdomainUsername, pageUrl } from '../lib/site';
import { downloadVCard } from '../lib/vcard';
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogTrigger } from '../components/ui/dialog';

type Lang = 'ar' | 'en';

// Visitor-facing interface text (PUB-04). Page content itself comes from the
// entity's own Arabic text and its optional English version.
const TEXT = {
  ar: {
    saveContact: 'إضافة إلى جهات اتصالك',
    saveShort: 'حفظ جهة الاتصال',
    install: 'أضف الموقع كتطبيق',
    share: 'مشاركة',
    whatsapp: 'واتساب',
    copy: 'نسخ الرابط',
    copied: 'تم نسخ الرابط',
    report: 'الإبلاغ عن الصفحة',
    reportPlaceholder: 'اكتب سبب البلاغ...',
    send: 'إرسال البلاغ',
    sending: 'جاري الإرسال...',
    close: 'إغلاق',
    switchTo: 'English',
  },
  en: {
    saveContact: 'Add to your contacts',
    saveShort: 'Save contact',
    install: 'Add as an app',
    share: 'Share',
    whatsapp: 'WhatsApp',
    copy: 'Copy link',
    copied: 'Link copied',
    report: 'Report this page',
    reportPlaceholder: 'Why are you reporting this page?',
    send: 'Send report',
    sending: 'Sending...',
    close: 'Close',
    switchTo: 'العربية',
  },
};

type RemoteState =
  | { status: 'loading' }
  | { status: 'not_found' }
  | { status: 'suspended'; message: string }
  | { status: 'partner'; partnerId: string }
  | { status: 'ready'; pageData: PageData };

// SEO-01: title and description are generated from the entity's name and
// description. (Set client-side; see the SSR note in CLAUDE.md.)
function usePageMeta(page: PageData | null) {
  useEffect(() => {
    if (!page) return;

    const previousTitle = document.title;
    document.title = page.name || page.username;

    let meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');

    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'description';
      document.head.appendChild(meta);
    }

    const previousDescription = meta.content;
    meta.content = page.bio || page.name;

    return () => {
      document.title = previousTitle;
      meta.content = previousDescription;
    };
  }, [page]);
}

function ReportDialog({ username, lang, onClose }: { username: string; lang: Lang; onClose: () => void }) {
  const t = TEXT[lang];
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  const handleSend = async () => {
    try {
      setBusy(true);
      const response = await reportPage(username, message);
      setResult({ ok: true, text: response.message });
    } catch (err) {
      setResult({ ok: false, text: err instanceof Error ? err.message : 'تعذر إرسال البلاغ.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-2xl bg-white p-6 text-gray-900 shadow-2xl"
        style={{ fontFamily: 'Tajawal, sans-serif' }}
        dir={lang === 'en' ? 'ltr' : 'rtl'}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold" style={{ fontFamily: 'Cairo, sans-serif' }}>
            {t.report}
          </h2>
          <button onClick={onClose} className="rounded-full p-2 hover:bg-gray-100" aria-label={t.close}>
            <X className="h-5 w-5 text-gray-500" />
          </button>
        </div>

        {result?.ok ? (
          <p className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">{result.text}</p>
        ) : (
          <>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={4}
              maxLength={2000}
              placeholder={t.reportPlaceholder}
              className="w-full resize-none rounded-xl border border-gray-200 px-4 py-3 text-start text-sm focus:border-emerald-500 focus:outline-none"
              autoFocus
            />
            {result && <p className="mt-2 text-sm text-red-600">{result.text}</p>}
            <button
              onClick={handleSend}
              disabled={busy || message.trim().length < 5}
              className="mt-4 w-full rounded-xl bg-gray-900 py-3 text-sm font-bold text-white disabled:opacity-50"
              style={{ fontFamily: 'Cairo, sans-serif' }}
            >
              {busy ? t.sending : t.send}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

// Visitor actions (SHARE-01, SHARE-02, PUB-03). No account, no QR download,
// and no «عنوان» branding on the entity's page (DEF-06, DEF-09).
// `shareNotice`: in the editor's preview of a page not yet published, sharing
// explains that it needs publishing instead of sharing a dead link.
// `middle`: in the preview only, «العودة للتحرير» between the two top buttons.
function VisitorActions({ page, lang, onSwitchLang, shareNotice, middle }: { page: PageData; lang: Lang; onSwitchLang?: () => void; shareNotice?: string; middle?: React.ReactNode }) {
  const t = TEXT[lang];
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState('');
  const [reporting, setReporting] = useState(false);
  const [actionsOpen, setActionsOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  // On the entity's own domain, that is the address visitors share.
  const url = getCustomHost() ? window.location.origin : pageUrl(page.username);
  const textColor = page.theme.textColor;

  const handleCopy = async () => {
    if (shareNotice) { setNotice(shareNotice); return; }
    try { await navigator.clipboard.writeText(url); }
    catch { setNotice(lang === 'ar' ? 'تعذر نسخ الرابط. حاول مرة أخرى.' : 'Unable to copy the link. Please try again.'); return; }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async () => {
    if (shareNotice) {
      setNotice(shareNotice);
      window.setTimeout(() => setNotice(''), 2600);
      return;
    }
    if (navigator.share) {
      // The visitor closing the share sheet rejects the promise; not an error.
      await navigator.share({ title: page.name, url }).catch(() => undefined);
      return;
    }

    await handleCopy();
  };

  // The page cannot add a contact itself: the phone shows its own card and
  // only «إنشاء جهة اتصال جديدة» there saves it. The hint shows the moment the
  // button is pressed, stays a beat before the card covers it, and is still
  // there when the visitor comes back from the card.
  // One short line, in the words the visitor's own phone shows.
  const isIPhone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const contactHint = lang === 'ar'
    ? { title: isIPhone ? 'انزل لأسفل واضغط «إنشاء جهة اتصال»' : 'اضغط «حفظ»' }
    : { title: isIPhone ? 'Scroll down, tap “Create New Contact”' : 'Tap “Save”' };
  const [hintShown, setHintShown] = useState(false);
  const handleSave = async () => {
    setSaving(true);
    setHintShown(true);
    setNotice('');
    try {
      // A moment to read the hint before the phone's card covers the page.
      await new Promise(resolve => window.setTimeout(resolve, 1200));
      await downloadVCard(page);
    }
    catch { setNotice(lang === 'ar' ? 'تعذر فتح بطاقة الاتصال. حاول مرة أخرى.' : 'Unable to open the contact card. Please try again.'); }
    finally {
      setSaving(false);
      // The note stays a little after the card opens, for the way back.
      window.setTimeout(() => setHintShown(false), 5000);
    }
  };
  // Note 135 (owner, 22 Dec 2026): add the page to the home screen like an app.
  // Chrome/Edge (Android, computer) give a real install prompt; Safari has no
  // such API, so it gets the two steps instead.
  const [installGuide, setInstallGuide] = useState('');
  const installed = typeof window !== 'undefined' && (window.matchMedia?.('(display-mode: standalone)').matches || (navigator as any).standalone === true);
  const handleInstall = async () => {
    const prompt = (window as any).__onwanInstallPrompt;
    if (prompt) {
      (window as any).__onwanInstallPrompt = null;
      try { await prompt.prompt(); await prompt.userChoice; setActionsOpen(false); } catch { /* the visitor closed it */ }
      return;
    }
    const ua = navigator.userAgent;
    const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    const mac = /Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Edg/.test(ua);
    setInstallGuide(ios ? 'ios' : mac ? 'mac' : 'menu');
  };
  const actionClass = 'flex min-h-12 items-center gap-3 rounded-lg px-3 text-start hover:bg-gray-100 disabled:opacity-50';
  return (
    <div className="w-full">
      <div className="fixed inset-x-0 top-0 z-20 mx-auto flex max-w-[680px] items-center justify-between gap-3 px-4" style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 12px)' }} dir="rtl">
        <Dialog open={actionsOpen} onOpenChange={(open) => { setActionsOpen(open); setNotice(''); setInstallGuide(''); }}>
          <DialogTrigger asChild>
            <button type="button" aria-label={lang === 'ar' ? 'المشاركة وحفظ جهة الاتصال' : 'Share and save contact'} className="flex h-11 w-11 shrink-0 items-center justify-center bg-transparent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2" style={{ color: textColor }}>
              <Share className="h-6 w-6" />
            </button>
          </DialogTrigger>
          <DialogContent className="bg-white text-gray-900 sm:max-w-sm" dir={lang === 'en' ? 'ltr' : 'rtl'} style={{ fontFamily: 'Tajawal, sans-serif' }}>
            <DialogTitle className="px-5 text-center">{lang === 'ar' ? 'المشاركة وحفظ جهة الاتصال' : 'Share and save contact'}</DialogTitle>
            <DialogDescription className="sr-only">{lang === 'ar' ? 'شارك الصفحة أو أضفها إلى جهات اتصالك.' : 'Share the page or add it to your contacts.'}</DialogDescription>
            <div className="grid gap-1">
              <button type="button" onClick={handleCopy} className={actionClass}>{copied ? <Check className="h-5 w-5" /> : <Copy className="h-5 w-5" />}{copied ? t.copied : t.copy}</button>
              <button type="button" onClick={handleShare} className={actionClass}><Share className="h-5 w-5" />{t.share}</button>
              <button type="button" onClick={handleSave} disabled={saving} className={actionClass}><UserPlus className="h-5 w-5" />{saving ? (lang === 'ar' ? 'جارٍ تجهيز البطاقة…' : 'Preparing the card…') : t.saveContact}</button>
              {!installed && <button type="button" onClick={() => void handleInstall()} className={actionClass}><SquarePlus className="h-5 w-5" />{t.install}</button>}
              {installGuide && <InstallGuide kind={installGuide as 'ios' | 'mac' | 'menu'} lang={lang} />}
            </div>
            {notice && <p role="status" className="text-sm">{notice}</p>}
          </DialogContent>
        </Dialog>
        {middle}
        {/* Notes 129–131 (owner, 22 Dec 2026): save the contact in one tap, in the
            corner facing «مشاركة», with no background and in the page's colour. */}
        {!page.profileStyle?.hideContactButton && <button type="button" onClick={handleSave} disabled={saving} className="flex h-11 shrink-0 items-center gap-1.5 bg-transparent px-1 text-sm font-semibold disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2" style={{ color: textColor }}>
          <UserPlus className="h-5 w-5" aria-hidden="true" />{saving ? (lang === 'ar' ? 'جارٍ التجهيز…' : 'Preparing…') : t.saveShort}
        </button>}
      </div>
      {hintShown && createPortal(<ContactToast text={contactHint} rtl={lang === 'ar'} />, document.body)}
      {notice && !actionsOpen && <p role="status" className="fixed inset-x-0 top-0 z-20 mx-auto mt-20 w-fit max-w-[90vw] rounded-full bg-black/75 px-4 py-1.5 text-center text-xs font-semibold text-white">{notice}</p>}
      {copied && <p role="status" className="fixed inset-x-0 top-0 z-20 mx-auto mt-20 w-fit rounded-full bg-black/75 px-4 py-1.5 text-xs font-semibold text-white">{t.copied}</p>}

      <div className="mt-8 flex items-center justify-center gap-4">
        {onSwitchLang && (
          <button
            onClick={onSwitchLang}
            className="text-xs font-semibold opacity-70 transition-opacity hover:opacity-100"
            style={{ color: textColor }}
          >
            {t.switchTo}
          </button>
        )}
        <button
          onClick={() => setReporting(true)}
          className="inline-flex items-center gap-1 text-xs opacity-50 transition-opacity hover:opacity-100"
          style={{ color: textColor }}
        >
          <Flag className="h-3 w-3" />
          {t.report}
        </button>
      </div>

      {reporting && <ReportDialog username={page.username} lang={lang} onClose={() => setReporting(false)} />}
    </div>
  );
}

// Note 135: the steps drawn, not just written — each step shows the button to press.
function InstallGuide({ kind, lang }: { kind: 'ios' | 'mac' | 'menu'; lang: Lang }) {
  const ar = lang === 'ar';
  const steps: { icon: React.ReactNode; text: string }[] = kind === 'ios'
    ? [{ icon: <Share className="h-5 w-5" />, text: ar ? 'اضغط زر المشاركة في المتصفح' : 'Tap the browser Share button' },
       { icon: <SquarePlus className="h-5 w-5" />, text: ar ? 'اختر «إضافة إلى الشاشة الرئيسية»' : 'Choose “Add to Home Screen”' }]
    : kind === 'mac'
    ? [{ icon: <span className="text-xs font-bold">{ar ? 'ملف' : 'File'}</span>, text: ar ? 'افتح قائمة «ملف» فوق' : 'Open the File menu' },
       { icon: <SquarePlus className="h-5 w-5" />, text: ar ? 'اختر «إضافة إلى Dock»' : 'Choose “Add to Dock”' }]
    : [{ icon: <MoreVertical className="h-5 w-5" />, text: ar ? 'افتح قائمة المتصفح ⋮' : 'Open the browser menu ⋮' },
       { icon: <SquarePlus className="h-5 w-5" />, text: ar ? 'اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية»' : 'Choose “Install app” or “Add to Home screen”' }];
  return (
    <div role="status" className="mt-1 grid gap-2 rounded-xl bg-gray-50 p-3">
      {steps.map((step, index) => (
        <div key={index} className="flex items-center gap-3">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gray-900 text-xs font-bold text-white">{index + 1}</span>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#007AFF] shadow-sm ring-1 ring-black/5">{step.icon}</span>
          <span className="text-sm leading-6">{step.text}</span>
        </div>
      ))}
      <p className="text-xs leading-5 text-gray-500">{ar ? 'تظهر الصفحة على شاشتك باسمها وصورتها، وتفتح كأنها تطبيق.' : 'The page appears on your screen with its name and picture, and opens like an app.'}</p>
    </div>
  );
}

// Note 128 (owner, 22 Dec 2026): the page's WhatsApp link becomes a floating
// button instead of a row among the links.
function floatWhatsApp(page: PageData): { page: PageData; url: string } {
  const link = page.links?.find(item => !(item as any).isHidden && ((item as any).platform === 'whatsapp' || /^https:\/\/(wa\.me|api\.whatsapp\.com)\//i.test(item.url || '')));
  if (!link?.url) return { page, url: '' };
  return { page: { ...page, links: page.links.filter(item => item !== link) }, url: link.url };
}
function WhatsAppFloat({ url, lang }: { url: string; lang: Lang }) {
  return <a href={url} target="_blank" rel="noopener noreferrer" aria-label={lang === 'ar' ? 'تواصل عبر واتساب' : 'Chat on WhatsApp'}
    className="fixed z-20 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition-transform hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
    style={{ bottom: 'calc(env(safe-area-inset-bottom, 0px) + 20px)', left: 20 }}>
    <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true"><path d="M12.04 2a9.9 9.9 0 0 0-8.5 15l-1.4 5.1 5.2-1.4A9.9 9.9 0 1 0 12.04 2Zm0 18.1a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3.1.8.8-3-.2-.3a8.2 8.2 0 1 1 7 3.8Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3Z"/></svg>
  </a>;
}

// A small note at the top of the screen with a bar that fills in the time
// the card takes to open, so the wait feels short and the visitor knows the
// one button to press.
function ContactToast({ text, rtl }: { text: { title: string }; rtl: boolean }) {
  return (
    <div role="status" dir={rtl ? 'rtl' : 'ltr'} className="onwan-toast fixed inset-x-0 top-0 z-[100] mx-auto w-[min(92vw,360px)] overflow-hidden rounded-2xl bg-white text-gray-900 shadow-xl ring-1 ring-black/5" style={{ marginTop: 'calc(env(safe-area-inset-top, 0px) + 12px)', fontFamily: 'Tajawal, sans-serif' }}>
      <div className="flex items-center gap-3 p-3">
        <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#007aff] text-white">
          <UserPlus className="h-5 w-5" />
          <span className="onwan-toast-down absolute -bottom-1 -end-1 flex h-5 w-5 items-center justify-center rounded-full bg-white text-xs font-bold text-[#007aff] shadow">↓</span>
        </span>
        <p className="min-w-0 truncate text-sm font-bold">{text.title}</p>
      </div>
      <div className="h-1 bg-[#007aff]/15"><div className="onwan-toast-bar h-full bg-[#007aff]" style={{ transformOrigin: rtl ? 'right' : 'left' }} /></div>
      <style>{`@keyframes onwanToastIn{from{opacity:0;transform:translateY(-16px) scale(.96)}to{opacity:1;transform:none}}@keyframes onwanToastBar{from{transform:scaleX(0)}to{transform:scaleX(1)}}@keyframes onwanToastDown{0%,100%{transform:translateY(0)}50%{transform:translateY(3px)}}.onwan-toast{animation:onwanToastIn .3s cubic-bezier(.2,.9,.3,1.2)}.onwan-toast-bar{animation:onwanToastBar 1.2s ease-out forwards}.onwan-toast-down{animation:onwanToastDown .8s ease-in-out infinite}@media (prefers-reduced-motion:reduce){.onwan-toast,.onwan-toast-down{animation:none}}`}</style>
    </div>
  );
}

function Notice({ title, text }: { title: string; text: string }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4" dir="rtl">
      <div className="max-w-md rounded-3xl bg-white p-8 text-center shadow-xl">
        <h1 className="mb-3 text-2xl font-bold text-gray-900" style={{ fontFamily: 'Cairo, sans-serif' }}>
          {title}
        </h1>
        <p className="text-gray-600 whitespace-pre-line" style={{ fontFamily: 'Tajawal, sans-serif' }}>
          {text}
        </p>
      </div>
    </div>
  );
}

export default function PublicPage() {
  const navigate = useNavigate();
  const { username: routeUsername } = useParams();
  // name.onwan.link is the real address; /:name on the main domain is kept as
  // a fallback for local development and preview deployments.
  const username = routeUsername || getSubdomainUsername();
  // DOMAIN-03: on the entity's own domain the page is found by host. Only the
  // root path is the page; /preview there is still the editor's draft.
  const customHost = !username && window.location.pathname === '/' ? getCustomHost() : null;
  const { pageData, account } = usePageContext();
  const [remote, setRemote] = useState<RemoteState>({ status: 'loading' });
  // PAGE-16 / PUB-04: the device language when the page has that version,
  // otherwise Arabic; the visitor can switch by hand.
  const [chosenLang, setChosenLang] = useState<Lang | null>(null);

  useEffect(() => {
    if (!username && !customHost) return;

    let cancelled = false;
    setRemote({ status: 'loading' });

    fetchPublicPage(username ? { username } : { host: customHost as string })
      .then((response) => {
        if (cancelled) return;

        // Note 57: the address is a partner's own link.
        if (response.partnerStorefront) {
          setRemote({ status: 'partner', partnerId: response.partnerStorefront });
          return;
        }

        // DOMAIN-02: the old name forwards to the new one for 30 days.
        if (response.movedTo) {
          if (routeUsername) {
            navigate(`/${response.movedTo}`, { replace: true });
          } else {
            window.location.replace(pageUrl(response.movedTo));
          }
          return;
        }

        setRemote(
          response.suspended
            ? { status: 'suspended', message: response.message || '' }
            : { status: 'ready', pageData: mergeWithDefaults(response.pageData) },
        );
      })
      .catch(() => {
        if (!cancelled) setRemote({ status: 'not_found' });
      });

    return () => {
      cancelled = true;
    };
  }, [username, customHost, routeUsername, navigate]);

  usePageMeta((username || customHost) && remote.status === 'ready' ? remote.pageData : null);

  // /preview: the editor's unsaved draft, never the published page (PAGE-07).
  const previewPage: PageData = { ...editorPreview(pageData), contactPhone: account?.phone || undefined, contactEmail: account?.email || undefined };
  const previewHasEnglish = Boolean(pageData.translations?.en?.name || pageData.translations?.en?.bio);
  const previewLang: Lang = previewHasEnglish ? chosenLang ?? (navigator.language.toLowerCase().startsWith('en') ? 'en' : 'ar') : 'ar';
  if (!username && !customHost) {
    return (
      // Note 32: the preview is the published page itself — the same layout,
      // top buttons, language switch and footer — built from the draft. The
      // contact card uses the account's phone and email, as the public page
      // does; sharing gives the public link, or says it needs publishing.
      // Only «العودة للتحرير» is extra, between the two top buttons.
      <>
        <div className={account?.pageStatus === 'draft' ? 'pb-28' : undefined}>
        <PageView data={floatWhatsApp(previewPage).page} variant="public" lang={previewLang} showIncomplete>
          <VisitorActions
            page={previewPage}
            lang={previewLang}
            onSwitchLang={previewHasEnglish ? () => setChosenLang(previewLang === 'en' ? 'ar' : 'en') : undefined}
            shareNotice={account?.pageStatus === 'published' ? undefined : (previewLang === 'en' ? 'Sharing is available once the page is published.' : 'تُتاح مشاركة الصفحة بعد نشرها.')}
            middle={
              // The draft lives in the editor's state, so going back keeps every edit.
              <button
                onClick={() => navigate(journeyPath('standard', 'builder'))}
                className="flex h-11 min-w-0 shrink items-center gap-1.5 rounded-full bg-black/75 px-3.5 text-[13px] font-semibold text-white shadow-lg backdrop-blur-md sm:px-4 sm:text-sm"
                style={{ fontFamily: 'Cairo, sans-serif' }}
              >
                <ArrowRight className="h-4 w-4 shrink-0" />
                <span className="truncate">العودة للتحرير</span>
              </button>
            }
          />
          {floatWhatsApp(previewPage).url && <WhatsAppFloat url={floatWhatsApp(previewPage).url} lang={previewLang} />}
        </PageView>
        </div>
        <PreviewContinue />
      </>
    );
  }

  if (remote.status === 'loading') {
    return (
      <div className="min-h-screen bg-[#F8F8F6]" dir="rtl" role="status" aria-label="جارٍ تحميل الصفحة" aria-busy="true">
        <div aria-hidden="true" className="mx-auto min-h-screen w-full max-w-[680px] bg-white px-6 pb-10 pt-5">
          <div className="motion-safe:animate-pulse">
            <div className="flex justify-between"><div className="h-10 w-10 rounded-full bg-[#eeeeec]" /><div className="h-10 w-10 rounded-full bg-[#eeeeec]" /></div>
            <div className="mx-auto mt-8 flex max-w-sm flex-col items-center">
              <div className="h-24 w-24 rounded-full bg-[#eeeeec]" />
              <div className="mt-5 h-5 w-36 rounded-full bg-[#eeeeec]" />
              <div className="mt-4 h-3 w-56 max-w-full rounded-full bg-[#f2f2f0]" />
              <div className="mt-2 h-3 w-44 rounded-full bg-[#f2f2f0]" />
              <div className="mt-8 w-full space-y-3">
                {[0, 1, 2].map(item => <div key={item} className="flex h-14 items-center gap-3 rounded-2xl bg-[#f2f2f0] px-4"><div className="h-7 w-7 rounded-lg bg-[#e8e8e5]" /><div className="mx-auto h-3 w-28 rounded-full bg-[#e8e8e5]" /><div className="w-7" /></div>)}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (remote.status === 'partner') {
    return <PartnerStorefront partnerId={remote.partnerId} />;
  }

  if (remote.status === 'suspended') {
    return <Notice title="الصفحة متوقفة" text={remote.message} />;
  }

  if (remote.status === 'not_found') {
    return <Notice title="الصفحة غير موجودة" text="هذا الرابط غير مرتبط بصفحة منشورة حاليًا." />;
  }

  const english = remote.pageData.translations?.en;
  const hasEnglish = Boolean(english?.name || english?.bio);
  const lang: Lang = hasEnglish ? chosenLang ?? (navigator.language.toLowerCase().startsWith('en') ? 'en' : 'ar') : 'ar';
  const floated = floatWhatsApp(remote.pageData);

  return (
    <PageView data={floated.page} variant="public" lang={lang}>
      <VisitorActions
        page={remote.pageData}
        lang={lang}
        onSwitchLang={hasEnglish ? () => setChosenLang(lang === 'en' ? 'ar' : 'en') : undefined}
      />
      {floated.url && <WhatsAppFloat url={floated.url} lang={lang} />}
    </PageView>
  );
}
