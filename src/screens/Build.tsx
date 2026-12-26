// «Собрать программу»: опрос по шагам. Каждый шаг — отдельный экран, поэтому «Назад» и свайп возвращают к прошлому вопросу.
import { useDeferredValue, useMemo, useRef, useState, type ReactNode } from 'react';
import { asked, assemble, answer, autoPick, instead, KIT, kitFor, lacks, LEVELS, longest, minutesOfDay, MOST, MUSCLES, muscleName, needOf, offers, onMuscle, perOf, planOf, preset, REPS, restart, saveReady, some, splitDays, splitToFit, styled, useAnswers, type Answers, type Goal } from '../data/builder';
import type { Exercise } from '../data/db';
import { search, useExercises } from '../data/search';
import { GroupPicture } from '../body/MusclePicture';
import { Bar, Icon, useNav } from '../nav';
import { click } from '../sound';
import { toast } from '../toast';
import { ExercisePicture, SearchField } from './Exercises';

/** Шаги опроса; мышцы — отдельными шагами «pick:quads». */
const stepsOf = (a: Answers) => ['where', 'kit', 'goal', 'level', ...(styled(a.goal) ? ['volume'] : ['muscles', 'split', 'volume']), ...asked(a).map((m) => 'pick:' + m), 'result'];

function Step({ step, title, hint, children, can = true, next = 'Дальше', ghost, onNext }: { step: string; title: string; hint?: ReactNode; children: ReactNode; can?: boolean; next?: string; ghost?: boolean; onNext?: () => void }) {
  const nav = useNav(), a = useAnswers(), steps = stepsOf(a), at = steps.indexOf(step);
  const go = () => { click('tap'); onNext?.(); nav.push({ s: 'build', step: stepsOf(a)[at + 1] }); };
  return (
    <div className="screen build">
      <Bar title="Собрать программу" right={step === 'where' && a.where ? <button className="link" onClick={() => (click('tick'), restart())}>Сбросить</button> : undefined} />
      <div className="work-bar build-bar" role="img" aria-label={`Шаг ${at + 1} из ${steps.length}`}><i style={{ width: `${((at + 1) / steps.length) * 100}%` }} /></div>
      <div className="body">
        <div><h2 className="build-q">{title}</h2>{hint && <div className="muted build-hint">{hint}</div>}</div>
        {children}
      </div>
      <div className="build-foot"><button className={'btn' + (ghost ? ' ghost' : '')} disabled={!can} onClick={go}>{next}</button></div>
    </div>
  );
}

/** Варианты, из которых выбирают один. */
function One<T extends string>({ list, value, onPick }: { list: readonly { id: T; name: string; about?: string }[]; value?: T; onPick: (v: T) => void }) {
  return (
    <div className="card flush list" role="radiogroup">
      {list.map((x) => (
        <button className="item" role="radio" aria-checked={value === x.id} key={x.id} onClick={() => (click('tick'), onPick(x.id))}>
          <span className="grow">{x.name}{x.about && <div className="sub">{x.about}</div>}</span>
          <span className={'tick round' + (value === x.id ? ' on' : '')} aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}
const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
function Chips({ list, value, onChange, label }: { list: { id: string; name: string }[]; value: string[]; onChange: (v: string[]) => void; label: string }) {
  return (
    <div className="chips" role="group" aria-label={label}>
      {list.map((x) => <button className="chip" key={x.id} aria-pressed={value.includes(x.id)} onClick={() => (click('tick'), onChange(toggle(value, x.id)))}>{x.name}</button>)}
    </div>
  );
}

/** Готовые числа и поле для своего. */
function Count({ label, options, value, onChange, min, max, unset }: { label: string; options: { v: number; name: string; sub?: string }[]; value?: number; onChange: (v: number | undefined) => void; min: number; max: number; unset?: string }) {
  const [text, setText] = useState<string | null>(null);
  const known = options.some((o) => o.v === value);
  const type = (raw: string) => {
    const t = raw.replace(/\D/g, '').slice(0, 3), v = Number(t);
    setText(t);
    if (t && v >= min) onChange(Math.min(max, v));
    else if (!t && unset) onChange(undefined);
  };
  return (
    <div className="count" role="group" aria-label={label}>
      {unset && <button className="chip" aria-pressed={value === undefined} onClick={() => (click('tick'), setText(null), onChange(undefined))}>{unset}</button>}
      {options.map((o) => <button className="chip" key={o.v} aria-pressed={value === o.v} onClick={() => (click('tick'), setText(null), onChange(o.v))}>{o.name}{o.sub && <small>{o.sub}</small>}</button>)}
      <input className={'input own' + (value !== undefined && !known ? ' on' : '')} inputMode="numeric" enterKeyHint="done" autoComplete="off" placeholder="Своё" aria-label={`${label}: своё число`} value={text ?? (value !== undefined && !known ? String(value) : '')}
        onChange={(e) => type(e.target.value)} onBlur={() => setText(null)} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
    </div>
  );
}

/** «15–20» не разрывается на две строки. */
const solid = (s: string) => s.replace('–', '\u2060–\u2060');

const PLACES = [
  { id: 'gym', name: 'В спортзале', about: 'Дальше спросим, какие есть тренажёры' },
  { id: 'home', name: 'Дома', about: 'Дальше спросим, что есть из снарядов и мебели' },
  { id: 'street', name: 'На улице', about: 'Спортивная площадка или парк' },
] as const;
const GOALS: { id: Goal; name: string; about: string }[] = [
  { id: 'mass', name: 'Набрать мышцы', about: 'По 8–12 повторений' },
  { id: 'power', name: 'Стать сильнее', about: 'Тяжёлые веса, по 4–6 повторений' },
  { id: 'endure', name: 'Выносливость', about: 'Лёгкие веса, по 15–20 повторений' },
  { id: 'slim', name: 'Похудеть и подтянуться', about: 'Короткий отдых, по 12–15 повторений' },
  { id: 'keep', name: 'Поддерживать форму', about: 'Без предельных усилий' },
  { id: 'yoga', name: 'Йога', about: 'Набор поз для занятия' },
  { id: 'pilates', name: 'Пилатес', about: 'Упражнения на корпус и осанку' },
  { id: 'stretch', name: 'Растяжка', about: 'Гибкость всего тела' },
];

export function BuildStep({ step }: { step: string }) {
  if (step.startsWith('pick:')) return <PickStep id={step.slice(5)} />;
  switch (step) {
    case 'kit': return <KitStep />;
    case 'goal': return <GoalStep />;
    case 'level': return <LevelStep />;
    case 'muscles': return <MuscleStep />;
    case 'split': return <SplitStep />;
    case 'volume': return <VolumeStep />;
    case 'result': return <ResultStep />;
    default: return <WhereStep />;
  }
}

function WhereStep() {
  const a = useAnswers();
  return <Step step="where" title="Где вы тренируетесь?" can={!!a.where}><One list={PLACES} value={a.where} onPick={(where) => where !== a.where && answer({ where, kit: kitFor(where), picks: {} })} /></Step>;
}

function KitStep() {
  const a = useAnswers(), gym = a.where === 'gym';
  return (
    <Step step="kit" title={gym ? 'Что есть в вашем зале?' : a.where === 'street' ? 'Что есть на площадке и с собой?' : 'Что есть дома?'} hint={gym ? 'Отмечено всё обычное оборудование. Снимите то, чего у вас нет, и упражнения на нём не предложим.' : 'Отметьте всё, что подходит. Ничего нет — просто нажмите «Дальше»: упражнения будут с весом своего тела.'}>
      {KIT.filter((k) => k.at.includes(a.where ?? 'home')).map((k) => (
        <section className="card build-kit" key={k.title}>
          <b>{k.title}</b>
          {k.hint && <div className="muted">{k.hint}</div>}
          <Chips label={k.title} list={k.things} value={a.kit} onChange={(kit) => answer({ kit, picks: {} })} />
        </section>
      ))}
    </Step>
  );
}

function GoalStep() {
  const a = useAnswers();
  return <Step step="goal" title="Какая цель?" can={!!a.goal}><One list={GOALS} value={a.goal} onPick={(goal) => answer({ goal, reps: undefined, minutes: undefined, per: styled(goal) ? 8 : styled(a.goal) ? 1 : a.per, picks: styled(goal) !== styled(a.goal) || styled(goal) ? {} : a.picks })} /></Step>;
}

function LevelStep() {
  const a = useAnswers();
  const who = (w: NonNullable<Answers['who']>) => { click('tick'); answer({ who: w, ...(a.part && a.part !== 'own' ? { muscles: preset(a.part, w) } : {}), accent: w === 'woman' && !a.accent.length ? ['glutes'] : a.who === 'woman' && w !== 'woman' && a.accent.join() === 'glutes' ? [] : a.accent }); };
  return (
    <Step step="level" title="Как давно вы тренируетесь?" hint="От этого зависит, сколько подходов предложить и какие упражнения показать первыми." can={!!a.level}>
      <One list={LEVELS} value={a.level} onPick={(level) => answer({ level, sets: LEVELS.find((l) => l.id === level)!.sets })} />
      <div className="sect-label">Для кого программа</div>
      <div className="seg">{([['any', 'Не важно'], ['man', 'Мужчина'], ['woman', 'Женщина']] as const).map(([id, name]) => <button key={id} aria-pressed={(a.who ?? 'any') === id} onClick={() => who(id)}>{name}</button>)}</div>
    </Step>
  );
}

const PARTS = [['all', 'Всё тело'], ['top', 'Верх'], ['low', 'Низ']] as const;
function MuscleStep() {
  const a = useAnswers();
  const own = (muscles: string[]) => answer({ muscles, part: 'own', accent: a.accent.filter((x) => muscles.includes(x)) });
  return (
    <Step step="muscles" title="Что будете тренировать?" hint="Выберите готовый набор или отметьте нужные мышцы." can={a.muscles.length > 0} next={a.muscles.length ? `Дальше, мышц: ${a.muscles.length}` : 'Дальше'}>
      <div className="seg">{PARTS.map(([id, name]) => <button key={id} aria-pressed={a.part === id} onClick={() => { const muscles = preset(id, a.who); click('tick'); answer({ part: id, muscles, accent: a.accent.filter((x) => muscles.includes(x)) }); }}>{name}</button>)}</div>
      <div className="build-muscles" role="group" aria-label="Мышцы">
        {MUSCLES.map((m) => (
          <button key={m.id} aria-pressed={a.muscles.includes(m.id)} onClick={() => (click('tick'), own(toggle(a.muscles, m.id)))}>
            <GroupPicture id={m.id} category /><span>{m.name}</span>
          </button>
        ))}
      </div>
      {a.muscles.length > 1 && (
        <section className="card build-kit">
          <b>Акцент, если нужен</b>
          <div className="muted">На эти мышцы будет на одно упражнение больше.</div>
          <Chips label="Акцент" list={MUSCLES.filter((m) => a.muscles.includes(m.id))} value={a.accent} onChange={(accent) => answer({ accent })} />
        </section>
      )}
    </Step>
  );
}

function SplitStep() {
  const a = useAnswers(), max = asked(a).length;
  const list = [1, 2, 3, 4, 5].filter((n) => n <= max).map((n) => ({
    id: String(n), name: n === 1 ? 'Все мышцы за одну тренировку' : `Сплит на ${some(n, 'день', 'дня', 'дней')}`, about: n === 1 ? 'Фулбоди: удобно, если занимаетесь 2–3 раза в неделю' : splitDays({ ...a, days: n }).map((d) => d.name).join(' • '),
  }));
  return <Step step="split" title="Всё сразу или по дням?" hint="Сплит — это когда на каждой тренировке свои мышцы."><One list={list} value={String(Math.min(a.days, max))} onPick={(n) => answer({ days: Number(n) })} /></Step>;
}

function VolumeStep() {
  const nav = useNav(), a = useAnswers(), all = useExercises(), level = LEVELS.find((l) => l.id === a.level), style = styled(a.goal);
  const most = longest(a), fit = splitToFit(a), over = !!a.minutes && !style && minutesOfDay(a, most) > a.minutes + 5;
  const auto = () => { if (!all) return; click('tap'); answer({ picks: autoPick(all, a) }); nav.push({ s: 'build', step: 'result' }); };
  return (
    <Step step="volume" title="Сколько хотите делать?" next="Выбрать упражнения">
      <section className="card build-kit">
        <b>{style ? 'Упражнений за одно занятие' : 'Упражнений на одну мышцу за тренировку'}</b>
        <Count label="Упражнений" min={1} max={style ? 30 : 8} value={a.minutes ? undefined : a.per} onChange={(per) => per && answer({ per, minutes: undefined })} options={(style ? [6, 8, 10, 12] : [1, 2, 3]).map((v) => ({ v, name: String(v) }))} />
        {!style && <>
          <div className="muted">Или скажите, сколько есть времени, — посчитаем за вас.</div>
          <Chips label="Время" list={[30, 45, 60, 90].map((m) => ({ id: String(m), name: `${m} минут` }))} value={a.minutes ? [String(a.minutes)] : []} onChange={(v) => answer({ minutes: v.length ? Number(v.at(-1)) : undefined })} />
        </>}
      </section>
      {!style && <>
        <section className="card build-kit">
          <b>Подходов в упражнении</b>
          <div className="muted">Начинающему хватит 2, со средним уровнем — {solid('3–4')}, продвинутому — 5.{level && ` Ваш уровень: ${level.name.toLowerCase()}, советуем ${solid(level.hint)}.`}</div>
          <Count label="Подходов" min={1} max={10} value={a.sets} onChange={(sets) => sets && answer({ sets })} options={[2, 3, 4, 5].map((v) => ({ v, name: String(v) }))} />
        </section>
        <section className="card build-kit">
          <b>Повторений в подходе</b>
          <div className="muted">На силу — {solid('4–6')}, на массу — {solid('8–12')}, на выносливость — {solid('15–20')}. «По цели» подберёт число для каждого упражнения.</div>
          <Count label="Повторений" min={1} max={100} unset="По цели" value={a.reps} onChange={(reps) => answer({ reps })} options={REPS.map((r) => ({ v: r.mid, name: String(r.mid), sub: r.name.toLowerCase() }))} />
        </section>
      </>}
      <div className="card build-sum">
        {!style && a.minutes ? <>Получается {some(perOf(a), 'упражнение', 'упражнения', 'упражнений')} на мышцу. </> : null}
        {some(most, 'упражнение', 'упражнения', 'упражнений')} за тренировку, примерно <b>{minutesOfDay(a, most)} минут</b>.
        {over ? <div className="muted">В {a.minutes} минут не уложиться: мышц много. {fit ? 'Разделите их на дни.' : 'Возьмите меньше подходов или мышц.'}</div>
          : !style && minutesOfDay(a, most) > 100 && <div className="muted">Это долго. Возьмите меньше упражнений или вернитесь и разделите мышцы на дни.</div>}
        {fit && <button className="link" onClick={() => (click('tap'), answer({ days: fit }))}>Разделить на {some(fit, 'день', 'дня', 'дней')}</button>}
      </div>
      <button className="link build-auto" disabled={!all} onClick={auto}>Подобрать все упражнения за меня</button>
    </Step>
  );
}

const TOP = 10, MORE = 3;
/** Упражнения на одну мышцу: топ-10, ещё по 10, а после трёх нажатий — весь список. */
function PickStep({ id }: { id: string }) {
  const nav = useNav(), a = useAnswers(), all = useExercises(), style = styled(a.goal);
  const ids = asked(a), need = needOf(a, id), picked = a.picks[id] ?? [], limit = need * MOST;
  const [pages, setPages] = useState(1), [whole, setWhole] = useState(false), [q, setQ] = useState(''), [rows, setRows] = useState(60), late = useDeferredValue(q);
  const others = new Map(Object.entries(a.picks).filter(([m]) => m !== id && ids.includes(m)).flatMap(([m, l]) => l.map((e) => [e, m] as const)));
  const fit = useMemo(() => (all ? offers(all, id, a) : []), [all, id, a.where, a.level, a.kit]);
  const full = useMemo(() => { if (!whole || !all) return []; const { top, rest } = search(all, id, late), l = [...top, ...rest]; return [...l.filter((e) => !lacks(e, a).length), ...l.filter((e) => lacks(e, a).length)]; }, [whole, all, id, late, a.where, a.kit]);
  // Уже отмеченное для другой мышцы второй раз не предлагаем.
  const free = fit.filter((e) => !others.has(e.id)), shown = whole ? full.slice(0, rows) : free.slice(0, pages * TOP);
  // Выбрали из полного списка и вернулись — отмеченное должно быть видно.
  const hidden = whole ? [] : picked.flatMap((x) => (shown.some((e) => e.id === x) ? [] : all?.find((e) => e.id === x) ?? []));
  const toggleOne = (e: Exercise) => {
    if (!picked.includes(e.id) && picked.length >= limit) return toast('Достаточно', `Из ${limit} уже выйдет ${some(MOST, 'разная тренировка', 'разные тренировки', 'разных тренировок')}. Снимите лишнее, чтобы выбрать другое.`, 'info', 3500, false);
    click('tick');
    answer({ picks: { ...a.picks, [id]: picked.includes(e.id) ? picked.filter((x) => x !== e.id) : [...picked, e.id] } });
  };
  const variants = Math.ceil(picked.length / need), at = ids.indexOf(id);
  const row = (e: Exercise) => {
    const on = picked.includes(e.id), no = lacks(e, a), how = instead(e, a), busy = others.get(e.id);
    return (
      <div className="item pick-row" key={e.id}>
        <button className="pick-main" role="checkbox" aria-checked={on} onClick={() => toggleOne(e)}>
          <ExercisePicture ex={e} />
          <span className="grow">{e.name}
            {no.length ? <div className="sub">Нужно: {no.map((x) => x[0].toLowerCase() + x.slice(1)).join(', ')}</div> : how ? <div className="sub">{how[0].toUpperCase() + how.slice(1)}</div> : e.equipment && <div className="sub">{e.equipment}</div>}
            {busy && <div className="sub">Уже выбрано: {muscleName(busy).toLowerCase()}</div>}
          </span>
          <span className={'tick' + (on ? ' on' : '')} aria-hidden="true" />
        </button>
        <button className="icon-btn" aria-label={`Техника: ${e.name}`} onClick={() => nav.push({ s: 'exercise', id: e.id })} style={{ fontWeight: 700, fontSize: 17 }}>?</button>
      </div>
    );
  };
  return (
    <Step step={'pick:' + id} title={style ? muscleName(id) : `Упражнения на ${onMuscle(id)}`} ghost={!picked.length} can={!!all && (!style || picked.length > 0)}
      hint={<>{ids.length > 1 && `Мышца ${at + 1} из ${ids.length}. `}На одну тренировку нужно {some(need, 'упражнение', 'упражнения', 'упражнений')}. Отметите больше — они будут чередоваться.</>}
      next={!picked.length ? (style ? 'Отметьте упражнения' : 'Пропустить эту мышцу') : variants > 1 ? `Дальше, разных тренировок: ${variants}` : `Дальше, выбрано: ${picked.length}`}>
      {!all && <div className="empty soon" role="status">Загружаем упражнения…</div>}
      {!!all && !picked.length && !!free.length && <button className="link build-auto" onClick={() => (click('tap'), answer({ picks: autoPick(all, a, id) }))}>Выбрать за меня самые популярные</button>}
      {whole && <SearchField id={id} value={q} onChange={(v) => (setQ(v), setRows(60))} />}
      {!!all && !whole && !free.length && <div className="card empty">С тем, что вы отметили, упражнений на {onMuscle(id)} нет. Помогут бутылки с водой, рюкзак или резинка: вернитесь и отметьте их, если есть.</div>}
      {hidden.length > 0 && <><div className="sect-label">Уже отмечено</div><div className="card flush list pics">{hidden.map(row)}</div></>}
      {shown.length > 0 && <div className="card flush list pics">{shown.map(row)}</div>}
      {whole && !shown.length && <div className="card empty">Ничего не нашлось. Попробуйте другое слово.</div>}
      {whole ? full.length > shown.length && <button className="btn ghost" onClick={() => setRows(rows + 120)}>Показать ещё ({full.length - shown.length})</button>
        : !!all && (pages <= MORE && free.length > shown.length
          ? <button className="btn ghost" onClick={() => (click('tick'), setPages(pages + 1))}>Показать ещё {Math.min(TOP, free.length - shown.length)} популярных</button>
          : <button className="btn ghost" onClick={() => (click('tick'), setWhole(true))}>{style ? 'Показать все упражнения' : 'Показать все упражнения на эту мышцу'}</button>)}
    </Step>
  );
}

function ResultStep() {
  const nav = useNav(), a = useAnswers(), all = useExercises(), busy = useRef(false);
  const r = useMemo(() => (all ? assemble(all, a) : null), [all, a]);
  const [name, setName] = useState<string | null>(null);
  const save = async () => {
    if (!r?.days.length || busy.current) return;
    busy.current = true;
    click('tap');
    try {
      const id = await saveReady(r, name?.trim() || r.name, a);
      answer({ picks: {} });
      toast('Программа сохранена', 'Откройте день и нажмите «Начать тренировку».', 'info', 3500, false);
      nav.reset({ s: 'program', id });
    } finally { busy.current = false; }
  };
  const skipped = styled(a.goal) ? [] : asked(a).filter((m) => !a.picks[m]?.length);
  return (
    <div className="screen build">
      <Bar title="Ваша программа" />
      <div className="body">
        {!r ? <div className="empty soon" role="status">Загружаем упражнения…</div> : !r.days.length ? <div className="card empty">Вы не отметили ни одного упражнения. Вернитесь назад и выберите хотя бы одно.</div> : <>
          <label className="field"><span>Название</span><input className="input" value={name ?? r.name} maxLength={60} onChange={(e) => setName(e.target.value)} /></label>
          <div className="muted build-hint">
            {r.days.length > 1 ? `Тренировок: ${r.days.length}. Делайте их по очереди, после последней начинайте сначала.` : 'Одна тренировка, повторяйте её с отдыхом в день-два.'}
            {skipped.length > 0 && ` Без упражнений остались: ${skipped.map((m) => muscleName(m).toLowerCase()).join(', ')}.`}
          </div>
          {r.days.map((d, i) => (
            <section key={i} className="build-day">
              <div className="row-between"><b>{d.name}</b><span className="faint">≈ {minutesOfDay(a, d.items.length)} мин</span></div>
              <div className="card flush list pics">
                {d.items.map((x) => (
                  <button className="item" key={x.e.id} onClick={() => nav.push({ s: 'exercise', id: x.e.id })}>
                    <ExercisePicture ex={x.e} /><span className="grow">{x.e.name}<div className="sub">{planOf(x.e, a)}</div>{lacks(x.e, a).length > 0 && <div className="sub">Нужно: {lacks(x.e, a).map((n) => n[0].toLowerCase() + n.slice(1)).join(', ')}</div>}</span><span className="chev"><Icon name="chev" size={18} /></span>
                  </button>
                ))}
              </div>
            </section>
          ))}
        </>}
      </div>
      {!!r?.days.length && <div className="build-foot"><button className="btn" onClick={save}>Сохранить программу</button></div>}
    </div>
  );
}
