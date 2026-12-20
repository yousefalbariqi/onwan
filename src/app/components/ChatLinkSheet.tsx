import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { LINK_ICONS } from '../lib/linkIcons';
import { guessLink } from '../lib/linkGuess';
import type { Link } from '../context/PageContext';

// Owner (17 Dec 2026): an external link is added in one sheet — link, button
// name, icon and a preview of the button — instead of three chat turns.
// The name and icon follow the link until the owner changes them by hand.

const isUrl = (value: string) => /^https?:\/\/([\w-]+\.)+[a-z]{2,}(:\d+)?(\/\S*)?$/i.test(value);

function guess(url: string) {
  let host = '';
  try { host = new URL(url).hostname.replace(/^www\./, ''); } catch { return { title: '', icon: 'globe' }; }
  const hit = guessLink(url);
  if (hit) return hit;
  const word = host.split('.')[0] ?? '';
  return { title: word ? word[0].toUpperCase() + word.slice(1) : '', icon: 'globe' };
}

// Only a missing https is fixed silently; anything else is offered back.
function normalise(raw: string, mend: (value: string) => string | null) {
  const value = raw.trim();
  if (!value) return { url: '', offer: '' };
  if (isUrl(value)) return { url: value, offer: '' };
  const mended = mend(value);
  if (mended && mended === `https://${value}`) return { url: mended, offer: '' };
  return { url: '', offer: mended ?? '' };
}

export function ChatLinkSheet({ mendUrl, onAdd, onClose }: {
  mendUrl: (value: string) => string | null;
  onAdd: (link: Omit<Link, 'id'>) => void;
  onClose: () => void;
}) {
  const [raw, setRaw] = useState('');
  const [title, setTitle] = useState('');
  const [titleTouched, setTitleTouched] = useState(false);
  const [icon, setIcon] = useState('globe');
  const [iconTouched, setIconTouched] = useState(false);
  const [tried, setTried] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const { url, offer } = normalise(raw, mendUrl);

  useEffect(() => { field.current?.focus(); }, []);
  useEffect(() => {
    if (!url) return;
    const next = guess(url);
    if (!titleTouched) setTitle(next.title);
    if (!iconTouched) setIcon(next.icon);
  }, [url, titleTouched, iconTouched]);

  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => { strip.current?.querySelector<HTMLElement>('.is-on')?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); }, [icon]);
  const Shown = (LINK_ICONS.find(item => item.id === icon) ?? LINK_ICONS[0]).Icon;
  const ready = Boolean(url && title.trim());
  const add = () => {
    setTried(true);
    if (!ready) return;
    onAdd({ url, title: title.trim().slice(0, 80), platform: 'website', linkType: 'url', customIcon: `icon:${icon}` });
  };

  return <div className="chat-link-sheet" role="dialog" aria-modal="true" aria-label="إضافة رابط" dir="rtl">
    <button type="button" className="chat-link-sheet__shade" aria-label="إغلاق" onClick={onClose} />
    <form className="chat-link-sheet__panel" onSubmit={event => { event.preventDefault(); add(); }}>
      <span className="chat-link-sheet__grip" aria-hidden="true" />
      <header>
        <h3>إضافة رابط</h3>
        <button type="button" aria-label="إغلاق" onClick={onClose}><X size={20} /></button>
      </header>

      <label className="chat-link-sheet__label" htmlFor="chat-link-url">الرابط</label>
      <input id="chat-link-url" ref={field} className="chat-link-sheet__input" dir="ltr" inputMode="url" autoCapitalize="off" autoCorrect="off" autoComplete="off"
        placeholder="https://example.com" value={raw} onChange={event => setRaw(event.target.value)} />
      {offer && <button type="button" className="chat-link-sheet__offer" onClick={() => setRaw(offer)}>تقصد <bdi dir="ltr">{offer}</bdi>؟ اضغط للتصحيح</button>}
      {!offer && tried && !url && <p className="chat-link-sheet__error">الرابط غير صحيح، تأكد منه.</p>}

      <label className="chat-link-sheet__label" htmlFor="chat-link-title">اسم الزر</label>
      <input id="chat-link-title" className="chat-link-sheet__input" placeholder="مثال: متجري" maxLength={80} value={title}
        onChange={event => { setTitle(event.target.value); setTitleTouched(true); }} />
      {tried && url && !title.trim() && <p className="chat-link-sheet__error">اكتب اسم الزر.</p>}

      <span className="chat-link-sheet__label">الأيقونة</span>
      <div ref={strip} className="chat-link-sheet__icons" role="radiogroup" aria-label="أيقونة الزر">
        {LINK_ICONS.map(({ id, label, Icon }) => <button key={id} type="button" role="radio" aria-checked={icon === id} aria-label={label} title={label}
          className={icon === id ? 'is-on' : ''} onClick={() => { setIcon(id); setIconTouched(true); }}><Icon size={20} /></button>)}
      </div>

      <span className="chat-link-sheet__label">معاينة الزر</span>
      <div className="chat-link-sheet__preview"><Shown size={18} /><span>{title.trim() || 'اسم الزر'}</span></div>

      <button type="submit" className="chat-link-sheet__go" disabled={!raw.trim()}>إضافة الرابط</button>
    </form>
  </div>;
}
