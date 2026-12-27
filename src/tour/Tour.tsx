// Обучение поверх экрана: затемнение с вырезом вокруг настоящего элемента и карточка с пояснением рядом.
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { useSettings } from '../data/settings';
import type { Tab } from '../nav';
import { useClosing } from '../components/Popup';
import { click } from '../sound';
import { toast } from '../toast';
import { boxOf, calm, crop, planFor, pulse, room, scrollerOf, target, type Box, type Plan } from './place';
import { closeTour, due, endTour, greet, startTour, targetOf, useRun, type Run } from './state';
import { CLOSED, type TourId } from './texts';
import './tour.css';

/** Сколько вырез и карточка едут к следующему шагу, мс. */
const MOVE = 420;
const EASE = 'cubic-bezier(.215, .61, .355, 1)';

const dot = (b: Box): Box => ({ x: b.x + b.w / 2, y: b.y + b.h / 2, w: 0, h: 0, r: 0 });
const wide = (b: Box): Box => ({ x: b.x - 26, y: b.y - 26, w: b.w + 52, h: b.h + 52, r: b.r + 26 });
const mix = (a: Box, b: Box, k: number): Box => {
  const [x, y, w, h, r] = (['x', 'y', 'w', 'h', 'r'] as const).map((p) => a[p] + (b[p] - a[p]) * k);
  return { x, y, w, h, r: Math.min(r, w / 2, h / 2) };
};
const outline = ({ x, y, w, h, r }: Box) =>
  w < 1 || h < 1 ? '' : `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}z`;

function Show({ run, go }: { run: Run; go: (t: Tab) => void }) {
  const s = useSettings();
  const [i, setI] = useState(0);
  const [off, setOff] = useState(false);
  const root = useRef<HTMLDivElement>(null), seat = useRef<HTMLDivElement>(null), card = useRef<HTMLDivElement>(null);
  const dim = useRef<SVGPathElement>(null), ring = useRef<SVGPathElement>(null);
  /** Где сейчас вырез и карточка; scrolls — где стояли экраны до обучения; tap — когда был прошлый шаг; over — обучение закрывается; keys — управляют с клавиатуры. */
  const live = useRef({ hole: null as Box | null, h: 0, low: false, placed: false, scrolls: new Map<HTMLElement, number>(), tap: 0, over: false, keys: false });
  const step = run.steps[i], last = i === run.steps.length - 1;

  // Шаг: экран прокручивается, вырез переезжает к новому элементу, карточка встаёт рядом. Дальше вырез держится за элемент.
  useLayoutEffect(() => {
    const L = live.current, begun = performance.now(), still = calm();
    let frame = 0, els: HTMLElement[] = [], scroller: HTMLElement | null = null, plan: Plan | null = null, start: Box | null = null, t0 = 0, was: number[] = [];
    const place = (p: Plan, h: number) => {
      const el = seat.current!, y = Math.round(p.y), now = new DOMMatrix(getComputedStyle(el).transform).m42;
      el.getAnimations().forEach((a) => a.cancel());
      el.style.transform = `translateY(${y}px)`;
      // Держится за низ — от текста другой длины не прыгает нижний край.
      const from = p.low && L.low ? now + L.h - h : now;
      if (L.placed && !still) el.animate([{ transform: `translateY(${from}px)` }, { transform: `translateY(${y}px)` }], { duration: MOVE, easing: EASE });
      Object.assign(L, { h, low: p.low, placed: true });
    };
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      // Экран новой вкладки появляется не сразу, а нарисованное может смениться: элемент ищем, пока не найдётся.
      if (els.length && !els[0].isConnected) els = [];
      if (!els.length) { els = targetOf(step); scroller = els.length ? scrollerOf(els[0]) : null; }
      const h = card.current!.offsetHeight, free = room(root.current!), at = els.length ? boxOf(els) : null;
      // Окно вырастает уже после запуска, внизу появляется полоска отдыха, фигура догружается: тогда место ищем заново.
      const key = [free.w, free.h, free.lo, free.hi, h, at?.h ?? -99, at ? at.y + (scroller?.scrollTop ?? 0) : -99];
      if ((at || !step.at || now - begun > 900) && (!plan || key.some((v, n) => Math.abs(v - was[n]) > 2))) {
        plan = planFor(at, scroller, h, free);
        if (scroller && !L.scrolls.has(scroller)) L.scrolls.set(scroller, scroller.scrollTop);
        t0 = now;
        start = L.hole;
        was = key;
        place(plan, h);
      }
      if (!plan) return;
      const k = still ? 1 : Math.min(1, (now - t0) / MOVE), e = 1 - (1 - k) ** 3;
      if (scroller && !L.over) scroller.scrollTop = plan.from + (plan.to - plan.from) * e;
      const end = els.length ? crop(boxOf(els), plan.crop, free) : null; // после прокрутки элемент уже в другом месте
      // Первый вырез сходится к элементу, появившийся посреди обучения — раскрывается из точки.
      if (end) start ??= i ? dot(end) : wide(end);
      L.hole = end ? mix(start!, end, e) : start && k < 1 ? mix(start, dot(start), e) : null;
      const d = L.hole ? outline(L.hole) : '';
      dim.current!.setAttribute('d', `M-99-99H9999V9999H-99z${d}`);
      ring.current!.setAttribute('d', d);
    };
    if (L.placed && !card.current!.contains(document.activeElement)) card.current!.focus({ preventScroll: true }); // «Назад» исчезает вместе с фокусом
    if (step.tab) go(step.tab);
    if (step.tab && step.at) frame = requestAnimationFrame(tick); else tick(begun);
    return () => cancelAnimationFrame(frame);
  }, [i]); // eslint-disable-line react-hooks/exhaustive-deps

  const end = (done: boolean) => {
    if (off) return;
    setOff(true);
    endTour();
    live.current.over = true;
    live.current.scrolls.forEach((top, el) => el.scrollTo({ top, behavior: calm() ? 'auto' : 'smooth' }));
    if (!done) {
      toast('Обучение закрыто', CLOSED[run.id], 'info', 4500, false);
      // Сообщение лежит поверх названия вкладки. Уйдёт — «?», о котором оно говорит, отзовётся.
      setTimeout(() => { if (!document.querySelector('.tour')) pulse(target('tour-q')[0]?.parentElement); }, 4700);
    }
    // Человек вот-вот откроет первое упражнение: фигура для показа техники пусть загрузится заранее.
    if (run.id === 'welcome') import('../body/stage').then((m) => m.warmUp()).catch(() => {});
    setTimeout(closeTour, calm() ? 0 : 200);
  };
  const turn = (to: number) => {
    const now = performance.now();
    if (now - live.current.tap < 250) return; // двойное касание не проскакивает шаг
    live.current.tap = now;
    click('tick');
    if (to >= run.steps.length) end(true);
    else if (to >= 0) setI(to);
  };

  useClosing(() => end(false));
  const act = useRef({ end, next: () => {}, prev: () => {} });
  act.current = { end, next: () => turn(i + 1), prev: () => turn(i - 1) };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      live.current.keys = true;
      const { end, next, prev } = act.current, press = (e.key === 'Enter' || e.key === ' ') && !(e.target as Element).closest?.('.tour-card button');
      if (e.key === 'Escape') end(false);
      else if (e.key === 'ArrowRight' || press) next();
      else if (e.key === 'ArrowLeft') prev();
      else return;
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, []);

  // Пока идёт обучение, страница под ним не отвечает: ни на касания, ни на клавиши, ни на свайп «назад».
  useEffect(() => {
    if (off) return;
    const app = document.querySelector<HTMLElement>('.app')!, was = run.from;
    app.inert = true;
    card.current?.focus({ preventScroll: true });
    return () => {
      app.inert = false;
      if (!was?.isConnected) return;
      // Фокус возвращается на кнопку, с которой начали. Safari рисует рамку и после касания — она нужна только при клавиатуре.
      if (!live.current.keys) {
        was.style.outline = 'none';
        was.addEventListener('blur', () => { was.style.outline = ''; }, { once: true });
      }
      was.focus({ preventScroll: true });
    };
  }, [off]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className={'tour' + (off ? ' off' : '')} ref={root} onPointerDown={() => { live.current.keys = false; }} onClick={act.current.next}>
      <svg aria-hidden="true">
        <path className="tour-dim" ref={dim} />
        <path className="tour-ring" ref={ring} />
      </svg>
      <div className="tour-seat" ref={seat}>
        <div className="tour-card" ref={card} role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-text" tabIndex={-1} onClick={(e) => e.stopPropagation()}>
          <button className="popup-x" aria-label="Закрыть обучение" onClick={() => end(false)}>×</button>
          <div aria-live="polite">
            <div className="tour-step" key={i}>
              <div className="tour-title" id="tour-title">{step.title}</div>
              <div className="tour-text" id="tour-text">{typeof step.text === 'string' ? step.text : step.text(s)}</div>
            </div>
          </div>
          <div className="tour-foot">
            <span className="faint">{i + 1} из {run.steps.length}</span>
            {i > 0 && <button className="link" onClick={act.current.prev}>Назад</button>}
            <button className="btn" onClick={act.current.next}>{last ? 'Понятно' : 'Дальше'}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Место обучения в приложении. go — открыть вкладку с начала: знакомство ведёт по всем вкладкам. */
export function Tour({ go }: { go: (t: Tab) => void }) {
  const run = useRun();
  useEffect(() => {
    let t = 0, tries = 0;
    // Главная рисуется, когда откроется база: в первый раз на телефоне это может занять секунду-другую.
    const wait = () => {
      if (!due('welcome')) return;
      if ((target('tour-q').length || tries++ > 12) && startTour('welcome')) return;
      t = window.setTimeout(wait, 250);
    };
    greet().then(() => { t = window.setTimeout(wait, 500); }, () => { /* база недоступна — без обучения */ });
    return () => clearTimeout(t);
  }, []);
  return run && <Show key={run.n} run={run} go={go} />;
}

const open = (id: TourId) => (e: MouseEvent<HTMLElement>) => { click('tap'); startTour(id, e.currentTarget); };

/** «?» рядом с названием вкладки: что означает каждая кнопка и раздел. */
export function TourButton({ id }: { id: TourId }) {
  return (
    <button className="tour-q" aria-label="Что здесь есть" onClick={open(id)}>
      <span data-tour="tour-q" aria-hidden="true">?</span>
    </button>
  );
}

/** Ссылка внизу карточки упражнения: повторить обучение. «?» в карточке занят — там техника. */
export function TourLink({ id }: { id: TourId }) {
  return <button className="link tour-link" data-tour="card-tour" onClick={open(id)}>Как устроена карточка</button>;
}
