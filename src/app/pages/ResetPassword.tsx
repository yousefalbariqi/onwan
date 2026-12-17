import { journeyPath } from '../lib/journey';
import { useEffect, useState } from 'react';
import { digitsOnly } from '../lib/digits';
import { useNavigate, useSearchParams } from 'react-router';
import { ArrowRight, KeyRound, Loader2 } from 'lucide-react';
import { TurnstileBox, useHumanOk } from '../lib/turnstile';
import { PasswordRules, Row, authTheme, inputClass } from '../components/AuthModal';
import { PasswordInput } from '../components/PasswordInput';
import { AccountBackdrop } from '../components/AccountEntry';
import { confirmPasswordReset, requestPasswordReset } from '../lib/api';
import { useAuthSuccess } from '../lib/useAuthSuccess';
import { EMAIL_HINT, PASSWORD_HINT, PHONE_HINT, isValidEmailAddress, normalizeSaudiMobile, passwordProblem } from '../../../shared/accountRules';

// ACCT-06: a one-time code to the registered email, then a new password.
function useResetFlow() {
  const [params] = useSearchParams();
  const [step, setStep] = useState<'email' | 'code'>('email');
  const humanOk = useHumanOk();
  const [email, setEmail] = useState(params.get('email') || '');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  // First sign-in of an account made in the chat (owner, 11 Dec 2026): it has
  // no password or phone yet, so both are set here, the password twice.
  const first = params.get('first') === '1';
  const [repeat, setRepeat] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const onSuccess = useAuthSuccess();
  const [resendSeconds, setResendSeconds] = useState(0);
  useEffect(() => {
    if (!resendSeconds) return;
    const timer = window.setTimeout(() => setResendSeconds(value => Math.max(0, value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [resendSeconds]);
  const changeEmail = () => { setStep('email'); setCode(''); setPassword(''); setError(''); setNotice(''); };

  const request = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!isValidEmailAddress(email)) { setError(EMAIL_HINT); return; }
    try {
      setError('');
      setLoading(true);
      const response = await requestPasswordReset(email);
      setNotice(response.message);
      setStep('code');
      setCode('');
      setResendSeconds(60);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إرسال الرمز الآن.');
    } finally {
      setLoading(false);
    }
  };

  const confirm = async (event: React.FormEvent) => {
    event.preventDefault();
    // Note 07: the new password follows the same rules as at sign-up.
    const weak = passwordProblem(password);
    if (weak) { setError(weak); return; }
    if (first && repeat !== password) { setError('كلمتا المرور غير متطابقتين.'); return; }
    if (first && !normalizeSaudiMobile(phone)) { setError(PHONE_HINT); return; }
    try {
      setError('');
      setLoading(true);
      onSuccess(await confirmPasswordReset(email, code, password, first ? normalizeSaudiMobile(phone)! : undefined));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تغيير كلمة المرور الآن.');
    } finally {
      setLoading(false);
    }
  };

  return { first, repeat, setRepeat, phone, setPhone, step, humanOk, email, setEmail, code, setCode, password, setPassword, loading, error, notice, request, confirm, changeEmail, resendSeconds };
}

export default function ResetPassword() {
  const flow = useResetFlow();
  const navigate = useNavigate();
  const { surface, accentText, primaryButton } = authTheme(true);
  const button = (label: string, disabled: boolean) => (
    <button type="submit" disabled={flow.loading || disabled} className={`mt-5 flex min-h-[52px] w-full items-center justify-center rounded-2xl ${primaryButton} text-[17px] font-bold text-white transition-transform active:scale-[0.98] disabled:bg-[#E7E7E7] disabled:text-[#737373] disabled:shadow-none`} style={{ fontFamily: 'Cairo, sans-serif' }}>
      {flow.loading ? <Loader2 className="h-5 w-5 animate-spin" /> : label}
    </button>
  );
  return (
    <AccountBackdrop>
      {/* Centred like the sign-in box (note 85); it was falling to the page bottom. */}
      <div className="fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-black/25 backdrop-blur-[2px]" role="presentation">
      <div className="flex min-h-full items-center justify-center px-4 py-6">
      <section className={`relative w-full max-w-[400px] rounded-[28px] ${surface} px-5 pb-7 pt-6 shadow-2xl`} role="dialog" aria-modal="true" aria-labelledby="reset-title" dir="rtl" style={{ fontFamily: 'Tajawal, sans-serif' }}>
        {/* Note: its own row above the title, so it never overlaps on small screens. */}
        <button type="button" onClick={() => navigate('/login')} className={`mb-3 flex h-9 w-fit items-center gap-1 rounded-full px-2 text-[15px] ${accentText}`}>
          <ArrowRight className="h-4 w-4" />رجوع
        </button>
        <div className="mb-5 text-center">
          <h1 id="reset-title" className="text-[26px] font-black leading-tight text-[#111111]" style={{ fontFamily: 'Cairo, sans-serif' }}>{flow.first ? 'أول دخول لك 👋' : 'استعادة كلمة المرور'}</h1>
          <p className="mt-1 text-[15px] text-[#737373]">{flow.first ? (flow.step === 'email' ? 'نرسل رمزًا إلى بريدك، ثم تختار كلمة مرورك' : 'أدخل الرمز، ثم اختر كلمة مرورك ورقم جوال احتياطي') : flow.step === 'email' ? 'نرسل رمزًا مؤقتًا إلى بريدك المسجل' : 'أدخل الرمز الذي وصلك ثم كلمة المرور الجديدة'}</p>
        </div>
        {flow.step === 'email' ? (
          <form onSubmit={flow.request} noValidate>
            <div className="overflow-hidden rounded-2xl bg-white">
              <Row label="البريد الإلكتروني" last>
                <input type="email" autoComplete="email" value={flow.email} onChange={(e) => flow.setEmail(e.target.value.trim())} placeholder="name@example.com" autoFocus className={inputClass} dir="ltr" />
              </Row>
            </div>
            <div className="mt-3"><TurnstileBox /></div>
            {flow.error && <p role="alert" className="mt-3 px-1 text-[13px] text-[#DC2626]">{flow.error}</p>}
            {button('إرسال الرمز', !flow.email || !flow.humanOk)}
          </form>
        ) : (
          <form onSubmit={flow.confirm} noValidate>
            {flow.notice && <p className="mb-3 rounded-xl bg-[#FFF0E8] px-3 py-2.5 text-[13px] text-[#111111]">{flow.notice}</p>}
            <div className="overflow-hidden rounded-2xl bg-white">
              <Row label="رمز الاستعادة">
                <input type="text" inputMode="numeric" autoComplete="one-time-code" value={flow.code} onChange={(e) => flow.setCode(digitsOnly(e.target.value))} maxLength={4} placeholder="4 أرقام" autoFocus className={inputClass} dir="ltr" />
              </Row>
              <Row label="كلمة المرور الجديدة" last={!flow.first}>
                <PasswordInput autoComplete="new-password" value={flow.password} onChange={(e) => flow.setPassword(e.target.value)} placeholder="••••••••" aria-describedby="password-rules" className={inputClass} dir="ltr" />
              </Row>
              {flow.first && <>
                <Row label="تأكيد كلمة المرور">
                  <PasswordInput autoComplete="new-password" value={flow.repeat} onChange={(e) => flow.setRepeat(e.target.value)} placeholder="••••••••" className={inputClass} dir="ltr" />
                </Row>
                <Row label="جوال احتياطي" last>
                  <input type="tel" inputMode="tel" autoComplete="tel" value={flow.phone} onChange={(e) => flow.setPhone(digitsOnly(e.target.value))} placeholder="05XXXXXXXX" maxLength={10} className={inputClass} dir="ltr" />
                </Row>
              </>}
            </div>
            <p className="mt-2 px-1 text-[13px] text-[#737373]">اكتب كلمة المرور الجديدة التي تريد استخدامها.</p>
            <PasswordRules password={flow.password} />
            {flow.error && <p role="alert" className="mt-3 px-1 text-[13px] text-[#DC2626]">{flow.error}</p>}
            {button('حفظ كلمة المرور والدخول', flow.code.length !== 4 || Boolean(passwordProblem(flow.password)) || (flow.first && (!flow.repeat || !flow.phone)))}
            <ResetRecovery flow={flow} />
          </form>
        )}
      </section>
      </div>
      </div>
    </AccountBackdrop>
  );
}

function ResetRecovery({ flow }: { flow: ReturnType<typeof useResetFlow> }) {
  return (
    <div className="mt-4 space-y-3 text-sm">
      <p className="text-center text-[#737373]">البريد المستخدم: <span dir="ltr">{flow.email}</span></p>
      <TurnstileBox />
      <div className="flex items-center justify-between gap-3">
        <button type="button" disabled={flow.loading} onClick={flow.changeEmail} className="font-bold underline disabled:opacity-50">تغيير البريد الإلكتروني</button>
        <button type="button" disabled={flow.loading || !flow.humanOk || flow.resendSeconds > 0} onClick={flow.request} className="font-bold underline disabled:opacity-50">{flow.resendSeconds > 0 ? `إعادة الإرسال بعد ${flow.resendSeconds} ثانية` : 'إعادة إرسال الرمز'}</button>
      </div>
    </div>
  );
}
