import { useSyncExternalStore } from 'react';

export interface Toast { id: number; title: string; text?: string; kind?: 'tip' | 'win' | 'info' }

let list: Toast[] = [];
const ls = new Set<() => void>();
const emit = () => ls.forEach((l) => l());
let n = 0;

/** Всплывающее сообщение внутри приложения; если приложение свёрнуто — системное уведомление (если разрешено). */
export function toast(title: string, text?: string, kind: Toast['kind'] = 'info', ms = 5000) {
  const t = { id: ++n, title, text, kind };
  list = [...list.slice(-1), t];
  emit();
  setTimeout(() => dismiss(t.id), ms);
  if (document.visibilityState === 'hidden') systemNotify(title, text);
}

export function dismiss(id: number) {
  list = list.filter((t) => t.id !== id);
  emit();
}

async function systemNotify(title: string, body?: string) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) await reg.showNotification(title, { body, icon: './icons/icon-192.png', tag: 'fitnes' });
    else new Notification(title, { body });
  } catch {
    /* уведомления недоступны */
  }
}

export function Toasts() {
  const items = useSyncExternalStore((l) => (ls.add(l), () => ls.delete(l)), () => list);
  return (
    <div className="toasts" aria-live="polite">
      {items.map((t) => (
        <button key={t.id} className={`toast ${t.kind ?? 'info'}`} onClick={() => dismiss(t.id)}>
          <b>{t.title}</b>
          {t.text && <span>{t.text}</span>}
        </button>
      ))}
    </div>
  );
}
