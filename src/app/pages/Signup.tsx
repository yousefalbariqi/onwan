import CreationAccount from './CreationAccount';
import { creationSession } from '../lib/creationCloud';
import CreationEmailSave from './CreationEmailSave';
import CreationProfile from './CreationProfile';
import CreationTemplates from './CreationTemplates';
import CreationFullView from './CreationFullView';
import CreationChat from './CreationChat';
import CreationTrialEditor from './CreationTrialEditor';
import { useSearchParams, Navigate } from 'react-router';
import CreationStart from './CreationStart';
import { AccountEntry } from '../components/AccountEntry';
export default function Signup() {
  const [params] = useSearchParams();
  // Once the email is verified there is no way back to the start: the draft is
  // the customer's, so every earlier step (and the back button) opens the editor.
  const step = params.get('step');
  if (creationSession() && (['start', 'profile', 'templates', 'view', 'save'].includes(step))) return <Navigate to="/signup?step=edit" replace />;
  // 11 Dec 2026 (owner): the chat is the official way in. The old steps stay
  // reachable with ?step=start while the owner decides what to keep.
  if (step === 'chat' || !step) return <CreationChat />;
  if (params.get('step') === 'profile') return <CreationProfile />;
  if (params.get('step') === 'templates') return <CreationTemplates />;
  if (params.get('step') === 'view') return <CreationFullView />;
  if (params.get('step') === 'complete') return <CreationAccount />;
  if (params.get('step') === 'save') return <CreationEmailSave />;
  if (params.get('step') === 'edit') return creationSession() ? <CreationTrialEditor /> : <Navigate to="/signup?step=save" replace />;
  if (params.get('step') === 'start') return <CreationStart />;
  if (params.get('step') !== 'account') return <CreationChat />;
  return <AccountEntry mode="signup" username={params.get('username') || undefined} />;
}
