import { lazy, Suspense, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { BodyMap, FlatFigure, PART_NAMES } from '../body/BodyMap';
import { partsOf, usesPart, type Levels } from '../body/works';
import { useBook, type Book } from '../data/book';
import { GROUPS, groupShort } from '../data/catalog';
import { addDays, fullDate, parseIso, today, weekStart } from '../data/dates';
import { db } from '../data/db';
import { daysAgo, dueLevels, dueOf, ready, DUE_GROUPS } from '../data/due';
import { groupSets, kgOf, trained, type Trained } from '../data/history';
import { isLight, lightDue, lightLater, startLight, stopLight, useLight, weeksInRow } from '../data/light';
import { nextDate, useCourses, type Course } from '../data/next';
import { liftedText, setsText, some, timesText } from '../data/say';
import { fmt, massLabel, toMass, useSettings } from '../data/settings';
import { exerciseCount, muscleLevels, sinceDays, weekly, workoutDates } from '../data/stats';
import { tipOfDay } from '../data/tips';
import { current, finishWorkout, minutesOf, startWorkout, useMinute, useTasks, useWorkout, type Workout } from '../data/workout';
import { Icon, useNav } from '../nav';
import { click } from '../sound';
import { TourButton } from '../tour/Tour';
import { ExercisePicture } from './Exercises';
import './home.css';

const daysText = (n: number) => some(n, 'день', 'дня', 'дней');
const ago = (date: string) => { const n = daysAgo(date); return n === 0 ? 'сегодня' : n === 1 ? 'вчера' : `${daysText(n)} назад`; };

const Body3D = lazy(() => import('../body/Body3D').catch((e) => { console.error('Фигура не скачалась', e); return { default: FlatFigure as typeof import('../body/Body3D').default }; }));
/** Фигура — объёмная, из 3D-модели. Пока модель грузится, на её месте такая же нарисованная. */
function Figure({ levels, info, onPick }: { levels?: Levels; info?: (part: string) => string | undefined; onPick?: (part: string | null) => void }) {
  return (
    <Suspense fallback={<BodyMap muscles={[]} levels={levels && partsOf(levels)} size={340} interactive info={info} />}>
      <Body3D levels={levels} info={info} onPick={onPick} size={340} />
    </Suspense>
  );
}

/** Тренировка идёт: сколько сделано, вернуться к ней или закончить. */
function Live({ book, work }: { book: Book; work: Workout }) {
  const nav = useNav(), s = useSettings(), tasks = useTasks(work.dayId) ?? [];
  const day = useLiveQuery(async () => (work.dayId ? await db.days.get(work.dayId) : undefined), [work.dayId]);
  const sets = current(book.sets, work).filter((x) => !x.warm), kg = kgOf(book, sets), done = tasks.filter((t) => t.done >= t.need).length, last = current(book.sets, work).at(-1)?.exerciseId;
  const go = () => { click('tap'); nav.push(day ? { s: 'day', id: day.id } : { s: 'exercise', id: last! }); };
  const finish = async () => { const date = await finishWorkout(); if (date) nav.push({ s: 'resultDay', date }); };
  return (
    <section className="card live" data-tour="home-live" aria-label="Тренировка идёт">
      <div className="row-between">
        <b>Тренировка идёт{day ? `: ${day.name}` : ''}</b>
        <span className="muted" style={{ fontSize: 13, whiteSpace: 'nowrap' }}>{minutesOf(work)} мин</span>
      </div>
      {tasks.length > 0 && <div className="work-bar"><i style={{ width: `${(done / tasks.length) * 100}%` }} /></div>}
      <div className="muted" style={{ fontSize: 13 }}>
        {tasks.length > 0 ? `Готово упражнений: ${done} из ${tasks.length}` : timesText(exerciseCount(sets))}{sets.length ? `, ${setsText(sets.length)}` : ''}{kg ? `, поднято ${liftedText(kg, s)}` : ''}
      </div>
      {(day || last !== undefined) && <button className="btn" onClick={go}><Icon name="play" size={20} />Продолжить</button>}
      <button className="link" style={{ alignSelf: 'center', margin: '-4px 0 -8px' }} onClick={() => void finish()}>Завершить тренировку</button>
    </section>
  );
}

/** Какой день программы следующий и когда. */
function Next({ book, courses }: { book: Book; courses: Course[] }) {
  const nav = useNav(), { remindDays } = useSettings();
  const course = courses.find((c) => c.current), d = course?.days.find((x) => x.next);
  if (!course || !d) return null;
  const did = book.sets.some((x) => x.date === today()), when = nextDate(remindDays, did), soon = when === today();
  return (
    <section className="card next" data-tour="home-next" aria-label="Следующая тренировка">
      <div className="row-between next-head">
        <span>Следующая тренировка</span>
        {when && <span className={soon ? 'on' : ''}>{soon ? 'сегодня' : when === addDays(today(), 1) ? 'завтра' : `${parseIso(when).toLocaleDateString('ru-RU', { weekday: 'short' })}, ${fullDate(when)}`}</span>}
      </div>
      <button className="next-day" onClick={() => (click('tap'), nav.push({ s: 'day', id: d.day.id }))}>
        <span><b>{d.day.name}</b>{courses.length > 1 && <>{course.program.name}<br /></>}{timesText(d.items.length)}{courses.length > 1 ? ', ' : <br />}около {d.minutes} мин</span>
        <span className="next-pics">{d.items.slice(0, 3).map(({ it, ex }) => ex && <ExercisePicture key={it.id} ex={ex} />)}</span>
      </button>
      <button className={'btn' + (did ? ' ghost' : '')} onClick={() => { click('tap'); startWorkout(d.day.id); nav.push({ s: 'day', id: d.day.id }); }}><Icon name="play" size={20} />Начать тренировку</button>
    </section>
  );
}

/** Неделя с понедельника: были ли тренировки. Нажатие открывает итоги дня. */
function Week({ list }: { list: Trained[] }) {
  const nav = useNav(), now = today(), from = weekStart(now), was = new Set(list.map((t) => t.date));
  return (
    <div className="week" data-tour="home-week">
      {['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'].map((name, i) => {
        const d = addDays(from, i), done = was.has(d), cls = [done && 'done', d === now && 'now'].filter(Boolean).join(' ');
        return done
          ? <button key={d} className={cls} aria-label={`${fullDate(d)}: тренировка была, открыть итоги`} onClick={() => (click('tap'), nav.push({ s: 'resultDay', date: d }))}>{name}<i><Icon name="check" size={18} /></i></button>
          : <div key={d} className={cls} aria-label={`${fullDate(d)}: тренировки ${d < now ? 'не было' : 'пока нет'}`}>{name}<i>{parseIso(d).getDate()}</i></div>;
      })}
    </div>
  );
}

/** Лёгкая неделя: предложить, когда пора, и напомнить, пока она идёт. */
function LightWeek({ list }: { list: Trained[] }) {
  const { until } = useLight();
  if (isLight()) return (
    <section className="card light-week" data-tour="home-light">
      <b><Icon name="moon" size={18} />Лёгкая неделя до {fullDate(until!)}</b>
      <span className="muted">Веса прежние, подходов вдвое меньше, чем в плане. Счётчик подходов в тренировке это уже учитывает.</span>
      <div><button className="link" onClick={() => (click('tap'), stopLight())}>Закончить раньше</button></div>
    </section>
  );
  if (!lightDue(list)) return null;
  return (
    <section className="card light-week" data-tour="home-light">
      <b><Icon name="moon" size={18} />Пора на лёгкую неделю</b>
      <span className="muted">Вы занимаетесь {some(weeksInRow(list), 'неделю', 'недели', 'недель')} подряд. Неделя с теми же весами, но вдвое меньшим числом подходов снимет усталость: после неё сила обычно растёт быстрее.</span>
      <div className="row-between"><button className="link" onClick={() => (click('tap'), startLight())}>Начать лёгкую неделю</button><button className="link" onClick={() => (click('tick'), lightLater())}>Не сейчас</button></div>
    </section>
  );
}

const SPANS = [['last', 'Последняя'], ['7', 'Неделя'], ['30', 'Месяц'], ['all', 'Всё время']] as const;
type Span = (typeof SPANS)[number][0];
/** Голова, кисти, колени и стопы — не мышцы, подходов по ним не считаем. */
const isMuscle = (part: string) => !['head', 'hand', 'knee', 'foot'].includes(part);

/** Фигура: какие мышцы работали, а по кнопке — какие уже отдохнули. */
function Muscles({ book, last }: { book: Book; last: string }) {
  const nav = useNav(), s = useSettings(), day = today(), [span, setSpan] = useState<Span>('last'), [rest, setRest] = useState(false), [part, setPart] = useState<string | null>(null);
  const sets = useMemo(() => (span === 'last' ? book.sets.filter((x) => x.date === last) : span === 'all' ? book.sets : sinceDays(book.sets, Number(span))).filter((x) => !x.warm), [book, span, last, day]);
  const due = useMemo(() => dueOf(book), [book, day]), levels = useMemo(() => (rest ? dueLevels(due) : muscleLevels(sets, book.byId)), [rest, due, sets, book]);
  const lifted = (list: typeof sets) => { const kg = kgOf(book, list); return kg ? liftedText(kg, s) : setsText(list.length); };
  const on = (p: string) => (x: (typeof sets)[number]) => { const e = book.byId.get(x.exerciseId); return !!e && usesPart(e, p); };
  const lastOf = (p: string) => book.sets.findLast((x) => !x.warm && on(p)(x))?.date;
  const info = (p: string) => {
    if (!isMuscle(p)) return undefined;
    if (rest) { const d = lastOf(p); return d ? `Последний раз: ${ago(d)}` : 'Ещё не тренировали'; }
    const n = sets.filter(on(p)).length, when = span === 'last' ? 'в последней тренировке' : 'за период';
    return n ? `${setsText(n)} ${when}` : `Нет подходов ${when}`;
  };
  const muscle = part && isMuscle(part) ? part : null, mine = muscle && !rest ? sets.filter(on(muscle)) : [], mineLast = mine.at(-1)?.date;
  const exs = [...new Set(mine.map((x) => x.exerciseId))].map((id) => ({ id, name: book.byId.get(id)?.name ?? 'Упражнение', sets: mine.filter((x) => x.exerciseId === id) }));
  const group = muscle && GROUPS.find((g) => g.muscles.includes(muscle)), worked = muscle && rest ? lastOf(muscle) : undefined;
  const all = groupSets(sets, book.byId), total = all.reduce((n, g) => n + g.sets, 0) || 1, idle = due.filter((d) => ready(d) > 0);
  return (
    <section className="card avatar" aria-label={rest ? 'Что пора тренировать' : 'Какие мышцы работали'}>
      <div className="seg" data-tour="home-spans">
        {SPANS.map(([id, name]) => <button key={id} aria-pressed={!rest && span === id} onClick={() => (click('tick'), setSpan(id), setRest(false))}>{name}</button>)}
      </div>
      <div className="figure" data-tour="home-figure">
        <Figure levels={levels} onPick={setPart} info={info} />
        <button className="chip due" data-tour="home-due" aria-pressed={rest} onClick={() => (click('tick'), setRest(!rest))}>Что пора?</button>
      </div>
      {muscle ? (
        <div className="muscle-info" aria-live="polite">
          {rest ? (
            <div className="muted" style={{ fontSize: 14 }}>{PART_NAMES[muscle] ?? 'Мышца'}: {worked ? <>последний раз {fullDate(worked)}, <span style={{ whiteSpace: 'nowrap' }}>{ago(worked)}</span></> : 'ещё не тренировали'}</div>
          ) : (
            <div className="row-between" style={{ fontSize: 13 }}>
              <span className="muted">{PART_NAMES[muscle] ?? 'Мышца'}: {mine.length ? `${timesText(exs.length)}, ${setsText(mine.length)}` : 'нет подходов'}</span>
              {mine.length > 0 && <span className="num" style={{ color: 'var(--pick)', whiteSpace: 'nowrap' }}>{lifted(mine)}</span>}
            </div>
          )}
          {exs.length > 0 && (
            <div className="list" style={{ fontSize: 14 }}>
              {exs.map((e) => <div className="row-between" key={e.id}><span>{e.name}</span><span className="muted num" style={{ fontSize: 13, whiteSpace: 'nowrap' }}>{setsText(e.sets.length)}</span></div>)}
            </div>
          )}
          {mineLast && <button className="btn ghost" onClick={() => nav.push({ s: 'resultDay', date: mineLast, muscle })}>Открыть итоги за {fullDate(mineLast)}</button>}
          {!mineLast && group && <button className="btn ghost" onClick={() => nav.push({ s: 'group', id: group.id })}>Упражнения на эту мышцу</button>}
        </div>
      ) : rest ? (
        <>
          <b style={{ fontSize: 14 }}>{idle.length ? 'Дольше всего отдыхают' : 'Все мышцы недавно работали, им нужен отдых'}</b>
          {idle.length > 0 && <div className="chips">{idle.slice(0, 6).map((d) => <button className="chip" key={d.group} onClick={() => (click('tap'), nav.push({ s: 'group', id: d.group }))}>{groupShort(d.group)} · {d.days === undefined ? 'ещё не было' : daysText(d.days)}</button>)}</div>}
          <div className="muted" style={{ fontSize: 13 }}>Чем ярче мышца, тем дольше она отдыхает. Первые два дня она восстанавливается и не светится.{idle.length > 0 && ' Нажмите на мышцу в списке, чтобы выбрать упражнение.'}</div>
        </>
      ) : (
        <>
          <div className="row-between" data-tour="home-sum" style={{ fontSize: 13.5 }}>
            <span className="muted">{span === 'last' ? fullDate(last) : `Тренировок: ${workoutDates(sets).length}`}, упражнений: {exerciseCount(sets)}</span>
            <span className="num" style={{ color: 'var(--accent)', whiteSpace: 'nowrap' }}>{lifted(sets)}</span>
          </div>
          {all.length > 0 && <div className="chips" data-tour="home-share">{all.slice(0, 5).map((g) => <span className="chip" key={g.group}>{groupShort(g.group)} · {Math.round((g.sets / total) * 100)} %</span>)}</div>}
          <div className="muted" style={{ fontSize: 13 }}>Чем ярче мышца, тем больше на неё пришлось нагрузки.</div>
          {span === 'last' && <button className="link" data-tour="home-open" style={{ alignSelf: 'flex-start', margin: '-8px 0 -10px' }} onClick={() => nav.push({ s: 'resultDay', date: last })}>Открыть тренировку</button>}
        </>
      )}
    </section>
  );
}

/** Сколько подходов досталось каждой мышце за семь дней и хватает ли этого для роста. */
function Volume({ book }: { book: Book }) {
  const list = groupSets(sinceDays(book.sets, 7), book.byId);
  if (!list.length) return null;
  const rows = [...list, ...DUE_GROUPS.filter((g) => !list.some((x) => x.group === g)).map((group) => ({ group, sets: 0 }))], max = Math.max(24, ...rows.map((r) => r.sets)), at = (n: number) => `${(n / max) * 100}%`;
  return (
    <section className="card" data-tour="home-volume" aria-label="Подходы на мышцу за неделю">
      <b>Подходы на мышцу за 7 дней</b>
      <div className="muted" style={{ fontSize: 13, marginTop: 2 }}>Рамка — ориентир для роста, 10–20 подходов. Помогающим мышцам засчитана половина.</div>
      <div className="volume">
        {rows.map((r) => [
          <span key={r.group} className={r.sets ? '' : 'none'}>{groupShort(r.group)}</span>,
          <span key={r.group + '-b'} className="b">{r.sets > 0 && <i style={{ width: at(r.sets) }} />}<u style={{ left: at(10), width: at(10) }} /></span>,
          <b key={r.group + '-n'} className={r.sets ? '' : 'none'}>{fmt(r.sets, 1)}</b>,
        ])}
      </div>
    </section>
  );
}

/** Столбик со скруглённым верхом. */
const bar = (x: number, h: number) => { const r = Math.min(4, h); return `M${x} 110V${110 - h + r}q0 ${-r} ${r} ${-r}h${30 - 2 * r}q${r} 0 ${r} ${r}V110z`; };
/** Восемь последних недель: сколько поднято, а если занимаются без веса — сколько сделано подходов. */
function Weeks({ book }: { book: Book }) {
  const s = useSettings(), day = today(), [pick, setPick] = useState<number | null>(null);
  const { weeks, byKg } = useMemo(() => {
    const kg = weekly(book.sets, (list) => kgOf(book, list)), byKg = kg.some((w) => w.value > 0);
    return { byKg, weeks: byKg ? kg : weekly(book.sets, (list) => list.filter((x) => !x.warm).length) };
  }, [book, day]);
  const max = Math.max(1, ...weeks.map((w) => w.value)), show = (v: number) => fmt(byKg ? toMass(v, s) : v, 0), unit = byKg ? `, ${massLabel(s)}` : '', on = pick ?? weeks.length - 1;
  if (!weeks.some((w) => w.value)) return null;
  return (
    <section className="card" data-tour="home-weeks" aria-label="Поднято по неделям">
      <div className="row-between">
        <span className="muted" style={{ fontSize: 14 }}>{pick === null ? `${byKg ? 'Поднято' : 'Подходов'} за 8 недель${unit}` : `Неделя с ${fullDate(weeks[pick].week)}${byKg ? unit : ', подходов'}`}</span>
        <span className="num" style={{ fontSize: 18, whiteSpace: 'nowrap' }}>{show(pick === null ? weeks.reduce((n, w) => n + w.value, 0) : weeks[pick].value)}</span>
      </div>
      <svg className="weeks-bars" viewBox="0 0 320 110" width="100%" role="img" aria-label={`По неделям${unit}: ${weeks.map((w) => `с ${fullDate(w.week)} — ${show(w.value)}`).join('; ')}`}>
        {weeks.map((w, i) => (
          <g key={w.week} onClick={() => (click('tick'), setPick(pick === i ? null : i))}>
            <path className={i === on ? 'on' : ''} d={bar(i * 40 + 5, Math.max(3, (w.value / max) * 106))} />
            <rect x={i * 40} width="40" height="110" />
          </g>
        ))}
      </svg>
      <div className="row-between muted" style={{ fontSize: 12.5, marginTop: 6 }}>
        <span>с {fullDate(weeks[0].week)}</span>
        <span>эта неделя</span>
      </div>
    </section>
  );
}

function Totals({ book }: { book: Book }) {
  const s = useSettings(), day = today(), spans = useMemo(() => [sinceDays(book.sets, 7), sinceDays(book.sets, 30), book.sets], [book, day]), kg = useMemo(() => spans.map((x) => kgOf(book, x)), [book, spans]);
  const rows: [string, string[]][] = [['Тренировки', spans.map((x) => fmt(workoutDates(x).length))], ['Упражнения', spans.map((x) => fmt(exerciseCount(x)))], ['Подходы', spans.map((x) => fmt(x.filter((y) => !y.warm).length))]];
  if (kg[2]) rows.push([`Поднято, ${massLabel(s)}`, kg.map((x) => fmt(toMass(x, s), 0))]);
  return (
    <section className="card" data-tour="home-total" aria-label="Итоги">
      <table className="totals">
        <thead><tr><th scope="col">Итоги</th><th scope="col">7 дней</th><th scope="col">30 дней</th><th scope="col">Всего</th></tr></thead>
        <tbody>{rows.map(([name, cells]) => <tr key={name}><th scope="row">{name}</th>{cells.map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody>
      </table>
    </section>
  );
}

/** Записей ещё нет: с чего начать. */
function Start({ courses }: { courses: Course[] }) {
  const nav = useNav(), day = courses.find((c) => c.current)?.days.find((d) => d.next)?.day;
  return (
    <section className="card empty avatar" style={{ gap: 12 }}>
      <div data-tour="home-empty" style={{ textAlign: 'left' }}><Figure /></div>
      Запишите первый подход — и здесь подсветятся мышцы, которые работали, появятся итоги и графики.
      <button className="btn" data-tour="home-begin" onClick={() => (click('tap'), nav.push(day ? { s: 'day', id: day.id } : { s: 'programs' }))}>Начать первую тренировку</button>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <button className="link" onClick={() => (click('tap'), nav.push({ s: 'build', step: 'where' }))}>Собрать программу под себя</button>
        <button className="link" onClick={() => (click('tap'), nav.push({ s: 'group', id: 'all' }))}>Выбрать упражнение самому</button>
      </div>
    </section>
  );
}

export function Home() {
  const s = useSettings(), book = useBook(), courses = useCourses(), work = useWorkout();
  useMinute();
  const list = book ? trained(book) : [], last = list[0]?.date, tip = tipOfDay();
  return (
    <div className="screen">
      <div className="top-pad" />
      <div className="title-row"><h1 className="big-title">Главная</h1><TourButton id="home" /></div>
      {book && courses && (
        <div className="body home">
          {work ? <Live book={book} work={work} /> : last && <Next book={book} courses={courses} />}
          {last && <Week list={list} />}
          {last && <LightWeek list={list} />}
          {last ? <Muscles book={book} last={last} /> : <Start courses={courses} />}
          {s.homeTip && (
            <section className="card tip-card" data-tour="home-tip" aria-label="Совет дня">
              <div className="muted" style={{ fontSize: 13 }}>Совет дня</div>
              <b>{tip.title}</b>
              <div className="muted" style={{ fontSize: 14 }}>{tip.text}</div>
            </section>
          )}
          {last && <><Volume book={book} /><Weeks book={book} /><Totals book={book} /></>}
        </div>
      )}
    </div>
  );
}
