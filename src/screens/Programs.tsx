import { Fragment, useDeferredValue, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Day, type DayItem, type Program } from '../data/db';
import { Bar, Icon, useAgain, useNav } from '../nav';
import { TourButton } from '../tour/Tour';
import { search, useExercises } from '../data/search';
import { today } from '../data/dates';
import { click } from '../sound';
import { finishWorkout, minutesOf, nextTask, startWorkout, useMinute, useTasks, useWorkout, type Task } from '../data/workout';
import { Dots } from '../components/WorkoutStrip';
import { ExercisePicture, listClass, SearchField } from './Exercises';
import { addPlan, finder, PLANS } from '../data/plans';
import { Quick } from '../components/Quick';
import { toast } from '../toast';

const daysText = (n: number) => `${n} ${n === 1 ? 'день' : n < 5 ? 'дня' : 'дней'}`;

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

function DelBtn({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button className="icon-btn" style={{ color: 'var(--danger)' }} aria-label={label} onClick={onClick}>
      <Icon name="trash" size={20} />
    </button>
  );
}

export function Programs() {
  const nav = useNav();
  const [edit, setEdit] = useState(false);
  useAgain(() => setEdit(false));
  const list = useLiveQuery(() => db.programs.orderBy('order').toArray());
  const remove = async (p: Program) => {
    const days = await db.days.where('programId').equals(p.id).toArray();
    await db.dayItems.where('dayId').anyOf(days.map((d) => d.id)).delete();
    await db.days.where('programId').equals(p.id).delete();
    await db.programs.delete(p.id);
  };
  return (
    <div className="screen">
      <div className="top-pad" />
      <div className="title-row"><h1 className="big-title">Тренировки</h1><TourButton id="programs" /><span className="title-end"><EditToggle on={edit} set={setEdit} /></span></div>
      <div className="body">
        {list && list.length > 0 && (
          <div className="card flush list" data-tour="pr-list">
            {list.map((p) => (
              <div className="item" key={p.id} style={{ padding: 0 }}>
                <button className="item" style={{ borderTop: 0 }} onClick={() => nav.push({ s: 'program', id: p.id })}>
                  <span className="grow">{p.name}</span>
                  {!edit && <span className="chev"><Icon name="chev" size={18} /></span>}
                </button>
                {edit && <DelBtn label={`Удалить программу ${p.name}`} onClick={() => remove(p)} />}
              </div>
            ))}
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
            <div className="sect-label">{d.name}</div>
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

export function ProgramDays({ id }: { id: number }) {
  const nav = useNav();
  const [edit, setEdit] = useState(false);
  const program = useLiveQuery(() => db.programs.get(id), [id]);
  const days = useLiveQuery(() => db.days.where('programId').equals(id).sortBy('order'), [id]);
  return (
    <div className="screen">
      <Bar className="bar-ex" title={program?.name} right={<><TourButton id="program" /><EditToggle on={edit} set={setEdit} /></>} />
      <div className="body">
        {edit && program && (
          <label className="field">
            <span>Название программы</span>
            <input className="input" defaultValue={program.name} onBlur={(e) => e.target.value.trim() && db.programs.update(id, { name: e.target.value.trim() })} />
          </label>
        )}
        {days && days.length > 0 && (
          <div className="card flush list" data-tour="pg-days">
            {days.map((d) => (
              <div className="item" key={d.id} style={{ padding: 0 }}>
                <button className="item" style={{ borderTop: 0 }} onClick={() => nav.push({ s: 'day', id: d.id })}>
                  <span className="grow">{d.name}</span>
                  {!edit && <span className="chev"><Icon name="chev" size={18} /></span>}
                </button>
                {edit && (
                  <DelBtn
                    label={`Удалить ${d.name}`}
                    onClick={async () => (await db.dayItems.where('dayId').equals(d.id).delete(), await db.days.delete(d.id))}
                  />
                )}
              </div>
            ))}
          </div>
        )}
        {days?.length === 0 && <div className="empty">Добавьте дни тренировок: «Понедельник», «День А» или «Ноги».</div>}
        <AddRow placeholder="Новый день" onAdd={(name) => db.days.add({ programId: id, name, note: '', order: Date.now() } as Day)} />
      </div>
    </div>
  );
}

export function DayPlan({ id }: { id: number }) {
  const nav = useNav();
  const [edit, setEdit] = useState(false);
  const day = useLiveQuery(() => db.days.get(id), [id]);
  const items = useTasks(id), w = useWorkout(), on = w?.dayId === id;
  useMinute();
  const ready = items?.filter((x) => x.done >= x.need).length ?? 0, next = items && nextTask(items, -1);
  const open = (x: Task) => x.ex && nav.push({ s: 'exercise', id: x.ex.id, dayId: id, itemId: x.it.id });
  const start = () => { click('tap'); startWorkout(id); if (next) open(next); };
  const finish = async () => { if (await finishWorkout()) nav.push({ s: 'resultDay', date: today() }); };
  const move = async (idx: number, dir: -1 | 1) => {
    if (!items) return;
    const a = items[idx]?.it;
    const b = items[idx + dir]?.it;
    if (!a || !b) return;
    await db.dayItems.update(a.id, { order: b.order });
    await db.dayItems.update(b.id, { order: a.order });
  };
  return (
    <div className="screen">
      <Bar className="bar-ex" title={day?.name} right={<><TourButton id="day" /><EditToggle on={edit} set={setEdit} /></>} />
      <div className="body">
        {edit && day ? (
          <>
            <label className="field">
              <span>Название дня</span>
              <input className="input" defaultValue={day.name} onBlur={(e) => e.target.value.trim() && db.days.update(id, { name: e.target.value.trim() })} />
            </label>
            <label className="field">
              <span>Подсказка к дню</span>
              <textarea className="input" rows={2} defaultValue={day.note} onBlur={(e) => db.days.update(id, { note: e.target.value.trim() })} />
            </label>
          </>
        ) : (
          day?.note && <div className="muted" style={{ fontSize: 14 }}>{day.note}</div>
        )}
        {!edit && items && items.length > 0 && (on ? (
          <section className="card live" aria-label="Тренировка идёт">
            <div className="row-between">
              <b>Тренировка идёт</b>
              <span className="faint" style={{ fontSize: 13 }}>{minutesOf([], w)} мин</span>
            </div>
            <div className="work-bar" role="img" aria-label={`Готово упражнений: ${ready} из ${items.length}`}><i style={{ width: `${(ready / items.length) * 100}%` }} /></div>
            <div className="muted" style={{ fontSize: 13 }}>{ready === items.length ? 'Всё по плану сделано' : `Готово упражнений: ${ready} из ${items.length}`}</div>
            {next?.ex && <button className="btn" onClick={() => (click('tap'), open(next))}><span className="cut">Продолжить: {next.ex.name}</span></button>}
            <button className={next ? 'link' : 'btn'} onClick={finish}>Завершить тренировку</button>
          </section>
        ) : (
          <button className="btn" data-tour="dy-start" onClick={start}><Icon name="play" size={20} /> Начать тренировку</button>
        ))}
        {!items && <div className="empty soon" role="status">Загружаем упражнения…</div>}
        {items && items.length > 0 && (
          <div className={edit ? 'card flush list' : listClass(items.flatMap((x) => x.ex ?? []))} data-tour="dy-items">
            {items.map(({ it, ex, need, done }, idx) => (
              <div className="item" key={it.id} style={{ padding: edit ? '8px 8px 8px 16px' : 0 }}>
                {edit ? (
                  <>
                    <div className="grow">
                      <div>{ex?.name}</div>
                      <input className="input" style={{ marginTop: 6 }} defaultValue={it.plan} aria-label="План" onBlur={(e) => db.dayItems.update(it.id, { plan: e.target.value.trim() })} />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <button className="icon-btn" aria-label="Выше" onClick={() => move(idx, -1)} disabled={idx === 0} style={{ transform: 'rotate(90deg)' }}><Icon name="back" size={18} /></button>
                      <button className="icon-btn" aria-label="Ниже" onClick={() => move(idx, 1)} disabled={idx === items.length - 1} style={{ transform: 'rotate(-90deg)' }}><Icon name="back" size={18} /></button>
                    </div>
                    <DelBtn label={`Убрать ${ex?.name}`} onClick={() => db.dayItems.delete(it.id)} />
                  </>
                ) : (
                  <button className="item" style={{ borderTop: 0 }} onClick={() => open(items[idx])}>
                    {ex && <ExercisePicture ex={ex} />}
                    <span className="grow">
                      {ex?.name ?? 'Упражнение удалено'}
                      <div className="sub">{it.plan}</div>
                      {on && <Dots done={done} need={need} />}
                    </span>
                    <span className="chev"><Icon name="chev" size={18} /></span>
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
        {items?.length === 0 && <div className="empty">В этом дне пока нет упражнений.</div>}
        <button className="btn ghost" data-tour="dy-add" onClick={() => nav.push({ s: 'pick', dayId: id })}>
          <Icon name="plus" size={20} /> Добавить упражнение
        </button>
      </div>
    </div>
  );
}

export function PickExercise({ dayId }: { dayId: number }) {
  const nav = useNav();
  const [q, setQ] = useState('');
  const all = useExercises(), late = useDeferredValue(q);
  const { matched, as, near } = useMemo(() => { const { top, rest, ...more } = search(all ?? [], 'all', late); return { matched: [...top, ...rest], ...more }; }, [all, late]);
  const shown = matched.slice(0, 60);
  const pick = async (exerciseId: number) => {
    await db.dayItems.add({ dayId, exerciseId, plan: '3 подхода по 10–12 повторений', order: Date.now() } as DayItem);
    nav.back();
  };
  return (
    <div className="screen">
      <Bar title="Выберите упражнение" />
      <div className="body">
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
              </span>
              <Icon name="plus" size={20} />
            </button>
          ))}
        </div>
        {matched.length > shown.length && (
          <div className="faint" style={{ textAlign: 'center', fontSize: 13 }}>
            Показаны первые {shown.length} из {matched.length}. Уточните поиск.
          </div>
        )}
      </div>
    </div>
  );
}
