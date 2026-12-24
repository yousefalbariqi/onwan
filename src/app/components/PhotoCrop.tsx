import { useRef, useState } from 'react';

// Crop in the same light sheet look as the rest of the content sheet (23 Dec 2026: black felt broken): a square frame,
// drag to move, pinch (or wheel) to zoom, «إلغاء» and «اختيار» at the bottom.
export function PhotoCrop({ src, outputWidth = 720, onDone, onCancel }: { src: string; outputWidth?: number; onDone: (dataUrl: string) => void; onCancel: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ dist: number; zoom: number; x: number; y: number; ox: number; oy: number } | null>(null);
  const frame = () => box.current?.clientWidth ?? 300;

  const sizeAt = (z: number) => { const f = frame(); if (!natural) return { w: f, h: f, s: 1 }; const s = Math.max(f / natural.w, f / natural.h) * z; return { w: natural.w * s, h: natural.h * s, s }; };
  const clamp = (o: { x: number; y: number }, z: number) => { const { w, h } = sizeAt(z); const f = frame(); const mx = Math.max(0, (w - f) / 2), my = Math.max(0, (h - f) / 2); return { x: Math.min(mx, Math.max(-mx, o.x)), y: Math.min(my, Math.max(-my, o.y)) }; };

  const start = () => {
    const pts = [...pointers.current.values()];
    const c = pts.length === 2 ? { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 } : pts[0];
    gesture.current = { dist: pts.length === 2 ? Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) : 0, zoom, x: c.x, y: c.y, ox: offset.x, oy: offset.y };
  };
  const move = () => {
    const g = gesture.current; if (!g) return;
    const pts = [...pointers.current.values()];
    const c = pts.length === 2 ? { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 } : pts[0];
    const z = pts.length === 2 && g.dist ? Math.min(4, Math.max(1, g.zoom * Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) / g.dist)) : zoom;
    setZoom(z);
    setOffset(clamp({ x: g.ox + c.x - g.x, y: g.oy + c.y - g.y }, z));
  };

  const choose = () => {
    if (!natural || !img.current) return;
    const f = frame(); const { w, h, s } = sizeAt(zoom);
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = outputWidth;
    canvas.getContext('2d')?.drawImage(img.current, ((w - f) / 2 - offset.x) / s, ((h - f) / 2 - offset.y) / s, f / s, f / s, 0, 0, outputWidth, outputWidth);
    onDone(canvas.toDataURL('image/jpeg', .9));
  };

  const { w, h } = sizeAt(zoom); const f = frame();
  return <div className="photo-crop" role="dialog" aria-modal="true" aria-label="قص الصورة">
    <div className="photo-crop__bar">
      <button type="button" onClick={onCancel}>إلغاء</button>
      <b>قص الصورة</b>
      <button type="button" className="is-main" disabled={!natural} onClick={choose}>اختيار</button>
    </div>
    <div ref={box} className="photo-crop__frame"
      onPointerDown={event => { event.currentTarget.setPointerCapture(event.pointerId); pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY }); start(); }}
      onPointerMove={event => { if (!pointers.current.has(event.pointerId)) return; pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY }); move(); }}
      onPointerUp={event => { pointers.current.delete(event.pointerId); if (pointers.current.size) start(); else gesture.current = null; }}
      onPointerCancel={event => { pointers.current.delete(event.pointerId); gesture.current = null; }}
      onWheel={event => { const z = Math.min(4, Math.max(1, zoom - event.deltaY / 400)); setZoom(z); setOffset(o => clamp(o, z)); }}>
      <img ref={img} src={src} alt="" draggable={false} onLoad={event => setNatural({ w: event.currentTarget.naturalWidth, h: event.currentTarget.naturalHeight })}
        style={{ width: w, height: h, left: (f - w) / 2 + offset.x, top: (f - h) / 2 + offset.y }} />
    </div>
    <p className="photo-crop__hint">اسحب لتحريك الصورة، وقرّب بأصبعين للتكبير.<br />اللي داخل المربع هو اللي يظهر.</p>
  </div>;
}
