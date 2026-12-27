// Окно поверх экрана: закрывается крестиком, нажатием рядом, клавишей Esc и кнопкой «Назад» на Android.
import { useEffect, useRef, type ReactNode } from 'react';

const open: (() => void)[] = [];
/** Закрыть верхнее окно. false — окон нет. */
export function closeTop() {
  const f = open.at(-1);
  f?.();
  return !!f;
}
/** Окно открыто, пока его рисуют: Esc и «Назад» закрывают верхнее. */
export function useClosing(onClose: () => void) {
  const last = useRef(onClose);
  last.current = onClose;
  useEffect(() => {
    const close = () => last.current(), esc = (e: KeyboardEvent) => { if (e.key === 'Escape' && open.at(-1) === close) close(); };
    open.push(close);
    window.addEventListener('keydown', esc);
    return () => { open.splice(open.indexOf(close), 1); window.removeEventListener('keydown', esc); };
  }, []);
}

/** Крестик в правом верхнем углу окна. */
export function PopupClose({ onClose }: { onClose: () => void }) {
  return <button className="popup-x" aria-label="Закрыть" onClick={(e) => (e.stopPropagation(), onClose())}>×</button>;
}

export function Popup({ label, title, onClose, className = '', children }: { label: string; title?: ReactNode; onClose: () => void; className?: string; children: ReactNode }) {
  useClosing(onClose);
  return (
    <div className="popup-back" onClick={onClose}>
      <div className={'popup ' + className} role="dialog" aria-modal="true" aria-label={label} onClick={(e) => e.stopPropagation()}>
        <PopupClose onClose={onClose} />
        {title && <div className="popup-title">{title}</div>}
        {children}
      </div>
    </div>
  );
}
