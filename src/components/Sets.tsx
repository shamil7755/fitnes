// Подход: барабаны для ввода, строки подходов и окно правки. Что вводят — повторения и вес, время или расстояние — решает упражнение.
import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, KEGEL_CATALOG_ID, type Exercise, type WorkSet } from '../data/db';
import { loadOf, type Track } from '../data/kind';
import { madeBy, setShort, setText } from '../data/say';
import { distLabel, fromDist, fromMass, massLabel, toDist, toMass, useSettings } from '../data/settings';
import { fullDate } from '../data/dates';
import { drop } from '../data/drop';
import { click } from '../sound';
import { toast } from '../toast';
import { Icon } from '../nav';
import { DateInput } from './DateInput';
import { Popup } from './Popup';
import { range, SplitWheel, Wheel } from './Wheel';

const REPS = range(1, 200, 1), SQUEEZES = range(1, 400, 1), MINUTES = range(0, 600, 1), SECONDS = range(0, 59, 1);
/** −1 — не указано: так бывает у подходов, записанных до появления RPE. */
const RPES = range(0, 11, 0.5), RPES_OR_NOT = [-1, ...RPES];
export const RPE_DEFAULT = 8;
export const rpeText = (v: number) => (v < 0 ? '—' : String(v).replace('.', ','));
/** Что значит RPE: сколько чистых повторений оставалось до отказа. */
export function rpeHint(v: number) {
  if (v >= 10.5) return 'Сверх отказа: с чужой помощью или раскачкой';
  if (v >= 10) return 'Отказ: больше ни одного повтора';
  const left = 10 - v;
  return `До отказа оставалось ${rpeText(left)} ${left === 1 ? 'повторение' : left < 1 ? 'повторения (почти отказ)' : left % 1 || left < 5 ? 'повторения' : 'повторений'}`;
}

/** Окно «Что такое RPE». */
function RpeHelp({ value, onClose }: { value: number; onClose: () => void }) {
  return (
    <Popup label="Что такое RPE" title="Что такое RPE" onClose={onClose}>
      <div className="muted" style={{ fontSize: 14, lineHeight: 1.5 }}>
        RPE — насколько тяжёлым был подход: сколько полных повторений с чистой техникой оставалось до отказа.
        RPE 10 — отказ, больше ни одного повтора. RPE 9 — оставалось одно повторение, 8 — два, 7 — три.
        Половинки: 9,5 — может быть, вышло бы ещё одно. 11 — сверх отказа, с чужой помощью или раскачкой.
      </div>
      <div className="muted" style={{ fontSize: 14, lineHeight: 1.5 }}>
        Пример: вы сделали 10 повторений, а максимум смогли бы 11 — это RPE 9.
        Для роста мышц большинство подходов делают на RPE 7–9.
      </div>
      {value >= 0 && <div style={{ fontWeight: 600 }}>Сейчас выбрано {rpeText(value)}: {rpeHint(value).toLowerCase()}.</div>}
    </Popup>
  );
}

/** Что записывают в подход: вес в кг, время в секундах, расстояние в метрах. */
export interface Entry { reps: number; weight: number; sec: number; dist: number; rpe?: number }

/**
 * Строка ввода подхода. by — чем меряют: повторения × вес, время (и вес, если он есть) или расстояние за время.
 * Нетронутое значение не меняется: 61,2349 кг, показанные как 135 фунтов, такими и останутся.
 */
export function SetWheels({ ex, by, value, put, blank }: { ex?: Exercise; by: Track; value: Entry; put: (p: Partial<Entry>) => void; /** RPE можно не указывать. */ blank?: boolean }) {
  const s = useSettings(), [help, setHelp] = useState(false);
  const kg = s.mass === 'kg', step = kg ? 0.25 : 0.5, load = ex ? loadOf(ex) : 'weight', rpe = value.rpe ?? (blank ? -1 : RPE_DEFAULT);
  const far = Math.round(toDist(value.dist, s) * 100) / 100, sec = Math.round(value.sec);
  const weight = (
    <SplitWheel label={load === 'assist' ? 'Помощь' : 'Вес'} value={Math.round(toMass(value.weight, s) / step) * step} onChange={(v) => put({ weight: fromMass(v, s) })} min={0} max={kg ? 500 : 1100} frac={step} intWidth={kg ? 66 : 80} fracWidth={kg ? 56 : 44}
      intSuffix={massLabel(s)} fracFormat={(f) => (kg ? String(Math.round(f * 1000)) : f ? ',5' : ',0')} fracSuffix={kg ? 'г' : undefined} caption={load === 'assist' ? 'помощь' : load === 'body' ? 'доп. вес' : undefined} typed />
  );
  const time = (
    <>
      <Wheel label="Минуты" values={MINUTES} value={Math.floor(sec / 60)} onChange={(m) => put({ sec: m * 60 + (sec % 60) })} suffix="мин" width={by === 'dist' ? 66 : 74} typed />
      <Wheel label="Секунды" values={SECONDS} value={sec % 60} onChange={(x) => put({ sec: Math.floor(sec / 60) * 60 + x })} suffix="с" width={56} typed />
    </>
  );
  return (
    <div className="wheels set-wheels">
      <div className="wheels set-wheels" data-tour="card-wheels">
        {by === 'reps' ? <><Wheel label="Повторения" values={REPS} value={value.reps} onChange={(v) => put({ reps: v })} suffix="повт" width={74} typed /><span className="x">×</span>{weight}</>
          : by === 'time' ? <>{time}{(load === 'weight' || value.weight > 0) && <><span className="x">×</span>{weight}</>}</>
          : <><SplitWheel label="Расстояние" value={far} onChange={(v) => put({ dist: fromDist(v, s) })} min={0} max={300} frac={0.01} intWidth={58} fracWidth={52} intSuffix={distLabel(s)} fracFormat={(f) => ',' + String(Math.round(f * 100)).padStart(2, '0')} caption="расстояние" typed /><span className="x">за</span>{time}</>}
      </div>
      {/* У бега и плавания RPE не спрашиваем: нагрузку там видно по темпу. */}
      {by !== 'dist' && <span className="wheel-sep" aria-hidden="true" />}
      {by !== 'dist' && (
        <div className="rpe-col" data-tour="card-rpe">
          <button className="rpe-q" data-tour="card-rpe" aria-label="Что такое RPE" onClick={() => setHelp(true)}>RPE <b>?</b></button>
          <Wheel label="RPE" values={blank ? RPES_OR_NOT : RPES} value={rpe} onChange={(v) => put({ rpe: v < 0 ? undefined : v })} format={rpeText} width={58} typed={!blank} />
        </div>
      )}
      {help && <RpeHelp value={rpe} onClose={() => setHelp(false)} />}
    </div>
  );
}

/** Поля подхода для базы: лишнее для этого вида не пишем. */
export const rowOf = (by: Track, v: Entry): Pick<WorkSet, 'reps' | 'weight' | 'sec' | 'dist'> =>
  by === 'reps' ? { reps: v.reps, weight: v.weight, sec: undefined, dist: undefined } : by === 'time' ? { reps: 0, weight: v.weight, sec: v.sec, dist: undefined } : { reps: 0, weight: 0, sec: v.sec || undefined, dist: v.dist };
/** Записывать нечего: время или расстояние не набрали. */
export const emptyEntry = (by: Track, v: Entry) => (by === 'time' ? v.sec <= 0 : by === 'dist' ? v.dist <= 0 : v.reps <= 0);

interface Draft extends Entry { comment: string; date: string; warm: boolean }
/**
 * Окно правки подходов; удалённый подход можно вернуть кнопкой в сообщении.
 * sets — все подходы дня: между ними можно переключаться, правки сохраняются разом.
 */
export function SetEditor({ set, sets = [set], onClose }: { set: WorkSet; sets?: WorkSet[]; onClose: () => void }) {
  const s = useSettings(), ex = useLiveQuery(() => db.exercises.get(set.exerciseId), [set.exerciseId]), kegel = ex?.catalogId === KEGEL_CATALOG_ID;
  const [id, setId] = useState(set.id), [drafts, setDrafts] = useState<Record<number, Draft>>({});
  const cur = sets.find((x) => x.id === id) ?? sets[0] ?? set;
  const read = (x: WorkSet): Draft => ({ reps: x.reps, weight: x.weight, sec: x.sec ?? 0, dist: x.dist ?? 0, rpe: x.rpe, comment: x.comment, date: x.date, warm: !!x.warm });
  const of = (x: WorkSet) => drafts[x.id] ?? read(x), draft = of(cur), by = madeBy(cur, ex);
  const put = (p: Partial<Draft>) => setDrafts((all) => ({ ...all, [cur.id]: { ...(all[cur.id] ?? read(cur)), ...p } }));
  /** Каким подход станет. */
  const made = (x: WorkSet): WorkSet => { const d = of(x); return { ...x, ...(kegel ? { reps: d.reps } : rowOf(madeBy(x, ex), d)), rpe: d.rpe, comment: d.comment.trim(), date: d.date, warm: d.warm || undefined }; };
  if (!ex) return null;
  const save = async () => {
    // Пишем только то, что правда меняли: нетронутый подход остаётся как был.
    const list = sets.filter((x) => JSON.stringify(of(x)) !== JSON.stringify(read(x)));
    await db.transaction('rw', db.sets, async () => { for (const x of list) await db.sets.put(made(x)); });
    click('tap');
    if (list.length > 1) toast(`Исправлено подходов: ${list.length}`, undefined, 'info', 2500, false);
    else if (list.length) toast('Подход исправлен', setText(made(list[0]), ex, s), 'info', 2500, false);
    onClose();
  };
  const remove = async () => {
    const next = sets.filter((x) => x.id !== cur.id).at(-1);
    click('tap');
    await drop({ sets: [cur] }, 'Подход удалён', setText(cur, ex, s));
    if (next) setId(next.id); else onClose();
  };
  return (
    <Popup label="Изменить подход" title={sets.length > 1 ? `Подходы ${fullDate(set.date)}` : 'Изменить подход'} onClose={onClose}>
      <div className="muted" style={{ fontSize: 14, marginTop: -6 }}>{ex.name}</div>
      {sets.length > 1 && (
        <div className="chips set-tabs" role="group" aria-label="Какой подход менять">
          {sets.map((x, i) => (
            <button key={x.id} className="chip" aria-pressed={x.id === cur.id} onClick={() => (click('tick'), setId(x.id))}><b>#{i + 1}</b> {kegel ? of(x).reps : setShort(made(x), ex, s)}</button>
          ))}
        </div>
      )}
      {kegel ? (
        <div className="wheels">
          <span className="muted" style={{ marginRight: 10 }}>Сжатий</span>
          <Wheel key={cur.id} label="Сжатий" values={SQUEEZES} value={draft.reps} onChange={(v) => put({ reps: v })} width={96} typed />
        </div>
      ) : <SetWheels key={cur.id} ex={ex} by={by} value={draft} put={put} blank={cur.rpe === undefined} />}
      <input className="input" placeholder="Комментарий" aria-label="Комментарий" value={draft.comment} onChange={(e) => put({ comment: e.target.value })} />
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <DateInput value={draft.date} onChange={(v) => put({ date: v || cur.date })} />
        <span className="faint" style={{ fontSize: 13 }}>Дата подхода</span>
      </div>
      {!kegel && (
        <button className="warm-row" role="switch" aria-checked={draft.warm} onClick={() => (click('tick'), put({ warm: !draft.warm }))}>
          <span className={'tick' + (draft.warm ? ' on' : '')} aria-hidden="true" />
          <span>Разминочный<small>Не считается в рекордах и в плане</small></span>
        </button>
      )}
      <button className="btn" onClick={save} disabled={!kegel && emptyEntry(by, draft)}>Сохранить</button>
      <button className="btn danger" onClick={remove}>Удалить подход</button>
    </Popup>
  );
}

/** Подходы строками. best — номера подходов, где поставлен рекорд. */
export function SetList({ sets, ex, onTap, best }: { sets: WorkSet[]; ex?: Exercise; onTap?: (x: WorkSet) => void; best?: Set<number> }) {
  const s = useSettings();
  return (
    <>
      {sets.map((x, i) => (
        <button className="set-row" key={x.id} onClick={() => onTap?.(x)} disabled={!onTap}>
          <span className="n">#{i + 1}</span>
          <span style={{ flex: 1 }}>
            <span className="v">{setText(x, ex, s)}</span>
            {x.warm ? <span className="rpe-badge calm">разминка</span> : x.rpe !== undefined && <span className="rpe-badge">RPE {rpeText(x.rpe)}</span>}
            {best?.has(x.id) && <span className="best-mark" role="img" aria-label="Рекорд"><Icon name="trophy" size={16} /></span>}
            {x.comment && <div className="c">{x.comment}</div>}
          </span>
        </button>
      ))}
    </>
  );
}

/** Шапка дня в истории: дата цифрами, в углу карандаш — правка подходов этого дня. */
export function DayHead({ date, onEdit }: { date: string; onEdit: () => void }) {
  return (
    <div className="day-head">
      <span>{fullDate(date)}</span>
      <button className="icon-btn" aria-label={`Изменить подходы: ${fullDate(date)}`} onClick={() => (click('tick'), onEdit())}><Icon name="pencil" size={19} /></button>
    </div>
  );
}
