import { useEffect } from 'react';

// «متجر موثّق»: the Saudi Business Center seal, issued for https://onwan.link/.
// It belongs to Onwan's own pages only. index.html is shared with every customer's
// page, so the tag must never move there: it would vouch for sites it was not issued to.
// Without a position the seal's script draws it in place instead of floating over the page.
export default function VerifySeal({ position, className = '' }: { position?: 'bottom-left'; className?: string }) {
  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://eauthenticate.saudibusiness.gov.sa/EAuthSealApi/seal.js';
    script.async = true;
    document.body.append(script);
    // A floating frame hangs on <body>, outside React.
    return () => { script.remove(); if (position) document.querySelectorAll('body > .sbc-seal-frame').forEach(frame => frame.remove()); };
  }, [position]);
  return <div className={`sbc-verify-seal ${className}`} data-token="OWloZWFnNXY1bFhIMFhMck5tcFViUT09" data-position={position} />;
}
