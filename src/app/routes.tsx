import PaymentResult from './pages/PaymentResult';
import { StandardBuilder, StandardOnboarding, StandardGate } from './pages/StandardJourney';
import PartnerOrderEditor from './partner/PartnerOrderEditor';
import PartnerSale from './partner/PartnerSale';
import PartnerStorefront, { PartnerDoor } from './partner/PartnerStorefront';
import { useEffect } from 'react';
import { createBrowserRouter, Navigate, Outlet, useRouteError, useNavigate, useParams } from 'react-router';
import { PageProvider } from './context/PageContext';
import Landing from './pages/Landing';
import ThemePreview from './pages/ThemePreview';
import HeaderLab from './pages/HeaderLab';
import SceneLab from './pages/SceneLab';
import Signup from './pages/Signup';
import Login from './pages/Login';
import ResetPassword from './pages/ResetPassword';
import PublicPage from './pages/PublicPage';
import PlanSelection from './pages/PlanSelection';
import Renewal from './pages/Renewal';
import AdminApp from './admin/AdminApp';
import StaffPageEditor from './admin/StaffPageEditor';
import { GiftNew } from './admin/GiftPages';
import CodeEntry from './pages/CodeEntry';
import GiftClaim from './pages/GiftClaim';
import SiteLegal from './pages/SiteLegal';
import PartnerPortal from './partner/PartnerPortal';
import { PartnerApply, PayOrder, Welcome } from './partner/PartnerPublic';
import { getCustomHost, getSubdomainUsername, isAdminHost, isCodeHost, isLocalHost, isPartnerHost, isPartnersApplyHost, PARTNER_HOST, PARTNERS_APPLY_HOST, ROOT_DOMAIN } from './lib/site';
import { Home } from 'lucide-react';

// On name.onwan.link — or on the entity's own domain (DOMAIN-03) — the root
// path is that entity's public page; on the main domain it is the landing page.
function RootPage() {
  return getSubdomainUsername() || getCustomHost() ? <PublicPage /> : <Landing />;
}

function ErrorBoundary() {
  const error = useRouteError() as Error;

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 to-orange-50 flex items-center justify-center p-4" dir="rtl">
      <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full">
        <div className="text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-3xl">⚠️</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2" style={{ fontFamily: 'Cairo, sans-serif' }}>
            عذراً، حدث خطأ
          </h1>
          <p className="text-gray-600 mb-6" style={{ fontFamily: 'Tajawal, sans-serif' }}>
            {error?.message || 'حدث خطأ غير متوقع'}
          </p>
          <a
            href="/"
            className="inline-flex items-center gap-2 bg-gradient-to-r from-lime-500 to-emerald-500 text-white px-6 py-3 rounded-full font-bold hover:shadow-lg transition-all"
            style={{ fontFamily: 'Cairo, sans-serif' }}
          >
            <Home className="w-5 h-5" />
            العودة للرئيسية
          </a>
        </div>
      </div>
    </div>
  );
}

function NotFound() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-50 flex items-center justify-center p-4" dir="rtl">
      <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full text-center">
        <div className="text-6xl mb-4">🔍</div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2" style={{ fontFamily: 'Cairo, sans-serif' }}>
          الصفحة غير موجودة
        </h1>
        <p className="text-gray-600 mb-6" style={{ fontFamily: 'Tajawal, sans-serif' }}>
          عذراً، لم نتمكن من العثور على الصفحة التي تبحث عنها
        </p>
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-2 bg-gradient-to-r from-lime-500 to-emerald-500 text-white px-6 py-3 rounded-full font-bold hover:shadow-lg transition-all mx-auto"
          style={{ fontFamily: 'Cairo, sans-serif' }}
        >
          <Home className="w-5 h-5" />
          العودة للرئيسية
        </button>
      </div>
    </div>
  );
}

// On the public site, old partner links move to their own hosts (owner,
// 23 Dec 2026): /partners → partners.onwan.link, /partner/x → partner.onwan.link/x.
function PartnerRedirect() {
  useEffect(() => {
    const path = window.location.pathname;
    const target = path === '/partners'
      ? `https://${PARTNERS_APPLY_HOST}/`
      : `https://${PARTNER_HOST}${path.replace(/^\/partner/, '') || '/'}`;
    window.location.replace(`${target}${window.location.search}`);
  }, []);
  return null;
}

function LocalPartnerDoor() {
  const { partnerId } = useParams();
  return partnerId ? <PartnerDoor partnerId={partnerId} /> : null;
}

// On the public site, old /admin links move to the admin subdomain.
function AdminRedirect() {
  useEffect(() => {
    const rest = window.location.pathname.replace(/^\/admin/, '') || '/';
    window.location.replace(`https://admin.${ROOT_DOMAIN}${rest}${window.location.search}`);
  }, []);
  return null;
}

// partners.onwan.link: the application and nothing else.
const partnersApplyRoutes = [
  { path: '/', element: <PageProvider><Outlet /></PageProvider>, errorElement: <ErrorBoundary />, children: [
    { index: true, element: <PartnerApply /> },
    { path: '*', element: <Navigate to="/" replace /> },
  ] },
];

// partner.onwan.link: the portal (it shows its own sign-in when signed out).
const partnerRoutes = [
  { path: '/', element: <PageProvider><Outlet /></PageProvider>, errorElement: <ErrorBoundary />, children: [
    { index: true, element: <PartnerPortal /> },
    { path: 'new', element: <PartnerSale /> },
    { path: 'edit/:orderId', element: <PartnerOrderEditor /> },
    { path: '*', element: <Navigate to="/" replace /> },
  ] },
];

// code.onwan.link: a Salla shop buyer enters their code, nothing else.
const codeRoutes = [
  { path: '/', errorElement: <ErrorBoundary />, children: [
    { index: true, element: <CodeEntry /> },
    { path: '*', element: <Navigate to="/" replace /> },
  ] },
];

export const router = createBrowserRouter(isCodeHost() ? codeRoutes : isPartnersApplyHost() ? partnersApplyRoutes : isPartnerHost() ? partnerRoutes : isAdminHost() ? [
  { path: '/', element: <PageProvider><Outlet /></PageProvider>, errorElement: <ErrorBoundary />, children: [
    { index: true, element: <AdminApp /> },
    { path: 'edit/:userId', element: <StaffPageEditor /> },
    { path: 'gift/new', element: <GiftNew /> },
    { path: '*', element: <Navigate to="/" replace /> },
  ] },
] : [
  {
    path: '/',
    element: (
      <PageProvider>
        <Outlet />
      </PageProvider>
    ),
    children: [
      {
        index: true,
        element: <RootPage />,
      },
      { path: 'nonprofit', element: <Navigate to="/" replace />,
      }, { path: 'nonprofit/*', element: <Navigate to="/" replace />,
      }, { path: 'theme-preview', element: <ThemePreview />,
      }, { path: 'scene-lab', element: isLocalHost() ? <SceneLab /> : <Navigate to="/" replace />,
      }, { path: 'header-lab', element: isLocalHost() ? <HeaderLab /> : <Navigate to="/" replace />,
      }, { path: 'terms', element: <SiteLegal page="terms" />,
      }, { path: 'privacy', element: <SiteLegal page="privacy" />,
      }, { path: 'refund', element: <SiteLegal page="refund" />,
      }, { path: 'reports', element: <SiteLegal page="reports" />,
      }, { path: 'contact', element: <SiteLegal page="contact" />,
      }, {
        path: 'signup',
        element: <Signup />,
      },
      {
        path: 'login',
        element: <Login />,
      },
      {
        path: 'reset-password',
        element: <ResetPassword />,
      },
      {
        // Old entry point, kept so existing links do not 404.
        path: 'phone',
        element: <Navigate to="/login" replace />,
      },
      {
        path: 'builder',
        element: <StandardBuilder />,
      },
      {
        path: 'onboarding',
        element: <StandardOnboarding />,
      },
      {
        path: 'preview',
        element: <StandardGate><PublicPage /></StandardGate>,
      },
      {
        path: 'plan-selection',
        element: <PlanSelection />,
      },
      {
        path: 'payment/success',
        element: <PaymentResult />,
      },
      {
        path: 'renewal',
        element: <Renewal />,
      },
      {
        path: 'admin',
        element: isLocalHost() ? <AdminApp /> : <AdminRedirect />,
      },
      {
        path: 'admin/gift/new',
        element: isLocalHost() ? <GiftNew /> : <AdminRedirect />,
      },
      {
        // The same screen as code.onwan.link, for local and preview hosts.
        path: 'code',
        element: <CodeEntry />,
      },
      {
        // Gift pages (phase 46): the recipient's link.
        path: 'c/:token',
        element: <GiftClaim />,
      },
      {
        path: 'admin/edit/:userId',
        element: isLocalHost() ? <StaffPageEditor /> : <AdminRedirect />,
      },
      {
        path: 'partners',
        element: isLocalHost() ? <PartnerApply /> : <PartnerRedirect />,
      },
      {
        path: 'partner',
        element: isLocalHost() ? <PartnerPortal /> : <PartnerRedirect />,
      },
      {
        path: 'partner/new',
        element: isLocalHost() ? <PartnerSale /> : <PartnerRedirect />,
      },
      {
        path: 'partner/edit/:orderId',
        element: isLocalHost() ? <PartnerOrderEditor /> : <PartnerRedirect />,
      },
      {
        path: 'via/:partnerId',
        element: <PartnerStorefront />,
      },
      {
        // Local preview of a shop's front door (no subdomains on a dev host).
        path: 'partner-door/:partnerId',
        element: isLocalHost() ? <LocalPartnerDoor /> : <Navigate to="/" replace />,
      },
      {
        path: 'pay/:token',
        element: <PayOrder />,
      },
      {
        path: 'welcome/:token',
        element: <Welcome />,
      },
      {
        path: ':username',
        element: <PublicPage />,
      },
      {
        path: '*',
        element: <NotFound />,
      },
    ],
  },
]);
