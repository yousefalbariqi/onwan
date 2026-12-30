import { SectionHeader, TileGrid } from './DataView';
import { Subscriptions } from './Subscriptions';
import { ActivationCodes } from './ActivationCodes';
import { StoreAdmin } from './StoreAdmin';
import { GiftPages } from './GiftPages';
import { Home } from './Home';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { LogOut } from 'lucide-react';
import { BRAND_NAME } from '../lib/site';
import { StaffMember, adminCall, getStaffToken, setStaffToken } from './adminApi';
import { CustomerDetail } from './CustomerDetail';
import { Customers } from './Customers';
import { Partners } from './Partners';
import { PaymentAttention, Reports, Requests, Reviews } from './Queues';
import { CustomDomains, DesignService, NfcOrders, Reports as ManagerReports, ServiceSettings } from './Services';
import { AuditLog, DiscountCodes, Prices, StaffAdmin } from './Settings';
import { Button, ErrorNote, Field, inputClass } from './ui';
import { PasswordInput } from '../components/PasswordInput';

type Section = 'me' | 'gifts' | 'store' | 'codes' | 'home' | 'subscriptions' | 'payments' | 'customers' | 'partners' | 'reviews' | 'requests' | 'reports' | 'design' | 'nfc' | 'domains' | 'prices' | 'figures' | 'staff' | 'audit';

const SECTIONS: { id: Section; label: string; managerOnly?: boolean }[] = [
  { id: 'home', label: 'الرئيسية' },
  { id: 'customers', label: 'العملاء' },
  { id: 'gifts', label: 'الصفحات المُهداة' },
  { id: 'store', label: 'المتجر' },
  { id: 'codes', label: 'أكواد التفعيل', managerOnly: true },
  { id: 'subscriptions', label: 'الاشتراكات' },
  { id: 'partners', label: 'الشركاء' },
  { id: 'reviews', label: 'مراجعة المحتوى' },
  { id: 'requests', label: 'الطلبات' },
  { id: 'reports', label: 'البلاغات' },
  { id: 'payments', label: 'مدفوعات تحتاج متابعة', managerOnly: true },
  { id: 'design', label: 'صمّم لي' },
  { id: 'nfc', label: 'NFC' },
  { id: 'domains', label: 'الدومينات' },
  { id: 'prices', label: 'الأسعار' },
  { id: 'figures', label: 'التقارير', managerOnly: true },
  { id: 'staff', label: 'الموظفون', managerOnly: true },
  { id: 'audit', label: 'سجل العمليات', managerOnly: true },
  // The old top bar (brand, name, sign-out) is now the last tab, to free the phone's screen (owner, 11 Dec 2026).
  { id: 'me', label: 'حسابي' },
];

// Note 55: the screen offers sign-in only. The first-manager setup step was
// removed from the interface; the server action and every account are untouched.
function StaffLogin({ onLogin }: { onLogin: (staff: StaffMember) => void }) {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();

    try {
      setBusy(true);
      setError('');
      const response = await adminCall<{ token: string; staff: StaffMember }>('login', form);
      setStaffToken(response.token);
      onLogin(response.staff);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر الدخول.');
    } finally {
      setBusy(false);
    }
  };

  const set = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [key]: event.target.value });

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-100 p-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-6 shadow-lg">
        <h1 className="text-xl font-black text-gray-900">إدارة {BRAND_NAME}</h1>
        <Field label="البريد الإلكتروني">
          <input type="email" value={form.email} onChange={set('email')} className={inputClass} dir="ltr" autoComplete="username" />
        </Field>
        <Field label="كلمة المرور">
          <PasswordInput value={form.password} onChange={set('password')} className={inputClass} dir="ltr" autoComplete="current-password" />
        </Field>
        <ErrorNote message={error} />
        <Button tone="primary" type="submit" disabled={busy || !form.email || !form.password} className="w-full">
          دخول
        </Button>
      </form>
    </div>
  );
}

export default function AdminApp() {
  const [staff, setStaff] = useState<StaffMember | null>(null);
  // Note 97: the welcome greets the employee every time the admin opens, on any device.
  const [greeted, setGreeted] = useState(false);
  const [checking, setChecking] = useState(Boolean(getStaffToken()));
  const [section, setSection] = useState<Section>(() => { const asked = new URLSearchParams(window.location.search).get('section'); return asked === 'gifts' || asked === 'store' || asked === 'requests' ? asked : 'home'; });
  // Speed (owner, 11 Dec 2026): a tab, once opened, stays mounted and hidden, so
  // going back to it is instant instead of loading from the database again.
  const [opened, setOpened] = useState<Set<Section>>(() => new Set(['customers']));
  useEffect(() => { setOpened(prev => prev.has(section) ? prev : new Set(prev).add(section)); }, [section]);
  const keep = (id: Section, node: React.ReactNode) => opened.has(id) || section === id ? <div key={id} hidden={section !== id}>{node}</div> : null;
  // ?customer=<id> reopens a customer after returning from the page editor.
  const [searchParams] = useSearchParams();
  const [customerId, setCustomerId] = useState<string | null>(searchParams.get('customer'));

  useEffect(() => {
    if (!getStaffToken()) return;

    adminCall<{ staff: StaffMember }>('me')
      .then((response) => setStaff(response.staff))
      .catch(() => setStaffToken(null))
      .finally(() => setChecking(false));
  }, []);

  useEffect(() => {
    document.title = `إدارة ${BRAND_NAME}`;
  }, []);

  if (checking) {
    return <div className="min-h-screen bg-gray-100" />;
  }

  if (!staff) {
    return (
      <div dir="rtl" style={{ fontFamily: 'Tajawal, sans-serif' }}>
        <StaffLogin onLogin={setStaff} />
      </div>
    );
  }

  const isManager = staff.role === 'manager';
  const openCustomer = (userId: string) => {
    setSection('customers');
    setCustomerId(userId);
  };

  return (
    <div className="min-h-screen bg-[#f3f2ee] [background-image:radial-gradient(#e4e0db_1px,transparent_1px)] [background-size:22px_22px]" dir="rtl" style={{ fontFamily: 'Tajawal, sans-serif' }}>
      <header className="sticky top-0 z-30 border-b border-[#e6e3dc] bg-white/95 backdrop-blur">
        {/* Computer only (owner, 11 Dec 2026): the brand row stays here; the phone gets it as the «حسابي» tab. */}
        <div className="mx-auto hidden max-w-6xl items-center justify-between gap-3 px-4 pt-3 lg:flex">
          <div className="text-base font-black text-gray-900">إدارة {BRAND_NAME}</div>
          <div className="flex items-center gap-3 text-sm text-gray-500">
            <span><span className="font-semibold text-gray-800">{staff.name}</span> · {staff.title || (isManager ? 'مدير' : 'موظف')}</span>
            <button onClick={() => { setStaffToken(null); setStaff(null); }} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold text-red-600 hover:bg-red-50"><LogOut className="h-4 w-4" />خروج</button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4">
          {SECTIONS.filter((item) => !item.managerOnly || isManager).map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setSection(item.id);
                setCustomerId(null);
              }}
              className={`${item.id === 'me' ? 'lg:hidden ' : ''}whitespace-nowrap border-b-2 px-3 py-2 text-sm font-semibold ${
                section === item.id ? 'border-[#ff6b2c] text-[#ff6b2c]' : 'border-transparent text-gray-500 hover:text-gray-800'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </header>

      {staff.welcome && !greeted && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-5" onClick={() => setGreeted(true)}>
        <div role="dialog" aria-modal="true" className="w-full max-w-md rounded-3xl bg-gradient-to-bl from-[#ff6b2c] to-[#c9a14a] p-7 text-center text-white shadow-2xl" onClick={event => event.stopPropagation()}>
          <div className="text-5xl">👑</div>
          <div className="mt-4 text-2xl font-black leading-relaxed">{staff.welcome}</div>
          {staff.title && <div className="mt-2 text-sm font-semibold text-white/85">{staff.name} · {staff.title}</div>}
          <button type="button" autoFocus onClick={() => setGreeted(true)} className="mt-6 w-full rounded-2xl bg-white py-3 text-base font-black text-[#c2410c]">ادخل يا الشيخ</button>
        </div>
      </div>}
      <main className="mx-auto max-w-6xl p-4">
        {section === 'customers' && customerId && <CustomerDetail key={customerId} userId={customerId} staff={staff} onBack={() => setCustomerId(null)} />}
        {keep('customers', <div hidden={Boolean(customerId)}><Customers onOpen={setCustomerId} /></div>)}
        {keep('home', <Home staff={staff} onGo={target => { setSection(target); setCustomerId(null); }} onOpen={openCustomer} />)}
        {keep('gifts', <GiftPages onOpenCustomer={openCustomer} />)}
        {keep('codes', <ActivationCodes onOpenCustomer={openCustomer} />)}
        {keep('subscriptions', <Subscriptions onOpen={openCustomer} />)}
        {keep('partners', <Partners staff={staff} onOpenCustomer={openCustomer} />)}
        {keep('reviews', <Reviews onOpen={openCustomer} />)}
        {keep('requests', <Requests onOpen={openCustomer} />)}
        {keep('reports', <Reports onOpen={openCustomer} />)}
        {keep('payments', <PaymentAttention onOpen={openCustomer} />)}
        {keep('store', <StoreAdmin isManager={isManager} firstOrder={searchParams.get('order')} onOpenCustomer={openCustomer} />)}
        {keep('design', <DesignService onOpen={openCustomer} />)}
        {keep('nfc', <NfcOrders onOpen={openCustomer} />)}
        {keep('domains', <CustomDomains onOpen={openCustomer} />)}
        {keep('prices', <div>
            <SectionHeader title="الأسعار والإعدادات" />
            <TileGrid>
            <Prices isManager={isManager} />
            {isManager && <DiscountCodes />}
            <ServiceSettings isManager={isManager} />
            </TileGrid>
          </div>)}
        {isManager && keep('figures', <ManagerReports />)}
        {isManager && keep('staff', <StaffAdmin me={staff} />)}
        {isManager && keep('audit', <AuditLog />)}
        {section === 'me' && <section className="lg:hidden mx-auto max-w-sm rounded-2xl border border-gray-200 bg-white p-5 text-center">
          <div className="text-sm text-gray-500">إدارة {BRAND_NAME}</div>
          <div className="mt-1 text-lg font-black text-gray-900">{staff.name}</div>
          <div className="text-sm text-gray-500">{staff.title || (isManager ? 'مدير' : 'موظف')} · <bdi dir="ltr">{staff.email}</bdi></div>
          <button onClick={() => { setStaffToken(null); setStaff(null); }} className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"><LogOut className="h-4 w-4" />تسجيل الخروج</button>
        </section>}
      </main>
    </div>
  );
}
