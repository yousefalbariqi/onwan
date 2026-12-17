import type { ReactNode } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, Search, X } from 'lucide-react';

// The admin design system (owner, 11 Dec 2026), shadcn-style: every section is
// header → filter bar → summary cards → table (cards on a phone) → pages.
// Build a section from these parts instead of laying one out by hand.

export function SectionHeader({ title, count, action }: { title: string; count?: number | null; action?: ReactNode }) {
  return <div className="mb-4 flex items-center justify-between gap-3">
    <h1 className="text-xl font-black text-gray-900">{title}{count != null && <span className="mr-2 align-middle text-sm font-semibold text-gray-400">{count.toLocaleString('en')}</span>}</h1>
    {action}
  </div>;
}

export type Option = { id: string; label: string };
export type FilterDef = { id: string; label: string; value: string; options: Option[]; onChange: (value: string) => void };

export const PERIODS: Option[] = [
  { id: 'all', label: 'كل الأوقات' }, { id: 'today', label: 'اليوم' }, { id: '7', label: 'آخر 7 أيام' }, { id: '30', label: 'آخر 30 يوم' },
];

export function FilterBar({ search, onSearch, placeholder, filters, onReset }: { search: string; onSearch: (value: string) => void; placeholder: string; filters: FilterDef[]; onReset?: () => void }) {
  const active = Boolean(search) || filters.some(filter => filter.value !== filter.options[0]?.id);
  return <div className="mb-4 flex flex-wrap items-center gap-2">
    <label className="relative min-w-[220px] flex-1 sm:max-w-sm">
      <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden="true" />
      <input value={search} onChange={event => onSearch(event.target.value)} placeholder={placeholder} aria-label={placeholder}
        className="h-10 w-full rounded-lg border border-gray-200 bg-white pr-9 pl-3 text-sm outline-none focus:border-gray-400 focus:ring-2 focus:ring-gray-100" />
    </label>
    {filters.map(filter => <select key={filter.id} aria-label={filter.label} value={filter.value} onChange={event => filter.onChange(event.target.value)}
      className={`h-10 rounded-lg border bg-white px-3 text-sm font-medium outline-none focus:ring-2 focus:ring-gray-100 ${filter.value !== filter.options[0]?.id ? 'border-gray-900 text-gray-900' : 'border-gray-200 text-gray-600'}`}>
      {filter.options.map(option => <option key={option.id} value={option.id}>{option.id === filter.options[0]?.id ? `${filter.label}: ${option.label}` : option.label}</option>)}
    </select>)}
    {active && onReset && <button type="button" onClick={onReset} className="flex h-10 items-center gap-1 rounded-lg px-3 text-sm font-semibold text-gray-500 hover:bg-gray-100"><X className="h-4 w-4" aria-hidden="true" />مسح</button>}
  </div>;
}

export type Stat = { label: string; value: number | null | undefined; tone?: 'gray' | 'green' | 'amber' | 'red'; onClick?: () => void; active?: boolean };
const STAT_TONE = { gray: 'text-gray-900', green: 'text-emerald-600', amber: 'text-orange-600', red: 'text-red-600' };

export function StatCards({ stats }: { stats: Stat[] }) {
  return <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-5 md:overflow-visible md:px-0">
    {stats.map(stat => <button key={stat.label} type="button" onClick={stat.onClick} disabled={!stat.onClick}
      className={`min-w-[128px] shrink-0 rounded-xl border bg-white p-3 text-right transition md:min-w-0 ${stat.active ? 'border-gray-900 ring-1 ring-gray-900' : 'border-gray-200'} ${stat.onClick ? 'hover:border-gray-400' : 'cursor-default'}`}>
      <div className="text-xs font-medium text-gray-500">{stat.label}</div>
      <div className={`mt-1 text-2xl font-black ${STAT_TONE[stat.tone ?? 'gray']}`}>{stat.value == null ? '—' : stat.value.toLocaleString('en')}</div>
    </button>)}
  </div>;
}

export type Column<T> = { id: string; header: string; cell: (row: T) => ReactNode; className?: string };

// A table on a computer; on a phone each row becomes a card (title + the other cells).
export function DataTable<T>({ rows, columns, rowKey, onOpen, mobileTitle, loading, empty }: {
  rows: T[] | undefined; columns: Column<T>[]; rowKey: (row: T) => string; onOpen?: (row: T) => void;
  mobileTitle: (row: T) => ReactNode; loading?: boolean; empty: string;
}) {
  if (!rows) return <div className="space-y-2" aria-busy="true">{Array.from({ length: 6 }, (_, i) => <div key={i} className="h-14 animate-pulse rounded-xl bg-gray-100" />)}</div>;
  if (!rows.length) return <div className="rounded-xl border border-dashed border-gray-200 bg-white py-12 text-center text-sm text-gray-500">{empty}</div>;
  return <div className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
    <div className="hidden overflow-hidden rounded-xl border border-gray-200 bg-white md:block">
      <table className="w-full text-right text-sm">
        <thead className="bg-gray-50 text-xs text-gray-500"><tr>{columns.map(column => <th key={column.id} className={`px-4 py-2.5 font-semibold ${column.className ?? ''}`}>{column.header}</th>)}</tr></thead>
        <tbody>{rows.map(row => <tr key={rowKey(row)} onClick={onOpen ? () => onOpen(row) : undefined} className={`border-t border-gray-100 ${onOpen ? 'cursor-pointer hover:bg-gray-50' : ''}`}>
          {columns.map(column => <td key={column.id} className={`px-4 py-3 align-middle ${column.className ?? ''}`}>{column.cell(row)}</td>)}
        </tr>)}</tbody>
      </table>
    </div>
    <div className="space-y-2 md:hidden">{rows.map(row => <button key={rowKey(row)} type="button" onClick={onOpen ? () => onOpen(row) : undefined} className="w-full rounded-xl border border-gray-200 bg-white p-3 text-right">
      <div className="mb-2">{mobileTitle(row)}</div>
      <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-sm">{columns.slice(1).map(column => <div key={column.id} className="min-w-0"><dt className="text-[11px] text-gray-400">{column.header}</dt><dd className="truncate">{column.cell(row)}</dd></div>)}</dl>
    </button>)}</div>
  </div>;
}

export function Pager({ page, pageSize, total, onPage }: { page: number; pageSize: number; total: number; onPage: (page: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  const from = (page - 1) * pageSize + 1, to = Math.min(total, page * pageSize);
  const button = 'flex h-9 items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 text-sm font-semibold text-gray-700 disabled:opacity-40';
  return <div className="mt-4 flex items-center justify-between gap-3 text-sm text-gray-500">
    <span>{from}–{to} من {total.toLocaleString('en')}</span>
    <div className="flex gap-2">
      <button type="button" className={button} disabled={page <= 1} onClick={() => onPage(page - 1)}><ChevronRight className="h-4 w-4" aria-hidden="true" />السابق</button>
      <button type="button" className={button} disabled={page >= pages} onClick={() => onPage(page + 1)}>التالي<ChevronLeft className="h-4 w-4" aria-hidden="true" /></button>
    </div>
  </div>;
}

// A whole tab built on the template (note 88): big title + count + its controls
// outside, the content in one white panel — same look as «العملاء».
export function Section({ title, count, actions, children }: { title: string; count?: number | null; actions?: ReactNode; children: ReactNode }) {
  return <section>
    <SectionHeader title={title} count={count} />
    {actions && <div className="-mt-1 mb-4 flex flex-wrap items-center gap-2">{actions}</div>}
    <div className="rounded-xl border border-gray-200 bg-white p-4">{children}</div>
  </section>;
}

// Foldable tile (notes 90–91): icon, title and a one-line summary; its form opens
// full width on a click. Phone: small squares, 3 per row. Wrap them in TileGrid.
const TILE_TONE = { gray: 'bg-[#f3f2ee] text-[#1b1a17]', green: 'bg-emerald-50 text-emerald-600', orange: 'bg-[#fff3ec] text-[#ff6b2c]', red: 'bg-red-50 text-red-600' };
export function Tile({ icon: Icon, title, summary, tone = 'gray', children }: { icon: React.ComponentType<{ className?: string }>; title: string; summary?: ReactNode; tone?: keyof typeof TILE_TONE; children: ReactNode }) {
  return <details className="group min-w-0 rounded-2xl border border-[#e6e3dc] bg-white open:col-span-full">
    <summary className="flex cursor-pointer list-none flex-col items-center gap-2 p-3 text-center sm:flex-row sm:gap-3 sm:p-4 sm:text-right [&::-webkit-details-marker]:hidden">
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${TILE_TONE[tone]}`}><Icon className="h-5 w-5" /></span>
      <span className="min-w-0 sm:flex-1"><span className="block text-[13px] font-bold leading-tight text-gray-900 sm:text-base">{title}</span>{summary && <span className="hidden truncate text-xs text-gray-500 group-open:block sm:block">{summary}</span>}</span>
      <ChevronDown className="hidden h-4 w-4 shrink-0 text-gray-400 transition group-open:rotate-180 sm:block" />
    </summary>
    <div className="border-t border-[#e6e3dc] p-4 text-right">{children}</div>
  </details>;
}
export function TileGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-3 gap-2 sm:grid-cols-2 sm:gap-3 2xl:grid-cols-3">{children}</div>;
}

// A row's actions stay folded behind one small button (note 92): the facts show,
// the forms open on a click.
export function Actions({ label = 'إجراء', when = true, children }: { label?: string; when?: boolean; children: ReactNode }) {
  if (!when) return null;
  return <details className="group mt-2">
    <summary className="inline-flex cursor-pointer list-none items-center gap-1 rounded-lg border border-[#e6e3dc] bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:border-[#ff6b2c] hover:text-[#ff6b2c] group-open:border-[#ff6b2c] group-open:text-[#ff6b2c] [&::-webkit-details-marker]:hidden">
      <ChevronDown className="h-3.5 w-3.5 transition group-open:rotate-180" aria-hidden="true" />{label}
    </summary>
    <div className="mt-2">{children}</div>
  </details>;
}
