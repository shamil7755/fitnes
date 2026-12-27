// График по датам: одна линия и одна шкала. Точки стоят по настоящим датам, поэтому пропуск в две недели виден. Выбранную
// точку — сначала последнюю — показывают пунктир и подсказка над графиком; выбирают её касанием, пальцем вбок или стрелками.
import { useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { fmt } from '../data/settings';
import { fullDate } from '../data/dates';
import { clock, inUnit, lasts, some } from '../data/say';
import '../screens/progress.css';

export interface Point {
  date: string;
  value: number;
  /** Что написать в подсказке: «10 × 67,5». Нет — значение с единицей. */
  text?: string;
  /** Рекорд — золотая точка. */
  best?: boolean;
}

/** Высота графика; где верхнее деление, где низ заливки, где нижнее деление; поле справа под последнюю точку. */
const H = 226, TOP = 48, BASE = H - 26, LOW = BASE - 14, RIGHT = 10;
/** Низ подсказки: пунктир идёт от неё. */
const TIP = 30;
/** Дата подписи 12 px. */
const DATE = 64;

/** Число и единица: «67,5» и «кг», «1:15» и ничего. */
const parts = (t: string) => { const n = /^[≈\d\s.,:]*/.exec(t)![0]; return [n.trim(), t.slice(n.length)]; };
/** Число крупно, единица мелко. */
export function Big({ text }: { text: string }) { const [n, of] = parts(text); return <>{n}{of && <> <small>{of}</small></>}</>; }
/** За какой срок изменение: «за 5 дней», «за 10 недель», «за год». */
function during(days: number) {
  const m = Math.round(days / 30.44), y = Math.round(days / 182.6) / 2;
  const [n, one, few, many] = days < 14 ? ([days, 'день', 'дня', 'дней'] as const) : days < 88 ? ([Math.round(days / 7), 'неделю', 'недели', 'недель'] as const) : m < 24 && m !== 12 ? ([m, 'месяц', 'месяца', 'месяцев'] as const) : ([y, 'год', 'года', 'лет'] as const);
  return `за ${n <= 1 ? one : n % 1 ? `${fmt(n)} ${few}` : some(n, one, few, many)}`;
}

const dayNo = (date: string) => Date.parse(date) / 864e5, dayOf = (n: number) => new Date(n * 864e5).toISOString().slice(0, 10);
const STEPS = [1, 2, 2.5, 5, 10], CLOCK = [5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600, 7200, 18000];
/** Круглые деления шкалы, от трёх до шести: 50, 55, 60… У времени — через 5, 15, 30 секунд и целые минуты. */
function ticksOf(values: number[], time?: boolean) {
  const whole = values.every(Number.isInteger), min = Math.min(...values), max = Math.max(...values);
  const even = min === max ? Math.max(Math.abs(max) / 10, 0.5) : 0; // всё время одно и то же — линия посередине
  const lo = min < 0 ? min - even : Math.max(0, min - even), hi = max + even, rough = (hi - lo) / 4, p = 10 ** Math.floor(Math.log10(rough));
  // Слишком мелкие деления превратили бы сто граммов в гору.
  const step = time ? (CLOCK.find((x) => x >= rough) ?? 36000) : Math.max(whole ? 1 : 0.5, STEPS.map((x) => x * p).find((x) => x > rough * 0.999 && (!whole || x % 1 === 0)) ?? 0);
  const from = Math.floor(lo / step + 1e-6), to = Math.max(from + 2, Math.ceil(hi / step - 1e-6));
  return Array.from({ length: to - from + 1 }, (_, i) => (from + i) * step);
}

export function LineChart({ points, unit = '', format, time, goal, label, ink }: {
  points: Point[];
  /** Единица, если нет format: «67,5 кг». */
  unit?: string;
  /** Значение словами вместе с единицей. */
  format?: (v: number) => string;
  /** Значения — секунды: деления и подписи шкалы — минуты и секунды. */
  time?: boolean;
  /** Цель: горизонтальная линия с подписью. */
  goal?: number;
  /** Что на графике — для тех, кто слушает экран. */
  label?: string;
  /** Цвет текста подсказки. */
  ink?: string;
}) {
  if (!points.length) return <div className="empty">Пока нет данных для графика.</div>;
  const say = format ?? (time ? lasts : (v: number) => inUnit(v, unit)), first = points[0], last = points.at(-1)!;
  const diff = last.value - first.value, size = say(Math.abs(diff)), same = size === say(0), now = say(last.value);
  // «+16 за 8 недель»: длинную единицу («повторений») второй раз не пишем — она уже стоит у числа.
  const change = points.length > 1 ? `${same ? 'без изменений' : (diff > 0 ? '+' : '−') + (parts(now)[1].length > 6 ? parts(size)[0] : size)} ${during(dayNo(last.date) - dayNo(first.date))}` : '';
  return (
    <div>
      <div className="lc-head">
        <span className="num lc-now"><Big text={now} /></span>
        {change && <span className={'lc-diff' + (same ? ' same' : '')}>{change}</span>}
      </div>
      <Plot points={points} say={say} time={time} goal={goal} ink={ink}
        label={`${label ?? 'График'}: ${change ? `${fullDate(first.date)} — ${say(first.value)}, ${fullDate(last.date)} — ${say(last.value)}, ${change}` : `${fullDate(last.date)} — ${say(last.value)}`}`} />
    </div>
  );
}

function Plot({ points, say, time, goal, label, ink }: { points: Point[]; say: (v: number) => string; time?: boolean; goal?: number; label: string; ink?: string }) {
  const box = useRef<HTMLDivElement>(null), id = useId(), n = points.length;
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = box.current!, fit = () => { if (el.clientWidth) setW(el.clientWidth); }; // у спрятанного экрана ширины нет
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  // Пока точки те же, перерисовка родителя выбор не сбрасывает; добавилась новая — снова выбрана последняя.
  const sig = `${n} ${points[0].date} ${points[n - 1].date}`, [picked, pick] = useState({ sig, i: n - 1 }), at = picked.sig === sig ? picked.i : n - 1;
  const go = (i: number) => { if (i !== at) pick({ sig, i: Math.max(0, Math.min(n - 1, i)) }); };

  const g = useMemo(() => {
    if (!w) return null;
    const ticks = ticksOf([...points.map((p) => p.value), ...(goal === undefined ? [] : [goal])], time), lo = ticks[0], hi = ticks.at(-1)!;
    const names = ticks.map((v) => (!time ? fmt(v, 2) : v < 3600 ? clock(v) : lasts(v)));
    const left = Math.max(...names.map((t) => [...t].reduce((a, c) => a + (/\d/.test(c) ? 7.4 : 3.6), 0))) + 10, room = w - left - RIGHT;
    const days = points.map((p) => dayNo(p.date)), from = days[0], span = days[n - 1] - from;
    const y = (v: number) => LOW - ((v - lo) / (hi - lo)) * (LOW - TOP);
    // Один день — точки рядом, по порядку; одна точка — посередине.
    const xs = days.map((d, i) => (span ? left + ((d - from) / span) * room : left + (n > 1 ? i / (n - 1) : 0.5) * room)), ys = points.map((p) => y(p.value));
    const gaps = xs.slice(1).map((x, i) => x - xs[i]).sort((a, b) => a - b);
    return { left, room, xs, ys, y, from, span, ticks: ticks.map((v, i) => ({ y: Math.round(y(v)) + 0.5, name: names[i] })), line: xs.map((x, i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${ys[i].toFixed(1)}`).join(''),
      /** Кружки сливаются — остаётся только линия. */
      dots: n < 3 || gaps[gaps.length >> 1] >= 7 };
  }, [points, n, w, goal, time]);

  /** Всё, что не меняется, пока ведут пальцем. */
  const still = useMemo(() => {
    if (!g) return null;
    const { left, room, xs, ys, span, from } = g, date = (x: number, d: number, anchor: 'start' | 'middle' | 'end') => <text key={anchor} x={x} y={H - 5} textAnchor={anchor}>{fullDate(dayOf(d))}</text>;
    const half = Math.round(from + span / 2), midX = left + ((half - from) / (span || 1)) * room, tight = midX - left < DATE * 1.5 + 8; // на узком телефоне первая дата сдвигается под шкалу
    return (
      <>
        <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--accent)" stopOpacity=".26" /><stop offset="1" stopColor="var(--accent)" stopOpacity="0" /></linearGradient></defs>
        {g.ticks.map((t) => <g key={t.y}><line x1={left} x2={w} y1={t.y} y2={t.y} stroke="var(--line)" /><text x={left - 10} y={t.y + 4} textAnchor="end">{t.name}</text></g>)}
        {!span ? date(left + room / 2, from, 'middle') : <>{date(tight ? 0 : left, from, 'start')}{n > 2 && span > 1 && w >= 240 && date(midX, half, 'middle')}{date(w, from + span, 'end')}</>}
        {n > 1 && <path d={`${g.line}L${xs[n - 1].toFixed(1)} ${BASE}L${xs[0].toFixed(1)} ${BASE}Z`} fill={`url(#${id})`} />}
        {goal !== undefined && <Goal {...g} y={g.y(goal)} text={`цель ${say(goal)}`} w={w} />}
        {n > 1 && <path d={g.line} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />}
        {g.dots && xs.map((x, i) => <circle key={i} cx={x} cy={ys[i]} r="2.6" fill="var(--accent)" />)}
      </>
    );
  }, [g, n, w, goal, id]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Палец ведут вбок — выбираем точку; ведут вверх — это прокрутка страницы, выбор остаётся прежним. */
  const press = useRef({ x: 0, y: 0, side: false });
  const near = (e: PointerEvent) => {
    const x = e.clientX - box.current!.getBoundingClientRect().left;
    go(g!.xs.reduce((a, v, i) => (Math.abs(v - x) <= Math.abs(g!.xs[a] - x) ? i : a), 0));
  };
  const keys = (e: KeyboardEvent) => {
    const to = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: n - 1 }[e.key];
    if (to !== undefined) (e.preventDefault(), go(Math.max(0, Math.min(n - 1, to))));
  };
  const mark = (i: number, r: number) => <circle key={i} cx={g!.xs[i]} cy={g!.ys[i]} r={r} fill={points[i].best ? 'var(--gold)' : 'var(--accent)'} stroke="var(--card)" strokeWidth="2" />;
  const p = points[at], best = points.findIndex((x) => x.best), x = g?.xs[at] ?? 0;
  return (
    <div className="lc" ref={box} data-noswipe>
      {g && (
        <>
          {/* Сдвиг по доле ширины: подсказка скользит вместе с точкой и никогда не выходит за края. */}
          <div className="lc-tip" aria-live="polite" style={{ left: x, transform: `translateX(${(-100 * x) / w}%)`, color: ink }}>{fullDate(p.date)}: <b>{p.text ?? say(p.value)}</b></div>
          <svg width={w} height={H} role="img" aria-label={label} tabIndex={0} onKeyDown={keys}
            onPointerDown={(e) => { press.current = { x: e.clientX, y: e.clientY, side: false }; }}
            onPointerMove={(e) => {
              const d = press.current, dx = Math.abs(e.clientX - d.x);
              if (e.pointerType !== 'mouse') d.side ||= dx > 4 && dx > Math.abs(e.clientY - d.y);
              if (e.pointerType === 'mouse' || d.side) near(e);
            }}
            onPointerUp={near}
            onPointerLeave={(e) => e.pointerType === 'mouse' && go(n - 1)}>
            {still}
            <line x1={x} x2={x} y1={TIP} y2={BASE} stroke="var(--accent)" strokeDasharray="3 3" />
            {[...new Set([n - 1, best, at])].filter((i) => i >= 0).map((i) => mark(i, i === at ? 6 : 4.5))}
          </svg>
        </>
      )}
    </div>
  );
}

/** Линия цели. Подпись — справа до последней точки или слева, над линией или под ней: первое место, где график её не заденет. */
function Goal({ xs, ys, left, y, text, w }: { xs: number[]; ys: number[]; left: number; y: number; text: string; w: number }) {
  const wide = text.length * 6.3;
  const curve = (x: number) => { const i = Math.max(1, xs.findIndex((v) => v >= x)); return xs[i] > xs[i - 1] ? ys[i - 1] + ((ys[i] - ys[i - 1]) * (x - xs[i - 1])) / (xs[i] - xs[i - 1]) : ys[0]; };
  const spots = [y - 6, y + 15].filter((v) => v > TOP + 6 && v < BASE).flatMap((v) => [xs.at(-1)! - 12 - wide, left + 4].map((x) => ({ x, y: v, free: Math.min(...Array.from({ length: 13 }, (_, k) => Math.abs(curve(x + (wide * k) / 12) - v + 4))) })));
  const spot = spots.find((p) => p.free > 13) ?? spots.reduce((a, p) => (p.free > a.free ? p : a));
  return (
    <>
      <line x1={left} x2={w} y1={y} y2={y} stroke="var(--muted)" strokeWidth="1.5" strokeDasharray="6 4" />
      <text className="lc-goal" x={spot.x} y={spot.y}>{text}</text>
    </>
  );
}
