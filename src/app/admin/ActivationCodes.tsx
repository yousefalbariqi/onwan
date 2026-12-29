import { useCallback, useState } from 'react';
import { Copy, Download, Plus } from 'lucide-react';
import { CODE_HOST, ROOT_DOMAIN } from '../lib/site';
import { adminCall } from './adminApi';
import { DataTable, SectionHeader, StatCards, type Column } from './DataView';
import { Badge, Button, ErrorNote, Field, formatDate, inputClass, useAction, useLoad } from './ui';

// Codes sold in the Salla shop (28 Dec 2026). Each one gives a year, once.
type CodeRow = { id: string; code: string; batch: string; createdAt: string; enteredAt: string | null; usedAt: string | null; revokedAt: string | null; userId: string | null; username: string | null; email: string | null };

type State = 'new' | 'entered' | 'used' | 'revoked';
const stateOf = (row: CodeRow): State => row.usedAt ? 'used' : row.revokedAt ? 'revoked' : row.enteredAt ? 'entered' : 'new';
const STATE: Record<State, { label: string; tone?: 'green' | 'red' | 'amber' }> = {
  new: { label: 'جديد' }, entered: { label: 'أُدخل ولم يكتمل', tone: 'amber' }, used: { label: 'مفعّل', tone: 'green' }, revoked: { label: 'ملغى', tone: 'red' },
};
const status = (row: CodeRow) => { const state = STATE[stateOf(row)]; return <Badge tone={state.tone}>{state.label}</Badge>; };

function download(rows: CodeRow[]) {
  const url = URL.createObjectURL(new Blob([`code\r\n${rows.map(row => row.code).join('\r\n')}\r\n`], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url; link.download = 'onwan-codes.csv'; link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ActivationCodes({ onOpenCustomer }: { onOpenCustomer: (userId: string) => void }) {
  const load = useCallback(() => adminCall<{ codes: CodeRow[] }>('activationCodes.list'), []);
  const { data, error, loading, reload } = useLoad(load);
  const [filter, setFilter] = useState<State | 'all'>('all');
  const [form, setForm] = useState<{ batch: string; count: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const create = useAction(() => { setForm(null); reload(); });
  const revoke = useAction(reload);
  const all = data?.codes;
  const rows = all?.filter(row => filter === 'all' || stateOf(row) === filter);
  const fresh = all?.filter(row => stateOf(row) === 'new') ?? [];
  const stat = (id: State | 'all', label: string, tone?: 'green' | 'amber') => ({ label, tone, value: all?.filter(row => id === 'all' || stateOf(row) === id).length, active: filter === id, onClick: () => setFilter(id) });

  const columns: Column<CodeRow>[] = [
    { id: 'code', header: 'الرمز', cell: row => <b dir="ltr" className="font-mono text-base tracking-wider text-gray-900">{row.code}</b> },
    { id: 'status', header: 'الحالة', cell: status },
    { id: 'entered', header: 'أُدخل', cell: row => row.enteredAt ? <span>{formatDate(row.enteredAt, true)}{row.email && <span dir="ltr" className="block break-all text-xs text-gray-500">{row.email}</span>}</span> : '—' },
    { id: 'used', header: 'تفعّل', cell: row => row.usedAt ? <span>{formatDate(row.usedAt, true)}{row.username && <span dir="ltr" className="block text-xs text-gray-500">{row.username}.{ROOT_DOMAIN}</span>}</span> : '—' },
    { id: 'batch', header: 'الدفعة', cell: row => <span className="text-xs text-gray-600">{row.batch}<span className="block text-gray-500">{formatDate(row.createdAt)}</span></span> },
    { id: 'actions', header: '', cell: row => row.usedAt || row.revokedAt ? null : <button type="button" disabled={revoke.busy}
      onClick={event => { event.stopPropagation(); if (window.confirm(`إلغاء الرمز ${row.code}؟ ما يقدر أحد يستخدمه بعدها.`)) void revoke.run(() => adminCall('activationCodes.revoke', { id: row.id })); }}
      className="rounded-lg px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50">إلغاء</button> },
  ];

  return <section>
    <SectionHeader title="أكواد التفعيل" count={all?.length} action={<Button tone="primary" className="inline-flex items-center gap-1.5" onClick={() => setForm({ batch: 'سلة', count: '100' })}><Plus className="h-4 w-4" />أنشئ أكواد</Button>} />
    <p className="mb-4 text-sm text-gray-600">يدخل العميل رمزه في <b dir="ltr">{CODE_HOST}</b> ويحصل على اشتراك سنة. كل رمز يعمل مرة وحدة.</p>
    {form && <form className="mb-4 grid gap-3 rounded-xl border border-gray-200 bg-white p-4 sm:grid-cols-[1fr_8rem_auto_auto] sm:items-end" onSubmit={event => { event.preventDefault(); void create.run(() => adminCall('activationCodes.create', { batch: form.batch, count: Number(form.count) })); }}>
      <Field label="اسم الدفعة"><input className={inputClass} value={form.batch} maxLength={80} onChange={event => setForm({ ...form, batch: event.target.value })} /></Field>
      <Field label="العدد"><input className={inputClass} type="number" min={1} max={500} value={form.count} onChange={event => setForm({ ...form, count: event.target.value })} /></Field>
      <Button tone="primary" type="submit" disabled={create.busy || form.batch.trim().length < 2}>{create.busy ? 'ننشئ…' : 'إنشاء'}</Button>
      <Button type="button" disabled={create.busy} onClick={() => setForm(null)}>إغلاق</Button>
    </form>}
    <StatCards stats={[stat('all', 'الكل'), stat('new', 'جديد'), stat('entered', 'أُدخل ولم يكتمل', 'amber'), stat('used', 'مفعّل', 'green'), stat('revoked', 'ملغى')]} />
    <ErrorNote message={error || create.error || revoke.error} />
    {fresh.length > 0 && <div className="mb-3 flex flex-wrap gap-2">
      <Button className="inline-flex items-center gap-1.5" onClick={() => download(fresh)}><Download className="h-4 w-4" />تنزيل الجديدة ({fresh.length})</Button>
      <Button className="inline-flex items-center gap-1.5" onClick={() => void navigator.clipboard.writeText(fresh.map(row => row.code).join('\n')).then(() => { setCopied(true); window.setTimeout(() => setCopied(false), 1500); })}><Copy className="h-4 w-4" />{copied ? 'نُسخت' : 'نسخ الجديدة'}</Button>
    </div>}
    <DataTable rows={rows} columns={columns} rowKey={row => row.id} loading={loading}
      onOpen={row => { if (row.userId) onOpenCustomer(row.userId); }}
      mobileTitle={row => <div className="flex items-center justify-between gap-2"><b dir="ltr" className="font-mono tracking-wider">{row.code}</b>{status(row)}</div>}
      empty="ما فيه أكواد هنا. اضغط «أنشئ أكواد»." />
  </section>;
}
