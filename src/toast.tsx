import { useRef, useSyncExternalStore } from 'react';
import { click, trackPlays } from './sound';

/** Кнопка внутри сообщения: «Отменить», «Обновить». */
export interface Action { label: string; run: () => void }
export interface Toast { id: number; title: string; text?: string; kind?: 'tip' | 'win' | 'info'; action?: Action }

let list: Toast[] = [];
const ls = new Set<() => void>();
const emit = () => ls.forEach((l) => l());
let n = 0;

/**
 * Всплывающее сообщение внутри приложения. Если приложение свёрнуто и push = true —
 * системное уведомление (если разрешено); оно само убирается чуть позже.
 */
export function toast(title: string, text?: string, kind: Toast['kind'] = 'info', ms = 5000, push = true, action?: Action) {
  const t = { id: ++n, title, text, kind, action };
  // На экране не больше двух; сообщение с кнопкой уступает место последним.
  list = [...(list.length > 1 ? [list.findLast((x) => x.action) ?? list[1]] : list), t];
  emit();
  setTimeout(() => dismiss(t.id), ms);
  if (push && document.visibilityState === 'hidden') systemNotify(title, text, ms + 10000);
}

export function dismiss(id: number) {
  list = list.filter((t) => t.id !== id);
  emit();
}

/** Сделано, но можно передумать: «Подход удалён · Отменить». */
export const undo = (title: string, back: () => unknown, text?: string) => toast(title, text, 'info', 7000, false, { label: 'Отменить', run: () => void back() });

async function systemNotify(title: string, body: string | undefined, ms: number) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) {
      // Один тег: новое уведомление заменяет прошлое, а не копится стопкой.
      // Сигнал уже звучит в дорожке отдыха — тогда без звука, иначе «дзынь» телефона может её прервать.
      await reg.showNotification(title, { body, icon: './icons/icon-192.png', tag: 'fitnes', silent: trackPlays() });
      setTimeout(async () => (await reg.getNotifications({ tag: 'fitnes' })).forEach((x) => x.title === title && x.close()), ms);
    } else {
      const x = new Notification(title, { body });
      setTimeout(() => x.close(), ms);
    }
  } catch {
    /* уведомления недоступны */
  }
}

/** Сообщение: нажатие, смахивание вверх или вбок, крестик — убирают его. */
function ToastItem({ t }: { t: Toast }) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const el = useRef<HTMLDivElement>(null);
  const move = (dx: number, dy: number) => {
    if (!el.current) return;
    const up = Math.min(0, dy);
    el.current.style.transform = dx || up ? `translate(${dx}px, ${up}px)` : '';
    el.current.style.opacity = String(1 - Math.min(1, (Math.abs(dx) + Math.abs(up)) / 160));
  };
  return (
    <div ref={el} className={`toast ${t.kind ?? 'info'}`} role="status"
      onPointerDown={(e) => { start.current = { x: e.clientX, y: e.clientY }; el.current?.setPointerCapture?.(e.pointerId); }}
      onPointerMove={(e) => start.current && move(e.clientX - start.current.x, e.clientY - start.current.y)}
      onPointerUp={(e) => {
        const s = start.current;
        start.current = null;
        if (!s) return;
        const dx = e.clientX - s.x, dy = e.clientY - s.y;
        if (Math.abs(dx) > 60 || dy < -30 || Math.hypot(dx, dy) < 8) dismiss(t.id);
        else move(0, 0);
      }}
      onPointerCancel={() => { start.current = null; move(0, 0); }}>
      <button className="toast-x" aria-label="Закрыть" onPointerDown={(e) => e.stopPropagation()} onClick={() => dismiss(t.id)}>×</button>
      <b>{t.title}</b>
      {t.text && <span>{t.text}</span>}
      {t.action && <button className="toast-act" onPointerDown={(e) => e.stopPropagation()} onClick={() => { click('tap'); dismiss(t.id); t.action!.run(); }}>{t.action.label}</button>}
    </div>
  );
}

export function Toasts() {
  const items = useSyncExternalStore((l) => (ls.add(l), () => ls.delete(l)), () => list);
  return (
    <div className="toasts" aria-live="polite">
      {items.map((t) => <ToastItem key={t.id} t={t} />)}
    </div>
  );
}
