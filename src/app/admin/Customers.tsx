import { useCallback, useEffect, useState } from 'react';
import { ROOT_DOMAIN } from '../lib/site';
import { adminCall } from './adminApi';
import { DataTable, FilterBar, PERIODS, Pager, SectionHeader, StatCards, type Column } from './DataView';
import { Badge, ErrorNote, PAGE_STATUS, PLAN_NAMES, formatDate, useLoad } from './ui';

// First section on the admin design system (DataView.tsx, 11 Dec 2026).
const STATUSES = [
  { id: 'all', label: 'الكل' }, { id: 'published', label: 'منشورة' }, { id: 'draft', label: 'لم تُنشر' },
  { id: 'overdue', label: 'اشتراك منتهٍ' }, { id: 'cart', label: 'سلة بانتظار الدفع' }, { id: 'suspended', label: 'موقوفة' }, { id: 'banned', label: 'محظور' },
];
const PLANS = [{ id: 'all', label: 'الكل' }, { id: 'trial', label: 'تجربة مجانية' }, { id: 'monthly', label: 'شهري' }, { id: 'annual', label: 'سنوي' }, { id: 'none', label: 'بدون اشتراك' }];

type Customer = {
  id: string; email: string | null; phone: string | null; account_status: string; created_at: string;
  username: string | null; name_fixed: boolean; display_name: string | null; page_status: string | null;
  has_cart: boolean; plan: string | null; subscription_status: string | null; expires_at: string | null; overdue_days: number | null;
};
type Result = { customers: Customer[]; total: number; page: number; pageSize: number; stats: Record<'all' | 'paid' | 'trial' | 'expired' | 'new7', number> };

const daysLeft = (iso: string | null) => iso ? Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000) : null;

function PlanCell({ c }: { c: Customer }) {
  if (!c.plan) return <span className="text-gray-400">—</span>;
  const left = daysLeft(c.expires_at);
  const tone = c.overdue_days !== null ? 'red' : c.plan === 'trial' ? 'amber' : 'green';
  return <div>
    <Badge tone={tone}>{PLAN_NAMES[c.plan] ?? c.plan}</Badge>
    <div className={`mt-1 text-xs ${c.overdue_days !== null ? 'font-semibold text-red-600' : 'text-gray-500'}`}>
      {c.overdue_days !== null ? `منتهي منذ ${c.overdue_days} يوم` : left !== null ? `باقي ${left} يوم` : ''}
      {c.subscription_status === 'pending_payment' && ' · بانتظار الدفع'}
    </div>
  </div>;
}

const COLUMNS: Column<Customer>[] = [
  { id: 'name', header: 'العميل', cell: c => <div className="min-w-0">
    <div className="truncate font-semibold text-gray-900">{c.display_name || '—'}</div>
    <div className="truncate text-xs text-gray-500" dir="ltr">{c.username ? `${c.username}.${ROOT_DOMAIN}` : '—'}</div>
    {c.username && !c.name_fixed && <div className="text-xs text-amber-700">اسم محجوز</div>}
  </div> },
  { id: 'contact', header: 'التواصل', cell: c => <div className="text-xs text-gray-600" dir="ltr"><div className="truncate">{c.email || '—'}</div><div>{c.phone || ''}</div></div> },
  { id: 'page', header: 'الصفحة', cell: c => c.account_status === 'banned' ? <Badge tone="red">محظور</Badge>
    : <Badge tone={c.page_status === 'published' ? 'green' : c.page_status === 'suspended' ? 'amber' : 'gray'}>{PAGE_STATUS[c.page_status ?? ''] ?? '—'}</Badge> },
  { id: 'plan', header: 'الاشتراك', cell: c => <><PlanCell c={c} />{c.has_cart && <div className="text-xs font-semibold text-amber-700">سلة بانتظار التأكيد</div>}</> },
  { id: 'joined', header: 'التسجيل', cell: c => <span className="text-xs text-gray-500">{formatDate(c.created_at)}</span> },
];

export function Customers({ onOpen }: { onOpen: (userId: string) => void }) {
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [plan, setPlan] = useState('all');
  const [period, setPeriod] = useState('all');
  const [page, setPage] = useState(1);

  useEffect(() => { const timer = window.setTimeout(() => setQuery(search.trim()), 300); return () => window.clearTimeout(timer); }, [search]);
  useEffect(() => setPage(1), [query, status, plan, period]);

  const load = useCallback(() => adminCall<Result>('customers.list', { q: query, filter: status, plan, period, page }), [query, status, plan, period, page]);
  const { data, error, loading } = useLoad(load);
  const reset = () => { setSearch(''); setStatus('all'); setPlan('all'); setPeriod('all'); };
  const pick = (next: { status?: string; plan?: string; period?: string }) => { setStatus(next.status ?? 'all'); setPlan(next.plan ?? 'all'); setPeriod(next.period ?? 'all'); };
  const s = data?.stats;

  return <section>
    <SectionHeader title="العملاء" count={data?.total} />
    <StatCards stats={[
      { label: 'كل العملاء', value: s?.all, onClick: () => pick({}), active: status === 'all' && plan === 'all' && period === 'all' },
      { label: 'مشتركين', value: s?.paid, tone: 'green' },
      { label: 'تجربة مجانية', value: s?.trial, tone: 'amber', onClick: () => pick({ plan: 'trial' }), active: plan === 'trial' && status === 'all' },
      { label: 'اشتراك منتهٍ', value: s?.expired, tone: 'red', onClick: () => pick({ status: 'overdue' }), active: status === 'overdue' },
      { label: 'جدد آخر 7 أيام', value: s?.new7, onClick: () => pick({ period: '7' }), active: period === '7' && status === 'all' && plan === 'all' },
    ]} />
    <FilterBar search={search} onSearch={setSearch} placeholder="ابحث بالاسم أو الرابط أو البريد أو الجوال" onReset={reset} filters={[
      { id: 'status', label: 'الحالة', value: status, options: STATUSES, onChange: setStatus },
      { id: 'plan', label: 'الباقة', value: plan, options: PLANS, onChange: setPlan },
      { id: 'period', label: 'التسجيل', value: period, options: PERIODS, onChange: setPeriod },
    ]} />
    <ErrorNote message={error} />
    <DataTable rows={data?.customers} columns={COLUMNS} rowKey={c => c.id} onOpen={c => onOpen(c.id)} loading={loading}
      mobileTitle={c => COLUMNS[0].cell(c)} empty="لا يوجد عملاء مطابقون." />
    {data && <Pager page={data.page} pageSize={data.pageSize} total={data.total} onPage={setPage} />}
  </section>;
}
