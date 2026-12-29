// The shop's own small model of a page and its editing: what a buyer can change, shown by
// changing it. Nothing here is saved, and it does not load the real editor.
import { useState } from 'react';
import { BookUser, Check, Globe, Images, MessageCircle, Tag } from 'lucide-react';

const LOOKS = [
  { id: 'sand', name: 'رملي', page: '#f1ebe2', ink: '#111111', button: '#ffffff', main: '#111111', mainInk: '#ffffff' },
  { id: 'night', name: 'أسود', page: '#1b1b1b', ink: '#ffffff', button: '#333333', main: '#ff6b2c', mainInk: '#111111' },
  { id: 'clay', name: 'برتقالي', page: '#ff6b2c', ink: '#111111', button: '#ffffff', main: '#111111', mainInk: '#ffffff' },
  { id: 'palm', name: 'أخضر', page: '#1f4a3d', ink: '#ffffff', button: '#33604f', main: '#f1ebe2', mainInk: '#111111' },
];
const LINKS = [
  { id: 'whatsapp', name: 'واتساب', label: 'تواصل عبر واتساب', Icon: MessageCircle },
  { id: 'work', name: 'أعمالي', label: 'أعمالي ومشاريعي', Icon: Images },
  { id: 'prices', name: 'الأسعار', label: 'قائمة الأسعار', Icon: Tag },
  { id: 'site', name: 'الموقع', label: 'موقعي الإلكتروني', Icon: Globe },
  { id: 'contact', name: 'حفظ الرقم', label: 'احفظ جهة الاتصال', Icon: BookUser },
];

const SAMPLE = 'خالد';

export function PageDemo() {
  const [name, setName] = useState(SAMPLE);
  const [look, setLook] = useState(LOOKS[0]);
  const [on, setOn] = useState<string[]>(['whatsapp', 'work', 'prices', 'contact']);
  const shown = LINKS.filter(link => on.includes(link.id));
  return <div className="st-demoer">
    <div className="st-controls is-look">
      <label htmlFor="st-demo-name">اكتب اسمك</label>
      <input id="st-demo-name" value={name} maxLength={18} autoComplete="off" onChange={event => setName(event.target.value)} />
      <fieldset><legend>اختر اللون</legend><div className="st-looks">{LOOKS.map(item => <button key={item.id} type="button" aria-pressed={item.id === look.id} aria-label={item.name} style={{ background: item.page, color: item.ink }} onClick={() => setLook(item)}>{item.id === look.id && <Check size={20} />}</button>)}</div></fieldset>
    </div>
    <div className="st-phone" role="img" aria-label={`مثال لصفحة ${name || 'اسمك'} وفيها ${shown.map(link => link.label).join('، ') || 'الاسم فقط'}`} style={{ background: look.page, color: look.ink }}>
      {/* The photo belongs to the sample name; a visitor's own name gets its first letter. */}
      {name.trim() === SAMPLE ? <img src="/store/person.jpg" alt="" width="320" height="320" loading="lazy" decoding="async" /> : <i style={{ background: look.main, color: look.mainInk }}>{[...name.trim()][0] ?? '؟'}</i>}
      <b>{name.trim() || 'اسمك'}</b><span>تصوير تجاري</span>
      <ul>{shown.map(({ id, label, Icon }, index) => <li key={id} style={index ? { background: look.button } : { background: look.main, color: look.mainInk }}><Icon size={17} />{label}</li>)}</ul>
    </div>
    <figure className="st-same"><img src="/store/at-card.webp" alt="" width="640" height="800" loading="lazy" decoding="async" /><figcaption><b>رمزك المطبوع يبقى نفسه</b>تعدّل صفحتك، وما تعيد طباعة شيء.</figcaption></figure>
    <div className="st-controls is-links">
      <fieldset><legend>وش تبي يظهر؟</legend><div className="st-picks">{LINKS.map(link => { const active = on.includes(link.id); return <button key={link.id} type="button" aria-pressed={active} onClick={() => setOn(old => active ? old.filter(id => id !== link.id) : [...old, link.id])}>{active && <Check size={16} />}{link.name}</button>; })}</div></fieldset>
      <small>تجربة توضيحية. تعديل صفحتك الفعلية فيه خيارات أكثر.</small>
    </div>
  </div>;
}
