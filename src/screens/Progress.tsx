// Графики результатов по упражнениям и рекорды. Считаются из общей книги записей; разминочные подходы не в счёт.
import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Exercise, type WorkSet } from '../data/db';
import { useBook, type Book } from '../data/book';
import { groupById, GROUPS, iconGroup } from '../data/catalog';
import { addDays, fullDate, today } from '../data/dates';
import { forTime, loadOf, trackOf, type Track } from '../data/kind';
import { lifted } from '../data/lift';
import { bestsOf, judge, power } from '../data/records';
import { clock, distText, lasts, liftedText, lineOf, madeBy, massText, repsText, setShort, setText } from '../data/say';
import { fromDist, fromMass, toDist, toMass, useSettings, type Settings } from '../data/settings';
import { LOAD_GROUPS } from '../body/works';
import { Big, LineChart } from '../components/LineChart';
import { Popup } from '../components/Popup';
import { Bar, Icon, useNav } from '../nav';
import { click } from '../sound';
import { TourButton } from '../tour/Tour';
import { ExercisePicture } from './Exercises';
import './progress.css';

/** Упражнение и его рабочие подходы, от старых к новым. */
interface Done { ex: Exercise; sets: WorkSet[] }
let doneFor: Book | undefined, done: Done[] = [];
/** Всё, что делали: последнее упражнение — первым. Без разминки и пустых подходов. */
function doneIn(book: Book): Done[] {
  if (doneFor === book) return done;
  const by = new Map<number, WorkSet[]>();
  for (let i = book.sets.length - 1; i >= 0; i--) {
    const x = book.sets[i], list = by.get(x.exerciseId);
    if (x.warm || !(x.reps || x.sec || x.dist)) continue;
    if (list) list.push(x); else by.set(x.exerciseId, [x]);
  }
  doneFor = book;
  done = [...by].flatMap(([id, sets]) => { const ex = book.byId.get(id); return ex ? [{ ex, sets: sets.reverse() }] : []; });
  return done;
}
/** Чем меряли это упражнение: как теперь, а если таких подходов нет — как в последний раз. */
const byOf = ({ ex, sets }: Done): Track => { const t = trackOf(ex); return sets.some((x) => madeBy(x, ex) === t) ? t : madeBy(sets.at(-1)!, ex); };
const lastDate = (d: Done) => d.sets.at(-1)!.date;

// ── Что показать на графике ──

/** Итог одного дня. value — на график, в единицах из настроек; rank — чем больше, тем лучше: по нему выбирают рекорд. */
interface Sum { value: number; rank: number; text: string }
interface Metric {
  id: string;
  name: string;
  of: (day: WorkSet[]) => Sum | undefined;
  /** Значение словами для графика и коротко — для списка и плиток. */
  say: (v: number) => string;
  short?: (v: number) => string;
  time?: boolean;
  /** Пояснение под графиком. */
  about?: string;
  /** Вторая плитка: что показать рядом с рекордом и как подписать этот показатель, если рядом стоит он. */
  mate: string;
  tile: string;
}

function metricsOf(d: Done, by: Track, book: Book, s: Settings): Metric[] {
  const { ex } = d, load = loadOf(ex), kg = (v: number) => massText(fromMass(v, s), s), sum = (day: WorkSet[], f: (x: WorkSet) => number) => day.reduce((a, x) => a + f(x), 0);
  /** Лучший подход дня; из равных — первый. */
  const top = (rank: (x: WorkSet) => number, value: (x: WorkSet) => number, text: (x: WorkSet) => string, fit: (x: WorkSet) => boolean) => (day: WorkSet[]): Sum | undefined => {
    const x = day.filter(fit).reduce<WorkSet | undefined>((a, b) => (a && rank(a) >= rank(b) ? a : b), undefined);
    return x && { value: value(x), rank: rank(x), text: text(x) };
  };
  const whole = (v: number, text: string): Sum | undefined => (v > 0 ? { value: v, rank: v, text } : undefined);
  const MOST = 'за одну тренировку', BEST = 'лучший подход';

  if (by === 'time') return [
    { id: 'best', name: 'Лучший подход', of: top((x) => (forTime(ex) ? -x.sec! : x.sec!), (x) => x.sec!, (x) => setShort(x, ex, s), (x) => !!x.sec), say: lasts, time: true, about: forTime(ex) ? 'Здесь чем меньше времени, тем лучше.' : undefined, mate: 'total', tile: BEST },
    { id: 'total', name: 'Всего', of: (day) => { const v = sum(day, (x) => x.sec ?? 0); return whole(v, lasts(v)); }, say: lasts, time: true, mate: 'best', tile: MOST },
  ];
  if (by === 'dist') {
    // Короткие дистанции — в метрах: 400 м на шкале понятнее, чем 0,4 км.
    const metres = s.distance === 'km' && d.sets.every((x) => (x.dist ?? 0) < 1000), pace = (x: WorkSet) => x.sec! / toDist(x.dist!, s), ran = (x: WorkSet) => !!x.dist && !!x.sec, mi = s.distance === 'mi', perKm = (v: number) => `${clock(v)} мин на ${mi ? 'милю' : 'км'}`;
    return [
      { id: 'far', name: 'Расстояние', of: top((x) => x.dist!, (x) => (metres ? x.dist! : toDist(x.dist!, s)), (x) => setText(x, ex, s), (x) => !!x.dist), say: (v) => distText(metres ? v : fromDist(v, s), s), mate: 'pace', tile: 'дальше всего' },
      { id: 'pace', name: 'Темп', of: top((x) => -pace(x), pace, (x) => perKm(pace(x)), ran), say: perKm, short: clock, time: true, about: `Сколько минут уходит на ${mi ? 'милю' : 'километр'}: меньше — лучше.`, mate: 'far', tile: `лучший темп, мин на ${mi ? 'милю' : 'км'}` },
      { id: 'long', name: 'Время', of: top((x) => x.sec!, (x) => x.sec!, (x) => setText(x, ex, s), ran), say: lasts, time: true, mate: 'far', tile: 'дольше всего' },
    ];
  }
  const assist = load === 'assist', w = (x: WorkSet) => toMass(x.weight, s), loaded = (x: WorkSet) => x.weight > 0, times = (n: number) => `${n} повт`;
  const reps: Metric = { id: 'reps', name: 'Повторения', of: top((x) => x.reps * 1000 + (assist ? -x.weight : x.weight), (x) => x.reps, (x) => (x.weight ? setShort(x, ex, s) : repsText(x.reps)), (x) => x.reps > 0), say: repsText, short: times, mate: assist ? 'help' : 'all', tile: BEST };
  if (assist) return [
    { id: 'help', name: 'Помощь', of: top((x) => x.reps - x.weight * 1000, w, (x) => lineOf([x], ex, s), () => true), say: kg, about: 'Это помощь тренажёра: чем она меньше, тем лучше.', mate: 'reps', tile: 'самая маленькая помощь' },
    reps,
  ];
  if (load === 'body' || !d.sets.some(loaded)) return [
    reps,
    { id: 'all', name: 'Всего за раз', of: (day) => { const v = sum(day, (x) => x.reps); return whole(v, repsText(v)); }, say: repsText, short: times, mate: 'reps', tile: MOST },
    { id: 'plus', name: 'Доп. вес', of: top((x) => x.weight * 1000 + x.reps, w, (x) => setShort(x, ex, s), loaded), say: kg, mate: 'reps', tile: 'самый большой доп. вес' },
  ];
  const one = (x: WorkSet) => power(x.reps, x.weight), round = (v: number) => liftedText(fromMass(v, s), s);
  return [
    { id: 'kg', name: 'Рабочий вес', of: top((x) => x.weight * 1000 + x.reps, w, (x) => setShort(x, ex, s), loaded), say: kg, mate: 'power', tile: 'самый большой вес' },
    { id: 'power', name: 'Сила', of: top(one, (x) => toMass(one(x), s), (x) => `≈ ${liftedText(one(x), s)}`, (x) => one(x) > 0), say: round, short: (v) => `≈ ${round(v)}`, about: 'Сила — какой вес вы подняли бы один раз, примерно.', mate: 'kg', tile: 'сила: вес на один раз' },
    { id: 'sum', name: 'Поднято', of: (day) => { const v = lifted(day, book.byId, book.on); return whole(toMass(v, s), liftedText(v, s)); }, say: round, about: 'Поднято — вес × повторения за всю тренировку.', mate: 'power', tile: MOST },
  ];
}

// ── Графики результатов ──

const SPANS = [{ name: 'Месяц', days: 31 }, { name: '3 месяца', days: 92 }, { name: 'Год', days: 366 }, { name: 'Всё', days: 0 }];
const inSpan = <T extends { date: string }>(list: T[], i: number) => { const { days } = SPANS[i], since = days ? addDays(today(), -days) : ''; return list.filter((p) => p.date >= since); };

/** id — упражнение, с которого открыть (из карточки). */
export function Progress({ id }: { id?: number }) {
  const nav = useNav(), book = useBook(), all = book && doneIn(book), list = useMemo(() => all?.filter((d) => !d.ex.gone), [all]);
  const [exId, setEx] = useState(id), [open, setOpen] = useState(false);
  const [metric, setMetric] = useState(''), [span, setSpan] = useState<{ i: number; ex: number } | null>(null);
  if (exId === undefined && list?.length) setEx(list[0].ex.id); // последнее, что делали; дальше меняет только человек
  const now = all?.find((d) => d.ex.id === exId), bare = useLiveQuery(() => (exId === undefined ? undefined : db.exercises.get(exId)), [exId]), ex = now?.ex ?? bare;
  return (
    <div className="screen">
      <Bar className="bar-ex" title="Графики результатов" right={<><TourButton id="graph" />{ex && <button className="icon-btn" aria-label={`Открыть упражнение: ${ex.name}`} onClick={() => nav.push({ s: 'exercise', id: ex.id })}><Icon name="dumbbell" /></button>}</>} />
      {book && list && (
        <div className="body">
          {(ex || list.length > 0) && (
            <button className="input gph-pick" data-tour="gph-pick" aria-haspopup="dialog" aria-label={`Упражнение: ${ex?.name ?? 'выбрать'}`} onClick={() => (click('tick'), setOpen(true))}>
              <span>{ex?.name ?? 'Выберите упражнение'}</span><Icon name="down" size={18} />
            </button>
          )}
          {now ? <Graph key={now.ex.id} of={now} book={book} metric={metric} setMetric={setMetric} span={span && (span.ex === now.ex.id ? { i: span.i } : { i: span.i, try: true })} setSpan={(i) => setSpan({ i, ex: now.ex.id })} />
            : <div className="empty">{list.length || ex ? 'В этом упражнении подходов пока нет. Запишите хотя бы один — здесь появится график.' : 'Запишите подходы хотя бы в одном упражнении — здесь появится график.'}</div>}
        </div>
      )}
      {open && list && <Picker list={list} now={exId} onPick={(i) => { click('tick'); setEx(i); setOpen(false); }} onClose={() => setOpen(false)} />}
    </div>
  );
}

const plain = (t: string) => t.toLowerCase().replace(/ё/g, 'е').trim();
function Picker({ list, now, onPick, onClose }: { list: Done[]; now?: number; onPick: (id: number) => void; onClose: () => void }) {
  const [q, setQ] = useState(''), many = list.length > 12, found = q ? list.filter((d) => plain(d.ex.name).includes(plain(q))) : list;
  return (
    <Popup label="Выбор упражнения" title="Упражнение" className={'gph-pop' + (many ? ' tall' : '')} onClose={onClose}>
      {many && (
        <div className="search">
          <input className="input" type="search" enterKeyHint="search" autoCorrect="off" spellCheck={false} placeholder="Название" aria-label="Поиск по названию" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
          {q && <button className="search-x" aria-label="Стереть запрос" onMouseDown={(e) => e.preventDefault()} onClick={() => setQ('')}>×</button>}
        </div>
      )}
      <div className="list pics">
        {found.map((d) => (
          <button className="item" key={d.ex.id} aria-current={d.ex.id === now || undefined} onClick={() => onPick(d.ex.id)}>
            <ExercisePicture ex={d.ex} />
            <span className="grow">{d.ex.name}<div className="sub">последний раз {fullDate(lastDate(d))}</div></span>
            {d.ex.id === now && <span className="gph-on"><Icon name="check" size={20} /></span>}
          </button>
        ))}
        {!found.length && <div className="empty">Такого упражнения в записях нет.</div>}
      </div>
    </Popup>
  );
}

function Graph({ of, book, metric, setMetric, span, setSpan }: {
  of: Done; book: Book; metric: string; setMetric: (id: string) => void;
  /** Выбранный срок. try — его выбрали в другом упражнении: подойдёт, если здесь в нём есть что показать. */
  span: { i: number; try?: boolean } | null; setSpan: (i: number) => void;
}) {
  const nav = useNav(), s = useSettings(), { ex, sets } = of;
  /** Показатели, по которым есть что показать, с точками по дням и рекордом. */
  const { days, metrics } = useMemo(() => {
    const byDate = new Map<string, WorkSet[]>();
    for (const x of sets) { const l = byDate.get(x.date); if (l) l.push(x); else byDate.set(x.date, [x]); }
    const by = byOf(of), days = [...byDate].map(([date, sets]) => ({ date, sets }));
    return { days, metrics: metricsOf(of, by, book, s).flatMap((m) => {
      const list = days.flatMap(({ date, sets }) => { const p = m.of(sets.filter((x) => madeBy(x, ex) === by)); return p ? [{ date, ...p }] : []; });
      return list.length ? [{ ...m, short: m.short ?? m.say, list, best: list.reduce((a, p) => (p.rank > a.rank ? p : a)) }] : [];
    }) };
  }, [of, book, s]); // eslint-disable-line react-hooks/exhaustive-deps
  const m = metrics.find((x) => x.id === metric) ?? metrics[0], mate = metrics.find((x) => x.id === m?.mate) ?? metrics.find((x) => x !== m);
  const fits = (i: number) => !!m && inSpan(m.list, i).length > 1, i = span && (!span.try || fits(span.i)) ? span.i : [1, 2].find(fits) ?? 3;
  const points = useMemo(() => (m ? inSpan(m.list, i).map((p) => ({ date: p.date, value: p.value, text: p.text, best: p === m.best })) : []), [m, i]);
  if (!m) return <Days days={days} what={({ sets }) => lineOf(sets, ex, s)} />;
  const note = points.length !== 1 ? '' : m.list.length === 1 ? 'Линия появится после второй тренировки.' : 'За этот срок одна тренировка. Выберите срок побольше.';
  /** Подходы дня: вес уже стоит справа — слева хватит повторений. */
  const what = ({ sets }: Day) => {
    const same = sets.every((x) => madeBy(x, ex) === 'reps' && x.weight === sets[0].weight), aside = !sets[0].weight || m.id === 'kg' || m.id === 'help';
    return same && aside && (loadOf(ex) !== 'assist' || m.id === 'help') ? [...sets.slice(0, -1).map((x) => x.reps), repsText(sets.at(-1)!.reps)].join(', ') : lineOf(sets, ex, s);
  };
  const values = new Map(m.list.map((p) => [p.date, m.short(p.value)]));
  return (
    <>
      <div className="seg gph-seg" data-tour="gph-metric" role="group" aria-label="Что показать">
        {metrics.map((x) => <button key={x.id} aria-pressed={x === m} onClick={() => (click('tick'), setMetric(x.id))}>{x.name}</button>)}
      </div>
      <div className="gph-spans" data-tour="gph-span" role="group" aria-label="За какой срок">
        {SPANS.map((x, n) => <button key={x.name} aria-pressed={n === i} onClick={() => (click('tick'), setSpan(n))}>{x.name}</button>)}
      </div>
      <section className="card gph-chart" data-tour="gph-chart">
        {points.length ? <LineChart points={points} format={m.say} time={m.time} label={`${ex.name}, ${m.name.toLowerCase()}`} />
          : <div className="empty">За этот срок показать нечего: последний раз — {fullDate(m.list.at(-1)!.date)}. Выберите срок побольше.</div>}
        {(m.about || note) && <div className="muted gph-about">{[m.about, note].filter(Boolean).join(' ')}</div>}
      </section>
      <div className="grid2" data-tour="gph-best">
        <button className="stat gph-tile" aria-label={`Рекорд: ${m.short(m.best.value)}, ${fullDate(m.best.date)}. Открыть тренировку`} onClick={() => nav.push({ s: 'resultDay', date: m.best.date })}>
          <Num cup text={m.short(m.best.value)} />
          <span className="muted">рекорд, {fullDate(m.best.date)}</span>
        </button>
        {mate && <div className="stat gph-tile"><Num text={mate.short(mate.best.value)} /><span className="muted">{mate.tile}</span></div>}
      </div>
      <Days days={days} what={what} value={(date) => values.get(date)} />
    </>
  );
}

/** Число в плитке. У длинного («124,5 фунта») единица мельче: всё помещается в одну строку. */
const Num = ({ text, cup }: { text: string; cup?: boolean }) => <span className={'num' + (text.length > 8 ? ' long' : '')}>{cup && <Icon name="trophy" size={20} />}<span><Big text={text} /></span></span>;

interface Day { date: string; sets: WorkSet[] }
/** Тренировки с этим упражнением, новые — первыми. */
function Days({ days, what, value }: { days: Day[]; what: (d: Day) => string; value?: (date: string) => string | undefined }) {
  const nav = useNav(), [limit, setLimit] = useState(10), left = days.length - limit;
  return (
    <>
      <div className="card flush list" data-tour="gph-list">
        {days.slice(-limit).reverse().map((d) => (
          <button className="item" key={d.date} onClick={() => nav.push({ s: 'resultDay', date: d.date })}>
            <span className="grow">{fullDate(d.date)}<div className="sub">{what(d)}</div></span>
            <span className="num gph-val">{value?.(d.date)}</span>
          </button>
        ))}
      </div>
      {left > 0 && <button className="btn ghost" onClick={() => setLimit(limit + 30)}>Показать ещё ({left})</button>}
    </>
  );
}

// ── Мои рекорды ──

interface Best { ex: Exercise; group: string; main: string; date: string; more: string; /** Последний рекорд за месяц. */ fresh?: { date: string; text: string } }

/** Лучшее в каждом упражнении и рекорды последних 30 дней. */
function recordsOf(book: Book, s: Settings) {
  const month = addDays(today(), -29);
  let count = 0, compared = false;
  const list = doneIn(book).filter((d) => !d.ex.gone).flatMap((d): Best[] => {
    const { ex, sets } = d, by = byOf(d), b = bestsOf(sets, ex), top = by === 'time' ? b.time : by === 'dist' ? b.dist : (b.weight ?? b.reps);
    if (!top) return [];
    // Сравнивать хватает с первым подходом и с лучшим на каждом весе и расстоянии: остальные рекорда не решают.
    const first = new Map<string, WorkSet>(), tops = new Map<string, WorkSet>(), when = new Set<string>();
    let fresh: Best['fresh'];
    for (const x of sets) {
      if (x.date >= month) { const feat = judge([...first.values(), ...tops.values()], x, ex, s); if (feat && feat.kind !== 'power') { when.add(x.date); fresh = { date: x.date, text: feat.text }; } }
      const kind = madeBy(x, ex), key = `${kind} ${x.weight} ${x.dist}`, was = tops.get(key);
      if (!first.has(kind)) first.set(kind, x);
      if (!was || x.reps > was.reps || (x.dist ? (x.sec || Infinity) < (was.sec || Infinity) : (x.sec ?? 0) > (was.sec ?? 0))) tops.set(key, x);
    }
    count += when.size;
    compared ||= sets[0].date < sets.at(-1)!.date;
    const more = by === 'dist' ? [b.pace && `лучший темп ${clock(b.pace.sec! / toDist(b.pace.dist!, s))} мин на ${s.distance === 'mi' ? 'милю' : 'км'}`]
      : by === 'reps' ? [b.power && `сила ≈ ${liftedText(b.power.kg, s)}`, b.day && `за тренировку ${liftedText(b.day.kg, s)}`, b.reps && b.reps.reps > top.reps && `больше всего — ${repsText(b.reps.reps)}`] : [];
    return [{ ex, group: iconGroup(ex.groups), main: (by === 'reps' && (loadOf(ex) === 'assist' || top.weight) ? lineOf([top], ex, s) : setText(top, ex, s)).replace('× ', '×\u00a0'), date: top.date, more: more.filter(Boolean).join(', '), fresh }];
  });
  const at = (r: Best) => (r.fresh && r.fresh.date > r.date ? r.fresh.date : r.date);
  return { list: list.sort((a, b) => at(b).localeCompare(at(a))), count, compared };
}

const ORDER = [...LOAD_GROUPS, ...GROUPS.map((g) => g.id).filter((g) => !LOAD_GROUPS.includes(g))];

export function Records() {
  const s = useSettings(), book = useBook(), [by, setBy] = useState<'new' | 'muscle'>('new');
  const all = useMemo(() => book && recordsOf(book, s), [book, s]);
  if (!all) return <div className="screen"><Bar title="Мои рекорды" /></div>;
  const { list, count, compared } = all, groups = ORDER.flatMap((g) => { const rows = list.filter((r) => r.group === g); return rows.length ? [{ g, rows }] : []; });
  return (
    <div className="screen">
      <Bar title="Мои рекорды" right={list.length > 0 && <TourButton id="records" />} />
      <div className="body">
        {!list.length ? <div className="empty">Рекордов пока нет. Откройте любое упражнение и запишите подход — лучший результат появится здесь.</div> : (
          <>
            <div className="hint-strip rec-sum" data-tour="rec-sum"><Icon name="trophy" size={22} /><div>{count ? <>За 30 дней новых рекордов: <b>{count}</b></> : compared ? 'За 30 дней новых рекордов нет.' : 'Новые рекорды начнутся со второй тренировки: первую не с чем сравнить.'}</div></div>
            <div className="seg" data-tour="rec-by" role="group" aria-label="Порядок">
              {([['new', 'Недавние'], ['muscle', 'По мышцам']] as const).map(([id, name]) => <button key={id} aria-pressed={by === id} onClick={() => (click('tick'), setBy(id))}>{name}</button>)}
            </div>
            <div className="rec-groups" data-tour="rec-list">
              {by === 'new' ? <Rows list={list} /> : groups.map(({ g, rows }) => <section key={g} aria-label={groupById(g)?.name}><div className="sect-label">{groupById(g)?.name ?? 'Остальные'}</div><Rows list={rows} /></section>)}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function Rows({ list }: { list: Best[] }) {
  const nav = useNav(), fresh = addDays(today(), -13);
  return (
    <div className="card flush list pics rec-list">
      {list.map((r) => {
        const isNew = !!r.fresh && r.fresh.date >= fresh, other = isNew && r.fresh!.date !== r.date, mark = <span className="badge">новый</span>;
        return (
          <button className="item" key={r.ex.id} onClick={() => nav.push({ s: 'progress', id: r.ex.id })}>
            <ExercisePicture ex={r.ex} />
            <span className="grow">
              <span className="rec-name">{r.ex.name}</span>
              <span className="num rec-main">{r.main}</span>
              <span className="sub">{fullDate(r.date)}{isNew && !other && mark}</span>
              {r.more && <span className="sub">{r.more}</span>}
              {other && <span className="sub">{fullDate(r.fresh!.date)}{mark}<br />{r.fresh!.text}</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}
