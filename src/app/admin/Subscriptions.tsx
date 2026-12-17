import { useCallback, useEffect, useState } from 'react';
import { ROOT_DOMAIN } from '../lib/site';
import { adminCall } from './adminApi';
import { DataTable, FilterBar, Pager, SectionHeader, StatCards, type Column } from './DataView';
import { Badge, ErrorNote, PLAN_NAMES, formatDate, useLoad } from './ui';

// «الاشتراكات» (note 93, 11 Dec 2026): follow-up and collection on the admin design system.
const PLANS = [{ id: 'all', label: 'الكل' }, { id: 'trial', label: 'تجربة مجانية' }, { id: 'monthly', label: 'شهري' }, { id: 'annual', label: 'سنوي' }];
const STATES = [{ id: 'all', label: 'الكل' }, { id: 'active', label: 'فعّال' }, { id: 'soon', label: 'ينتهي خلال 7 أيام' }, { id: 'expired', label: 'منتهي' }, { id: 'pending', label: 'بانتظار الدفع' }];

type Row = { id: string; email: string | null; phone: string | null; username: string | null; display_name: string | null; plan: string; status: string; starts_at: string | null; expires_at: string | null; days_left: number | null };
type Result = { rows: Row[]; total: number; page: number; pageSize: number;
  stats: Record<'active' | 'trial' | 'monthly' | 'annual' | 'soon' | 'expired', number>;
  revenue: { total: number; count: number; monthly: number; annual: number } };

function State({ r }: { r: Row }) {
  if (r.status === 'pending_payment') return <Badge tone="amber">بانتظار الدفع</Badge>;
  if (r.days_left === null) return <span className="text-gray-400">—</span>;
  if (r.days_left <= 0) return <div><Badge tone="red">منتهي</Badge><div className="mt-1 text-xs font-semibold text-red-600">منذ {-r.days_left} يوم</div></div>;
  return <div><Badge tone={r.days_left <= 7 ? 'amber' : 'green'}>فعّال</Badge><div className={`mt-1 text-xs ${r.days_left <= 7 ? 'font-semibold text-orange-600' : 'text-gray-500'}`}>باقي {r.days_left} يوم</div></div>;
}

const COLUMNS: Column<Row>[] = [
  { id: 'name', header: 'العميل', cell: r => <div className="min-w-0">
    <div className="truncate font-semibold text-gray-900">{r.display_name || '—'}</div>
    <div className="truncate text-xs text-gray-500" dir="ltr">{r.username ? `${r.username}.${ROOT_DOMAIN}` : r.email || '—'}</div>
  </div> },
  { id: 'plan', header: 'الباقة', cell: r => <Badge tone={r.plan === 'trial' ? 'amber' : 'green'}>{PLAN_NAMES[r.plan] ?? r.plan}</Badge> },
  { id: 'start', header: 'البداية', cell: r => <span className="text-xs text-gray-600">{formatDate(r.starts_at)}</span> },
  { id: 'end', header: 'النهاية', cell: r => <span className="text-xs text-gray-600">{formatDate(r.expires_at)}</span> },
  { id: 'state', header: 'الحالة', cell: r => <State r={r} /> },
];

const sar = (n: number | undefined) => n == null ? '—' : `${n.toLocaleString('en', { maximumFractionDigits: 2 })} ريال`;

export function Subscriptions({ onOpen }: { onOpen: (userId: string) => void }) {
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [plan, setPlan] = useState('all');
  const [state, setState] = useState('all');
  const [page, setPage] = useState(1);
  useEffect(() => { const t = window.setTimeout(() => setQuery(search.trim()), 300); return () => window.clearTimeout(t); }, [search]);
  useEffect(() => setPage(1), [query, plan, state]);

  const load = useCallback(() => adminCall<Result>('subscriptions.list', { q: query, plan, state, page }), [query, plan, state, page]);
  const { data, error, loading } = useLoad(load);
  const s = data?.stats, rev = data?.revenue;
  const pick = (next: { plan?: string; state?: string }) => { setPlan(next.plan ?? 'all'); setState(next.state ?? 'all'); };

  return <section>
    <SectionHeader title="الاشتراكات" count={data?.total} />
    <div className="mb-4 rounded-xl border border-[#e6e3dc] bg-white p-4">
      <div className="text-xs font-medium text-gray-500">التحصيل هذا الشهر</div>
      <div className="mt-1 flex flex-wrap items-baseline gap-x-6 gap-y-1">
        <span className="text-2xl font-black text-gray-900">{sar(rev?.total)}</span>
        <span className="text-sm text-gray-500">{rev?.count ?? '—'} دفعة</span>
        <span className="text-sm text-gray-600">سنوي: <b>{sar(rev?.annual)}</b></span>
        <span className="text-sm text-gray-600">شهري: <b>{sar(rev?.monthly)}</b></span>
      </div>
    </div>
    <StatCards stats={[
      { label: 'فعّالة', value: s?.active, tone: 'green', onClick: () => pick({ state: 'active' }), active: state === 'active' && plan === 'all' },
      { label: 'تجربة مجانية', value: s?.trial, tone: 'amber', onClick: () => pick({ plan: 'trial', state: 'active' }), active: plan === 'trial' },
      { label: 'شهري · سنوي', value: s ? s.monthly + s.annual : null, onClick: () => pick({}), active: plan === 'all' && state === 'all' },
      { label: 'ينتهي خلال 7 أيام', value: s?.soon, tone: 'amber', onClick: () => pick({ state: 'soon' }), active: state === 'soon' },
      { label: 'منتهي', value: s?.expired, tone: 'red', onClick: () => pick({ state: 'expired' }), active: state === 'expired' },
    ]} />
    <FilterBar search={search} onSearch={setSearch} placeholder="ابحث بالاسم أو الرابط أو البريد أو الجوال" onReset={() => { setSearch(''); pick({}); }} filters={[
      { id: 'plan', label: 'الباقة', value: plan, options: PLANS, onChange: setPlan },
      { id: 'state', label: 'الحالة', value: state, options: STATES, onChange: setState },
    ]} />
    <ErrorNote message={error} />
    <DataTable rows={data?.rows} columns={COLUMNS} rowKey={r => r.id} onOpen={r => onOpen(r.id)} loading={loading}
      mobileTitle={r => COLUMNS[0].cell(r)} empty="لا توجد اشتراكات مطابقة." />
    {data && <Pager page={data.page} pageSize={data.pageSize} total={data.total} onPage={setPage} />}
  </section>;
}
