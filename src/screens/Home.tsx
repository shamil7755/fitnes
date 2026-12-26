import { tipOfDay } from '../data/tips';
import { click, signal } from '../sound';
import { toast } from '../toast';
import { timer } from '../data/timer';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../data/db';
import { BodyMap, PART_NAMES } from '../body/BodyMap';
import { exerciseCount, groupShare, muscleLevels, sinceDays, tonnage, weeklyTonnage, workoutDates } from '../data/stats';
import { fmt, massLabel, toMass, useSettings } from '../data/settings';
import { fullDate, today } from '../data/dates';
import { useNav } from '../nav';
import { groupById, musclesOf } from '../data/catalog';
import { lazy, Suspense, useState } from 'react';
import { TourButton } from '../tour/Tour';

const SPANS = [['last', 'Последняя'], ['7', 'Неделя'], ['30', 'Месяц'], ['all', 'Всё время']] as const;
type Span = (typeof SPANS)[number][0];
const FIN = 'fitnes.finished';
/** Голова, кисти, колени и стопы — не мышцы, подходов по ним не считаем. */
const Body3D = lazy(() => import('../body/Body3D'));

/** Фигура на главной — объёмная, из 3D-модели. */
function Figure({ levels, info, onPick }: { levels?: Record<string, number>; info?: (part: string) => string | undefined; onPick?: (part: string | null) => void }) {
  return (
    <div data-tour={levels ? 'home-figure' : 'home-empty'} style={{ display: 'flex', flexDirection: 'column', gap: 8, alignSelf: 'stretch' }}>
      {/* Пока грузится модель — прежняя нарисованная фигура. */}
      <Suspense fallback={<BodyMap muscles={[]} levels={levels} size={300} interactive info={info} />}>
        <Body3D levels={levels} info={info} onPick={onPick} size={400} />
      </Suspense>
    </div>
  );
}

const PART_IS_MUSCLE = (part: string) => !['head', 'hand', 'knee', 'foot'].includes(part);

export function Home() {
  const s = useSettings();
  const nav = useNav();
  const [span, setSpan] = useState<Span>('last');
  const [part, setPart] = useState<string | null>(null);
  const [finished, setFinished] = useState(() => localStorage.getItem(FIN));
  const data = useLiveQuery(async () => ({ sets: await db.sets.toArray(), exercises: await db.exercises.toArray() }));
  if (!data) return null;
  const { sets, exercises } = data;
  const byId = new Map(exercises.map((e) => [e.id, e]));
  const dates = workoutDates(sets);
  const last = dates.at(-1);
  const lastSets = last ? sets.filter((x) => x.date === last) : [];
  const weeks = weeklyTonnage(sets);
  const max = Math.max(1, ...weeks.map((w) => w.value));
  const unit = massLabel(s);
  const w = (v: number) => fmt(toMass(v, s), 0);
  const spanSets = span === 'last' ? lastSets : span === 'all' ? sets : sinceDays(sets, Number(span));
  const todaySets = sets.filter((x) => x.date === today());
  const minutes = todaySets.length ? Math.max(1, Math.round((Date.now() - Math.min(...todaySets.map((x) => x.createdAt))) / 60000)) : 0;
  const tip = tipOfDay();
  const finish = () => {
    localStorage.setItem(FIN, today());
    setFinished(today());
    signal('workoutEnd');
    timer.reset();
    toast('Тренировка завершена', `${minutes} мин, упражнений: ${exerciseCount(todaySets)}, тоннаж ${w(tonnage(todaySets))} ${unit}. Восстанавливайтесь: белок и сон.`, 'win', 7000);
  };
  /** Первый день первой программы; программ нет — их список. */
  const begin = async () => {
    click('tap');
    for (const p of await db.programs.orderBy('order').toArray()) {
      const [day] = await db.days.where('programId').equals(p.id).sortBy('order');
      if (day) return nav.push({ s: 'day', id: day.id });
    }
    nav.push({ s: 'programs' });
  };
  const periods = [7, 30, 365].map((d) => ({ d, sets: sinceDays(sets, d) }));
  const hits = (p: string) => (x: (typeof sets)[number]) => musclesOf(byId.get(x.exerciseId)?.groups ?? []).includes(p);
  const muscle = part && PART_IS_MUSCLE(part) ? part : null;
  const muscleSets = muscle ? spanSets.filter(hits(muscle)) : [];
  const muscleEx = [...new Map(muscleSets.map((x) => [x.exerciseId, x])).keys()].map((id) => ({
    id, name: byId.get(id)?.name ?? 'Упражнение', sets: muscleSets.filter((x) => x.exerciseId === id),
  }));
  const muscleLast = muscleSets.length ? muscleSets.map((x) => x.date).sort().at(-1)! : null;

  return (
    <div className="screen">
      <div className="top-pad" />
      <div className="title-row"><h1 className="big-title">Главная</h1><TourButton id="home" /></div>
      <div className="body">
        {s.remindDays.includes((new Date().getDay() + 6) % 7) && !sets.some((x) => x.date === today()) && (
          <button className="card" data-tour="home-remind" style={{ textAlign: 'left', borderColor: 'var(--accent)' }} onClick={() => nav.push({ s: 'programs' })}>
            <div style={{ fontWeight: 700 }}>Сегодня день тренировки</div>
            <div className="muted" style={{ fontSize: 13 }}>Откройте программу и запишите первый подход.</div>
          </button>
        )}
        {todaySets.length > 0 && finished !== today() && (
          <section className="card live" data-tour="home-live" aria-label="Тренировка идёт">
            <div className="row-between">
              <b>Тренировка идёт</b>
              <span className="faint" style={{ fontSize: 13 }}>{minutes} мин</span>
            </div>
            <div className="muted" style={{ fontSize: 13 }}>
              Упражнений: {exerciseCount(todaySets)}, подходов: {todaySets.length}, тоннаж {w(tonnage(todaySets))} {unit}
            </div>
            <button className="btn" onClick={finish}>Завершить тренировку</button>
          </section>
        )}
        {last ? (
          <section className="card avatar" aria-label="Какие мышцы работали">
            <div className="seg" data-tour="home-spans">
              {SPANS.map(([id, name]) => (
                <button key={id} aria-pressed={span === id} onClick={() => (click('tick'), setSpan(id))}>
                  {name}
                </button>
              ))}
            </div>
            <Figure levels={muscleLevels(spanSets, byId)} onPick={setPart}
              info={(part) => {
                if (!PART_IS_MUSCLE(part)) return undefined;
                const n = spanSets.filter(hits(part)).length;
                const when = span === 'last' ? 'в последней тренировке' : 'за период';
                return n ? `Подходов ${when}: ${n}` : `Нет подходов ${when}`;
              }} />
            {muscle ? (
              <div className="muscle-info" aria-live="polite">
                <div className="row-between" style={{ fontSize: 13 }}>
                  <span className="muted">{PART_NAMES[muscle] ?? 'Мышца'}: {muscleSets.length ? `упражнений ${muscleEx.length}, подходов ${muscleSets.length}` : 'не работала'}</span>
                  <span className="num" style={{ color: 'var(--pick)' }}>{w(tonnage(muscleSets))} {unit}</span>
                </div>
                {muscleEx.length > 0 && (
                  <div className="list" style={{ fontSize: 14 }}>
                    {muscleEx.map((e) => (
                      <div className="row-between" key={e.id}>
                        <span>{e.name}</span>
                        <span className="faint num">{e.sets.length} × · {w(tonnage(e.sets))} {unit}</span>
                      </div>
                    ))}
                  </div>
                )}
                <div className="faint" style={{ fontSize: 12 }}>Тоннаж всех упражнений, где работала эта мышца{span === 'last' ? '' : ', за период'}.</div>
                {muscleLast && (
                  <button className="btn ghost" onClick={() => nav.push({ s: 'resultDay', date: span === 'last' ? last : muscleLast, muscle })}>
                    Открыть результаты{span === 'last' ? '' : ` за ${fullDate(muscleLast)}`}
                  </button>
                )}
              </div>
            ) : (
              <div className="row-between" data-tour="home-sum" style={{ fontSize: 13 }}>
                <span className="muted">{span === 'last' ? fullDate(last) : `Тренировок: ${workoutDates(spanSets).length}`}, упражнений: {exerciseCount(spanSets)}</span>
                <span className="num" style={{ color: 'var(--accent)' }}>{w(tonnage(spanSets))} {unit}</span>
              </div>
            )}
            <div className="chips" data-tour="home-share">
              {groupShare(spanSets, byId).slice(0, 5).map(({ group, share }) => (
                <span className="chip" key={group}>{groupById(group)?.name ?? group} · {Math.round(share * 100)}%</span>
              ))}
            </div>
            <div className="faint" style={{ fontSize: 12 }}>Чем ярче мышца, тем больше на неё пришлось нагрузки.</div>
            {span === 'last' && (
              <button className="link" data-tour="home-open" onClick={() => nav.push({ s: 'resultDay', date: last })}>Открыть тренировку</button>
            )}
          </section>
        ) : (
          <div className="card empty" style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center' }}>
            <Figure />
            Запишите первый подход — и здесь подсветятся мышцы, которые работали, появятся итоги и графики.
            <button className="btn" data-tour="home-begin" style={{ alignSelf: 'stretch' }} onClick={begin}>Начать первую тренировку</button>
            <button className="link" onClick={() => nav.push({ s: 'group', id: 'all' })}>Выбрать упражнение самому</button>
          </div>
        )}

        {s.homeTip && (
          <section className="card tip-card" data-tour="home-tip" aria-label="Совет дня">
            <div className="faint" style={{ fontSize: 12 }}>Совет дня</div>
            <b>{tip.title}</b>
            <div className="muted" style={{ fontSize: 14 }}>{tip.text}</div>
          </section>
        )}
        {last && <>
        <section className="card" data-tour="home-weeks" aria-label="Тоннаж по неделям">
          <div className="row-between">
            <span className="muted" style={{ fontSize: 14 }}>Тоннаж по неделям, {unit}</span>
            <span className="num" style={{ fontSize: 18 }}>{w(tonnage(sets))}</span>
          </div>
          <svg viewBox="0 0 320 110" width="100%" style={{ display: 'block', marginTop: 12 }} role="img" aria-label="Столбцы тоннажа за 8 недель">
            {weeks.map((wk, i) => {
              const h = Math.max(4, (wk.value / max) * 100);
              return <rect key={wk.week} x={i * 40 + 4} y={110 - h} width="30" height={h} rx="4" fill={i === weeks.length - 1 ? 'var(--accent)' : 'var(--dim)'} />;
            })}
          </svg>
          <div className="row-between faint" style={{ fontSize: 12, marginTop: 6 }}>
            <span>8 недель назад</span>
            <span>эта неделя</span>
          </div>
        </section>

        <div className="section-label" data-tour="home-days">Проведено тренировок</div>
        <div className="grid3" data-tour="home-days">
          {periods.map(({ d, sets: p }) => (
            <div className="stat" key={d}>
              <div className="num">{workoutDates(p).length}</div>
              <div className="muted">за {d} дн.</div>
            </div>
          ))}
        </div>

        <div className="section-label" data-tour="home-done">Выполнено упражнений</div>
        <div className="card flush list" data-tour="home-done">
          {[...periods, { d: 0, sets }].map(({ d, sets: p }) => (
            <div className="item" key={d}>
              <span className="grow">{d ? `За ${d} дней` : 'Всего'}</span>
              <span className="num">{exerciseCount(p)}</span>
            </div>
          ))}
        </div>

        <div className="section-label" data-tour="home-total">Суммарный тоннаж, {unit}</div>
        <div className="card flush list" data-tour="home-total">
          {[...periods, { d: 0, sets }].map(({ d, sets: p }) => (
            <div className="item" key={d}>
              <span className="grow">{d ? `За ${d} дней` : 'Всего'}</span>
              <span className="num">{w(tonnage(p))}</span>
            </div>
          ))}
        </div>
        </>}
      </div>
    </div>
  );
}
