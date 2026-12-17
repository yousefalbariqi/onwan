import { useCallback, useState } from 'react';
import { Copy, Gift, Check } from 'lucide-react';
import { ROOT_DOMAIN, isAdminHost, isLocalHost } from '../lib/site';
import CreationChat from '../pages/CreationChat';
import { moveInlineMedia } from '../lib/mediaUpload';
import type { PageData } from '../context/PageContext';
import { adminCall, getStaffToken } from './adminApi';
import { DataTable, SectionHeader, StatCards, type Column } from './DataView';
import { Badge, Button, ErrorNote, formatDate, inputClass, useAction, useLoad } from './ui';

// Gift pages (owner, 12 Dec 2026): pages an employee prepares for people the
// marketing targets. The list shows what happened to each link, so the owner
// can see later how many were opened and how many became customers.
type GiftRow = {
  id: string; label: string; pageName: string | null; staffName: string | null; createdAt: string;
  firstOpenedAt: string | null; lastOpenedAt: string | null; openCount: number; claimedAt: string | null;
  revokedAt: string | null; userId: string | null; username: string | null; path: string | null;
};

export const giftNewPath = () => (isAdminHost() ? '/gift/new' : '/admin/gift/new');
// The link the recipient opens: the main site in production, this host locally.
const giftUrl = (path: string) => `${isLocalHost() ? window.location.origin : `https://${ROOT_DOMAIN}`}${path}`;
const listPath = () => (isAdminHost() ? '/?section=gifts' : '/admin?section=gifts');

function status(row: GiftRow) {
  if (row.claimedAt) return <Badge tone="green">استُلمت</Badge>;
  if (row.revokedAt) return <Badge tone="red">ملغاة</Badge>;
  if (row.firstOpenedAt) return <Badge tone="amber">فُتحت</Badge>;
  return <Badge>لم تُفتح</Badge>;
}

function CopyLink({ url }: { url: string }) {
  const [done, setDone] = useState(false);
  return <button type="button" onClick={event => { event.stopPropagation(); void navigator.clipboard.writeText(url).then(() => { setDone(true); window.setTimeout(() => setDone(false), 1500); }); }}
    className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-50">
    {done ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Copy className="h-3.5 w-3.5" />}{done ? 'نُسخ' : 'نسخ الرابط'}
  </button>;
}

export function GiftPages({ onOpenCustomer }: { onOpenCustomer: (userId: string) => void }) {
  const load = useCallback(() => adminCall<{ gifts: GiftRow[] }>('gifts.list'), []);
  const { data, error, loading, reload } = useLoad(load);
  const revoke = useAction(reload);
  const rows = data?.gifts;
  const count = (test: (row: GiftRow) => boolean) => rows?.filter(test).length;

  const columns: Column<GiftRow>[] = [
    { id: 'for', header: 'لمن', cell: row => <div className="min-w-0">
      <div className="truncate font-semibold text-gray-900">{row.label}</div>
      <div className="truncate text-xs text-gray-500">{row.pageName || '—'}</div>
    </div> },
    { id: 'status', header: 'الحالة', cell: status },
    { id: 'opens', header: 'مرات الفتح', cell: row => <span className="text-sm">{row.openCount}{row.lastOpenedAt && <span className="block text-xs text-gray-500">آخر فتح {formatDate(row.lastOpenedAt, true)}</span>}</span> },
    { id: 'result', header: 'النتيجة', cell: row => row.claimedAt
      ? <span className="text-xs" dir="ltr">{row.username ? `${row.username}.${ROOT_DOMAIN}` : '—'}</span>
      : row.path ? <div className="flex flex-wrap gap-1"><CopyLink url={giftUrl(row.path)} />
        <button type="button" disabled={revoke.busy} onClick={event => { event.stopPropagation(); if (window.confirm('إلغاء هذا الرابط؟ ما يقدر أحد يستلم الصفحة بعدها.')) void revoke.run(() => adminCall('gifts.revoke', { id: row.id })); }}
          className="rounded-lg px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50">إلغاء</button></div>
      : <span className="text-gray-400">—</span> },
    { id: 'by', header: 'جهّزها', cell: row => <span className="text-xs text-gray-600">{row.staffName || '—'}<span className="block text-gray-400">{formatDate(row.createdAt)}</span></span> },
  ];

  return <section>
    <SectionHeader title="الصفحات المُهداة" count={rows?.length} action={<a href={giftNewPath()}><Button tone="primary" className="inline-flex items-center gap-1.5"><Gift className="h-4 w-4" />جهّز صفحة لعميل</Button></a>} />
    <StatCards stats={[
      { label: 'كل الروابط', value: rows?.length },
      { label: 'فُتحت', value: count(row => Boolean(row.firstOpenedAt)), tone: 'amber' },
      { label: 'استُلمت', value: count(row => Boolean(row.claimedAt)), tone: 'green' },
      { label: 'لم تُفتح', value: count(row => !row.firstOpenedAt && !row.revokedAt) },
    ]} />
    <ErrorNote message={error || revoke.error} />
    <DataTable rows={rows} columns={columns} rowKey={row => row.id} loading={loading}
      onOpen={row => { if (row.userId) onOpenCustomer(row.userId); }}
      mobileTitle={row => <div className="flex items-center justify-between gap-2"><b className="truncate">{row.label}</b>{status(row)}</div>}
      empty="ما فيه صفحات مُهداة للحين. اضغط «جهّز صفحة لعميل»." />
  </section>;
}

// Attachments picked in the chat are blob: URLs; upload needs data URLs.
async function inlineBlobs(page: PageData): Promise<PageData> {
  const found = new Set<string>(JSON.stringify(page).match(/blob:[^"\\]+/g) ?? []);
  let text = JSON.stringify(page);
  for (const url of found) {
    const blob = await (await fetch(url)).blob();
    const data = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = reject; reader.readAsDataURL(blob); });
    text = text.split(url).join(data);
  }
  return JSON.parse(text);
}

// The employee's builder: the customer chat in gift mode, then a short form
// for the internal note and the link to copy.
export function GiftNew() {
  const [page, setPage] = useState<PageData | null>(null);
  const [label, setLabel] = useState('');
  const [url, setUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const create = useAction();

  if (!getStaffToken()) { window.location.replace(isAdminHost() ? '/' : '/admin'); return null; }

  const submit = () => void create.run(async () => {
    const ready = await moveInlineMedia(await inlineBlobs(page!), getStaffToken());
    const result = await adminCall<{ path: string }>('gifts.create', { label: label.trim(), pageData: ready });
    setUrl(giftUrl(result.path));
  });

  return <>
    <CreationChat onGift={setPage} />
    {page && <div className="fixed inset-0 z-[80] flex items-start justify-center bg-black/40 p-3 pt-[max(16px,env(safe-area-inset-top))] sm:items-center" dir="rtl" style={{ fontFamily: 'Tajawal, sans-serif' }}>
      <div className="w-full max-w-md rounded-3xl bg-white p-5 shadow-2xl">
        {!url ? <>
          <div className="text-3xl">🎁</div>
          <h2 className="mt-2 text-lg font-black text-gray-900">الصفحة جاهزة</h2>
          <p className="mt-1 text-sm text-gray-500">اكتب لمن هذي الصفحة، عشان تعرفها في القائمة. ما تظهر لصاحبها.</p>
          <input autoFocus value={label} onChange={event => setLabel(event.target.value)} maxLength={120} placeholder="مثال: صاحب مقهى في حي الملقا" className={`${inputClass} mt-3`} />
          <ErrorNote message={create.error} />
          <div className="mt-4 flex gap-2">
            <Button tone="primary" className="flex-1" disabled={create.busy || label.trim().length < 2} onClick={submit}>{create.busy ? 'نجهّز الرابط…' : 'أنشئ الرابط'}</Button>
            <Button disabled={create.busy} onClick={() => setPage(null)}>رجوع للتصميم</Button>
          </div>
        </> : <>
          <div className="text-3xl">✅</div>
          <h2 className="mt-2 text-lg font-black text-gray-900">الرابط جاهز، أرسله له</h2>
          <div className="mt-3 break-all rounded-xl bg-gray-50 p-3 text-sm text-gray-800" dir="ltr">{url}</div>
          <div className="mt-4 flex gap-2">
            <Button tone="primary" className="flex-1 inline-flex items-center justify-center gap-1.5" onClick={() => void navigator.clipboard.writeText(url).then(() => setCopied(true))}>
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copied ? 'نُسخ ✓' : 'نسخ الرابط'}
            </Button>
            <a href={listPath()}><Button>القائمة</Button></a>
          </div>
        </>}
      </div>
    </div>}
  </>;
}
