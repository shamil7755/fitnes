import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, KEGEL_CATALOG_ID, type Exercise, type WorkSet } from '../data/db';
import { groupById, musclesOf } from '../data/catalog';
import { MusclePair } from '../body/MusclePicture';
import { loadInfo, moveOf } from '../body/shows';
import { stillOf, stillPicture } from '../body/stills';
import { MoveView, useInfo } from '../body/MoveView';
import { Bar, Icon, useNav } from '../nav';
import { Stopwatch } from '../components/Stopwatch';
import { doneTyping } from '../components/Wheel';
import { DayHead, emptyEntry, RPE_DEFAULT, rowOf, rpeText, SetEditor, SetList, SetWheels, type Entry } from '../components/Sets';
import { PopupClose, useClosing } from '../components/Popup';
import { explain } from '../components/Guard';
import { DateInput, useDay } from '../components/DateInput';
import { click, signal } from '../sound';
import { toast } from '../toast';
import { restFor, timer } from '../data/timer';
import { setSettings, useSettings } from '../data/settings';
import { fullDate } from '../data/dates';
import { goalOf, working, type Aim } from '../data/goal';
import { isLight } from '../data/light';
import { forTime, loadOf, trackOf } from '../data/kind';
import { parsePlan } from '../data/plan';
import { onBar, type Step } from '../data/plates';
import { bestsOf, judge } from '../data/records';
import { clock, lasts, lineOf, madeBy, setShort, setText, some } from '../data/say';
import { alsoCalled, useExercises } from '../data/search';
import { current, roundOf, roundStep, touchWorkout, untouch, usePlace, workDate } from '../data/workout';
import { WorkoutStrip } from '../components/WorkoutStrip';
import { FavButton } from '../components/Quick';
import { KegelLog } from './Kegel';
import { Memo, Swap, Tune, WarmUp } from './CardTools';
import { TourLink } from '../tour/Tour';
import { useCardStart, useLook } from '../tour/look';
import './card.css';

const DAYS = 10;

/** Подход целиком не хуже цели: повторения, вес (у гравитрона — помощь), время, расстояние. */
const reached = (x: WorkSet, a: Aim, e: Exercise) => (a.dist ? (x.dist ?? 0) >= a.dist * 0.99 && (!a.sec || (x.sec ?? Infinity) <= a.sec) : a.sec ? (forTime(e) ? (x.sec || Infinity) < a.sec : (x.sec ?? 0) >= a.sec) : x.reps >= a.reps && (loadOf(e) === 'assist' ? x.weight <= a.weight + 0.1 : x.weight >= a.weight - 0.1));

/** Засечь время подхода: пять секунд, чтобы встать в положение, дальше счёт; «Стоп» ставит время на барабан. aim — когда подать сигнал. */
function TimeIt({ aim, onDone }: { aim?: number; onDone: (sec: number) => void }) {
  const [from, setFrom] = useState(0), [, tick] = useState(0), said = useRef(0);
  const sec = from ? (Date.now() - from) / 1000 : 0;
  useEffect(() => {
    if (!from) return;
    said.current = 0;
    const t = setInterval(() => {
      const now = (Date.now() - from) / 1000;
      if (said.current < 1 && now >= 0) { said.current = 1; signal('restEnd'); }
      if (said.current < 2 && aim && now >= aim) { said.current = 2; signal('goal'); }
      tick((n) => n + 1);
    }, 200);
    return () => clearInterval(t);
  }, [from, aim]);
  if (!from) return <button className="btn ghost" onClick={() => (click('tap'), setFrom(Date.now() + 5000))}><Icon name="clock" size={20} />Засечь время</button>;
  return (
    <button className="btn ghost time-it" onClick={() => { click('tap'); setFrom(0); if (sec >= 1) onDone(Math.round(sec)); }}>
      <b className="num">{sec < 0 ? Math.ceil(-sec) : lasts(Math.floor(sec))}</b><span>{sec < 0 ? 'приготовьтесь' : 'нажмите, чтобы остановить'}</span>
    </button>
  );
}

/** Карточка упражнения: прошлый раз и цель, ввод подхода, ход тренировки, история. */
export function ExerciseLog({ id, dayId, itemId }: { id: number; dayId?: number; itemId?: number }) {
  const s = useSettings(), nav = useNav();
  const ex = useLiveQuery(() => db.exercises.get(id), [id]);
  const rows = useLiveQuery(() => db.sets.where('exerciseId').equals(id).toArray(), [id]);
  // Упражнение открыли не из дня, но в программе оно есть: цель считаем по тому же плану.
  const plans = useLiveQuery(async () => [...new Set((await db.dayItems.filter((i) => i.exerciseId === id).toArray()).map((i) => i.plan))], [id]);
  const easy = useLiveQuery(async () => new Set((await db.workouts.filter((w) => !!w.light).toArray()).map((w) => w.date)), []);
  const place = usePlace(id, dayId, itemId), { me, live, tasks, i } = place;
  const [day, setDay] = useDay();
  /** Что накрутили сами: у остального — цель или прошлый подход. */
  const [mine, setMine] = useState<Partial<Entry>>({});
  const [rpe, setRpe] = useState<number>(RPE_DEFAULT);
  const [comment, setComment] = useState('');
  const [picked, setPicked] = useState<WorkSet | null>(null);
  const [tool, setTool] = useState<'warm' | 'swap' | 'memo' | 'tune' | null>(null);
  const [days, setDays] = useState(DAYS);
  const [showHow, setShowHow] = useState(false);
  /** Только что записанный подход: его можно отменить. */
  const [just, setJust] = useState<{ set: WorkSet; note?: string; rest: boolean; first: boolean } | null>(null);
  const tapped = useRef(0), addButton = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (!just) return; const t = setTimeout(() => setJust(null), 8000); return () => clearTimeout(t); }, [just]);
  const closePicked = useCallback(() => setPicked(null), []), closeTool = useCallback(() => setTool(null), []);
  const show = ex && moveOf(ex), start = useCardStart('card', !!ex && ex.catalogId !== KEGEL_CATALOG_ID, show?.id, () => setShowHow(true));
  // Советы по технике загружаются вместе с карточкой, а не со всем приложением: к нажатию на «?» они уже готовы.
  useEffect(() => { if (show) void loadInfo(show).catch(() => {}); }, [show]);
  const sets = useMemo(() => [...(rows ?? [])].sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt), [rows]);
  const bests = useMemo(() => (ex ? bestsOf(sets, ex) : {}), [sets, ex]);

  if (!ex) return <div className="screen"><Bar /></div>;
  if (ex.catalogId === KEGEL_CATALOG_ID) return <KegelLog ex={ex} strip={<WorkoutStrip place={place} />} />;

  const by = trackOf(ex), load = loadOf(ex), d = day(), isNow = d === workDate(), work = sets.filter((x) => !x.warm);
  const last = work.filter((x) => x.date === work.findLast((y) => y.date < d)?.date), that = work.filter((x) => x.date === d), today = live && isNow ? current(that, place.w) : that;
  const text = me?.it.plan ?? (plans?.length === 1 ? plans[0] : undefined), plan = text ? parsePlan(text) : undefined;
  // Прошлая тренировка — из лёгкой недели: сколько подходов делать, смотрим по последней обычной.
  const usual = easy?.has(last[0]?.date) ? work.findLast((x) => x.date < d && !easy.has(x.date))?.date : undefined, often = usual ? working(work.filter((x) => x.date === usual), ex).length : undefined;
  const same = last.filter((x) => madeBy(x, ex) === by), goal = same.length === last.length ? goalOf(ex, same, last[0]?.date ?? d, d, plan, s, place.w?.light ?? isLight(), often) : null;
  const count = live && isNow ? me!.done : today.length, need = me?.need ?? goal?.sets.length ?? 0, ready = need > 0 && count >= need;

  // На барабанах — цель следующего подхода. Взяли другой вес — дальше предлагаем его же.
  const entry = (x: WorkSet): Entry => (by === 'time' ? { reps: 0, weight: x.weight, sec: x.sec || 30, dist: 0 } : by === 'dist' ? { reps: 0, weight: 0, sec: x.sec ?? 0, dist: x.dist || 3000 } : { reps: x.reps || 10, weight: x.weight, sec: 0, dist: 0 });
  const prev = today.at(-1), aim = goal?.sets[count], was = goal?.sets[Math.max(0, count - 1)], on = aim && (!prev || Math.abs(prev.weight - (was?.weight ?? prev.weight)) < 0.1);
  const base: Entry = on ? { reps: aim.reps, weight: aim.weight, sec: aim.sec ?? 0, dist: aim.dist ?? 0 } : prev ? entry(prev) : work.length ? entry(work.at(-1)!)
    : { reps: 10, weight: 0, sec: by === 'time' ? 30 : 0, dist: by === 'dist' ? 3000 : 0 };
  // Веса ещё не было: штангу начинают с пустого грифа, а гравитрон — с помощью.
  if (by === 'reps' && !work.length && !base.weight) base.weight = load === 'assist' ? 20 : load === 'weight' && onBar(ex) && s.mass === 'kg' ? 20 : 0;
  const v: Entry = { ...base, ...mine, rpe };

  const [a, b] = live ? roundOf(tasks, i) : [0, 0], round = a < b ? tasks.slice(a, b + 1) : [], restSec = Math.max(0, ...(round.length ? round.flatMap((t) => (t.ex ? restFor(t.ex) : [])) : [restFor(ex)]));

  const save = async (row: Partial<WorkSet>) => {
    if (Date.now() - tapped.current < (row.warm ? 250 : 900)) return; // палец дрогнул: второе касание подряд — не второй подход
    tapped.current = Date.now();
    const d = day(), isNow = d === workDate(); // дата — на миг нажатия: экран мог простоять открытым с вечера
    const at = Date.now(), warm = !!row.warm, set = { reps: 0, weight: 0, ...row, exerciseId: id, date: d, comment: comment.trim(), createdAt: at } as WorkSet;
    if (warm) set.comment = '';
    let first = false;
    try {
      set.id = (await db.sets.add(set)) as number;
      if (isNow) first = touchWorkout(at);
    } catch (e) {
      return void toast('Подход не записался', explain(e as Error), 'info', 7000, false);
    }
    // Рекорд громко — только если он побит против прошлых дней, а не против подхода пять минут назад.
    const feat = judge(sets, set, ex, s), old = feat && judge(sets.filter((x) => x.date < d), set, ex, s), loud = !!feat && !!old && old.kind === feat.kind && feat.kind !== 'power';
    // В суперсете после подхода — сразу к соседнему упражнению, отдых после круга.
    const step = live && isNow ? roundStep(tasks, i, count + 1) : undefined, rest = isNow && s.autoRest && !warm && restSec > 0 && (!step || step.rest);
    setJust({ set, rest, first, note: warm ? 'Разминочный подход' : feat?.kind === 'power' ? `Сила выросла: ${feat.text}.` : undefined });
    if (!warm) { setComment(''); setMine({}); }
    // Кнопка вздрагивает: записано. Саму кнопку не пересоздаём — иначе касание, начатое в этот миг, пропало бы.
    const b = addButton.current;
    if (b) { b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse'); }
    if (loud) {
      signal('record');
      toast('Новый рекорд', `${ex.name}: ${old.text}.`, 'win', 6000);
    } else if (first) {
      signal('workoutStart');
      toast('Тренировка началась', 'Первый подход записан. Хорошей тренировки!', 'win', 3500);
    } else click('tap');
    if (rest) timer.rest(restSec, ex.groups);
  };
  const add = () => { doneTyping(); if (!emptyEntry(by, v)) void save({ ...rowOf(by, v), rpe: by === 'dist' ? undefined : rpe }); };
  const warmUp = (x: Step) => void save({ reps: x.reps, weight: x.kg, warm: true });
  const cancel = async () => {
    if (!just) return;
    const { set } = just;
    click('tap');
    setJust(null);
    await db.sets.delete(set.id);
    if (just.rest) timer.reset('timer');
    await untouch();
    if (set.warm) return;
    // Вернуть на барабаны то, что отменили: чаще всего поправить надо одно число.
    setMine(entry(set));
    if (set.comment && !comment) setComment(set.comment);
  };

  const byDate = new Map<string, WorkSet[]>();
  for (const x of sets) byDate.set(x.date, [...(byDate.get(x.date) ?? []), x]);
  const history = [...byDate.entries()].reverse(), marks = new Set(Object.values(bests).flatMap((x) => ('id' in x ? [x.id] : 'x' in x ? [x.x.id] : [])));
  const top = bests.weight ?? bests.time ?? bests.dist ?? bests.reps, target = mine.weight ?? ((on ? aim.weight : 0) || v.weight), canWarm = by === 'reps' && load === 'weight';
  const met = ready && !!goal && goal.sets.every((x, k) => today[k] && reached(today[k], x, ex));
  const tiles = last.slice(0, last.length > 6 ? 5 : 6), notes = last.filter((x) => x.comment).slice(-2);
  const how = by === 'time' ? 'Наберите время' : by === 'dist' ? 'Наберите расстояние и время' : load === 'body' ? 'Наберите повторения' : 'Наберите повторения и вес';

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
            <button className="icon-btn" data-tour={show ? 'card-move' : 'card-how'} aria-label="Как выполнять" aria-haspopup="dialog" onClick={() => setShowHow(true)} style={{ fontWeight: 700, fontSize: 19 }}>?</button>
          </>
        }
      />
      <div className="body">
        {s.exTimer && <Stopwatch compact rest={restSec} onRest={(sec) => void db.exercises.update(id, { rest: sec })} />}
        {showHow && <HowPopup ex={ex} record={top && `${setText(top, ex, s)}, ${fullDate(top.date)}`} first={start.look} onClose={() => (setShowHow(false), start.closed())} />}
        {tool === 'warm' && <WarmUp ex={ex} kg={target} done={sets.filter((x) => x.warm && x.date === d)} add={warmUp} onClose={closeTool} />}
        {tool === 'swap' && <Swap ex={ex} place={place} itemId={itemId} onClose={closeTool} />}
        {tool === 'memo' && <Memo ex={ex} onClose={closeTool} />}
        {tool === 'tune' && <Tune ex={ex} onClose={closeTool} />}

        {ex.memo && <button className="memo" aria-label={`Заметка: ${ex.memo}. Изменить`} onClick={() => (click('tick'), setTool('memo'))}><Icon name="note" size={18} /><span>{ex.memo}</span></button>}

        {(last.length > 0 || goal) && (
          <section className="card last" data-tour="card-last">
            {last.length > 0 && (
              <>
                <div className="row-between"><b>В прошлый раз</b><span className="muted" style={{ fontSize: 13 }}>{fullDate(last[0].date)}</span></div>
                <div className={'tiles' + (last.length > 3 ? ' many' : '')}>
                  {tiles.map((x) => <div className="tile" key={x.id}><b>{setShort(x, ex, s)}</b>{by === 'dist' ? !!x.sec && <small>за {lasts(x.sec)}</small> : x.rpe !== undefined && <small>RPE {rpeText(x.rpe)}</small>}</div>)}
                  {last.length > tiles.length && <div className="tile"><b>ещё {last.length - tiles.length}</b></div>}
                </div>
                {notes.map((x) => <div key={x.id} className="muted" style={{ fontSize: 13.5 }}>Подход {last.indexOf(x) + 1}: {x.comment}</div>)}
              </>
            )}
            {met ? <div className="hint-strip"><Icon name="check" size={20} /><div><b>Цель на сегодня выполнена.</b> Сделано {lineOf(today, ex, s)}.</div></div>
              : goal && <div className="hint-strip"><Icon name="trend" size={20} /><div><b>{goal.head}</b> {goal.text}</div></div>}
          </section>
        )}

        <div className="card enter">
          <div className={'enter-top' + (canWarm ? ' wide' : '')}>
            <DateInput value={d} onChange={setDay} />
            {canWarm ? <button className="link" data-tour="card-warm" onClick={() => (click('tick'), setTool('warm'))}><Icon name="plates" size={20} />Разминка</button> : <span className="muted" style={{ fontSize: 13 }}>Дата подхода</span>}
          </div>
          <SetWheels ex={ex} by={by} value={v} put={({ rpe: r, ...p }) => { if (r !== undefined) setRpe(r); if (Object.keys(p).length) setMine((m) => ({ ...m, ...p })); }} />
          {by === 'time' && <TimeIt aim={forTime(ex) ? undefined : aim?.sec} onDone={(sec) => setMine((m) => ({ ...m, sec }))} />}
          <input className="input" data-tour="card-comment" placeholder="Комментарий" aria-label="Комментарий" value={comment} onChange={(e) => setComment(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
          <button ref={addButton} className="btn add" data-tour="card-add" onAnimationEnd={(e) => e.currentTarget.classList.remove('pulse')} onClick={add} disabled={emptyEntry(by, v)}>
            <Icon name="plus" size={21} />{ready ? 'Записать подход сверх плана' : `Записать подход${need > 1 ? ` ${count + 1} из ${need}` : count ? ` ${count + 1}` : ''}`}
          </button>
          {/* Две строки на одном месте: записали — можно отменить, потом снова отдых. */}
          {just ? <div className="just" role="status"><span>Записано: <b>{setText(just.set, ex, s)}</b>{just.note && <small>{just.note}</small>}</span><button className="link" onClick={cancel}>Отменить</button></div> : (
            <button className="rest-row" data-tour="card-rest" onClick={() => (click('tick'), setTool('tune'))}>
              <Icon name="clock" size={18} /><span>{round.length ? 'Отдых после круга' : 'Отдых после подхода'}</span><b>{!s.autoRest ? 'выключен' : restSec ? clock(restSec) : 'не нужен'}, изменить</b>
            </button>
          )}
        </div>

        <WorkoutStrip place={place} />

        <div className="tools" data-tour="card-tools">
          <button onClick={() => (click('tick'), setTool('swap'))}><Icon name="swap" size={21} />{me ? 'Заменить' : 'Похожие'}</button>
          <button onClick={() => (click('tick'), setTool('memo'))}><Icon name="note" size={21} />Заметка</button>
          <button onClick={() => (click('tick'), setTool('tune'))}><Icon name="tune" size={21} />Настроить</button>
        </div>

        {picked && <SetEditor set={picked} sets={byDate.get(picked.date)} onClose={closePicked} />}

        {!rows ? null : history.length === 0 ? (
          <div className="empty" data-tour="card-empty">Подходов пока нет. {how} и нажмите «Записать подход».</div>
        ) : (
          <div className="card flush" data-tour="card-history">
            <div className="hist-head"><b>История</b><button className="link" onClick={() => (click('tick'), nav.push({ s: 'progress', id }))}><Icon name="trend" size={18} />График</button></div>
            {history.slice(0, days).map(([date, list]) => (
              <div key={date}>
                <DayHead date={date} onEdit={() => setPicked(list.at(-1)!)} />
                <SetList sets={list} ex={ex} onTap={setPicked} best={marks} />
              </div>
            ))}
            {history.length > days && <button className="hist-more" onClick={() => (click('tick'), setDays(days + 20))}>Показать ещё {some(Math.min(20, history.length - days), 'тренировку', 'тренировки', 'тренировок')}</button>}
          </div>
        )}
        <TourLink id="card" />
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
  const move = moveOf(ex), info = useInfo(move), still = move ? undefined : stillOf(ex), stays = !!(move || still);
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
          <MoveView show={move} info={info} onPlay={look.play} onFail={look.fail} />
        ) : still ? (
          <div className="move-stage still"><img src={stillPicture(still, theme)} alt={still.alt} /></div>
        ) : (
          <div className="how-figure">
            <MusclePair muscles={musclesOf(ex.groups)} size={150} />
          </div>
        )}
        {muscles && !move && <div className="muted" style={{ fontSize: 14 }}>Работают: {muscles}</div>}
        <div style={{ fontWeight: 700, fontSize: 16, marginTop: 4 }}>Техника</div>
        {info ? <ol className="move-tips">{info.tips.map((t) => <li key={t}>{t}</li>)}</ol>
          : <div className="muted" style={{ fontSize: 14, lineHeight: 1.5 }}>{ex.howTo || 'Описание техники пока не добавлено.'}</div>}
        {ex.equipment && <div className="faint" style={{ fontSize: 13 }}>Снаряд: {ex.equipment}</div>}
        {called.length > 0 && <div className="faint" style={{ fontSize: 13 }}>Также называют: {called.join('; ')}</div>}
        {record && <div className="faint" style={{ fontSize: 13 }}>Рекорд: {record}</div>}
        {!stays && <div className="faint" style={{ fontSize: 12 }}>Закроется само через 40 секунд. Нажмите в любом месте или на крестик, чтобы закрыть сейчас.</div>}
      </div>
    </div>
  );
}
