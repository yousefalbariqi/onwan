import { PARTNER_REF } from '../lib/api';
import { useEffect } from 'react';
import { useParams } from 'react-router';
import { ROOT_DOMAIN, getSubdomainUsername } from '../lib/site';
import { partnerCall } from './partnerApi';
import Landing from '../pages/Landing';

// The partner link looks exactly like the normal home page. The partner is
// remembered quietly and attached to the account on signup (or claimed now
// when already signed in); the partner's price appears at checkout.
export default function PartnerStorefront({ partnerId: givenId }: { partnerId?: string } = {}) {
  const params = useParams();
  const partnerId = givenId ?? params.partnerId;
  const onPartnerHost = Boolean(givenId) && Boolean(getSubdomainUsername());
  useEffect(() => {
    if (onPartnerHost) { window.location.replace(`https://${ROOT_DOMAIN}/via/${partnerId}`); return; }
    let active = true;
    partnerCall('storefront.view', { partnerId }).then(r => {
      if (!active) return;
      // First partner wins: a later partner link does not take a visitor already brought by another.
      if (!localStorage.getItem(PARTNER_REF)) localStorage.setItem(PARTNER_REF, r.partner.id);
      // Note 68: an account that is already signed in is not attached; only a new signup is.
      window.history.replaceState(null, '', '/');
    }).catch(() => undefined);
    return () => { active = false; };
  }, [partnerId, onPartnerHost]);
  if (onPartnerHost) return null;
  return <Landing />;
}
