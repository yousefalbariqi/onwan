import './inlinePageEditor.css';
import { usePageContext } from '../context/PageContext';
import { useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { searchCreationTemplates } from '../lib/creationTemplateSearch';
import { readCreationCategory, saveCreationCategory } from '../lib/creationStart';
import { creationTemplates, saveTemplateChoice, swatchBackground, templateGroup, TEMPLATE_GROUPS, type TemplateGroup } from '../lib/creationTemplates';
import { ArrowRight, Check, ChevronDown, Dices, Search } from 'lucide-react';

const SWATCH_FONTS: Record<string, string> = { amiri: 'Amiri, serif', kufi: "'Noto Kufi Arabic', sans-serif", readex: "'Readex Pro', sans-serif", tajawal: 'Tajawal, sans-serif', messiri: "'El Messiri', sans-serif", almarai: 'Almarai, sans-serif' };

// `limit`: a short row of themes (the current one first) without search or categories, for the «التصميم» sheet.
export function CreationInlineTemplates({ onSearchOpen, controlsTarget, limit, onApplied }: { onSearchOpen?: () => void; controlsTarget?: HTMLElement | null; limit?: number; onApplied?: (name: string) => void }) {
  const { pageData, applyDesign } = usePageContext();
  const [group, setGroup] = useState<TemplateGroup>(() => templateGroup(readCreationCategory()));
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const found = searchCreationTemplates(creationTemplates(group), query);
  const current = found.find(template => template.design.theme.id === pageData.theme.id);
  const results = limit ? [...(current ? [current] : []), ...found.filter(template => template !== current)].slice(0, limit) : found;
  const closeSearch = () => { setQuery(''); setSearchOpen(false); window.requestAnimationFrame(() => toggle.current?.focus()); };
  const groupLabel = { personal: 'تصاميم أفراد', business: 'تصاميم أنشطة تجارية', nonprofit: 'تصاميم قطاع غير ربحي' }[group];
  const suggestions = { personal: ['تصوير', 'محتوى', 'أعمال'], business: ['محاماة', 'عيادة', 'هندسة'], nonprofit: ['جمعية', 'مبادرة', 'تبرع'] }[group];
  // Editor constitution step 28: a theme changes the whole look, so the editor offers «تراجع» right away.
  const applyTemplate = (template: (typeof results)[number]) => { const changed = pageData.theme.id !== template.design.theme.id; applyDesign(template.design); if (changed) onApplied?.(template.name); saveTemplateChoice(group, template.id); if (templateGroup(readCreationCategory()) !== group) saveCreationCategory(group); };
  const shuffle = () => {
    const others = results.filter(template => template.design.theme.id !== pageData.theme.id);
    if (others.length) applyTemplate(others[Math.floor(Math.random() * others.length)]);
  };
  const controls = <div className="inline-editor__template-heading">
    {searchOpen ? <div className="inline-editor__template-search">
      <Search size={20} aria-hidden="true" />
      <input ref={input} type="search" value={query} onChange={event => setQuery(event.target.value)} aria-label="ابحث عن ثيم أو مجال" placeholder="ابحث بمجالك: محامي، مصور، مطعم…" onKeyDown={event => { if (event.key === 'Escape') { event.stopPropagation(); closeSearch(); } }} />
      <button type="button" aria-label="العودة إلى الثيمات ومسح البحث" onClick={closeSearch}><ArrowRight size={20} /></button>
    </div> : <>
      {/* One line: the title, then the category as a chip that opens the choices. */}
      <div className="inline-editor__template-titleline"><span className="inline-editor__template-title">الثيم</span><button type="button" className="inline-editor__group-chip" aria-label={`${groupLabel}، تغيير التصنيف`} aria-expanded={categoriesOpen} aria-controls="inline-template-categories" onClick={() => setCategoriesOpen(!categoriesOpen)}>{groupLabel.replace('تصاميم ', '')}<ChevronDown size={14} aria-hidden="true" style={{ transform: categoriesOpen ? 'rotate(180deg)' : undefined }} /></button></div>
      <button ref={toggle} type="button" aria-label="البحث في الثيمات" className="inline-editor__search-toggle" onClick={() => { flushSync(() => { setCategoriesOpen(false); setSearchOpen(true); onSearchOpen?.(); }); input.current?.focus({ preventScroll: true }); }}><Search size={20} /></button>
    </>}
  </div>;
  return <>
    {!limit && (controlsTarget ? createPortal(controls, controlsTarget) : controls)}
    {!searchOpen && categoriesOpen && <div id="inline-template-categories" className="inline-editor__template-chips" role="group" aria-label="تصنيف الثيمات">{TEMPLATE_GROUPS.map(item => <button key={item.id} type="button" aria-pressed={group === item.id} onClick={() => { setGroup(item.id); setCategoriesOpen(false); }}>{item.label}</button>)}</div>}
    {searchOpen && <div className="inline-editor__template-chips" role="group" aria-label="مجالات مقترحة">{suggestions.map(item => <button type="button" key={item} aria-pressed={query === item} onClick={() => setQuery(item)}>{item}</button>)}</div>}
    {searchOpen && <p className="sr-only" role="status" aria-live="polite">{results.length} تصاميم مطابقة</p>}
    {!searchOpen && !limit && <button type="button" className="inline-editor__shuffle" onClick={shuffle}><Dices size={20} aria-hidden="true" />جرّب ثيمًا عشوائيًا</button>}
    <div className="inline-editor__templates">{results.map(template => <button type="button" key={template.id} aria-label={`تطبيق ثيم ${template.name}`} aria-pressed={pageData.theme.id === template.design.theme.id} onClick={() => applyTemplate(template)} className="inline-editor__template">
    <span className="inline-editor__swatch" aria-hidden="true" style={{ background: swatchBackground(template.design), color: template.design.theme.textColor, fontFamily: SWATCH_FONTS[template.design.typography.font] ?? 'Cairo, sans-serif' }}>
      <span>أب</span><i style={{ background: template.design.buttonStyle.border ? 'transparent' : template.design.theme.buttonColor, borderRadius: template.design.buttonStyle.shape === 'pill' ? 999 : template.design.buttonStyle.shape === 'square' ? 0 : 12, border: template.design.buttonStyle.border ? '1px solid currentColor' : 'none' }} />
      {pageData.theme.id === template.design.theme.id && <b><Check size={13} /></b>}
    </span><span>{template.name}</span>
  </button>)}</div>
    {!results.length && <div className="inline-editor__template-empty"><p>ما لقينا تصميمًا مطابقًا. جرّب اسمًا أو مجالًا آخر.</p><button type="button" onClick={() => setQuery('')}>مسح البحث</button></div>}
  </>;
}
