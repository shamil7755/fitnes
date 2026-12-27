// Результаты: календарь с итогами месяца и итоги одного дня — что сделано, что прибавилось и какие рекорды.
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useBook, type Book } from '../data/book';
import { groupById } from '../data/catalog';
import { addDays, fullDate, iso, parseIso, today, weekday } from '../data/dates';
import type { Exercise, WorkSet } from '../data/db';
import { groupSets, kgOf, mainGroups, trained, type Trained } from '../data/history';
import { forTime, loadOf } from '../data/kind';
import { bestsOf, judge, power, type Feat } from '../data/records';
import { distText, lasts, liftedText, lineOf, madeBy, massText, repsText, setsText, setText, some } from '../data/say';
import { fmt, useSettings, type Settings } from '../data/settings';
import { useWorkout } from '../data/workout';
import { PART_NAMES } from '../body/BodyMap';
import { GroupPicture, MusclePair } from '../body/MusclePicture';
import { partsOf, usesPart, worksOf } from '../body/works';
import { Popup } from '../components/Popup';
import { SetEditor, SetList } from '../components/Sets';
import { Bar, Icon, useAgain, useNav } from '../nav';
import { halves, picture, sendPicture, sendText, textOf, type Shared } from '../share';
import { click } from '../sound';
import { TourButton } from '../tour/Tour';
import { ExercisePicture, listClass } from './Exercises';
import './results.css';

/** «поднято» показываем от килограмма: у планки и бега поднимать нечего. */
const heavy = (kg: number) => kg >= 1;
const names = (list: string[], most: number) => list.slice(0, most).join(', ') + (list.length > most ? ` и ещё ${list.length - most}` : '');
/** «Прибавили вес: Жим штанги лёжа.» Много или длинно — числом: сами упражнения видны ниже. */
const where = (title: string, list: string[]) => `${title}${list.length > 3 || (list.length > 1 && list.join().length > 90) ? ` в ${some(list.length, 'упражнении', 'упражнениях', 'упражнениях')}` : `: ${list.join(', ')}`}.`;
/** Число и единица не разрываются на две строки. */
const glue = (t: string) => t.replace(/(\d|≈|помощь) (?=[\d≈]|(кг|км|м|с|%|повт|фунт[а-я]*|мил[а-я]*)(?![а-яё]))/g, '$1\u00a0');

interface Tile { n: ReactNode; label: string; more?: string }
const Tiles = ({ list, tour }: { list: (Tile | false)[]; tour?: string }) => (
  <div className="res-tiles" data-tour={tour}>
    {list.map((t) => t && <div className="stat" key={t.label}><div className="num">{t.n}</div><div className="muted">{t.label}</div>{t.more && <div className="muted">{t.more}</div>}</div>)}
  </div>
);
const countTile = (text: string): Tile => { const [n, label] = halves(text); return { n, label }; };
const kgTile = (kg: number, s: Settings): Tile | false => { const [n, unit] = halves(liftedText(kg, s)); return heavy(kg) && { n, label: `поднято, ${unit}` }; };

// ── Месяц ──

const WD = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'];

/** 6 ч 40 мин: числа крупно, слова мелко. */
const hours = (min: number) => <>{min >= 60 && <>{Math.floor(min / 60)}<small> ч </small></>}{(min % 60 > 0 || min < 60) && <>{min % 60}<small> мин</small></>}</>;

/** «На 2 тренировки больше, чем в ноябре». Идущий месяц сравниваем с теми же числами прошлого. Тогда не занимались — сравнивать не с чем. */
function versus(list: Trained[], month: string): string {
  const d = parseIso(`${month}-01`), now = today();
  d.setMonth(d.getMonth() - 1);
  const was = list.filter((x) => x.date.startsWith(iso(d).slice(0, 7))), of = d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }).split(/\s/)[1];
  if (!was.length) return '';
  const going = month === now.slice(0, 7), m = was.filter((x) => !going || x.date.slice(8) <= now.slice(8)).length, n = list.filter((x) => x.date.startsWith(month)).length - m;
  const when = going ? `за те же дни ${of}` : `в ${of.slice(0, -1)}е`;
  return n ? `На ${some(Math.abs(n), 'тренировку', 'тренировки', 'тренировок')} ${n > 0 ? 'больше' : 'меньше'}, чем ${when}.` : `Столько же тренировок, сколько ${when}.`;
}

/** Чем занимались: день программы, а без неё — главные мышцы или сами упражнения. */
function about(book: Book, t: Trained) {
  if (t.name) return t.name;
  const groups = mainGroups(book, t.sets).flatMap((g) => groupById(g)?.name ?? []);
  return groups.map((n, i) => (i ? n[0].toLowerCase() + n.slice(1) : n)).join(', ') || names([...new Set(t.sets.flatMap((x) => book.byId.get(x.exerciseId)?.name ?? []))], 2);
}
const counted = (sets: WorkSet[]) => sets.filter((x) => !x.warm).length;

export function Calendar() {
  const nav = useNav(), s = useSettings(), book = useBook();
  const [chosen, setMonth] = useState(''); // пусто — текущий месяц
  const t = today(), month = chosen || t.slice(0, 7);
  useAgain(() => setMonth(''));
  const list = book && trained(book), days = new Set(list?.map((x) => x.date)), pelvic = new Set(book?.kegel.map((x) => x.date));
  const first = parseIso(`${month}-01`), before = (first.getDay() + 6) % 7, start = addDays(iso(first), -before);
  const weeks = Math.ceil((before + new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()) / 7);
  const cells = Array.from({ length: weeks * 7 }, (_, i) => addDays(start, i));
  const shift = (n: number) => {
    const d = new Date(first);
    d.setMonth(d.getMonth() + n);
    setMonth(iso(d).slice(0, 7));
  };
  const lastDay = cells.filter((d) => days.has(d)).at(-1), rings = cells.some((d) => pelvic.has(d) && !days.has(d));
  const mine = useMemo(() => list?.filter((x) => x.date.startsWith(month)), [list, month]);
  const rows = useMemo(() => book && mine?.map((x) => {
    const kg = kgOf(book, x.sets);
    return { ...x, kg, title: about(book, x), text: [x.minutes && `${x.minutes} мин`, setsText(counted(x.sets)), heavy(kg) && liftedText(kg, s)].filter(Boolean).join(', ') };
  }), [book, mine, s]);
  const timed = rows?.filter((x) => x.minutes) ?? [], time = timed.reduce((a, x) => a + x.minutes!, 0), compared = rows?.length ? versus(list!, month) : '';
  return (
    <div className="screen">
      <div className="top-pad" />
      <div className="title-row"><h1 className="big-title">Результаты</h1><TourButton id="results" /><button className="link title-end" data-tour="res-today" onClick={() => setMonth('')}>Сегодня</button></div>
      <div className="body">
        <div className="card">
          <div className="row-between" data-tour="res-month" style={{ alignItems: 'center', marginBottom: 10 }}>
            <button className="icon-btn" aria-label="Предыдущий месяц" onClick={() => shift(-1)}><Icon name="back" /></button>
            <span style={{ fontWeight: 700, textTransform: 'capitalize' }}>{first.toLocaleDateString('ru-RU', { month: 'long' })} {first.getFullYear()}</span>
            <button className="icon-btn" aria-label="Следующий месяц" onClick={() => shift(1)}><Icon name="chev" /></button>
          </div>
          <div className="cal" data-tour="res-cal">
            {WD.map((d, i) => (
              <div className="wd" key={d} style={i === 6 ? { color: 'var(--danger)' } : undefined}>{d}</div>
            ))}
            {cells.map((d) => {
              const has = days.has(d), ring = !has && pelvic.has(d);
              return (
                <button
                  key={d}
                  data-tour={d === lastDay ? 'res-day' : undefined}
                  className={`${d.slice(0, 7) !== month ? 'out' : ''} ${d === t ? 'today' : ''}`}
                  disabled={!has && !ring}
                  onClick={() => nav.push({ s: 'resultDay', date: d })}
                  aria-label={`${fullDate(d)}${has ? ', есть тренировка' : ring ? ', упражнения Кегеля' : ''}`}
                >
                  {parseIso(d).getDate()}
                  <span className={`dot ${has ? '' : ring ? 'ring' : 'none'}`} />
                </button>
              );
            })}
          </div>
          <div className="faint res-note">{rings ? 'Точка — тренировка, кружок — Кегель.' : 'Точка — день с тренировкой.'}</div>
        </div>
        {rows && rows.length > 0 && (
          <section className="res-sum" data-tour="res-sum" aria-label="Итоги месяца">
            <Tiles list={[countTile(some(rows.length, 'тренировка', 'тренировки', 'тренировок')), time > 0 && { n: hours(time), label: 'времени' }, kgTile(rows.reduce((a, x) => a + x.kg, 0), s)]} />
            {(compared || (time > 0 && timed.length < rows.length)) && (
              <div className="muted">{compared}{time > 0 && timed.length < rows.length && <span className="faint"> Время известно у {timed.length} из {rows.length}.</span>}</div>
            )}
          </section>
        )}
        {rows && (rows.length ? (
          <div className="card flush list" data-tour="res-list">
            {rows.map((x) => (
              <button className="item" key={x.date} onClick={() => nav.push({ s: 'resultDay', date: x.date })}>
                <span className="grow">
                  <span className="res-when"><b>{fullDate(x.date)}</b><span className="muted">{weekday(x.date)}</span></span>
                  {x.title && <div className="res-title">{x.title}</div>}
                  <div className="sub">{x.text}</div>
                </span>
                {x.light && <span className="badge calm">лёгкая</span>}
                <span className="chev"><Icon name="chev" size={18} /></span>
              </button>
            ))}
          </div>
        ) : <div className="card empty" data-tour="res-empty">В этом месяце тренировок не было.</div>)}
      </div>
    </div>
  );
}

// ── День: что изменилось с прошлого раза ──

/** Меньше этого — не прибавка, а пересчёт из фунтов в килограммы. */
const EPS = 0.1;
/** badge — метка справа; нет — без перемен. was — чем закончился прошлый раз. */
interface Diff { kind: 'kg' | 'help' | 'reps' | 'time' | 'dist' | 'pace'; good: boolean; badge?: string; was: string }

/** Главные подходы — с самым большим весом (на гравитроне — с самой маленькой помощью): разминка и пирамида сравнению не мешают. */
function tops(list: WorkSet[], e: Exercise) {
  const all = list.map((x) => x.weight), kg = loadOf(e) === 'assist' ? Math.min(...all) : Math.max(...all);
  return { kg, sets: list.filter((x) => Math.abs(x.weight - kg) <= EPS) };
}
/**
 * now и was — подходы без разминочных. less — тренировка ещё идёт или она лёгкая: «меньше» ни о чём не говорит, вместо метки — что было
 * в прошлый раз. more — лёгкой была прошлая: повторений теперь, конечно, больше.
 */
function compare(e: Exercise, now: WorkSet[], was: WorkSet[], s: Settings, when: string, less: boolean, more: boolean): Diff | undefined {
  const by = madeBy(now[0], e), a = now.filter((x) => madeBy(x, e) === by), b = was.filter((x) => madeBy(x, e) === by);
  if (!b.length) return undefined;
  const A = tops(a, e), B = tops(b, e), load = loadOf(e), kg = A.kg - B.kg, mark = (n: number, text: string) => `${n > 0 ? '+' : '−'}${text}`;
  const past = `${when} ${load === 'assist' ? (B.kg ? `помощь ${massText(B.kg, s)}` : 'без помощи') : B.kg ? `${load === 'body' ? '+' : ''}${massText(B.kg, s)}` : 'без веса'}`;
  if (by !== 'dist' && Math.abs(kg) > EPS) {
    const good = load === 'assist' ? kg < 0 : kg > 0;
    return { kind: load === 'assist' ? 'help' : 'kg', good, was: past, badge: good || !less ? mark(kg, massText(Math.abs(kg), s)) + (load === 'assist' ? ' помощи' : '') : undefined };
  }
  const sum = (l: WorkSet[], of: (x: WorkSet) => number) => l.reduce((n, x) => n + of(x), 0), one = a.length === 1 && b.length === 1;
  const size = (x: WorkSet) => (by === 'dist' ? x.dist ?? 0 : by === 'time' ? x.sec ?? 0 : x.reps), n = sum(A.sets, size), m = sum(B.sets, size), d = n - m;
  const hide = (good: boolean) => (good ? more : less), full = (l: WorkSet[]) => `${when} ${lineOf(l, e, s)}`;
  if (by === 'dist' && Math.abs(d) < Math.max(10, m * 0.005)) {
    // Расстояние то же — смотрим на время.
    const t = sum(a, (x) => x.sec ?? 0), u = sum(b, (x) => x.sec ?? 0), known = [...a, ...b].every((x) => x.sec) && Math.abs(t - u) >= 1;
    return { kind: 'pace', good: t < u, was: one ? `${when} ${setText(b[0], e, s)}` : known ? `всего ${lasts(t)}, ${when} ${lasts(u)}` : `всего ${distText(n, s)}, ${when} ${distText(m, s)}`, badge: known && !hide(t < u) ? mark(t - u, lasts(Math.abs(t - u))) : undefined };
  }
  const fast = by === 'time' && forTime(e), up = fast ? d < 0 : d > 0; // «на время»: меньше — лучше
  const say = (v: number) => (by === 'dist' ? distText(v, s) : by === 'time' ? lasts(v) : fmt(v)), far = (v: number) => (s.distance === 'km' && n >= 1000 ? `${fmt(v / 1000, 2)} км` : distText(v, s));
  return {
    kind: fast ? 'pace' : by, good: up,
    was: d && hide(up) ? full(b) : A.sets.length < a.length || B.sets.length < b.length ? full(B.sets) : one ? `${when} ${by === 'reps' ? repsText(m) : setText(b[0], e, s)}` : `всего ${say(n)}, ${when} ${say(m)}`,
    badge: d && !hide(up) ? mark(d, by === 'dist' ? far(Math.abs(d)) : by === 'time' ? lasts(Math.abs(d)) : `${fmt(Math.abs(d))} повт`) : undefined,
  };
}

// ── День: рекорды ──

const RANK: Record<Feat['kind'], number> = { weight: 4, reps: 3, time: 3, dist: 3, pace: 2, power: 1 };
/** Самый важный рекорд упражнения за день: вес важнее повторений, времени и расстояния, а они — силы. old — подходы прежних дней. */
function topFeat(old: WorkSet[], work: WorkSet[], e: Exercise, s: Settings) {
  const size = (k: Feat['kind'], x: WorkSet) => (k === 'time' ? (forTime(e) ? -x.sec! : x.sec!) : k === 'dist' ? x.dist! : k === 'pace' ? x.dist! / x.sec! : k === 'power' ? power(x.reps, x.weight) : x.reps + 1000 * (loadOf(e) === 'assist' ? -x.weight : x.weight));
  let top: (Feat & { x: WorkSet }) | undefined;
  for (const x of work) {
    const f = judge(old, x, e, s);
    if (f && (!top || RANK[f.kind] > RANK[top.kind] || (f.kind === top.kind && size(f.kind, x) > size(top.kind, top.x)))) top = { ...f, x };
  }
  return top;
}

// ── День целиком ──

interface Row { id: number; name: string; ex?: Exercise; sets: WorkSet[]; /** Без разминочных. */ work: WorkSet[]; line: string; diff?: Diff; feat?: number }
interface Said { icon: string; head?: string; text: string }
interface Day extends Shared {
  rows: Row[];
  warm: number;
  said?: Said;
  feats: { name: string; text: string }[];
  /** Упражнения, где за одну тренировку поднято больше, чем когда-либо. */
  sums: string[];
  groups: { group: string; sets: number }[];
  kegel?: Row;
}
const GAINS: [Diff['kind'], string][] = [['kg', 'Прибавили вес'], ['help', 'Меньше помощи'], ['reps', 'Больше повторений'], ['time', 'Дольше'], ['dist', 'Расстояние больше'], ['pace', 'Быстрее']];

/** going — тренировка этого дня ещё идёт. */
function dayOf(book: Book, date: string, s: Settings, going: boolean): Day {
  const all = trained(book), me = all.find((x) => x.date === date), sets = me?.sets ?? [], kegel = book.kegel.filter((x) => x.date === date);
  const by = new Map<number, WorkSet[]>(), old = new Map<number, WorkSet[]>();
  for (const x of sets) by.set(x.exerciseId, [...(by.get(x.exerciseId) ?? []), x]);
  for (const x of book.sets) if (x.date < date && by.has(x.exerciseId)) { const l = old.get(x.exerciseId); if (l) l.push(x); else old.set(x.exerciseId, [x]); }

  // Прошлый раз — тот же день программы, а если его давно не было — последняя тренировка с этим упражнением. Лёгкую неделю
  // пропускаем: сравнивать с половиной подходов нечестно.
  const past = all.filter((x) => x.date < date), did = (t: Trained, id: number) => t.sets.some((x) => x.exerciseId === id && !x.warm);
  const same = me?.dayId === undefined ? undefined : past.find((x) => x.dayId === me.dayId && !x.light && x.date >= addDays(date, -60));
  const ago = (t: Trained) => (!t.light && past.some((x) => x.light && x.date > t.date) ? 'до лёгкой недели' : 'прошлый раз');
  const bases: Trained[] = [], feats: (Day['feats'][number] & { rank: number })[] = [], sums: string[] = [];
  const rows = [...by].map(([id, list]): Row => {
    const ex = book.byId.get(id), real = list.filter((x) => !x.warm), work = real.length ? real : list, row = { id, name: ex?.name ?? 'Упражнение удалено', ex, sets: list, work, line: lineOf(work, ex, s) };
    if (!ex || !real.length) return row;
    const base = same && did(same, id) ? same : past.find((x) => !x.light && did(x, id)) ?? past.find((x) => did(x, id)), before = old.get(id) ?? [];
    if (base) bases.push(base);
    const feat = topFeat(before, real, ex, s), day = loadOf(ex) === 'weight' ? bestsOf([...before, ...real], ex).day : undefined, was = day?.date === date ? bestsOf(before, ex).day : undefined;
    if (feat) feats.push({ name: ex.name, text: feat.text, rank: RANK[feat.kind] });
    if (day && was && day.kg > was.kg + EPS) sums.push(`${ex.name} ${liftedText(day.kg, s)}`);
    return { ...row, feat: feat?.x.id, diff: base && compare(ex, real, base.sets.filter((x) => x.exerciseId === id && !x.warm), s, ago(base), going || !!me!.light, !!base.light) };
  });

  const kg = kgOf(book, sets), at = same ?? bases.map((b) => ({ b, n: bases.filter((x) => x === b).length })).sort((a, b) => b.n - a.n || b.b.date.localeCompare(a.b.date))[0]?.b;
  const said = (): Said | undefined => {
    if (!me) return undefined;
    if (me.light) return { icon: 'moon', head: 'Лёгкая неделя:', text: ' подходов вдвое меньше, так и задумано.' };
    if (!bases.length) return me.dayId !== undefined && !past.some((x) => x.dayId === me.dayId) ? { icon: 'check', text: 'Первая тренировка по этому дню.' } : undefined;
    const gains = GAINS.flatMap(([kind, title]) => { const l = rows.filter((r) => r.diff?.kind === kind && r.diff.good && r.diff.badge); return l.length ? where(title, l.map((r) => r.name)) : []; }).slice(0, 2).join(' ');
    // Процент — только если упражнения в основном те же: на них приходится почти всё поднятое и тогда, и сейчас.
    const then = at ? kgOf(book, at.sets) : 0, both = (l: WorkSet[], id: (x: number) => boolean) => kgOf(book, l.filter((x) => id(x.exerciseId)));
    const alike = !going && at && !at.light && heavy(kg) && heavy(then) && both(sets, (id) => did(at, id)) >= kg * 0.8 && both(at.sets, (id) => by.has(id)) >= then * 0.8, p = alike ? Math.round((kg / then - 1) * 100) : -1;
    if (p < 0 && past[0].date < addDays(date, -21)) return { icon: gains ? 'trend' : 'check', text: `Первая тренировка после перерыва: прошлая была ${fullDate(past[0].date)}. ${gains}` };
    if (!alike) return gains ? { icon: 'trend', text: gains } : undefined;
    const when = `${ago(at) === 'прошлый раз' ? 'в прошлый раз' : ago(at)} (${fullDate(at.date)}).`;
    if (p < 0 && gains) return { icon: 'trend', text: `${gains} Всего поднято на ${fmt(-p)} % меньше, чем ${when}` };
    return { icon: p > 0 ? 'trend' : 'chart', head: p ? `Поднято на ${fmt(Math.abs(p))} % ${p > 0 ? 'больше' : 'меньше'}` : `Поднято ${Math.abs(kg - then) < 1 ? '' : 'почти '}столько же`, text: `, ${p ? 'чем' : 'сколько'} ${when} ${gains}` };
  };
  const rowOfKegel = (list: WorkSet[]): Row => { const ex = book.byId.get(list[0].exerciseId); return { id: list[0].exerciseId, name: ex?.name ?? 'Упражнения Кегеля', ex, sets: list, work: list, line: `Подходов ${list.length}, сжатий ${fmt(list.reduce((n, x) => n + x.reps, 0))}` }; };
  return {
    date, name: me?.name, minutes: me?.minutes, count: counted(sets), warm: sets.length - counted(sets), kg, rows, said: said(), sums,
    feats: feats.sort((a, b) => b.rank - a.rank),
    parts: [...new Set(rows.flatMap((r) => (r.ex && counted(r.sets) ? Object.entries(partsOf(worksOf(r.ex))).flatMap(([p, v]) => (v >= 0.4 ? p : [])) : [])))],
    groups: groupSets(sets, book.byId),
    kegel: kegel.length ? rowOfKegel(kegel) : undefined,
  };
}

const SHOWN = 4;
/** Рекорды дня; длинный список сначала короткий. */
function Feats({ day }: { day: Day }) {
  const [all, setAll] = useState(false), { feats, sums } = day, left = all || feats.length <= SHOWN + 1 ? 0 : feats.length - SHOWN;
  if (!feats.length && !sums.length) return null;
  return (
    <section className="hint-strip res-feats" data-tour="rd-feats" aria-label="Рекорды дня">
      <Icon name="trophy" size={20} />
      <div>
        <b>{feats.length > 1 ? 'Рекорды' : 'Рекорд'}</b>
        {(left ? feats.slice(0, SHOWN) : feats).map((f) => { const [now, was] = glue(f.text).split(', раньше '); return <div key={f.name}>{f.name}: <b>{now}</b>{was && <span className="muted">, раньше {was}</span>}</div>; })}
        {left > 0 && <button className="link" onClick={() => (click('tick'), setAll(true))}>Показать ещё {left}</button>}
        {sums.length > 0 && <div className={feats.length ? 'muted' : undefined}>{glue(where('Больше всего поднято за тренировку', sums))}</div>}
      </div>
    </section>
  );
}

/** Окно «Поделиться». Картинка рисуется сразу: iPhone открывает отправку только прямо из нажатия, ждать в нём нельзя. */
function Send({ day, onClose }: { day: Day; onClose: () => void }) {
  const s = useSettings(), [pic, setPic] = useState<{ file: File; url: string } | null>();
  useEffect(() => {
    let url = '', gone = false;
    picture(day, s).then((file) => { if (!gone) setPic({ file, url: (url = URL.createObjectURL(file)) }); }, (e) => { console.error('Картинка не нарисовалась', e); if (!gone) setPic(null); });
    return () => { gone = true; if (url) URL.revokeObjectURL(url); };
  }, [day, s]);
  const after = (ok: Promise<boolean>) => { click('tap'); void ok.then((done) => done && onClose()); };
  return (
    <Popup label="Поделиться итогом" title="Поделиться" className="res-send" onClose={onClose}>
      {pic ? <img src={pic.url} alt={`Картинка с итогами тренировки ${fullDate(day.date)}`} /> : <div className="empty" role="status">{pic === null ? 'Картинка не получилась. Можно отправить текстом.' : 'Готовим картинку…'}</div>}
      <button className="btn" disabled={!pic} onClick={() => pic && after(sendPicture(pic.file))}>Отправить картинку</button>
      <button className="btn ghost" onClick={() => after(sendText(textOf(day, s)))}>Отправить текстом</button>
    </Popup>
  );
}

/** muscle — открыли из фигуры на Главной: упражнения на эту мышцу первыми. */
export function ResultDay({ date, muscle }: { date: string; muscle?: string }) {
  const s = useSettings(), nav = useNav(), book = useBook(), going = useWorkout()?.date === date;
  const [desc, setDesc] = useState(false), [open, setOpen] = useState<number[]>([]), [send, setSend] = useState(false);
  const [picked, setPicked] = useState<WorkSet | null>(null), closePicked = useCallback(() => setPicked(null), []), closeSend = useCallback(() => setSend(false), []);
  const day = useMemo(() => book && dayOf(book, date, s, going), [book, date, s, going]);
  if (!day) return <div className="screen"><Bar title={fullDate(date)} /></div>;
  const { kegel, groups } = day, rows = desc ? [...day.rows].reverse() : [...day.rows], hit = (r: Row) => !!muscle && !!r.ex && usesPart(r.ex, muscle), hits = rows.filter(hit), most = Math.max(1, ...groups.map((g) => g.sets));
  if (hits.length) rows.sort((a, b) => Number(hit(b)) - Number(hit(a)));
  const row = (r: Row) => {
    const on = open.includes(r.id);
    return (
      <div key={r.id} className={'res-ex' + (!hits.length ? '' : hit(r) ? ' ex-hit' : ' ex-dim')}>
        <button className="item" aria-expanded={on} onClick={() => (click('tick'), setOpen(on ? open.filter((x) => x !== r.id) : [...open, r.id]))}>
          {r.ex ? <ExercisePicture ex={r.ex} /> : <span className="ex-pic"><GroupPicture id="all" /></span>}
          <span className="grow">
            <span className="res-text"><b>{r.name}</b><span>{glue(r.line)}</span>{r.diff && <span className="muted">{glue(r.diff.was)}</span>}</span>
            {r.diff?.badge && <span className={'badge' + (r.diff.good ? '' : ' calm')}>{r.diff.badge}</span>}
          </span>
        </button>
        {on && (
          <div className="res-sets">
            <SetList sets={r.sets} ex={r.ex} onTap={r.ex && setPicked} best={r.feat === undefined ? undefined : new Set([r.feat])} />
            {r.ex && <button className="res-card" onClick={() => nav.push({ s: 'exercise', id: r.id })}>Открыть карточку упражнения<Icon name="chev" size={18} /></button>}
          </div>
        )}
      </div>
    );
  };
  return (
    <div className="screen">
      <Bar
        title={fullDate(date)}
        right={rows.length > 0 && (
          <>
            <TourButton id="resultDay" />
            {rows.length > 1 && <button className={'icon-btn' + (desc ? ' on' : '')} aria-label="Обратный порядок" aria-pressed={desc} onClick={() => (click('tick'), setDesc(!desc))}><Icon name="swap" size={20} /></button>}
            <button className="icon-btn" data-tour="rd-share" aria-label="Поделиться" aria-haspopup="dialog" onClick={() => (click('tap'), setSend(true))}><Icon name="share" size={21} /></button>
          </>
        )}
      />
      <div className="body">
        {day.name && <div className="res-name">{day.name}</div>}
        {!rows.length && !kegel && <div className="card empty">В этот день записей нет.</div>}
        {rows.length > 0 && <Tiles tour="rd-sum" list={[!!day.minutes && countTile(some(day.minutes, 'минута', 'минуты', 'минут')), { ...countTile(setsText(day.count)), more: day.warm ? `и ${some(day.warm, 'разминочный', 'разминочных', 'разминочных')}` : undefined }, kgTile(day.kg, s)]} />}
        {muscle && (
          <div className="muscle-info">
            <div className="row-between"><b>{PART_NAMES[muscle] ?? 'Мышца'}</b><b style={{ color: 'var(--pick)' }}>{setsText(hits.reduce((n, r) => n + counted(r.sets), 0))}</b></div>
            <div className="muted" style={{ fontSize: 13 }}>{hits.length ? 'Упражнения на эту мышцу выделены и стоят первыми.' : 'В этот день нагрузки на неё почти не было.'}</div>
          </div>
        )}
        {day.said && <div className="hint-strip" data-tour="rd-said"><Icon name={day.said.icon} size={20} /><div>{day.said.head && <b>{day.said.head}</b>}{day.said.text}</div></div>}
        <Feats day={day} />
        {(rows.length > 0 || kegel) && (
          <>
            <div className={`${listClass(rows.flatMap((r) => r.ex ?? []))} res-rows`} data-tour="rd-list">{rows.map(row)}{kegel && row(kegel)}</div>
            <div className="faint res-note">{open.length ? 'Нажмите на подход, чтобы изменить его.' : 'Нажмите на упражнение, чтобы открыть подходы.'}</div>
          </>
        )}
        {day.parts.length > 0 && (
          <div className="card" data-tour="rd-body">
            <MusclePair muscles={day.parts} size={240} />
            {groups.length > 0 && (
              <>
                <b className="res-head">Подходы на мышцы</b>
                <div className="res-bars">
                  {groups.map((g) => <Bars key={g.group} name={groupById(g.group)?.name ?? ''} n={g.sets} most={most} />)}
                </div>
                <div className="faint res-note">Если мышца только помогает, подход считается за половину.</div>
              </>
            )}
          </div>
        )}
      </div>
      {picked && <SetEditor set={picked} sets={(picked.exerciseId === kegel?.id ? kegel : day.rows.find((r) => r.id === picked.exerciseId))?.sets ?? [picked]} onClose={closePicked} />}
      {send && <Send day={day} onClose={closeSend} />}
    </div>
  );
}
const Bars = ({ name, n, most }: { name: string; n: number; most: number }) => <><span>{name}</span><span className="res-bar" aria-hidden="true"><i style={{ width: `${(n / most) * 100}%` }} /></span><b>{fmt(n)}</b></>;
