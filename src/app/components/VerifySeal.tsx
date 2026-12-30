import { useEffect } from 'react';

// «متجر موثّق»: the Saudi Business Center seal, issued for https://onwan.link/.
// It floats at the side, as issued (owner, 30 Dec 2026: floating is what feels safe).
// It belongs to Onwan's own pages only. index.html is shared with every customer's
// page, so the tag must never move there: it would vouch for sites it was not issued to.
export default function VerifySeal() {
  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://eauthenticate.saudibusiness.gov.sa/EAuthSealApi/seal.js';
    script.async = true;
    document.body.append(script);
    // The script hangs its frame on <body>, outside React.
    return () => { script.remove(); document.querySelectorAll('.sbc-seal-frame').forEach(frame => frame.remove()); };
  }, []);
  return <div className="sbc-verify-seal" data-token="OWloZWFnNXY1bFhIMFhMck5tcFViUT09" data-position="bottom-left" />;
}
