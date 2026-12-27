import { Fragment, memo, useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, KEGEL_CATALOG_ID, type Exercise, type WorkSet } from '../data/db';
import { GROUPS, groupById, iconGroup, musclesOf } from '../data/catalog';
import { GroupPicture, MusclePair } from '../body/MusclePicture';
import { moveOf, movePicture } from '../body/moves';
import { stillOf, stillPicture } from '../body/stills';
import { MoveView } from '../body/MoveView';
import { Bar, Icon, useAgain, useNav } from '../nav';
import { Stopwatch } from '../components/Stopwatch';
import { doneTyping, SplitWheel, Wheel, range } from '../components/Wheel';
import { Popup, PopupClose, useClosing } from '../components/Popup';
import { explain } from '../components/Guard';
import { drop } from '../data/drop';
import { click, signal } from '../sound';
import { toast } from '../toast';
import { timer } from '../data/timer';
import { alsoCalled, countIn, hints, search, useExercises } from '../data/search';
import { WorkoutStrip } from '../components/WorkoutStrip';
import { FavButton, Quick } from '../components/Quick';
import { KegelLog } from './Kegel';
import { TourButton, TourLink } from '../tour/Tour';
import { useCardStart, useLook } from '../tour/look';

const REPS = range(1, 100, 1);
const SQUEEZES = range(1, 400, 1);
const RPES = range(0, 11, 0.5);
const RPE_DEFAULT = 8;
const rpeText = (v: number) => String(v).replace('.', ',');
/** Что значит RPE: сколько чистых повторений оставалось до отказа. */
export function rpeHint(v: number) {
  if (v >= 10.5) return 'Сверх отказа: с помощью, читингом';
  if (v >= 10) return 'Отказ: больше ни одного повтора';
  const left = 10 - v;
  return `До отказа оставалось ${rpeText(left)} ${left === 1 ? 'повторение' : left < 1 ? 'повторения (почти отказ)' : left < 5 ? 'повторения' : 'повторений'}`;
}

/** Окно «Что такое RPE». */
function RpeHelp({ value, onClose }: { value: number; onClose: () => void }) {
  return (
    <Popup label="Что такое RPE" title="Что такое RPE" onClose={onClose}>
      <div className="muted" style={{ fontSize: 14, lineHeight: 1.5 }}>
        RPE — насколько тяжёлым был подход: сколько полных повторений с чистой техникой оставалось до отказа.
        RPE 10 — отказ, больше ни одного повтора. RPE 9 — оставалось одно повторение, 8 — два, 7 — три.
        Половинки: 9,5 — может быть, вышло бы ещё одно. 11 — сверх отказа, с помощью или читингом.
      </div>
      <div className="muted" style={{ fontSize: 14, lineHeight: 1.5 }}>
        Пример: вы сделали 10 повторений, а максимум смогли бы 11 — это RPE 9.
        Для роста мышц большинство подходов делают на RPE 7–9.
      </div>
      <div style={{ fontWeight: 600 }}>Сейчас выбрано {rpeText(value)}: {rpeHint(value).toLowerCase()}.</div>
    </Popup>
  );
}

/** Строка ввода: повторения × вес | RPE (с «?» — что это такое). */
function SetWheels({ reps, setReps, weight, setWeight, rpe, setRpe }: {
  reps: number; setReps: (v: number) => void; weight: number; setWeight: (v: number) => void; rpe: number; setRpe: (v: number) => void;
}) {
  const s = useSettings();
  const [help, setHelp] = useState(false);
  return (
    <div className="wheels set-wheels">
      <div className="wheels set-wheels" data-tour="card-wheels">
      <Wheel label="Повторения" values={REPS} value={reps} onChange={setReps} suffix="повт" width={74} typed />
      <span className="x">×</span>
      <SplitWheel label="Вес" value={weight} onChange={setWeight} min={0} max={s.mass === 'kg' ? 400 : 880} frac={s.mass === 'kg' ? 0.25 : 0.5} intWidth={66} fracWidth={56}
        intSuffix={massLabel(s)} fracFormat={(f) => (s.mass === 'kg' ? String(Math.round(f * 1000)) : f ? ',5' : ',0')} fracSuffix={s.mass === 'kg' ? 'г' : undefined} typed />
      </div>
      <span className="wheel-sep" aria-hidden="true" />
      <div className="rpe-col" data-tour="card-rpe">
        <button className="rpe-q" data-tour="card-rpe" aria-label="Что такое RPE" onClick={() => setHelp(true)}>RPE <b>?</b></button>
        <Wheel label="RPE" values={RPES} value={rpe} onChange={setRpe} format={rpeText} width={58} typed />
      </div>
      {help && <RpeHelp value={rpe} onClose={() => setHelp(false)} />}
    </div>
  );
}
import { fmt, fromMass, massLabel, setSettings, toMass, useSettings } from '../data/settings';
import { fullDate, today } from '../data/dates';
import { DateInput, useDay } from '../components/DateInput';

/**
 * Поиск упражнений и подсказки под ним. Крестик стирает запрос; клавиатура при этом не прячется и не появляется.
 * id — в какой категории ищем ('all' — везде). Подсказки появляются, когда человек нажал на строку, и меняются с каждой буквой.
 */
export function SearchField({ id = 'all', value, onChange, label = 'Поиск упражнения', className = '', tour }: { id?: string; value: string; onChange: (v: string) => void; label?: string; className?: string; tour?: string }) {
  const all = useExercises(), late = useDeferredValue(value);
  const [open, setOpen] = useState(false);
  const shown = open || !!value;
  const list = useMemo(() => (shown && all ? hints(all, id, late) : []), [shown, all, id, late]);
  const input = useRef<HTMLInputElement>(null), block = useRef<HTMLDivElement>(null);
  // Что не поместилось в три ряда, прячем целиком: важные подсказки идут первыми.
  useLayoutEffect(() => {
    const el = block.current;
    if (!el) return;
    const fit = () => { for (const b of el.children as HTMLCollectionOf<HTMLElement>) b.style.visibility = b.offsetTop - el.offsetTop > el.clientHeight - 10 ? 'hidden' : ''; };
    fit();
    void document.fonts?.ready.then(fit); // шрифт мог догрузиться и сдвинуть ряды
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    return () => watch.disconnect();
  }, [list]);
  return (
    <>
      <div className={'search ' + className}>
        <input ref={input} className="input" type="search" enterKeyHint="search" autoCorrect="off" spellCheck={false} placeholder="Мышца, снаряд или название" aria-label={label} data-tour={tour} value={value}
          onFocus={() => setOpen(true)} onBlur={() => setOpen(false)}
          onChange={(e) => onChange(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
        {value && <button className="search-x" aria-label="Стереть запрос" onMouseDown={(e) => e.preventDefault()} onClick={() => onChange('')}>×</button>}
      </div>
      {list.length > 0 && (
        <div className="hints" ref={block} role="group" aria-label="Подсказки к поиску">
          {/* Нажатие не забирает курсор из строки: клавиатура остаётся, можно дописывать. */}
          {list.map((h) => (
            <button className="hint" key={h.label} onMouseDown={(e) => e.preventDefault()} onClick={() => {
              click('tick');
              onChange(h.q);
              const el = input.current;
              if (el && document.activeElement === el) requestAnimationFrame(() => { el.setSelectionRange(h.q.length, h.q.length); el.scrollLeft = el.scrollWidth; });
            }}>{h.label}</button>
          ))}
        </div>
      )}
    </>
  );
}

export function Groups() {
  const nav = useNav();
  const all = useExercises();
  const counts = useMemo(() => all && { total: countIn(all, 'all'), by: new Map(GROUPS.map((g) => [g.id, countIn(all, g.id)])) }, [all]);
  const body = useRef<HTMLDivElement>(null);
  const [q, setQ] = useState('');
  const late = useDeferredValue(q); // буквы появляются сразу, а список догоняет
  const found = !!q.trim() && !!late.trim();
  useAgain(() => setQ(''));
  const type = (v: string) => {
    setQ(v);
    // Список показать с начала, а строку поиска не сдвинуть: она могла уже держаться у верхнего края.
    const el = body.current!;
    el.parentElement!.scrollTop += el.getBoundingClientRect().top - el.firstElementChild!.getBoundingClientRect().top;
  };
  return (
    <div className="screen">
      <div className="top-pad" />
      <div className="row-between" style={{ paddingRight: 8 }}>
        <div className="title-row"><h1 className="big-title">Упражнения</h1><TourButton id="exercises" /></div>
        <button className="icon-btn" data-tour="ex-add" aria-label="Своё упражнение" onClick={() => nav.push({ s: 'exerciseEdit' })}>
          <Icon name="plus" />
        </button>
      </div>
      <div className="body" ref={body}>
        <SearchField className="top" tour="ex-search" label="Поиск по всем упражнениям" value={q} onChange={type} />
        {found && <Found id="all" q={late} />}
        {!found && <Quick />}
        {/* Категории не рисуются заново на каждую букву запроса. */}
        <div className="card flush list" data-tour="ex-list" hidden={found}>{useMemo(() => <>
          <button className="item" data-tour="ex-all" onClick={() => nav.push({ s: 'group', id: 'all' })}>
            <GroupPicture id="all" category />
            <span className="grow">Все упражнения</span>
            <span className="faint">{counts?.total || ''}</span>
            <span className="chev"><Icon name="chev" size={18} /></span>
          </button>
          {GROUPS.map((g) => (
            <button className="item" key={g.id} onClick={() => nav.push({ s: 'group', id: g.id })}>
              <GroupPicture id={g.id} category />
              <span className="grow">{g.name}</span>
              <span className="faint">{counts?.by.get(g.id) || ''}</span>
              <span className="chev"><Icon name="chev" size={18} /></span>
            </button>
          ))}
        </>, [counts, nav])}</div>
      </div>
    </div>
  );
}

const PAGE = 60;

/** Готовая картинка упражнения: у анимации — её первый кадр, у остальных — рисунок без движения. */
const pictureOf = (ex: Exercise, theme: string) => {
  const move = moveOf(ex), still = stillOf(ex);
  return move ? movePicture(move, theme) : still && stillPicture(still, theme);
};
/** Картинка упражнения в списке; пока её нет — картинка главной группы мышц. */
export function ExercisePicture({ ex }: { ex: Exercise }) {
  const { theme } = useSettings(), src = pictureOf(ex, theme);
  const [broken, setBroken] = useState(false);
  return (
    <span className="ex-pic">
      {src && !broken ? <img src={src} alt="" onError={() => setBroken(true)} /> : <GroupPicture id={iconGroup(ex.groups)} />}
    </span>
  );
}
/** Если в списке есть картинка, место под неё одинаковое у всех строк — названия стоят ровно. */
export const listClass = (list: Exercise[]) => 'card flush list' + (list.some((e) => moveOf(e) || stillOf(e)) ? ' pics' : '');

/** Строка списка: пока набирают запрос, строки, которые остались, не рисуются заново. */
const Row = memo(function Row({ e, as }: { e: Exercise; as?: string }) {
  const nav = useNav();
  return (
    <button className="item" onClick={() => nav.push({ s: 'exercise', id: e.id })}>
      <ExercisePicture ex={e} />
      <span className="grow">
        {e.name}
        <div className="sub">{e.equipment}</div>
        {as && <div className="sub">Также называют: {as}</div>}
      </span>
      <span className="chev"><Icon name="chev" size={18} /></span>
    </button>
  );
});

/** Упражнения категории id ('all' — все) по запросу q: популярные — над чертой, за ними остальные, порциями. */
const Found = memo(function Found({ id, q }: { id: string; q: string }) {
  const all = useExercises();
  const { top, rest, as, near } = useMemo(() => search(all ?? [], id, q), [all, id, q]);
  const [more, setMore] = useState({ q, limit: PAGE });
  // Сначала то, что помещается на экран, остальные строки следом: телефон не рисует их все на каждую букву запроса.
  const [full, setFull] = useState<string | null>(null);
  useEffect(() => { const t = setTimeout(() => setFull(q), q ? 250 : 0); return () => clearTimeout(t); }, [q]);
  const limit = full !== q ? 12 : more.q === q ? more.limit : PAGE;
  const pop = top.slice(0, limit), list = rest.slice(0, Math.max(0, limit - top.length));
  const left = top.length + rest.length - pop.length - list.length;
  const firstHelper = id === 'all' ? -1 : list.findIndex((e) => e.groups[0] !== id);
  return (
    <>
      {all && top.length + rest.length === 0 && (
        <div className="card empty">
          {q.trim() ? 'Ничего не нашлось. Попробуйте другое слово или добавьте своё упражнение через «+».' : 'В этой группе пока нет упражнений. Нажмите «+», чтобы добавить своё.'}
        </div>
      )}
      {near && top.length + rest.length > 0 && <div className="sect-label">Точного совпадения нет, вот похожие</div>}
      {pop.length > 0 && (
        <>
          <div className="sect-label">Популярные</div>
          <div className={listClass(pop)} data-tour="gr-pop">
            {pop.map((e) => <Row key={e.id} e={e} as={as.get(e.id)} />)}
          </div>
        </>
      )}
      {pop.length > 0 && list.length > 0 && <div className="divider"><span>Остальные упражнения</span></div>}
      {list.length > 0 && (
        <div className={listClass(list)} data-tour="gr-rest">
          {list.map((e, i) => (
            <Fragment key={e.id}>
            {i === firstHelper && <div className="date-head" style={{ borderTop: i ? '1px solid var(--line)' : 0 }}>Также задействуют: {groupById(id)?.name.toLowerCase()}</div>}
            <Row e={e} as={as.get(e.id)} />
            </Fragment>
          ))}
        </div>
      )}
      {left > 0 && (
        <button className="btn ghost" onClick={() => setMore({ q, limit: limit + PAGE * 2 })}>
          Показать ещё ({left})
        </button>
      )}
    </>
  );
});

export function GroupList({ id }: { id: string }) {
  const nav = useNav();
  const [q, setQ] = useState('');
  const late = useDeferredValue(q);
  return (
    <div className="screen">
      <Bar className="bar-ex" title={id === 'all' ? 'Все упражнения' : groupById(id)?.name} right={<><TourButton id="group" /><button className="icon-btn" data-tour="gr-add" aria-label="Добавить упражнение" onClick={() => nav.push({ s: 'exerciseEdit', group: id === 'all' ? undefined : id })}><Icon name="plus" /></button></>} />
      <div className="body">
        <SearchField id={id} tour="gr-search" value={q} onChange={setQ} />
        <Found id={id} q={late} />
      </div>
    </div>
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

interface Draft { reps: number; weight: number; comment: string; rpe: number; date: string }

/**
 * Окно правки подходов: повторения, вес, комментарий, дата; удалённый подход можно вернуть кнопкой в сообщении.
 * sets — все подходы дня: между ними можно переключаться, правки сохраняются разом.
 * kegel — подход упражнений Кегеля: только число сжатий, без веса и RPE.
 */
export function SetEditor({ set, sets = [set], onClose, kegel }: { set: WorkSet; sets?: WorkSet[]; onClose: () => void; kegel?: boolean }) {
  const s = useSettings();
  const ex = useLiveQuery(() => db.exercises.get(set.exerciseId), [set.exerciseId]);
  const step = s.mass === 'kg' ? 0.25 : 0.5;
  const [id, setId] = useState(set.id);
  const [drafts, setDrafts] = useState<Record<number, Draft>>({});
  const cur = sets.find((x) => x.id === id) ?? sets[0] ?? set;
  const read = (x: WorkSet): Draft => ({ reps: x.reps, weight: Math.round(toMass(x.weight, s) / step) * step, comment: x.comment, rpe: x.rpe ?? RPE_DEFAULT, date: x.date });
  const of = (x: WorkSet) => drafts[x.id] ?? read(x);
  const { reps, weight, comment, rpe, date } = of(cur);
  const put = (p: Partial<Draft>) => setDrafts((all) => ({ ...all, [cur.id]: { ...(all[cur.id] ?? read(cur)), ...p } }));
  const save = async () => {
    // Открытый подход пишем всегда, остальные — только если их правда меняли.
    const list = sets.filter((x) => x.id === cur.id || JSON.stringify(of(x)) !== JSON.stringify(read(x)));
    await db.transaction('rw', db.sets, async () => {
      for (const x of list) {
        const d = of(x);
        const common = { reps: d.reps, comment: d.comment.trim(), date: d.date };
        await db.sets.update(x.id, kegel ? common : { ...common, weight: fromMass(d.weight, s), rpe: d.rpe });
      }
    });
    click('tap');
    if (list.length > 1) toast(`Исправлено подходов: ${list.length}`, undefined, 'info', 2500, false);
    else toast('Подход исправлен', kegel ? `Сжатий: ${reps}` : `${reps} повт × ${fmt(weight)} ${massLabel(s)}`, 'info', 2500, false);
    onClose();
  };
  const remove = async () => {
    const next = sets.filter((x) => x.id !== cur.id).at(-1);
    click('tap');
    await drop({ sets: [cur] }, 'Подход удалён', kegel ? `Сжатий: ${cur.reps}` : `${cur.reps} повт × ${fmt(toMass(cur.weight, s))} ${massLabel(s)}`);
    if (next) setId(next.id); else onClose();
  };
  return (
    <Popup label="Изменить подход" title={sets.length > 1 ? `Подходы ${fullDate(set.date)}` : 'Изменить подход'} onClose={onClose}>
        {ex && <div className="muted" style={{ fontSize: 14, marginTop: -6 }}>{ex.name}</div>}
        {sets.length > 1 && (
          <div className="chips set-tabs" role="group" aria-label="Какой подход менять">
            {sets.map((x, i) => (
              <button key={x.id} className="chip" aria-pressed={x.id === cur.id} onClick={() => (click('tick'), setId(x.id))}>
                <b>#{i + 1}</b> {kegel ? of(x).reps : `${of(x).reps} × ${fmt(of(x).weight)}`}
              </button>
            ))}
          </div>
        )}
        {kegel ? (
          <div className="wheels">
            <span className="muted" style={{ marginRight: 10 }}>Сжатий</span>
            <Wheel key={cur.id} label="Сжатий" values={SQUEEZES} value={reps} onChange={(v) => put({ reps: v })} width={96} typed />
          </div>
        ) : (
          <SetWheels key={cur.id} reps={reps} setReps={(v) => put({ reps: v })} weight={weight} setWeight={(v) => put({ weight: v })} rpe={rpe} setRpe={(v) => put({ rpe: v })} />
        )}
        <input className="input" placeholder="Комментарий" aria-label="Комментарий" value={comment} onChange={(e) => put({ comment: e.target.value })} />
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <DateInput value={date} onChange={(v) => put({ date: v || cur.date })} />
          <span className="faint" style={{ fontSize: 13 }}>Дата подхода</span>
        </div>
        <button className="btn" onClick={save}>Сохранить</button>
        <button className="btn danger" onClick={remove}>Удалить подход</button>
    </Popup>
  );
}

export function SetList({ sets, onTap, kegel }: { sets: WorkSet[]; onTap?: (s: WorkSet) => void; kegel?: boolean }) {
  const s = useSettings();
  return (
    <>
      {sets.map((x, i) => (
        <button className="set-row" key={x.id} onClick={() => onTap?.(x)} disabled={!onTap}>
          <span className="n">#{i + 1}</span>
          <span style={{ flex: 1 }}>
            <span className="v">
              {kegel ? `Сжатий: ${x.reps}` : <>{x.reps} повт × {fmt(toMass(x.weight, s))} {massLabel(s)}</>}
            </span>
            {x.rpe !== undefined && <span className="rpe-badge">RPE {rpeText(x.rpe)}</span>}
            {x.comment && <div className="c">{x.comment}</div>}
          </span>
        </button>
      ))}
    </>
  );
}

export function ExerciseLog({ id, dayId, itemId }: { id: number; dayId?: number; itemId?: number }) {
  const s = useSettings();
  const ex = useLiveQuery(() => db.exercises.get(id), [id]);
  const sets = useLiveQuery(() => db.sets.where('exerciseId').equals(id).toArray(), [id]);
  const [day, setDay] = useDay();
  const [reps, setReps] = useState<number | null>(null);
  const [weight, setWeight] = useState<number | null>(null); // в килограммах: единицы могут сменить, пока карточка открыта
  const [burst, setBurst] = useState(0);
  const [comment, setComment] = useState('');
  const [rpe, setRpe] = useState(RPE_DEFAULT);
  const [picked, setPicked] = useState<WorkSet | null>(null);
  const [showHow, setShowHow] = useState(false);
  /** Только что записанный подход: его можно отменить. */
  const [just, setJust] = useState<{ id: number; text: string; comment: string; rest: boolean } | null>(null);
  const tapped = useRef(0);
  useEffect(() => { if (!just) return; const t = setTimeout(() => setJust(null), 8000); return () => clearTimeout(t); }, [just]);
  const closePicked = useCallback(() => setPicked(null), []);
  const start = useCardStart('card', !!ex && ex.catalogId !== KEGEL_CATALOG_ID, ex && moveOf(ex)?.id, () => setShowHow(true));

  if (!ex) return <div className="screen"><Bar /></div>;
  if (ex.catalogId === KEGEL_CATALOG_ID) return <KegelLog ex={ex} strip={<WorkoutStrip dayId={dayId} itemId={itemId} />} />;

  const byDate = new Map<string, WorkSet[]>();
  [...(sets ?? [])].sort((a, b) => b.date.localeCompare(a.date) || a.createdAt - b.createdAt).forEach((x) => {
    byDate.set(x.date, [...(byDate.get(x.date) ?? []), x]);
  });
  const best = Math.max(0, ...(sets ?? []).map((x) => x.weight));
  const lastSet = [...(sets ?? [])].sort((a, b) => b.createdAt - a.createdAt)[0];
  const r = reps ?? lastSet?.reps ?? 10;
  const step = s.mass === 'kg' ? 0.25 : 0.5;
  const w = Math.round(toMass(weight ?? lastSet?.weight ?? 0, s) / step) * step;

  const add = async () => {
    if (Date.now() - tapped.current < 900) return; // палец дрогнул: второе касание подряд — не второй подход
    tapped.current = Date.now();
    doneTyping();
    const kg = fromMass(w, s), date = day(), note = comment.trim(), rest = s.autoRest && date === today();
    let firstToday = false;
    try {
      firstToday = date === today() && (await db.sets.where('date').equals(date).count()) === 0;
      const saved = (await db.sets.add({ exerciseId: id, date, reps: r, weight: kg, rpe, comment: note, createdAt: Date.now() } as WorkSet)) as number;
      setJust({ id: saved, text: `${r} повт × ${fmt(w)} ${massLabel(s)}`, comment: note, rest });
    } catch (e) {
      return toast('Подход не записался', explain(e as Error), 'info', 7000, false);
    }
    setComment('');
    setBurst((b) => b + 1);
    if (kg > best && best > 0) {
      signal('record');
      toast('Новый рекорд!', `${ex.name}: ${fmt(w)} ${massLabel(s)} — больше прошлого лучшего ${fmt(toMass(best, s))} ${massLabel(s)}.`, 'win', 6000);
    } else if (firstToday) {
      signal('workoutStart');
      toast('Тренировка началась', 'Первый подход записан. Хорошей тренировки!', 'win', 3500);
    } else click('tap');
    if (rest) timer.rest(ex.groups);
  };
  const cancel = async () => {
    if (!just) return;
    click('tap');
    setJust(null);
    await db.sets.delete(just.id);
    if (just.rest) timer.reset();
    if (just.comment && !comment) setComment(just.comment);
  };

  return (
    <div className="screen">
      <Bar
        className="bar-ex"
        title={ex.name}
        right={
          <>
            <FavButton ex={ex} />
            <button className={'icon-btn' + (s.exTimer ? ' on' : '')} data-tour="card-clock" aria-label="Таймер отдыха и секундомер" aria-expanded={s.exTimer}
              onClick={() => (click('tap'), setSettings({ exTimer: !s.exTimer }))}>
              <Icon name="clock" size={23} />
            </button>
            <button className="icon-btn" data-tour={moveOf(ex) ? 'card-move' : 'card-how'} aria-label="Как выполнять" aria-haspopup="dialog" onClick={() => setShowHow(true)} style={{ fontWeight: 700, fontSize: 19 }}>?</button>
          </>
        }
      />
      <div className="body">
        {s.exTimer && <Stopwatch compact />}
        {showHow && <HowPopup ex={ex} record={best > 0 ? `${fmt(toMass(best, s))} ${massLabel(s)}` : undefined} first={start.look} onClose={() => (setShowHow(false), start.closed())} />}

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <DateInput value={day()} onChange={setDay} />
            <span className="faint" style={{ fontSize: 13 }}>Дата подхода</span>
          </div>
          <SetWheels reps={r} setReps={setReps} weight={w} setWeight={(v) => setWeight(fromMass(v, s))} rpe={rpe} setRpe={setRpe} />
          <div style={{ display: 'flex', gap: 8 }}>
            <input className="input" data-tour="card-comment" placeholder="Комментарий" aria-label="Комментарий" value={comment} onChange={(e) => setComment(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
            <button key={burst} className={'btn' + (burst ? ' pulse' : '')} data-tour="card-add" onAnimationEnd={(e) => e.currentTarget.classList.remove('pulse')} onClick={add} aria-label="Записать подход" style={{ width: 52, padding: 0, flex: 'none' }}>
              <Icon name="plus" />
            </button>
          </div>
          {just && <div className="just" role="status"><span>Записано: {just.text}</span><button className="link" onClick={cancel}>Отменить</button></div>}
        </div>

        <WorkoutStrip dayId={dayId} itemId={itemId} />

        {picked && <SetEditor set={picked} sets={byDate.get(picked.date)} onClose={closePicked} />}

        {byDate.size === 0 ? (
          <div className="empty" data-tour="card-empty">Подходов пока нет. Введите повторения и вес и нажмите «+».</div>
        ) : (
          <div className="card flush" data-tour="card-history">
            {[...byDate.entries()].map(([d, list]) => (
              <div key={d}>
                <DayHead date={d} onEdit={() => setPicked(list.at(-1)!)} />
                <SetList sets={list} onTap={setPicked} />
              </div>
            ))}
          </div>
        )}
        <TourLink id="card" />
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
        <MusclePair muscles={musclesOf(groups)} size={180} />
        <button className="btn" onClick={save} disabled={!name.trim() || groups.length === 0}>Сохранить упражнение</button>
      </div>
    </div>
  );
}

/**
 * Окно с техникой. Если у упражнения есть показ в 3D, окно остаётся, пока его не закроют крестиком или нажатием рядом:
 * фигуру вращают пальцем. Без показа — само закрывается через 40 секунд, нажатие закрывает раньше.
 * first — окно открылось само (первые упражнения нового человека): побудет и улетит в «?».
 */
function HowPopup({ ex, record, first = false, onClose }: { ex: Exercise; record?: string; first?: boolean; onClose: () => void }) {
  const { theme } = useSettings();
  const move = moveOf(ex), still = move ? undefined : stillOf(ex), stays = !!(move || still);
  const look = useLook(first, move?.id, onClose);
  // Ссылка, чтобы перерисовка экрана не перезапускала 40 секунд.
  const close = useRef(look.leave);
  close.current = look.leave;
  useClosing(look.leave);
  useEffect(() => {
    if (stays) return;
    const t = setTimeout(() => close.current(), 40000);
    return () => clearTimeout(t);
  }, [stays]);
  const muscles = ex.groups.map((g) => groupById(g)?.name).filter(Boolean).join(', ');
  const all = useExercises(), called = useMemo(() => (all ? alsoCalled(all, ex.id) : []), [all, ex.id]);
  return (
    <div className="popup-back" onClick={look.leave}>
      <div className={'popup' + (stays ? ' popup-move' : '')} role="dialog" aria-modal="true" aria-label={`Техника: ${ex.name}`} onClick={stays ? (e) => e.stopPropagation() : undefined}
        ref={look.box} onPointerDownCapture={look.touch} onWheelCapture={look.touch}>
        {!stays && <div className="popup-timer" aria-hidden="true" />}
        {look.counting && <div className="popup-timer" ref={look.line} style={{ animation: 'none' }} aria-hidden="true" />}
        <PopupClose onClose={look.leave} />
        <div style={{ fontWeight: 700, fontSize: 17, lineHeight: 1.25, paddingRight: 30 }}>{ex.name}</div>
        {first && <div className="look-note">{look.auto ? 'Окно само свернётся в кнопку «?» — анимация всегда будет там.' : 'Эта анимация всегда открывается кнопкой «?» вверху карточки.'}</div>}
        {move ? (
          <MoveView info={move} onPlay={look.play} onFail={look.fail} />
        ) : still ? (
          <div className="move-stage still"><img src={stillPicture(still, theme)} alt={still.alt} /></div>
        ) : (
          <div className="how-figure">
            <MusclePair muscles={musclesOf(ex.groups)} size={150} />
          </div>
        )}
        {muscles && !move && <div className="muted" style={{ fontSize: 14 }}>Работают: {muscles}</div>}
        <div style={{ fontWeight: 700, fontSize: 16, marginTop: 4 }}>Техника</div>
        {move ? <ol className="move-tips">{move.tips.map((t) => <li key={t}>{t}</li>)}</ol>
          : <div className="muted" style={{ fontSize: 14, lineHeight: 1.5 }}>{ex.howTo || 'Описание техники пока не добавлено.'}</div>}
        {ex.equipment && <div className="faint" style={{ fontSize: 13 }}>Снаряд: {ex.equipment}</div>}
        {called.length > 0 && <div className="faint" style={{ fontSize: 13 }}>Также называют: {called.join('; ')}</div>}
        {record && <div className="faint" style={{ fontSize: 13 }}>Рекорд: {record}</div>}
        {!stays && <div className="faint" style={{ fontSize: 12 }}>Закроется само через 40 секунд. Нажмите в любом месте или на крестик, чтобы закрыть сейчас.</div>}
      </div>
    </div>
  );
}
