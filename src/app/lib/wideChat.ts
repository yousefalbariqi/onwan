import { useEffect, useState } from 'react';

// The signup chat's two-column layout: laptops, desktops and tablets either way up.
// A phone on its side is wide but short, so it keeps the phone layout.
export const WIDE_CHAT = '(min-width: 1024px), (min-width: 768px) and (min-height: 500px)';

export function useMedia(query: string) {
  const [on, setOn] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches);
  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setOn(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, [query]);
  return on;
}

// What the wide card shows of the conversation: the current question as a title,
// a short status above it («تم الحفظ ✓») and the explanation under it.
export function chatHead(messages: { from: 'bot' | 'me'; text: string }[]) {
  let end = messages.length;
  while (end && messages[end - 1].from === 'me') end--;
  let start = end;
  while (start && messages[start - 1].from === 'bot') start--;
  const status: string[] = [], lines: string[] = [];
  const isStatus = (line: string) => line.includes('✓') || line.startsWith('حياك من جديد');
  messages.slice(start, end).forEach((message, index, turn) => {
    const parts = message.text.replace(/\*\*/g, '').split('\n').filter(Boolean);
    if (!isStatus(parts[0] ?? '')) lines.push(...parts);
    else if (index < turn.length - 1) status.push(parts.join(' '));
    else { status.push(parts[0]); lines.push(...parts.slice(1)); }
  });
  if (!lines.length) return { status: '', title: status.join(' '), notes: [] as string[] };
  const [title, ...notes] = [...new Set(lines)];
  return { status: status.join(' '), title, notes };
}
