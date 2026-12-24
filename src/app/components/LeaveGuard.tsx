import { useEffect, useRef, useState } from 'react';
import { useBlocker } from 'react-router';

// Note 130 (owner, 22 Dec 2026): an edge swipe or the back button must not leave
// the editor by accident. With unsaved edits, ask one short Apple-style question
// with two choices; tapping outside stays in the editor. Without edits, leave freely.
export function LeaveGuard({ active, onSave }: { active: boolean; onSave: () => Promise<void> }) {
  const blocker = useBlocker(({ currentLocation, nextLocation }) => active && currentLocation.pathname !== nextLocation.pathname);
  const dialog = useRef<HTMLDialogElement>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const open = blocker.state === 'blocked';

  useEffect(() => {
    const element = dialog.current;
    if (open && element && !element.open) { setError(''); element.showModal(); }
    if (!open && element?.open) element.close();
  }, [open]);

  // Android/Chrome: stop the horizontal overscroll from turning into «back» inside the editor.
  useEffect(() => {
    const root = document.documentElement;
    const previous = root.style.overscrollBehaviorX;
    root.style.overscrollBehaviorX = 'none';
    return () => { root.style.overscrollBehaviorX = previous; };
  }, []);

  const stay = () => { if (blocker.state === 'blocked') blocker.reset(); };
  const saveAndLeave = async () => {
    if (saving || blocker.state !== 'blocked') return;
    setSaving(true); setError('');
    try { await onSave(); blocker.proceed(); }
    catch (problem) { setError(problem instanceof Error ? problem.message : 'تعذر الحفظ. حاول مجددًا.'); }
    finally { setSaving(false); }
  };

  return <dialog ref={dialog} className="leave-guard" aria-labelledby="leave-guard-title" dir="rtl"
    onCancel={event => { event.preventDefault(); stay(); }}
    onClick={event => { if (event.target === event.currentTarget) stay(); }}>
    <h2 id="leave-guard-title">عندك تعديلات ما حفظتها</h2>
    <p>تبي تحفظها قبل ما تطلع؟</p>
    {error && <p role="alert" className="leave-guard__error">{error}</p>}
    <div className="leave-guard__actions">
      <button type="button" className="leave-guard__exit" disabled={saving} onClick={() => { if (blocker.state === 'blocked') blocker.proceed(); }}>خروج</button>
      <button type="button" className="leave-guard__save" disabled={saving} onClick={() => void saveAndLeave()}>{saving ? 'جارٍ الحفظ…' : 'حفظ وخروج'}</button>
    </div>
  </dialog>;
}
