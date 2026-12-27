// Окна карточки упражнения: разминка и блины, замена, заметка, настройки.
import { useMemo, useState } from 'react';
import { db, type Exercise, type WorkSet } from '../data/db';
import { useAnswers } from '../data/builder';
import { dropExercise } from '../data/drop';
import { trackOf, TRACKS, type Track } from '../data/kind';
import { BARS, barOf, onBar, platesOf, warmSteps, type Step } from '../data/plates';
import { clock, inUnit, massText } from '../data/say';
import { search, useExercises } from '../data/search';
import { fmt, fromMass, massLabel, setSettings, toMass, useSettings } from '../data/settings';
import { similar } from '../data/similar';
import { restFor } from '../data/timer';
import { changeWorkout, type Place } from '../data/workout';
import { Popup } from '../components/Popup';
import { Stepper } from '../components/Stepper';
import { Icon, useNav } from '../nav';
import { click } from '../sound';
import { undo } from '../toast';
import { ExercisePicture, listClass, SearchField } from './Exercises';

const sided = (side: number[]) => side.map((x) => fmt(x, 2)).join(' + ');

/** Гриф с одной стороны: блины по порядку, толстые — тяжёлые. */
function Plates({ side, top }: { side: number[]; top: number }) {
  return (
    <div className="bar-plates" role="img" aria-label={side.length ? `Блины с одной стороны: ${side.map((x) => fmt(x, 2)).join(', ')}` : 'Пустой гриф'}>
      <i className="rod" />
      {side.map((x, i) => <b key={i} style={{ height: 34 + 40 * Math.sqrt(x / top), minWidth: 22 + 10 * (x / top) }}>{fmt(x, 2)}</b>)}
      <i className="rod end" />
    </div>
  );
}

/** Лёгкие подходы перед рабочим весом. add записывает подход как разминочный. */
export function WarmUp({ ex, kg, done, add, onClose }: { ex: Exercise; kg: number; /** Разминочные подходы этого дня. */ done: WorkSet[]; add: (x: Step) => void; onClose: () => void }) {
  const s = useSettings(), bar = onBar(ex) ? barOf(ex, s) : 0, steps = warmSteps(ex, kg, s), work = platesOf(toMass(kg, s), bar, s);
  const text = (v: number) => { const { side, left } = platesOf(toMass(v, s), bar, s); return !side.length ? (left ? '' : 'пустой гриф') : `гриф ${fmt(bar)}, по ${sided(side)} с каждой стороны`; };
  const near = work.left ? toMass(kg, s) - work.left : 0;
  return (
    <Popup label="Разминка" title={kg ? `Разминка перед ${massText(kg, s)}` : 'Разминка'} onClose={onClose}>
      {!steps.length ? <div className="muted">{kg ? 'Вес небольшой: сделайте один подход налегке и начинайте.' : 'Сначала выберите на барабане рабочий вес — по нему посчитаются разминочные подходы.'}</div> : (
        <>
          <div className="muted" style={{ fontSize: 14, lineHeight: 1.45 }}>Отмечайте сделанное: подходы попадут в дневник как разминочные, рекорды и план их не считают.</div>
          <div className="warm-list">
            {steps.map((x) => {
              const did = done.some((d) => Math.abs(d.weight - x.kg) < 0.2);
              return (
                <button key={x.kg} className="warm-step" aria-pressed={did} disabled={did} onClick={() => add(x)}>
                  <span className={'tick round' + (did ? ' on' : '')} aria-hidden="true" />
                  <span className="grow"><b>{massText(x.kg, s)} × {x.reps}</b>{bar > 0 && <small>{text(x.kg)}</small>}</span>
                </button>
              );
            })}
          </div>
        </>
      )}
      {bar > 0 && (
        <>
          {kg > 0 && (
            <div className="warm-work">
              <div><b>Рабочий вес {massText(kg, s)}</b><div className="muted" style={{ fontSize: 13.5 }}>{toMass(kg, s) < bar - 0.01 ? `Легче грифа в ${inUnit(bar, massLabel(s))}: выберите другой гриф.` : work.left ? `Из обычных блинов выйдет ${fmt(near, 2)} или ${s.mass === 'kg' ? `${fmt(near + 2.5, 2)} кг` : inUnit(near + 5, 'фунт')}.` : text(kg)}</div></div>
              <Plates side={work.side} top={s.mass === 'kg' ? 25 : 45} />
            </div>
          )}
          <div className="row-between" style={{ alignItems: 'center' }}>
            <span className="muted" style={{ fontSize: 14 }}>Гриф, {massLabel(s)}</span>
            <div className="seg bar-seg">{BARS[s.mass].map((v) => <button key={v} aria-pressed={v === bar} onClick={() => (click('tick'), void db.exercises.update(ex.id, { bar: fromMass(v, s) }))}>{v}</button>)}</div>
          </div>
        </>
      )}
    </Popup>
  );
}

/** Чем заменить упражнение. В плане дня — на сегодня или насовсем, без плана — просто открыть похожее. */
export function Swap({ ex, place, itemId, onClose }: { ex: Exercise; place: Place; itemId?: number; onClose: () => void }) {
  const nav = useNav(), all = useExercises(), a = useAnswers(), [q, setQ] = useState(''), [to, setTo] = useState<Exercise | null>(null);
  const { me, live, dayId, w } = place, was = me?.swapped ? all?.find((e) => e.id === me.it.exerciseId) : undefined;
  const list = useMemo(() => {
    if (!all) return [];
    if (!q.trim()) return similar(all, ex, a);
    const f = search(all, 'all', q);
    return [...f.top, ...f.rest].filter((e) => e.id !== ex.id).slice(0, 40);
  }, [all, ex, a, q]);
  const open = (e: Exercise) => nav.replace({ s: 'exercise', id: e.id, dayId, itemId: me?.it.id ?? itemId });
  const pick = (e: Exercise) => { click('tap'); if (!me) { onClose(); nav.push({ s: 'exercise', id: e.id }); } else if (e.id === me.it.exerciseId && live) today(e); else if (live) setTo(e); else void forever(e); };
  const today = (e: Exercise) => {
    const swaps = { ...w?.swaps };
    if (e.id === me!.it.exerciseId) delete swaps[me!.it.id]; else swaps[me!.it.id] = e.id;
    click('tap');
    changeWorkout({ swaps });
    open(e);
  };
  const forever = async (e: Exercise) => {
    const it = me!.it, swaps = { ...w?.swaps }, old = w?.swaps;
    delete swaps[it.id];
    await db.dayItems.update(it.id, { exerciseId: e.id });
    if (live) changeWorkout({ swaps });
    open(e);
    undo('Упражнение в программе заменено', () => { if (live) changeWorkout({ swaps: old }); return db.dayItems.update(it.id, { exerciseId: it.exerciseId }); }, `Теперь здесь «${e.name}».`);
  };
  if (to)
    return (
      <Popup label="Заменить упражнение" title={to.name} onClose={onClose}>
        <div className="muted" style={{ fontSize: 14 }}>Вместо: {ex.name}</div>
        <button className="btn" onClick={() => today(to)}>Только сегодня</button>
        <button className="btn ghost" onClick={() => forever(to)}>В программе насовсем</button>
        <button className="link" style={{ alignSelf: 'center' }} onClick={() => setTo(null)}>Выбрать другое</button>
      </Popup>
    );
  return (
    <Popup label="Заменить упражнение" title={me ? 'Чем заменить' : 'Похожие упражнения'} onClose={onClose}>
      <div className="muted" style={{ fontSize: 14, lineHeight: 1.45 }}>Работают те же мышцы. {me ? 'Сначала — на других снарядах, если тренажёр занят.' : 'Нажмите, чтобы открыть.'}</div>
      <SearchField value={q} onChange={setQ} label="Найти другое упражнение" />
      {was && !q && <button className="btn ghost" onClick={() => today(was)}><span className="cut">Вернуть: {was.name}</span></button>}
      {all && !list.length && <div className="empty">Ничего не нашлось. Попробуйте другое слово.</div>}
      {list.length > 0 && (
        <div className={listClass(list)} style={{ flex: 'none' }}>
          {list.map((e) => (
            <button key={e.id} className="item" onClick={() => pick(e)}>
              <ExercisePicture ex={e} />
              <span className="grow">{e.name}<div className="sub">{e.equipment}</div></span>
            </button>
          ))}
        </div>
      )}
    </Popup>
  );
}

export function Memo({ ex, onClose }: { ex: Exercise; onClose: () => void }) {
  const [text, setText] = useState(ex.memo ?? '');
  const save = async () => { click('tap'); await db.exercises.update(ex.id, { memo: text.trim() || undefined }); onClose(); };
  return (
    <Popup label="Заметка" title="Заметка к упражнению" onClose={onClose}>
      <div className="muted" style={{ fontSize: 14 }}>Будет видна каждый раз вверху карточки: высота скамьи, номер отверстия, хват.</div>
      <textarea className="input" rows={4} aria-label="Заметка" value={text} onChange={(e) => setText(e.target.value)} placeholder="Например: сиденье на 4, хват по кольцам" />
      <button className="btn" onClick={save}>Сохранить</button>
    </Popup>
  );
}

/** Отдых после упражнения, чем его мерить; своё — изменить и удалить. */
export function Tune({ ex, onClose }: { ex: Exercise; onClose: () => void }) {
  const nav = useNav(), s = useSettings(), rest = restFor(ex), track = trackOf(ex);
  const setRest = (sec: number) => void db.exercises.update(ex.id, { rest: Math.min(600, Math.max(0, sec)) });
  const setTrack = (t: Track) => { click('tick'); void db.exercises.update(ex.id, { track: trackOf({ ...ex, track: undefined }) === t ? undefined : t }); };
  return (
    <Popup label="Настройки упражнения" title="Настройки упражнения" onClose={onClose}>
      <div className="tune-row"><span>Отдых после подхода<small>Только у этого упражнения</small></span><Stepper label="Отдых" value={rest ? clock(rest) : 'нет'} first={!rest} last={rest >= 600} less={() => setRest(rest - 15)} more={() => setRest(rest + 15)} /></div>
      {ex.rest !== undefined && <button className="link" style={{ alignSelf: 'flex-start', marginTop: -10 }} onClick={() => (click('tap'), void db.exercises.update(ex.id, { rest: undefined }))}>Вернуть обычный отдых</button>}
      <button className="tune-row" role="switch" aria-checked={s.autoRest} onClick={() => (click('tick'), setSettings({ autoRest: !s.autoRest }))}>
        <span>Запускать отдых сразу после записи<small>Для всех упражнений</small></span><span className={'tick' + (s.autoRest ? ' on' : '')} aria-hidden="true" />
      </button>
      <div className="field"><span>Что записывать в подходе</span><div className="seg">{TRACKS.map(([t, name]) => <button key={t} aria-pressed={t === track} onClick={() => setTrack(t)}>{name}</button>)}</div></div>
      {ex.custom && (
        <>
          <button className="btn ghost" onClick={() => (click('tap'), onClose(), nav.push({ s: 'exerciseEdit', id: ex.id }))}><Icon name="pencil" size={19} />Изменить название и мышцы</button>
          <button className="btn danger" onClick={() => { click('tap'); onClose(); nav.back(); void dropExercise(ex); }}>Удалить упражнение</button>
        </>
      )}
    </Popup>
  );
}
