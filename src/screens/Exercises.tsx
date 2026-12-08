import { Fragment, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Exercise, type WorkSet } from '../data/db';
import { GROUPS, groupById, iconMuscles, musclesOf } from '../data/catalog';
import { BodyMap } from '../body/BodyMap';
import { Bar, Icon, useNav } from '../nav';
import { Stopwatch } from '../components/Stopwatch';
import { SplitWheel, Wheel, range } from '../components/Wheel';
import { click, signal } from '../sound';
import { toast } from '../toast';
import { timer } from '../data/timer';

const REPS = range(1, 100, 1);
import { fmt, fromMass, massLabel, toMass, useSettings } from '../data/settings';
import { longDate, today } from '../data/dates';

export function Groups() {
  const nav = useNav();
  const counts = useLiveQuery(async () => {
    const all = await db.exercises.toArray();
    return { total: all.length, by: new Map(GROUPS.map((g) => [g.id, all.filter((e) => e.groups.includes(g.id)).length])) };
  });
  return (
    <div className="screen">
      <div style={{ height: 'calc(env(safe-area-inset-top) + 24px)' }} />
      <div className="row-between" style={{ paddingRight: 8 }}>
        <h1 className="big-title">Упражнения</h1>
        <button className="icon-btn" aria-label="Своё упражнение" onClick={() => nav.push({ s: 'exerciseEdit' })}>
          <Icon name="plus" />
        </button>
      </div>
      <div className="body">
        <div className="card flush list">
          <button className="item" onClick={() => nav.push({ s: 'group', id: 'all' })}>
            <BodyMap muscles={[]} size={48} side="front" />
            <span className="grow">Все упражнения</span>
            <span className="faint">{counts?.total || ''}</span>
            <span className="chev"><Icon name="chev" size={18} /></span>
          </button>
          {GROUPS.map((g) => (
            <button className="item" key={g.id} onClick={() => nav.push({ s: 'group', id: g.id })}>
              <BodyMap muscles={g.muscles} size={48} side="auto" />
              <span className="grow">{g.name}</span>
              <span className="faint">{counts?.by.get(g.id) || ''}</span>
              <span className="chev"><Icon name="chev" size={18} /></span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

const PAGE = 60;

export function GroupList({ id }: { id: string }) {
  const nav = useNav();
  const [q, setQ] = useState('');
  const [limit, setLimit] = useState(PAGE);
  const all = useLiveQuery(async () => {
    const list = await db.exercises.orderBy('name').toArray();
    return id === 'all' ? list : list.filter((e) => e.groups.includes(id));
  }, [id]);
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = (all ?? []).filter((e) => words.every((w) => `${e.name} ${e.equipment}`.toLowerCase().includes(w)));
  // свои и стартовые → классика из free-exercise-db (номера < 880) → вариации из wger
  const rank = (e: Exercise) => (e.catalogId === undefined ? 0 : e.catalogId < 880 ? 1 : 2) + (id !== 'all' && e.groups[0] !== id ? 10 : 0);
  const found = [...matches].sort((a, b) => rank(a) - rank(b));
  const list = found.slice(0, limit);
  const firstHelper = id === 'all' ? -1 : list.findIndex((e) => e.groups[0] !== id);
  const title = id === 'all' ? 'Все упражнения' : groupById(id)?.name;
  return (
    <div className="screen">
      <Bar title={title} backLabel="Группы" right={<button className="icon-btn" aria-label="Добавить упражнение" onClick={() => nav.push({ s: 'exerciseEdit', group: id === 'all' ? undefined : id })}><Icon name="plus" /></button>} />
      <div className="body">
        <input className="input" type="search" placeholder="Поиск: название или снаряд" aria-label="Поиск упражнения" value={q} onChange={(e) => (setQ(e.target.value), setLimit(PAGE))} />
        {all && found.length === 0 && (
          <div className="card empty">
            {q ? 'Ничего не нашлось. Попробуйте другое слово или добавьте своё упражнение через «+».' : 'В этой группе пока нет упражнений. Нажмите «+», чтобы добавить своё.'}
          </div>
        )}
        {list.length > 0 && (
          <div className="card flush list">
            {list.map((e, i) => (
              <Fragment key={e.id}>
              {i === firstHelper && <div className="date-head" style={{ borderTop: i ? '1px solid var(--line)' : 0 }}>Также задействуют: {title?.toLowerCase()}</div>}
              <button className="item" onClick={() => nav.push({ s: 'exercise', id: e.id })}>
                <BodyMap muscles={iconMuscles(e.groups)} size={48} side="auto" />
                <span className="grow">
                  {e.name}
                  <div className="sub">{e.equipment}</div>
                </span>
                <span className="chev"><Icon name="chev" size={18} /></span>
              </button>
              </Fragment>
            ))}
          </div>
        )}
        {found.length > limit && (
          <button className="btn ghost" onClick={() => setLimit(limit + PAGE * 2)}>
            Показать ещё ({found.length - limit})
          </button>
        )}
      </div>
    </div>
  );
}

export function SetList({ sets, onTap }: { sets: WorkSet[]; onTap?: (s: WorkSet) => void }) {
  const s = useSettings();
  return (
    <>
      {sets.map((x, i) => (
        <button className="set-row" key={x.id} onClick={() => onTap?.(x)} disabled={!onTap}>
          <span className="n">#{i + 1}</span>
          <span style={{ flex: 1 }}>
            <span className="v">
              {x.reps} повт × {fmt(toMass(x.weight, s))} {massLabel(s)}
            </span>
            {x.comment && <div className="c">{x.comment}</div>}
          </span>
        </button>
      ))}
    </>
  );
}

export function ExerciseLog({ id }: { id: number }) {
  const s = useSettings();
  const ex = useLiveQuery(() => db.exercises.get(id), [id]);
  const sets = useLiveQuery(() => db.sets.where('exerciseId').equals(id).toArray(), [id]);
  const [date, setDate] = useState(today());
  const [reps, setReps] = useState<number | null>(null);
  const [weight, setWeight] = useState<number | null>(null);
  const [burst, setBurst] = useState(0);
  const [comment, setComment] = useState('');
  const [picked, setPicked] = useState<WorkSet | null>(null);
  const [showHow, setShowHow] = useState(false);

  if (!ex) return <div className="screen"><Bar /></div>;

  const byDate = new Map<string, WorkSet[]>();
  [...(sets ?? [])].sort((a, b) => b.date.localeCompare(a.date) || a.createdAt - b.createdAt).forEach((x) => {
    byDate.set(x.date, [...(byDate.get(x.date) ?? []), x]);
  });
  const best = Math.max(0, ...(sets ?? []).map((x) => x.weight));
  const lastSet = [...(sets ?? [])].sort((a, b) => b.createdAt - a.createdAt)[0];
  const r = reps ?? lastSet?.reps ?? 10;
  const step = s.mass === 'kg' ? 0.25 : 0.5;
  const w = weight ?? Math.round(toMass(lastSet?.weight ?? 0, s) / step) * step;

  const add = async () => {
    const kg = fromMass(w, s);
    const firstToday = date === today() && (await db.sets.where('date').equals(date).count()) === 0;
    await db.sets.add({ exerciseId: id, date, reps: r, weight: kg, comment: comment.trim(), createdAt: Date.now() } as WorkSet);
    setComment('');
    setBurst((b) => b + 1);
    if (kg > best && best > 0) {
      signal('record');
      toast('Новый рекорд!', `${ex.name}: ${fmt(w)} ${massLabel(s)} — больше прошлого лучшего ${fmt(toMass(best, s))} ${massLabel(s)}.`, 'win', 6000);
    } else if (firstToday) {
      signal('workoutStart');
      toast('Тренировка началась', 'Первый подход записан. Хорошей тренировки!', 'win', 3500);
    } else click('tap');
    if (s.autoRest && date === today()) timer.rest();
  };

  return (
    <div className="screen">
      <Bar title="Результаты" right={<button className="icon-btn" aria-label="Как выполнять" aria-expanded={showHow} onClick={() => setShowHow(!showHow)} style={{ fontWeight: 700, fontSize: 18 }}>?</button>} />
      <div className="body">
        <Stopwatch compact />
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <BodyMap muscles={musclesOf(ex.groups)} size={84} />
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: 17 }}>{ex.name}</div>
            <div className="muted" style={{ fontSize: 13 }}>
              {ex.groups.map((g) => groupById(g)?.name).join(', ')}
              {best > 0 && ` · рекорд ${fmt(toMass(best, s))} ${massLabel(s)}`}
            </div>
          </div>
        </div>
        {showHow && (
          <div className="card" style={{ fontSize: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontWeight: 700 }}>Техника</div>
            {ex.howLang === 'en' && <div className="faint" style={{ fontSize: 12 }}>Описание из открытой базы, пока на английском.</div>}
            <div className="muted" lang={ex.howLang ?? 'ru'}>{ex.howTo || 'Описание техники пока не добавлено.'}</div>
            {ex.equipment && <div className="faint" style={{ fontSize: 13 }}>Снаряд: {ex.equipment}</div>}
          </div>
        )}

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input className="input" type="date" aria-label="Дата" value={date} max={today()} onChange={(e) => setDate(e.target.value || today())} style={{ width: 128, flex: 'none', padding: '11px 6px' }} />
            <span className="faint" style={{ fontSize: 13 }}>Дата подхода</span>
          </div>
          <div className="wheels" style={{ flexWrap: 'wrap' }}>
            <Wheel label="Повторения" values={REPS} value={r} onChange={setReps} suffix="повт" width={86} />
            <span className="x">×</span>
            <SplitWheel label="Вес" value={w} onChange={setWeight} min={0} max={s.mass === 'kg' ? 400 : 880} frac={s.mass === 'kg' ? 0.25 : 0.5}
              intSuffix={massLabel(s)} fracFormat={(f) => (s.mass === 'kg' ? String(Math.round(f * 1000)) : f ? ',5' : ',0')} fracSuffix={s.mass === 'kg' ? 'г' : undefined} />
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <input className="input" placeholder="Комментарий" aria-label="Комментарий" value={comment} onChange={(e) => setComment(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
            <button key={burst} className={'btn' + (burst ? ' pulse' : '')} onClick={add} aria-label="Записать подход" style={{ width: 52, padding: 0, flex: 'none' }}>
              <Icon name="plus" />
            </button>
          </div>
        </div>

        {picked && (
          <div className="card" style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <span style={{ flex: 1 }}>
              Удалить подход {picked.reps} × {fmt(toMass(picked.weight, s))} {massLabel(s)}?
            </span>
            <button className="btn ghost" onClick={() => setPicked(null)}>Нет</button>
            <button className="btn danger" onClick={async () => (await db.sets.delete(picked.id), setPicked(null))}>Удалить</button>
          </div>
        )}

        {byDate.size === 0 ? (
          <div className="empty">Подходов пока нет. Введите повторения и вес и нажмите «+».</div>
        ) : (
          <div className="card flush">
            {[...byDate.entries()].map(([d, list]) => (
              <div key={d}>
                <div className="date-head">{longDate(d)}</div>
                <SetList sets={list} onTap={setPicked} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function ExerciseEdit({ group }: { group?: string }) {
  const nav = useNav();
  const [name, setName] = useState('');
  const [groups, setGroups] = useState<string[]>(group ? [group] : []);
  const [equipment, setEquipment] = useState('');
  const toggle = (g: string) => setGroups(groups.includes(g) ? groups.filter((x) => x !== g) : [...groups, g]);
  const save = async () => {
    if (!name.trim() || groups.length === 0) return;
    const id = await db.exercises.add({ name: name.trim(), groups, equipment: equipment.trim(), howTo: '', custom: true } as never);
    nav.back();
    nav.push({ s: 'exercise', id: id as number });
  };
  return (
    <div className="screen">
      <Bar title="Новое упражнение" />
      <div className="body">
        <label className="field">
          <span>Название</span>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Например, жим гантелей сидя" />
        </label>
        <label className="field">
          <span>Снаряд</span>
          <input className="input" value={equipment} onChange={(e) => setEquipment(e.target.value)} placeholder="Штанга, гантели, тренажёр…" />
        </label>
        <div className="field">
          <span>Мышцы — первой выберите главную</span>
          <div className="chips">
            {GROUPS.map((g) => (
              <button key={g.id} className="chip" aria-pressed={groups.includes(g.id)} onClick={() => toggle(g.id)}>
                {g.name}
              </button>
            ))}
          </div>
        </div>
        <BodyMap muscles={musclesOf(groups)} size={180} />
        <button className="btn" onClick={save} disabled={!name.trim() || groups.length === 0}>Сохранить упражнение</button>
      </div>
    </div>
  );
}
