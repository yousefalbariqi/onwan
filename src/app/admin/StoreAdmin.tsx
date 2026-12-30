import { useCallback, useEffect, useState } from 'react';
import { STORE_HOST } from '../lib/site';
import { followUpText, type StoreProductId } from '../../../shared/store';
import { adminCall } from './adminApi';
import { DataTable, SectionHeader, StatCards, type Column } from './DataView';
import { Badge, Button, Card, ErrorNote, Field, WhatsApp, formatDate, inputClass, useAction, useLoad } from './ui';

// store.onwan.link (phase54): prices, orders, delivery.
type Order = {
  id: string; number: string; environment: 'test' | 'live'; status: 'open' | 'paid' | 'failed'; name: string; phone: string; email: string; city: string | null; district: string | null; address: string | null; note: string | null;
  items: { id: string; name: string; quantity: number }[]; total: number; shipping: number; needsShipping: boolean; shippingStatus: 'none' | 'preparing' | 'shipped' | 'delivered'; tracking: string | null;
  geideaId: string | null; paidAt: string | null; emailedAt: string | null; createdAt: string; codes: { code: string; used: boolean; revoked: boolean; userId: string | null; username: string | null }[];
};
type Product = { id: StoreProductId; name: string; price: number | null; active: boolean };
type Data = { ready: boolean; paymentReady: boolean; environment: 'test' | 'live' | null; catalog: { shippingPrice: number | null; renewalPrice: number | null; products: Product[] }; orders: Order[] };

const SHIPPING = { none: 'بدون شحن', preparing: 'بانتظار الشحن', shipped: 'مشحون', delivered: 'وصل' };
type Filter = 'paid' | 'setup' | 'ship' | 'open' | 'all';
// Paid, but the page is not made yet: the buyer may need a hand.
const inSetup = (order: Order) => order.status === 'paid' && order.codes.some(code => !code.used && !code.revoked);
const matches = (order: Order, filter: Filter) => filter === 'all' || (filter === 'setup' ? inSetup(order) : filter === 'ship' ? order.shippingStatus === 'preparing' : filter === 'paid' ? order.status === 'paid' : order.status !== 'paid');
const money = (value: number) => `${value.toLocaleString('en', { maximumFractionDigits: 2 })} ريال`;
function state(order: Order) {
  if (order.status !== 'paid') return <Badge tone={order.status === 'failed' ? 'red' : 'gray'}>{order.status === 'failed' ? 'فشل الدفع' : 'لم يُدفع'}</Badge>;
  return <span className="inline-flex flex-wrap gap-1"><Badge tone={order.shippingStatus === 'preparing' ? 'amber' : 'green'}>{order.needsShipping ? SHIPPING[order.shippingStatus] : 'مدفوع'}</Badge>{inSetup(order) && <Badge tone="amber">ما كمّل صفحته</Badge>}{order.environment === 'test' && <Badge tone="red">تجريبي</Badge>}</span>;
}

function ProductPrice({ product, onDone }: { product: Product; onDone: () => unknown }) {
  const [price, setPrice] = useState(product.price?.toString() ?? ''); const [active, setActive] = useState(product.active);
  const save = useAction(onDone);
  return <form className="grid grid-cols-[1fr_auto_auto] items-end gap-3" onSubmit={event => { event.preventDefault(); void save.run(() => adminCall('store.setProduct', { id: product.id, price, active })); }}>
    <Field label={`${product.name} (ريال)`}><input className={inputClass} type="number" inputMode="decimal" min="0.01" step="0.01" placeholder="لم يُحدد" value={price} onChange={event => setPrice(event.target.value)} /></Field>
    <label className="flex h-10 items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={active} onChange={event => setActive(event.target.checked)} />معروض للبيع</label>
    <Button tone="primary" type="submit" disabled={save.busy || !price}>{save.busy ? 'نحفظ…' : 'حفظ'}</Button>
    {save.error && <div className="col-span-3"><ErrorNote message={save.error} /></div>}
  </form>;
}
function FeePrice({ action, label, min, value, onDone }: { action: 'store.setShipping' | 'store.setRenewal'; label: string; min: string; value: number | null; onDone: () => unknown }) {
  const [price, setPrice] = useState(value?.toString() ?? ''); const save = useAction(onDone);
  return <form className="grid grid-cols-[1fr_auto] items-end gap-3" onSubmit={event => { event.preventDefault(); void save.run(() => adminCall(action, { price })); }}>
    <Field label={label}><input className={inputClass} type="number" inputMode="decimal" min={min} step="0.01" placeholder="لم يُحدد" value={price} onChange={event => setPrice(event.target.value)} /></Field>
    <Button tone="primary" type="submit" disabled={save.busy || price === ''}>{save.busy ? 'نحفظ…' : 'حفظ'}</Button>
    {save.error && <div className="col-span-2"><ErrorNote message={save.error} /></div>}
  </form>;
}

function OrderDetail({ order, onBack, onDone, onOpenCustomer }: { order: Order; onBack: () => void; onDone: () => unknown; onOpenCustomer: (userId: string) => void }) {
  const userId = order.codes.find(code => code.used && code.userId)?.userId;
  const [status, setStatus] = useState(order.shippingStatus); const [tracking, setTracking] = useState(order.tracking ?? '');
  const [sent, setSent] = useState(false);
  const ship = useAction(onDone); const mail = useAction(onDone);
  const row = (label: string, value: React.ReactNode) => value ? <div><dt className="text-xs text-gray-500">{label}</dt><dd className="font-semibold text-gray-900">{value}</dd></div> : null;
  return <div className="space-y-4">
    <button type="button" onClick={onBack} className="min-h-10 text-sm font-semibold text-gray-600 underline underline-offset-4">رجوع للطلبات</button>
    <Card title={`طلب ${order.number}`} actions={state(order)}>
      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {row('العميل', order.name)}{row('الجوال', <a dir="ltr" className="underline" href={`https://wa.me/${order.phone}`} target="_blank" rel="noopener noreferrer">+{order.phone}</a>)}{row('البريد', <bdi>{order.email}</bdi>)}
        {row('المنتجات', order.items.map(item => <span key={item.id} className="block">{item.name} × {item.quantity}</span>))}{row('الإجمالي', `${money(order.total)}${order.shipping ? `، منها شحن ${money(order.shipping)}` : ''}`)}{row('دُفع', order.paidAt && formatDate(order.paidAt, true))}
        {row('عنوان الشحن', order.needsShipping && `${order.city}، ${order.district}، ${order.address}`)}{row('ملاحظة', order.note)}{row('رقم Geidea', order.geideaId && <bdi className="break-all text-xs">{order.geideaId}</bdi>)}
      </dl>
      {order.status === 'paid' && <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-gray-100 pt-4">
        <WhatsApp phone={order.phone} text={followUpText(inSetup(order) ? 'setup' : 'delivered', order.name)}>راسله على واتساب</WhatsApp>
        {userId ? <Button onClick={() => onOpenCustomer(userId)}>ملف العميل وتعديل صفحته</Button> : <span className="text-sm text-gray-600">ينفتح ملفه هنا بعد ما ينشر صفحته.</span>}
      </div>}
    </Card>
    {order.status === 'paid' && <Card title="رموز التفعيل" actions={<Button disabled={mail.busy} onClick={() => void mail.run(() => adminCall('store.resend', { id: order.id, number: order.number })).then(setSent)}>{mail.busy ? 'نرسل…' : sent ? 'أُرسل البريد' : 'أعد إرسال البريد'}</Button>}>
      <ul className="space-y-2">{order.codes.map((code, index) => <li key={index} className="flex flex-wrap items-center gap-3"><b dir="ltr" className="font-mono text-lg tracking-wider">{code.code}</b><Badge tone={code.used ? 'green' : code.revoked ? 'red' : 'gray'}>{code.used ? 'مفعّل' : code.revoked ? 'ملغى' : 'لم يُستخدم'}</Badge>
        {code.username && <a dir="ltr" className="font-semibold underline" href={`https://${code.username}.onwan.link`} target="_blank" rel="noopener noreferrer">{code.username}.onwan.link</a>}</li>)}</ul>
      {order.needsShipping && <p className="mt-3 text-sm text-gray-600">عند التفعيل يظهر هنا رابط الصفحة. اربط البطاقة به ثم اشحنها.</p>}
      {!order.emailedAt && <p className="mt-3 text-sm font-semibold text-amber-800">بريد الطلب لم يُرسل بعد.</p>}
      <ErrorNote message={mail.error} />
    </Card>}
    {order.status === 'paid' && order.needsShipping && <Card title="الشحن"><form className="grid gap-3 sm:grid-cols-[12rem_1fr_auto] sm:items-end" onSubmit={event => { event.preventDefault(); void ship.run(() => adminCall('store.ship', { id: order.id, status, tracking })); }}>
      <Field label="الحالة"><select className={inputClass} value={status} onChange={event => setStatus(event.target.value as Order['shippingStatus'])}><option value="preparing">بانتظار الشحن</option><option value="shipped">مشحون</option><option value="delivered">وصل</option></select></Field>
      <Field label="رقم التتبع (يظهر للعميل)"><input className={inputClass} dir="ltr" value={tracking} maxLength={120} onChange={event => setTracking(event.target.value)} /></Field>
      <Button tone="primary" type="submit" disabled={ship.busy}>{ship.busy ? 'نحفظ…' : 'حفظ'}</Button>
    </form><ErrorNote message={ship.error} /></Card>}
  </div>;
}

export function StoreAdmin({ isManager, firstOrder, onOpenCustomer }: { isManager: boolean; firstOrder: string | null; onOpenCustomer: (userId: string) => void }) {
  const load = useCallback(() => adminCall<Data>('store.get'), []);
  const { data, error, loading, reload } = useLoad(load);
  const [filter, setFilter] = useState<Filter>('paid'); const [open, setOpen] = useState<string | null>(firstOrder);
  useEffect(() => { if (open) window.scrollTo(0, 0); }, [open]);
  if (data && !data.ready) return <section><SectionHeader title="المتجر" /><ErrorNote message="المتجر يحتاج تهيئة قاعدة البيانات أولًا (phase54)." /></section>;
  const orders = data?.orders; const order = orders?.find(item => item.id === open);
  if (order) return <OrderDetail key={order.id} order={order} onBack={() => setOpen(null)} onDone={reload} onOpenCustomer={onOpenCustomer} />;
  const count = (id: Filter) => orders?.filter(item => matches(item, id)).length;
  const stat = (id: Filter, label: string, tone?: 'green' | 'amber') => ({ label, tone, value: count(id), active: filter === id, onClick: () => setFilter(id) });
  const columns: Column<Order>[] = [
    { id: 'number', header: 'الطلب', cell: row => <b dir="ltr">{row.number}</b> },
    { id: 'state', header: 'الحالة', cell: state },
    { id: 'name', header: 'العميل', cell: row => <span>{row.name}<span dir="ltr" className="block text-xs text-gray-500">+{row.phone}</span></span> },
    { id: 'items', header: 'المنتجات', cell: row => row.items.map(item => `${item.name} × ${item.quantity}`).join('، ') },
    { id: 'total', header: 'الإجمالي', cell: row => money(row.total) },
    { id: 'date', header: 'التاريخ', cell: row => formatDate(row.paidAt ?? row.createdAt, true) },
  ];
  return <section>
    <SectionHeader title="المتجر" count={count('paid')} action={<a className="text-sm font-semibold underline underline-offset-4" dir="ltr" href={`https://${STORE_HOST}`} target="_blank" rel="noopener noreferrer">{STORE_HOST}</a>} />
    {data && !data.paymentReady && <ErrorNote message="بوابة جيديا غير مهيأة على الخادم، فالشراء متوقف." />}
    {data?.environment === 'test' && <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-900">جيديا على الوضع التجريبي: لا تصل مبالغ حقيقية، والطلبات تصدر رموزًا تعمل.</p>}
    {isManager && data && <div className="mb-5"><Card title="الأسعار"><div className="grid gap-5 lg:grid-cols-2">{data.catalog.products.map(product => <ProductPrice key={product.id} product={product} onDone={reload} />)}<FeePrice action="store.setShipping" label="رسوم الشحن للطلب كامل (ريال، 0 = مجاني)" min="0" value={data.catalog.shippingPrice} onDone={reload} /><FeePrice action="store.setRenewal" label="تجديد السنة لمشتري المتجر (ريال)" min="0.01" value={data.catalog.renewalPrice} onDone={reload} /></div>
      <p className="mt-4 text-sm text-gray-600">المنتج بدون سعر يظهر «السعر قريبًا» ولا يُشترى. وبطاقة NFC تحتاج رسوم الشحن أيضًا.</p></Card></div>}
    <StatCards stats={[stat('paid', 'مدفوعة', 'green'), stat('setup', 'ما كمّل صفحته', 'amber'), stat('ship', 'بانتظار الشحن', 'amber'), stat('open', 'لم تكتمل'), stat('all', 'الكل')]} />
    <ErrorNote message={error} />
    <DataTable rows={orders?.filter(item => matches(item, filter))} columns={columns} rowKey={row => row.id} loading={loading} onOpen={row => setOpen(row.id)}
      mobileTitle={row => <div className="flex items-center justify-between gap-2"><b dir="ltr">{row.number}</b>{state(row)}</div>} empty="ما فيه طلبات هنا." />
  </section>;
}
