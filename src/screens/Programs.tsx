// Вкладка «Тренировки»: программы, дни программы и план дня.
import { Fragment, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type DayItem, type Exercise, type Program, type WorkSet } from '../data/db';
import { Bar, Icon, useAgain, useNav, type Nav } from '../nav';
import { TourButton } from '../tour/Tour';
import { search, useExercises } from '../data/search';
import { fullDate } from '../data/dates';
import { click } from '../sound';
import { changeWorkout, current, finishWorkout, minutesOf, nextTask, roundOf, startWorkout, useMinute, useTasks, useWorkout, workoutNow, type Task } from '../data/workout';
import { Dots } from '../components/WorkoutStrip';
import { Popup } from '../components/Popup';
import { Quick } from '../components/Quick';
import { Stepper } from '../components/Stepper';
import { ExercisePicture, listClass, SearchField } from './Exercises';
import { addPlan, finder, PLANS } from '../data/plans';
import { toast, undo } from '../toast';
import { dropDay, dropProgram } from '../data/drop';
import { addDay, addItem, chains, copyDay, copyProgram, dropItem, linkItem, moveDay, moveItem, moveProgram } from '../data/copy';
import { minutesFor, useCourses, type Course, type DayInfo } from '../data/next';
import { eachText, moreEach, moreSets, parsePlan, planFor, planText, type Plan } from '../data/plan';
import { restKind, trackOf } from '../data/kind';
import { working } from '../data/goal';
import { lineOf, setsText, some, timesText } from '../data/say';
import { useBook } from '../data/book';
import { useSettings } from '../data/settings';
import { hasWeight, warmFor } from '../data/warmup';
import './programs.css';

const daysText = (n: number) => some(n, 'день', 'дня', 'дней');
const about = (count: number, minutes: number, sets?: number) => [timesText(count), sets && setsText(sets), minutes && `около ${minutes} мин`].filter(Boolean).join(', ');

function AddRow({ placeholder, onAdd }: { placeholder: string; onAdd: (v: string) => void }) {
  const [v, setV] = useState('');
  const go = () => {
    if (v.trim()) onAdd(v.trim());
    setV('');
  };
  return (
    <div data-tour="pr-new" style={{ display: 'flex', gap: 8 }}>
      <input className="input" placeholder={placeholder} value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && go()} />
      <button className="btn" onClick={go} disabled={!v.trim()} aria-label="Добавить" style={{ width: 52, padding: 0, flex: 'none' }}>
        <Icon name="plus" />
      </button>
    </div>
  );
}

function EditToggle({ on, set }: { on: boolean; set: (v: boolean) => void }) {
  return <button className="link" data-tour="pr-edit" onClick={() => set(!on)}>{on ? 'Готово' : 'Изменить'}</button>;
}

/** Название или подсказка: сохраняется с каждой буквой. Пустое название не сохраняем — вернётся прежнее. */
function Field({ label, value, area, save }: { label: string; value: string; area?: boolean; save: (v: string) => unknown }) {
  const [text, setText] = useState(value), was = useRef(value);
  const on = {
    className: 'input', value: text, onFocus: () => { was.current = value; },
    // Стёрли всё — возвращаем то, что было до правки: по дороге сохранились и «Вер», и «В».
    onBlur: () => { const t = text.trim(); if (!t && !area) save(was.current); setText(t || (area ? '' : was.current)); },
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => { const v = e.target.value; setText(v); if (area || v.trim()) save(v.trim()); },
  };
  return <label className="field"><span>{label}</span>{area ? <div className="pg-fit" data-text={text}><textarea rows={2} {...on} /></div> : <input {...on} />}</label>;
}

type Move = (by: -1 | 1, el: HTMLElement) => void;
/** Правка строки: выше, ниже, а справа — что ещё с ней можно сделать. */
function Tools({ name, first, last, move, children }: { name: string; first: boolean; last: boolean; move: Move; children: ReactNode }) {
  return (
    <div className="pg-tools">
      <button className="icon-btn" aria-label={`Выше: ${name}`} disabled={first} onClick={(e) => (click('tick'), move(-1, e.currentTarget))}><Icon name="up" size={22} /></button>
      <button className="icon-btn" aria-label={`Ниже: ${name}`} disabled={last} onClick={(e) => (click('tick'), move(1, e.currentTarget))}><Icon name="down" size={22} /></button>
      <span className="pg-tools-end">{children}</span>
    </div>
  );
}
/** Строку переставили — прокрутка едет за ней: стрелка остаётся под пальцем, и можно нажать ещё раз. Ехать некуда — строка просто остаётся на виду. */
function useStay(list: unknown) {
  const was = useRef<{ el: HTMLElement; top: number; at: number } | null>(null);
  useLayoutEffect(() => {
    const w = was.current, box = w?.el.closest('.screen');
    was.current = null;
    if (!w || !box || Date.now() - w.at > 1500) return;
    const to = box.scrollTop + w.el.getBoundingClientRect().top - w.top;
    if (to >= 0 && to <= box.scrollHeight - box.clientHeight) box.scrollTop = to; else w.el.closest('.edit-row, .it-row')?.scrollIntoView({ block: 'nearest' });
  }, [list]);
  return (el: HTMLElement) => { was.current = { el, top: el.getBoundingClientRect().top, at: Date.now() }; };
}

/** С чего продолжить: первое недоделанное упражнение, а в суперсете — то, где подходов сделано меньше. */
function nextOf(tasks: Task[]) {
  const t = nextTask(tasks, -1), [a, b] = t ? roundOf(tasks, tasks.indexOf(t)) : [0, -1];
  return tasks.slice(a, b + 1).filter((x) => x.ex && x.done < x.need).reduce<Task | undefined>((m, x) => (m && m.done <= x.done ? m : x), undefined);
}
const openTask = (nav: Nav, dayId: number, x?: { it: DayItem; ex?: Exercise }) => x?.ex && nav.push({ s: 'exercise', id: x.ex.id, dayId, itemId: x.it.id });

/** Начать тренировку. Идёт тренировка по другому дню — сначала спросить, что с ней делать. */
function useStart() {
  const [ask, setAsk] = useState<(() => void) | null>(null);
  const start = (dayId: number, go: () => void) => {
    const run = () => { startWorkout(dayId); go(); }, now = workoutNow()?.dayId;
    click('tap');
    if (now === undefined || now === dayId) run(); else setAsk(() => run);
  };
  return { start, ask: ask && <Other run={ask} onClose={() => setAsk(null)} /> };
}
function Other({ run, onClose }: { run: () => void; onClose: () => void }) {
  const nav = useNav(), w = useWorkout(), id = w?.dayId, busy = useRef(false);
  const day = useLiveQuery(async () => (id === undefined ? null : ((await db.days.get(id)) ?? null)), [id]);
  if (day === undefined) return null;
  const finish = async () => {
    if (busy.current) return;
    busy.current = true;
    await finishWorkout();
    onClose();
    run();
  };
  return (
    <Popup label="Идёт другая тренировка" title="Идёт другая тренировка" onClose={onClose}>
      <div className="muted" style={{ fontSize: 14, lineHeight: 1.45 }}>{day ? `«${day.name}», прошло ${minutesOf(w)} мин. ` : ''}Если закончить её, записанные подходы сохранятся.</div>
      <button className="btn" onClick={finish}>Закончить её и начать эту</button>
      {day && <button className="btn ghost" onClick={() => { click('tap'); onClose(); nav.push({ s: 'day', id: day.id }); }}>Вернуться к ней</button>}
    </Popup>
  );
}

// ── Программы ──

export function Programs() {
  const nav = useNav(), list = useCourses(), w = useWorkout(), stay = useStay(list);
  const [edit, setEdit] = useState(false);
  useAgain(() => setEdit(false));
  const going = (c: Course) => c.days.find((d) => d.day.id === w?.dayId), now = list?.find(going) ?? list?.find((c) => c.current);
  const sub = (c: Course) => { const on = going(c), next = on ?? c.days.find((d) => d.next); return c.days.length ? `${daysText(c.days.length)}${next ? `, ${on ? 'идёт' : 'следующий'}: ${next.day.name}` : ''}` : 'Дней пока нет'; };
  return (
    <div className="screen">
      <div className="top-pad" />
      <div className="title-row"><h1 className="big-title">Тренировки</h1><TourButton id="programs" /><span className="title-end"><EditToggle on={edit} set={setEdit} /></span></div>
      <div className="body">
        {list && list.length > 0 && (
          <div className="card flush list" data-tour="pr-list">
            {list.map((c, i) => {
              const p = c.program;
              return (
                <div className="edit-row" key={p.id}>
                  <button className="item" onClick={() => nav.push({ s: 'program', id: p.id })}>
                    <span className="grow">{p.name}<div className="sub">{sub(c)}</div></span>
                    {c === now && <span className="badge">сейчас</span>}
                    {!edit && <span className="chev"><Icon name="chev" size={18} /></span>}
                  </button>
                  {edit && (
                    <Tools name={p.name} first={i === 0} last={i === list.length - 1} move={(by, el) => { stay(el); void moveProgram(p.id, by); }}>
                      <button className="link" aria-label={`Сделать копию программы ${p.name}`} onClick={() => (click('tap'), void copyProgram(p))}>Копия</button>
                      <button className="link danger" aria-label={`Удалить программу ${p.name}`} onClick={() => void dropProgram(p)}>Удалить</button>
                    </Tools>
                  )}
                </div>
              );
            })}
          </div>
        )}
        {list?.length === 0 && <div className="empty" data-tour="pr-empty">Программ пока нет. Добавьте первую — например, «Верх / низ».</div>}
        <button className="btn" data-tour="pr-build" onClick={() => (click('tap'), nav.push({ s: 'build', step: 'where' }))}>Собрать программу</button>
        <AddRow placeholder="Новая программа" onAdd={(name) => db.programs.add({ name, order: Date.now() } as Program)} />
        <div className="sect-label">Готовые программы</div>
        <div className="card flush list" data-tour="pr-ready">
          {PLANS.map((p) => (
            <button className="item" key={p.id} onClick={() => nav.push({ s: 'plan', id: p.id })}>
              <span className="grow">{p.name}<div className="sub">{p.where}, {daysText(p.days.length)} в неделю</div></span>
              <span className="chev"><Icon name="chev" size={18} /></span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Готовая программа: что в ней по дням и кнопка «Добавить к себе». */
export function PlanView({ id }: { id: string }) {
  const nav = useNav(), all = useExercises(), p = PLANS.find((x) => x.id === id)!;
  const find = useMemo(() => finder(all ?? []), [all]);
  const mine = useLiveQuery(() => db.programs.filter((x) => x.name === p.name).first(), [p]);
  const ready = p.days.every((d) => d.items.every(([ref]) => find(ref))), busy = useRef(false);
  const add = async () => {
    if (busy.current) return;
    busy.current = true;
    click('tap');
    const programId = await addPlan(p, find);
    toast('Программа добавлена', 'Откройте день и нажмите «Начать тренировку».', 'info', 3500, false);
    nav.replace({ s: 'program', id: programId });
  };
  return (
    <div className="screen">
      <Bar title={p.name} />
      <div className="body">
        <div className="muted" style={{ fontSize: 14, lineHeight: 1.5 }}>{p.about}</div>
        {mine ? <button className="btn ghost" onClick={() => nav.replace({ s: 'program', id: mine.id })}>Уже добавлена, открыть</button>
          : <button className="btn" disabled={!ready} onClick={add}>{ready ? <><Icon name="plus" size={20} /> Добавить к себе</> : 'Загружаем упражнения…'}</button>}
        {p.days.map((d) => (
          <Fragment key={d.name}>
            <div className="plan-day"><b>{d.name}</b><span>{about(d.items.length, minutesFor(d.items.map(([ref, plan]) => ({ it: { plan }, ex: find(ref) }))))}</span></div>
            <div className="card flush list pics">
              {d.items.map(([ref, plan]) => {
                const ex = find(ref);
                return ex && (
                  <button className="item" key={ref} onClick={() => nav.push({ s: 'exercise', id: ex.id })}>
                    <ExercisePicture ex={ex} />
                    <span className="grow">{ex.name}<div className="sub">{plan}</div></span>
                    <span className="chev"><Icon name="chev" size={18} /></span>
                  </button>
                );
              })}
            </div>
          </Fragment>
        ))}
      </div>
    </div>
  );
}

// ── Дни программы ──

/** Карточка дня: что в нём, когда делали и кнопка, с которой сразу начинается тренировка. */
function DayCard({ d, on, bright, start }: { d: DayInfo; /** Тренировка по нему идёт. */ on: boolean; bright: boolean; start: (dayId: number, go: () => void) => void }) {
  const nav = useNav(), w = useWorkout(), tasks = useTasks(on ? d.day.id : undefined), id = d.day.id;
  const real = d.items.flatMap(({ it, ex }) => (ex ? [{ it, ex }] : [])), shown = real.length > 6 ? real.slice(0, 5) : real, more = real.length - shown.length;
  const open = () => nav.push({ s: 'day', id }), go = (x?: { it: DayItem; ex?: Exercise }) => { open(); openTask(nav, id, x); };
  return (
    <section className={'card day-card' + (bright ? ' on' : '')} aria-label={d.day.name}>
      <button className="day-open" onClick={open}>
        <span className="day-top"><b>{d.day.name}</b>{bright && <span className="badge">{on ? 'идёт' : 'следующий'}</span>}</span>
        <span className="day-sub">{d.items.length ? about(d.items.length, d.minutes, d.sets) : 'Упражнений пока нет'}</span>
        {shown.length > 0 && (
          <span className="day-pics">
            {shown.map(({ it, ex }) => <span key={it.id}><ExercisePicture ex={ex} /><span className="day-name">{ex.name}</span></span>)}
            {more > 0 && <span className="day-more">ещё {more}</span>}
          </span>
        )}
      </button>
      {d.last && !(on && d.last === w?.date) && <div className="day-sub">Прошлый раз: {fullDate(d.last)}</div>}
      {!d.items.length ? <button className="btn ghost" onClick={() => { open(); nav.push({ s: 'pick', dayId: id }); }}><Icon name="plus" size={20} /> Добавить упражнение</button>
        : <button className={'btn' + (bright ? '' : ' ghost')} data-tour={bright ? 'pg-next' : undefined} onClick={() => (on ? (click('tap'), go(tasks && nextOf(tasks))) : start(id, () => go(real[0])))}><Icon name="play" size={20} /> {on ? 'Продолжить' : 'Начать'}</button>}
    </section>
  );
}

export function ProgramDays({ id }: { id: number }) {
  const nav = useNav(), list = useCourses(), course = list?.find((c) => c.program.id === id), days = course?.days, w = useWorkout(), stay = useStay(list), { start, ask } = useStart();
  const [edit, setEdit] = useState(false);
  const running = days?.some((d) => d.day.id === w?.dayId);
  return (
    <div className="screen">
      <Bar className="bar-ex" title={course?.program.name} right={course && <><TourButton id="program" /><EditToggle on={edit} set={setEdit} /></>} />
      <div className="body">
        {list && !course && <div className="empty">Этой программы больше нет.</div>}
        {edit && course && <Field label="Название программы" value={course.program.name} save={(name) => db.programs.update(id, { name })} />}
        {days && days.length > 0 && (edit ? (
          <div className="card flush list" data-tour="pg-days">
            {days.map((d, i) => (
              <div className="edit-row" key={d.day.id}>
                <button className="item" onClick={() => nav.push({ s: 'day', id: d.day.id })}><span className="grow">{d.day.name}<div className="sub">{d.items.length ? about(d.items.length, d.minutes) : 'Упражнений пока нет'}</div></span></button>
                <Tools name={d.day.name} first={i === 0} last={i === days.length - 1} move={(by, el) => { stay(el); void moveDay(d.day, by); }}>
                  <button className="link" aria-label={`Сделать копию дня ${d.day.name}`} onClick={() => (click('tap'), void copyDay(d.day))}>Копия</button>
                  <button className="link danger" aria-label={`Удалить ${d.day.name}`} onClick={() => void dropDay(d.day)}>Удалить</button>
                </Tools>
              </div>
            ))}
          </div>
        ) : (
          <div className="day-cards" data-tour="pg-days">
            {days.map((d) => { const on = d.day.id === w?.dayId; return <DayCard key={d.day.id} d={d} on={on} bright={running ? on : d.next} start={start} />; })}
          </div>
        ))}
        {days?.length === 0 && <div className="empty">Добавьте дни тренировок: «Понедельник», «День А» или «Ноги».</div>}
        {course && <AddRow placeholder="Новый день" onAdd={(name) => void addDay(id, name)} />}
      </div>
      {ask}
    </div>
  );
}

// ── День ──

/** Подходы последнего дня по каждому упражнению — без тех, что записаны в нынешней тренировке. */
function useLast(list: Task[] | undefined) {
  const book = useBook(), w = useWorkout();
  return useMemo(() => {
    const out = new Map<number, WorkSet[]>(), ids = new Set(list?.map((x) => x.ex?.id)), now = new Set(book && current(book.sets, w).map((x) => x.id));
    for (const x of book?.sets.toReversed() ?? []) {
      const was = out.get(x.exerciseId);
      if (!ids.has(x.exerciseId) || now.has(x.id)) continue;
      if (!was) out.set(x.exerciseId, [x]); else if (was[0].date === x.date) was.unshift(x);
    }
    return out;
  }, [book, list, w]);
}
/** «67,5 кг ×» не рвётся между строками на узком телефоне. */
const whole = (t: string) => t.split(/(\d\S* (?:кг|фунт\S*|км|мил\S|повт)(?: ×)?)/).map((x, i) => (i % 2 ? <span className="whole" key={i}>{x}</span> : x));
const roundText = (n: number) => `${n > 2 ? 'Круг' : 'Суперсет'}: без отдыха между упражнениями`;

export function DayPlan({ id }: { id: number }) {
  const nav = useNav(), s = useSettings(), items = useTasks(id), w = useWorkout(), on = w?.dayId === id, was = useLast(items), stay = useStay(items), { start, ask } = useStart();
  const [edit, setEdit] = useState(false);
  const day = useLiveQuery(async () => (await db.days.get(id)) ?? null, [id]);
  // Упражнения из самого плана: в items на время тренировки стоят сегодняшние замены.
  const own = useLiveQuery(async () => new Map((await db.exercises.bulkGet(items?.map((x) => x.it.exerciseId) ?? [])).flatMap((e) => (e ? [[e.id, e] as const] : []))), [items]);
  useMinute();
  const real = useMemo(() => items?.flatMap((x) => (x.ex ? [{ ...x, ex: x.ex }] : [])) ?? [], [items]), warm = useMemo(() => real.map((x) => ({ ex: x.ex, sets: x.need })), [real]);
  const ready = real.filter((x) => x.done >= x.need).length, next = items && nextOf(items), rounds = chains(items ?? [], (x) => x.it.link);
  const finish = async () => { const date = await finishWorkout(); if (date) nav.push({ s: 'resultDay', date }); };
  const copy = async () => {
    click('tap');
    const made = await copyDay(day!);
    if (made === undefined) return;
    toast('Копия дня готова', 'Она стоит сразу после этого дня.', 'info', 5000, false, { label: 'Открыть', run: () => nav.push({ s: 'day', id: made }) });
  };
  const row = ({ it, ex, need, done, swapped }: Task, linked: boolean) => {
    const sets = ex && was.get(ex.id), p = parsePlan(it.plan), last = sets && lineOf(working(sets, ex, p.known ? p.sets : undefined), ex, s);
    return (
      <button className={'item' + (linked ? ' linked' : '')} key={it.id} onClick={() => openTask(nav, id, { it, ex })}>
        {ex && <ExercisePicture ex={ex} />}
        <span className="grow">
          {ex?.name ?? 'Упражнение удалено'}
          {swapped && own?.has(it.exerciseId) && <div className="sub">Сегодня вместо: {own.get(it.exerciseId)!.name}</div>}
          {it.plan && <div className="sub">{it.plan}</div>}
          {last && <div className="sub">Прошлый раз: {whole(last)}</div>}
          {on && ex && <Dots done={done} need={need} />}
        </span>
        {ex && <span className="chev"><Icon name="chev" size={18} /></span>}
      </button>
    );
  };
  if (day === null) return <div className="screen"><Bar /><div className="body"><div className="empty">Этого дня больше нет.</div></div></div>;
  return (
    <div className="screen">
      <Bar className="bar-ex" title={day?.name} right={<><TourButton id="day" /><EditToggle on={edit} set={setEdit} /></>} />
      <div className="body">
        {edit && day ? (
          <>
            <Field label="Название дня" value={day.name} save={(name) => db.days.update(id, { name })} />
            <Field label="Подсказка к дню" value={day.note} area save={(note) => db.days.update(id, { note })} />
          </>
        ) : (
          day?.note && <div className="muted" style={{ fontSize: 14 }}>{day.note}</div>
        )}
        {!edit && real.length > 0 && (on ? (
          <section className="card live" aria-label="Тренировка идёт">
            <div className="row-between">
              <b>Тренировка идёт</b>
              <span className="faint" style={{ fontSize: 13 }}>{minutesOf(w)} мин</span>
            </div>
            <div className="work-bar" role="img" aria-label={`Готово упражнений: ${ready} из ${real.length}`}><i style={{ width: `${(ready / real.length) * 100}%` }} /></div>
            <div className="muted" style={{ fontSize: 13 }}>{next ? `Готово упражнений: ${ready} из ${real.length}` : 'Всё по плану сделано'}{next && w.light ? '. Лёгкая неделя: подходов вдвое меньше' : ''}</div>
            {next?.ex && <div>Дальше: <b>{next.ex.name}</b></div>}
            {next && <button className="btn" onClick={() => (click('tap'), openTask(nav, id, next))}>Продолжить</button>}
            <button className={next ? 'link' : 'btn'} style={{ justifyContent: 'center' }} onClick={finish}>Завершить тренировку</button>
          </section>
        ) : (
          <button className="btn" data-tour="dy-start" onClick={() => start(id, () => openTask(nav, id, next))}><Icon name="play" size={20} /> Начать тренировку</button>
        ))}
        {!edit && !(on && real.some((x) => x.done)) && <Warmup list={warm} />}
        {!items && <div className="empty soon" role="status">Загружаем упражнения…</div>}
        {items && items.length > 0 && (edit ? (
          <div className="it-list" data-tour="dy-items">
            {rounds.flatMap((c) => c.map((x, i) => {
              const at = items.indexOf(x);
              return (
                <div className={'it-row' + (c.length > 1 ? ' linked' : '') + (i < c.length - 1 ? ' more' : '')} key={`${x.it.id}|${x.it.exerciseId}`}>
                  {c.length > 1 && !i && <div className="round-cap"><Icon name="link" size={16} />{roundText(c.length)}</div>}
                  <ItemEdit it={x.it} ex={own?.get(x.it.exerciseId) ?? (x.swapped ? undefined : x.ex)} next={items[at + 1]?.ex?.name} first={at === 0} last={at === items.length - 1} move={(by, el) => { stay(el); void moveItem(x.it, by); }} />
                </div>
              );
            }))}
          </div>
        ) : (
          <div className={listClass(real.map((x) => x.ex))} data-tour="dy-items">
            {rounds.map((c) => (c.length > 1 ? <Fragment key={c[0].it.id}><div className="round-cap linked"><Icon name="link" size={16} />{roundText(c.length)}</div>{c.map((x) => row(x, true))}</Fragment> : row(c[0], false)))}
          </div>
        ))}
        {items?.length === 0 && <div className="empty">В этом дне пока нет упражнений.</div>}
        <button className="btn ghost" data-tour="dy-add" onClick={() => nav.push({ s: 'pick', dayId: id })}>
          <Icon name="plus" size={20} /> Добавить упражнение
        </button>
        {edit && <button className="btn ghost" onClick={() => void copy()}><Icon name="copy" size={20} /> Сделать копию дня</button>}
      </div>
      {ask}
    </div>
  );
}

const EACH = { reps: 'Повторения', time: 'Время', dist: 'Расстояние' };
/** Правка упражнения в плане: «−» и «+» и сам текст показывают одно и то же и сохраняются сразу. */
function ItemEdit({ it, ex, next, first, last, move }: { it: DayItem; ex?: Exercise; next?: string; first: boolean; last: boolean; move: Move }) {
  const nav = useNav(), [text, setText] = useState(it.plan), sent = useRef<string | null>(null), name = ex?.name ?? 'Упражнение удалено';
  const clean = (v: string) => v.replace(/\s+/g, ' ').trim();
  // План могли поменять и на другом экране. Но пока не записано то, что набрали здесь, из базы приходит прежнее.
  useEffect(() => { if (sent.current === it.plan) sent.current = null; else if (sent.current === null && clean(text) !== it.plan) setText(it.plan); }, [it.plan, text]);
  const save = (v: string) => {
    const plan = clean(v);
    setText(v);
    if (plan === (sent.current ?? it.plan)) return;
    sent.current = plan;
    void db.dayItems.update(it.id, { plan });
  };
  const p = parsePlan(text), kind = p.sec ? 'time' : p.dist ? 'dist' : p.reps ? 'reps' : ex ? trackOf(ex) : 'reps', same = (q: Plan) => planText(q) === planText(p), less = moreEach(p, kind, -1), more = moreEach(p, kind, 1);
  return (
    <div className="card it-edit">
      <div className="it-head">{ex && <ExercisePicture ex={ex} />}<b>{name}</b></div>
      <div className="it-steps">
        <div><span>Подходы</span><Stepper label="Подходы" value={String(p.sets)} less={() => save(planText(moreSets(p, -1)))} more={() => save(planText(moreSets(p, 1)))} first={p.sets <= 1} last={p.sets >= 10} /></div>
        <div><span>{EACH[kind]}</span><Stepper label={EACH[kind]} value={eachText(p, kind)} less={() => save(planText(less))} more={() => save(planText(more))} first={same(less)} last={same(more)} /></div>
      </div>
      <div className="pg-fit" data-text={text}>
        <textarea className="input" rows={1} aria-label={`План: ${name}`} placeholder="3 подхода по 8–12 повторений" enterKeyHint="done" value={text} onChange={(e) => save(e.target.value)} onBlur={() => setText(clean(text))}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }} />
      </div>
      {!last && (
        <button className="warm-row" role="switch" aria-checked={!!it.link} onClick={() => (click('tick'), void linkItem(it, !it.link))}>
          <span className={'tick' + (it.link ? ' on' : '')} aria-hidden="true" />
          <span>Без отдыха со следующим{next && <small>{next}</small>}</span>
        </button>
      )}
      <Tools name={name} first={first} last={last} move={move}>
        <button className="link" aria-label={`Заменить: ${name}`} onClick={() => nav.push({ s: 'pick', dayId: it.dayId, itemId: it.id })}>Заменить</button>
        <button className="link danger" aria-label={`Убрать ${name}`} onClick={() => void dropItem(it, ex?.name)}>Убрать</button>
      </Tools>
    </div>
  );
}

/** Разминка под этот день: пока свёрнута — одна строка. */
function Warmup({ list }: { list: { ex: Exercise; sets: number }[] }) {
  const nav = useNav(), [open, setOpen] = useState(false), moves = useMemo(() => warmFor(list), [list]), ids = moves.map((m) => m.id).join();
  const found = useLiveQuery(async () => new Map((await db.exercises.where('catalogId').anyOf(moves.map((m) => m.id)).toArray()).map((e) => [e.catalogId!, e])), [ids]);
  const rows = moves.flatMap((m) => { const ex = found?.get(m.id); return ex ? [{ ...m, ex }] : []; });
  if (!rows.length) return null;
  return (
    <section className="card flush list" data-tour="dy-warm">
      <button className="item" aria-expanded={open} onClick={() => (click('tap'), setOpen(!open))}>
        <span className="grow">Разминка, около 5 минут</span>
        <span className="chev"><Icon name={open ? 'up' : 'down'} size={18} /></span>
      </button>
      {open && (
        <div className="list pics">
          {rows.map(({ id, text, ex }) => (
            <button className="item" key={id} onClick={() => nav.push({ s: 'exercise', id: ex.id })}>
              <ExercisePicture ex={ex} />
              <span className="grow">{ex.name}<div className="sub">{text}</div></span>
              <span className="chev"><Icon name="chev" size={18} /></span>
            </button>
          ))}
          {hasWeight(list.map((x) => x.ex)) && <div className="warm-last">Перед первым тяжёлым упражнением сделайте 2–3 лёгких подхода.</div>}
        </div>
      )}
    </section>
  );
}

// ── Выбор упражнения ──

/** План для выбранного упражнения: подходов — как у большинства в этом дне. Кардио и йогу на подходы не делят. */
function firstPlan(e: Exercise, plans: string[]) {
  const track = trackOf(e), count = new Map<number, number>();
  if (track === 'time' && restKind(e) === 'none') return e.groups[0] === 'yoga' ? '30–60 секунд' : '20 минут';
  for (const x of plans) { const p = parsePlan(x); if (p.known) count.set(p.sets, (count.get(p.sets) ?? 0) + 1); }
  return planFor(track, [...count].sort((a, b) => b[1] - a[1] || Math.abs(a[0] - 3) - Math.abs(b[0] - 3))[0]?.[0]);
}

const PAGE = 60;
/** itemId — «Заменить»: выбранное встанет на место этой строки плана. */
export function PickExercise({ dayId, itemId }: { dayId: number; itemId?: number }) {
  const nav = useNav(), busy = useRef(false);
  const [q, setQ] = useState('');
  const all = useExercises(), late = useDeferredValue(q), items = useLiveQuery(() => db.dayItems.where('dayId').equals(dayId).toArray(), [dayId]), mine = new Set(items?.map((x) => x.exerciseId));
  const { matched, as, near } = useMemo(() => { const { top, rest, ...more } = search(all ?? [], 'all', late); return { matched: [...top, ...rest], ...more }; }, [all, late]);
  const [more, setMore] = useState({ q: '', limit: PAGE }), limit = more.q === late ? more.limit : PAGE, shown = matched.slice(0, limit), left = matched.length - shown.length;
  const swap = itemId !== undefined, old = items?.find((x) => x.id === itemId)?.exerciseId, was = swap ? all?.find((e) => e.id === old) : undefined;
  const pick = async (exerciseId: number) => {
    const e = busy.current ? undefined : all?.find((x) => x.id === exerciseId);
    if (!e) return;
    busy.current = true; // второе нажатие, пока экран закрывается, добавило бы упражнение дважды
    const row = swap ? await db.dayItems.get(itemId) : undefined;
    if (!swap) await addItem(dayId, exerciseId, firstPlan(e, items?.map((x) => x.plan) ?? []));
    else if (row && exerciseId !== row.exerciseId) {
      // План остаётся прежним, если новое упражнение меряют тем же: повторениями, временем или расстоянием.
      const { exerciseId: from, plan: before } = row, today = workoutNow()?.swaps;
      await db.dayItems.update(itemId, { exerciseId, plan: was && trackOf(was) === trackOf(e) ? before : firstPlan(e, [before]) });
      if (today?.[itemId] !== undefined) { const { [itemId]: _, ...swaps } = today; changeWorkout({ swaps }); }
      undo('Упражнение заменено', () => db.dayItems.update(itemId, { exerciseId: from, plan: before }), was && `${was.name} → ${e.name}`);
    }
    nav.back();
  };
  return (
    <div className="screen">
      <Bar title={swap ? 'Чем заменить' : 'Выберите упражнение'} />
      <div className="body">
        {was && <div className="muted" style={{ fontSize: 14 }}>Сейчас в плане: {was.name}</div>}
        <SearchField value={q} onChange={setQ} />
        {!q.trim() && <Quick onPick={pick} />}
        {near && matched.length > 0 && <div className="sect-label">Точного совпадения нет, вот похожие</div>}
        {all && matched.length === 0 && <div className="card empty">Ничего не нашлось. Попробуйте другое слово.</div>}
        <div className={listClass(shown)} hidden={matched.length === 0}>
          {shown.map((e) => (
            <button className="item" key={e.id} onClick={() => pick(e.id)}>
              <ExercisePicture ex={e} />
              <span className="grow">
                {e.name}
                {as.has(e.id) && <div className="sub">Также называют: {as.get(e.id)}</div>}
                {mine.has(e.id) && <div className="sub">Уже есть в этом дне</div>}
              </span>
              <Icon name={swap ? 'swap' : 'plus'} size={20} />
            </button>
          ))}
        </div>
        {left > 0 && <button className="btn ghost" onClick={() => setMore({ q: late, limit: limit + PAGE })}>Показать ещё ({left})</button>}
      </div>
    </div>
  );
}
