// Первые карточки упражнений у нового человека: техника сама раскрывается на 5 секунд и улетает в «?»,
// а в самой первой карточке следом идёт обучение.
import { useEffect, useRef, useState } from 'react';
import { busy, calm, pulse, target } from './place';
import { due, lookDue, looked, lookFailed, startTour } from './state';
import type { TourId } from './texts';

/** Сколько показ идёт, прежде чем окно закроется само, и сколько ждём загрузки, мс. */
const PLAY = 5000, LOAD = 30000;

/** Окно с техникой сжимается в кнопку «?», и кнопка дважды отзывается. */
async function flyInto(box: HTMLElement, to?: HTMLElement) {
  const still = calm() || !to, time = still ? 200 : 620;
  const opts: KeyframeAnimationOptions = { duration: time, easing: 'cubic-bezier(.5, 0, .2, 1)', fill: 'forwards' };
  const a = box.getBoundingClientRect(), b = to?.getBoundingClientRect();
  box.parentElement!.animate({ backgroundColor: 'rgb(0 0 0 / 0)' }, { ...opts, easing: 'ease-out' });
  box.animate(still || !b ? { opacity: 0 } : [
    { transform: 'none', clipPath: 'inset(0 round 18px)', opacity: 1 },
    { opacity: 1, offset: 0.9 },
    // окно на ходу становится кругом размером с кнопку
    { transform: `translate(${b.x + b.width / 2 - a.x - a.width / 2}px, ${b.y + b.height / 2 - a.y - a.height / 2}px) scale(${36 / a.width})`,
      clipPath: `inset(${Math.max(0, (a.height - a.width) / 2)}px 0 round ${a.width / 2}px)`, opacity: 0 },
  ], opts);
  await new Promise((ok) => setTimeout(ok, time));
  pulse(to);
}

/**
 * Окно с техникой, которое открылось само (on). Отсчёт — с первого кадра движения, а не с открытия: фигура может грузиться.
 * Коснулись окна — само уже не закроется. Показ не загрузился — тихо закрывается и не считается показанным.
 */
export function useLook(on: boolean, move: string | undefined, onClose: () => void) {
  const box = useRef<HTMLDivElement>(null), line = useRef<HTMLDivElement>(null);
  const [auto, setAuto] = useState(on);
  const [moving, setMoving] = useState(false);
  const st = useRef({ auto, gone: false, failed: false });
  st.current.auto = auto;
  const close = useRef(onClose);
  close.current = onClose;

  const leave = () => {
    if (!on) return close.current();
    const s = st.current;
    if (s.gone) return;
    s.gone = true;
    if (move && !s.failed) looked(move);
    flyInto(box.current!, s.failed ? undefined : target('card-move')[0]).then(() => close.current());
  };
  const play = () => { if (on && move) { looked(move); setMoving(true); } };
  const fail = () => {
    if (!on || st.current.failed || moving) return;
    st.current.failed = true;
    lookFailed();
    if (st.current.auto) leave();
  };
  const touch = () => { if (auto) setAuto(false); };

  useEffect(() => {
    if (!auto) return;
    if (!moving) {
      const t = setTimeout(fail, LOAD);
      return () => clearTimeout(t);
    }
    // Считаем по кадрам: пока приложение свёрнуто, кадров нет и время не идёт.
    let left = PLAY, was = performance.now(), frame = requestAnimationFrame(function tick(now) {
      left -= Math.min(400, now - was);
      was = now;
      if (line.current) line.current.style.transform = `scaleX(${Math.max(0, left / PLAY)})`;
      if (left <= 0) leave(); else frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [auto, moving]); // eslint-disable-line react-hooks/exhaustive-deps

  return { box, line, auto, counting: auto && moving, leave, play, fail, touch };
}

/**
 * Открылась карточка упражнения: у нового человека в первых трёх упражнениях с анимацией раскрывается техника (open),
 * потом, если карточка первая, — обучение. look — окно открылось само; closed — вызвать, когда окно закрылось.
 */
export function useCardStart(tour: TourId, ready: boolean, move?: string, open?: () => void) {
  const [look, setLook] = useState(false);
  const wait = useRef(0);
  const soon = (ms: number) => { wait.current = window.setTimeout(() => { if (due(tour)) startTour(tour); }, ms); };
  useEffect(() => {
    if (!ready) return;
    if (move && open && lookDue(move)) wait.current = window.setTimeout(() => { if (!busy() && target('card-move').length) { setLook(true); open(); } }, 450);
    else soon(600);
    return () => clearTimeout(wait.current);
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps
  /** Обучение ждёт, пока «?» отзовётся на прилетевшее окно. */
  const closed = () => { setLook(false); soon(look ? 1300 : 400); };
  return { look, closed };
}
