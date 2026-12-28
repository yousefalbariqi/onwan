import { useEffect, type RefObject } from 'react';

const PHONE = { width: 390, height: 844 };
const FRAME = 20; // the drawn phone edge, both sides
const MIN_SCALE = .8; // below this the page's text is hard to read, so the phone gets shorter instead

// The page on the wide editor's canvas: a phone as large as the canvas allows.
export function phoneFit(width: number, height: number) {
  const scale = Math.max(.4, Math.min(1, (width - 32 - FRAME) / PHONE.width, Math.max(MIN_SCALE, (height - 40 - FRAME) / PHONE.height)));
  return { scale, height: Math.max(240, Math.min(PHONE.height, (height - 40 - FRAME) / scale)) };
}

// Bring an item of the page into the drawn phone's view, scrolling only inside the phone.
export function showOnPage(page: HTMLElement | null, item: HTMLElement | null | undefined, smooth = true) {
  if (!page || !item) return;
  const view = page.getBoundingClientRect(), shown = item.getBoundingClientRect();
  if (shown.top >= view.top + 20 && shown.bottom <= view.bottom - 20) return;
  const scale = view.height / page.offsetHeight || 1;
  const still = !smooth || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  page.scrollBy({ top: (shown.top - view.top - (view.height - shown.height) / 2) / scale, behavior: still ? 'auto' : 'smooth' });
}

export function useWideStage(active: boolean, root: RefObject<HTMLElement | null>, stage: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const element = root.current;
    const canvas = stage.current;
    if (!active || !element || !canvas) return;
    const viewport = window.visualViewport;
    const touch = window.matchMedia('(any-pointer: coarse)').matches;
    // Only a real on-screen keyboard shortens the workspace. A pinch zoom doesn't count.
    let keyboard = false;
    const fitKeyboard = () => {
      const visible = viewport ? viewport.height * viewport.scale : window.innerHeight;
      const open = touch && visible < window.innerHeight * .8;
      element.style.setProperty('--wide-height', open ? `${visible}px` : '100dvh');
      element.style.setProperty('--wide-top', open ? `${viewport?.offsetTop ?? 0}px` : '0px');
      // The shorter panel keeps the field being typed in above the keyboard.
      if (open && !keyboard) requestAnimationFrame(() => { if (element.contains(document.activeElement)) document.activeElement?.scrollIntoView({ block: 'center' }); });
      keyboard = open;
    };
    const observer = new ResizeObserver(([entry]) => {
      const fit = phoneFit(entry.contentRect.width, entry.contentRect.height);
      element.style.setProperty('--wide-scale', String(fit.scale));
      element.style.setProperty('--wide-phone', `${fit.height}px`);
      const page = canvas.querySelector<HTMLElement>('.inline-editor__page');
      requestAnimationFrame(() => showOnPage(page, page?.querySelector<HTMLElement>('[data-item-id].is-selected'), false));
    });
    fitKeyboard(); observer.observe(canvas);
    viewport?.addEventListener('resize', fitKeyboard); viewport?.addEventListener('scroll', fitKeyboard);
    return () => {
      observer.disconnect();
      viewport?.removeEventListener('resize', fitKeyboard); viewport?.removeEventListener('scroll', fitKeyboard);
      for (const name of ['--wide-height', '--wide-top', '--wide-scale', '--wide-phone']) element.style.removeProperty(name);
    };
  }, [active, root, stage]);
}
