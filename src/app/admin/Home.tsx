import { useCallback } from 'react';
import { AlertTriangle, CreditCard, Flag, Inbox, RefreshCw, Sparkles, UserPlus, Wallet } from 'lucide-react';
import { ROOT_DOMAIN } from '../lib/site';
import { StaffMember, adminCall } from './adminApi';
import { SectionHeader } from './DataView';
import { Badge, ErrorNote, PLAN_NAMES, formatDate, useLoad } from './ui';

// «الرئيسية» (note 94, 11 Dec 2026): what happened today and what needs you.
type Today = {
  signups: number; trials: number; paid: number; revenue: number;
  reviews: number; reports: number; requests: number; payments: number;
  ending: { id: string; email: string | null; phone: string | null; username: string | null; display_name: string | null; plan: string; expires_at: string; days_left: number }[];
};
export type HomeTarget = 'reviews' | 'reports' | 'requests' | 'payments' | 'subscriptions' | 'customers';

function Figure({ icon: Icon, label, value, tone }: { icon: typeof UserPlus; label: string; value: string | number | undefined; tone: string }) {
  return <div className="rounded-2xl border border-[#e6e3dc] bg-white p-4">
    <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${tone}`}><Icon className="h-4 w-4" /></span>
    <div className="mt-3 text-2xl font-black text-gray-900">{value ?? '—'}</div>
    <div className="text-xs font-medium text-gray-500">{label}</div>
  </div>;
}

export function Home({ staff, onGo, onOpen }: { staff: StaffMember; onGo: (target: HomeTarget) => void; onOpen: (userId: string) => void }) {
  const load = useCallback(() => adminCall<Today>('dashboard.today'), []);
  const { data, error, loading, reload } = useLoad(load);
  const todo = data ? [
    { id: 'payments' as const, label: 'مدفوعات تحتاج متابعة', n: data.payments, icon: AlertTriangle, urgent: true },
    { id: 'reviews' as const, label: 'محتوى بانتظار المراجعة', n: data.reviews, icon: Sparkles },
    { id: 'reports' as const, label: 'بلاغات لم تُعالج', n: data.reports, icon: Flag },
    { id: 'requests' as const, label: 'طلبات عملاء مفتوحة', n: data.requests, icon: Inbox },
  ] : [];

  return <section className="space-y-5">
    <SectionHeader title="الرئيسية" action={<button type="button" onClick={reload} className="flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-semibold text-gray-500 hover:bg-white"><RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />تحديث</button>} />
    {staff.welcome && <div className="rounded-2xl bg-gradient-to-l from-[#ff6b2c] to-[#c9a14a] p-5 text-white shadow-sm">
      <div className="text-xl font-black leading-relaxed">{staff.welcome}</div>
      {staff.title && <div className="mt-1 text-sm font-semibold text-white/85">{staff.name} · {staff.title}</div>}
    </div>}
    <ErrorNote message={error} />

    <div>
      <h2 className="mb-2 text-sm font-bold text-gray-500">اليوم</h2>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-3">
        <Figure icon={UserPlus} label="تسجيلات جديدة" value={data?.signups} tone="bg-[#f3f2ee] text-[#1b1a17]" />
        <Figure icon={Sparkles} label="تجارب جديدة" value={data?.trials} tone="bg-[#fff3ec] text-[#ff6b2c]" />
        <Figure icon={CreditCard} label="اشتراكات مدفوعة" value={data?.paid} tone="bg-emerald-50 text-emerald-600" />
        <Figure icon={Wallet} label="مدفوعات اليوم" value={data ? `${data.revenue.toLocaleString('en')} ريال` : undefined} tone="bg-emerald-50 text-emerald-600" />
      </div>
    </div>

    <div>
      <h2 className="mb-2 text-sm font-bold text-gray-500">تحتاجك</h2>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-3">
        {todo.map(item => <button key={item.id} type="button" onClick={() => onGo(item.id)}
          className={`flex items-center gap-3 rounded-2xl border bg-white p-4 text-right transition hover:border-[#ff6b2c] ${item.n && item.urgent ? 'border-red-300' : 'border-[#e6e3dc]'}`}>
          <item.icon className={`h-5 w-5 shrink-0 ${item.n ? (item.urgent ? 'text-red-600' : 'text-[#ff6b2c]') : 'text-gray-300'}`} />
          <span className="min-w-0 flex-1 text-xs font-semibold leading-snug text-gray-600">{item.label}</span>
          <span className={`text-xl font-black ${item.n ? (item.urgent ? 'text-red-600' : 'text-gray-900') : 'text-gray-300'}`}>{item.n}</span>
        </button>)}
        {!data && Array.from({ length: 4 }, (_, i) => <div key={i} className="h-16 animate-pulse rounded-2xl bg-white/70" />)}
      </div>
    </div>

    <div>
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-sm font-bold text-gray-500">اشتراكات تنتهي خلال 7 أيام {data && <span className="text-gray-400">({data.ending.length})</span>}</h2>
        <button type="button" onClick={() => onGo('subscriptions')} className="text-xs font-semibold text-[#ff6b2c] hover:underline">كل الاشتراكات</button>
      </div>
      <div className="overflow-hidden rounded-2xl border border-[#e6e3dc] bg-white">
        {data && !data.ending.length && <p className="py-8 text-center text-sm text-gray-500">لا يوجد اشتراك ينتهي هذا الأسبوع.</p>}
        {data?.ending.map(row => <button key={row.id} type="button" onClick={() => onOpen(row.id)} className="flex w-full items-center gap-3 border-b border-[#f3f2ee] px-4 py-3 text-right last:border-0 hover:bg-[#faf9f6]">
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold text-gray-900">{row.display_name || row.username || '—'}</div>
            <div className="truncate text-xs text-gray-500" dir="ltr">{row.username ? `${row.username}.${ROOT_DOMAIN}` : row.email}{row.phone ? ` · ${row.phone}` : ''}</div>
          </div>
          <Badge tone={row.plan === 'trial' ? 'amber' : 'green'}>{PLAN_NAMES[row.plan] ?? row.plan}</Badge>
          <div className="w-20 shrink-0 text-left"><div className="text-sm font-black text-orange-600">{row.days_left} يوم</div><div className="text-[11px] text-gray-400">{formatDate(row.expires_at)}</div></div>
        </button>)}
      </div>
    </div>
  </section>;
}
