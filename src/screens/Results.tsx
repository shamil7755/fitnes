import { useCallback, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, KEGEL_CATALOG_ID, type WorkSet } from '../data/db';
import { groupById, iconGroup } from '../data/catalog';
import { GroupPicture, MusclePair } from '../body/MusclePicture';
import { Bar, Icon, useAgain, useNav } from '../nav';
import { addDays, fullDate, iso, parseIso, today } from '../data/dates';
import { groupShare, musclesFor, tonnage } from '../data/stats';
import { fmt, massLabel, toMass, useSettings } from '../data/settings';
import { SetEditor, SetList } from './Exercises';
import { PART_NAMES } from '../body/BodyMap';
import { musclesOf } from '../data/catalog';
import { TourButton } from '../tour/Tour';

const WD = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'];

export function Calendar() {
  const nav = useNav();
  const [chosen, setMonth] = useState(''); // пусто — текущий месяц
  const month = chosen || today().slice(0, 7);
  useAgain(() => setMonth(''));
  const dates = useLiveQuery(async () => new Set((await db.sets.toArray()).map((s) => s.date)));
  const first = parseIso(`${month}-01`);
  const start = addDays(iso(first), -((first.getDay() + 6) % 7));
  const cells = Array.from({ length: 42 }, (_, i) => addDays(start, i));
  const shift = (n: number) => {
    const d = new Date(first);
    d.setMonth(d.getMonth() + n);
    setMonth(iso(d).slice(0, 7));
  };
  const title = `${first.toLocaleDateString('ru-RU', { month: 'long' })} ${first.getFullYear()}`;
  const t = today();
  const lastDay = cells.filter((d) => dates?.has(d)).at(-1);
  return (
    <div className="screen">
      <div className="top-pad" />
      <div className="title-row"><h1 className="big-title">Результаты</h1><TourButton id="results" /><button className="link title-end" data-tour="res-today" onClick={() => setMonth('')}>Сегодня</button></div>
      <div className="body">
        <div className="card">
          <div className="row-between" data-tour="res-month" style={{ alignItems: 'center', marginBottom: 10 }}>
            <button className="icon-btn" aria-label="Предыдущий месяц" onClick={() => shift(-1)}><Icon name="back" /></button>
            <span style={{ fontWeight: 700, textTransform: 'capitalize' }}>{title}</span>
            <button className="icon-btn" aria-label="Следующий месяц" onClick={() => shift(1)}><Icon name="chev" /></button>
          </div>
          <div className="cal" data-tour="res-cal">
            {WD.map((d, i) => (
              <div className="wd" key={d} style={i === 6 ? { color: 'var(--danger)' } : undefined}>{d}</div>
            ))}
            {cells.map((d) => {
              const has = dates?.has(d);
              return (
                <button
                  key={d}
                  data-tour={d === lastDay ? 'res-day' : undefined}
                  className={`${d.slice(0, 7) !== month ? 'out' : ''} ${d === t ? 'today' : ''}`}
                  onClick={() => has && nav.push({ s: 'resultDay', date: d })}
                  aria-label={`${fullDate(d)}${has ? ', есть тренировка' : ''}`}
                >
                  {parseIso(d).getDate()}
                  <span className={`dot ${has ? '' : 'none'}`} />
                </button>
              );
            })}
          </div>
        </div>
        <div className="muted" style={{ fontSize: 13, textAlign: 'center' }}>Точка — день с тренировкой. Нажмите на него, чтобы открыть итоги.</div>
      </div>
    </div>
  );
}

export function ResultDay({ date, muscle }: { date: string; muscle?: string }) {
  const s = useSettings();
  const nav = useNav();
  const [desc, setDesc] = useState(false);
  const [picked, setPicked] = useState<WorkSet | null>(null);
  const closePicked = useCallback(() => setPicked(null), []);
  const data = useLiveQuery(async () => ({ sets: await db.sets.where('date').equals(date).toArray(), exercises: await db.exercises.toArray() }), [date]);
  if (!data) return <div className="screen"><Bar /></div>;
  const byId = new Map(data.exercises.map((e) => [e.id, e]));
  const groups = new Map<number, WorkSet[]>();
  [...data.sets].sort((a, b) => a.createdAt - b.createdAt).forEach((x) => groups.set(x.exerciseId, [...(groups.get(x.exerciseId) ?? []), x]));
  const entries = [...groups.entries()];
  if (desc) entries.reverse();
  const usesMuscle = (exId: number) => !!muscle && musclesOf(byId.get(exId)?.groups ?? []).includes(muscle);
  // Упражнения на выбранную мышцу — первыми.
  if (muscle) entries.sort((a, b) => Number(usesMuscle(b[0])) - Number(usesMuscle(a[0])));
  const muscleSets = muscle ? data.sets.filter((x) => usesMuscle(x.exerciseId)) : [];
  const unit = massLabel(s);
  const kg = (v: number) => fmt(toMass(v, s), 0);
  const share = groupShare(data.sets, byId);

  const shareText = () => {
    const lines = [`Тренировка ${fullDate(date)}`];
    for (const [exId, list] of groups) {
      lines.push('', byId.get(exId)?.name ?? '');
      const kegel = byId.get(exId)?.catalogId === KEGEL_CATALOG_ID;
      list.forEach((x, i) => lines.push(kegel ? `#${i + 1}. Сжатий: ${x.reps}${x.comment ? ` — ${x.comment}` : ''}` : `#${i + 1}. ${x.reps} повт × ${fmt(toMass(x.weight, s))} ${massLabel(s)}${x.rpe !== undefined ? `, RPE ${String(x.rpe).replace('.', ',')}` : ''}${x.comment ? ` — ${x.comment}` : ''}`));
    }
    const text = lines.join('\n');
    if (navigator.share) navigator.share({ text }).catch(() => {});
    else navigator.clipboard?.writeText(text);
  };

  return (
    <div className="screen">
      <Bar
        title={fullDate(date)}
        right={
          <>
            <button className="icon-btn" aria-label="Обратный порядок" onClick={() => setDesc(!desc)}><Icon name="swap" size={20} /></button>
            <button className="icon-btn" aria-label="Поделиться" onClick={shareText}><Icon name="save" size={20} /></button>
          </>
        }
      />
      <div className="body">
        <div className="grid2">
          <div className="stat"><div className="num">{groups.size}</div><div className="muted">упражнений</div></div>
          <div className="stat"><div className="num">{fmt(toMass(tonnage(data.sets), s), 0)}</div><div className="muted">тоннаж, {massLabel(s)}</div></div>
        </div>
        {muscle && (
          <div className="muscle-info">
            <div className="row-between" style={{ fontSize: 14 }}>
              <b>{PART_NAMES[muscle] ?? 'Мышца'}</b>
              <span className="num" style={{ color: 'var(--pick)' }}>{kg(tonnage(muscleSets))} {unit}</span>
            </div>
            <div className="muted" style={{ fontSize: 13 }}>Упражнения с этой мышцей выделены и стоят первыми. Подходов: {muscleSets.length}.</div>
          </div>
        )}
        <div className="card flush">
          {entries.map(([exId, list]) => {
            const ex = byId.get(exId);
            const best = Math.max(...list.map((x) => x.weight));
            const kegel = ex?.catalogId === KEGEL_CATALOG_ID;
            return (
              <div key={exId} className={muscle ? (usesMuscle(exId) ? 'ex-hit' : 'ex-dim') : undefined}>
                <button className="item" style={{ background: 'var(--line)' }} onClick={() => nav.push({ s: 'exercise', id: exId })}>
                  <GroupPicture id={iconGroup(ex?.groups ?? [])} />
                  <span className="grow">
                    <span style={{ fontWeight: 600 }}>{ex?.name ?? 'Упражнение удалено'}</span>
                    <div className="sub">{kegel ? `Подходов ${list.length} · сжатий ${list.reduce((a, x) => a + x.reps, 0)}` : `Подходов ${list.length} · лучший вес ${kg(best)} ${unit}`}</div>
                  </span>
                  {!kegel && <span className="num" style={{ fontSize: 15, color: 'var(--accent)', whiteSpace: 'nowrap' }}>{kg(tonnage(list))} {unit}</span>}
                  <span className="chev"><Icon name="chev" size={18} /></span>
                </button>
                <SetList sets={list} onTap={setPicked} kegel={kegel} />
              </div>
            );
          })}
        </div>
        <div className="faint" style={{ fontSize: 12, textAlign: 'center', marginTop: -4 }}>Справа — тоннаж упражнения. Нажмите на подход, чтобы изменить или удалить его.</div>
        {picked && <SetEditor set={picked} onClose={closePicked} kegel={byId.get(picked.exerciseId)?.catalogId === KEGEL_CATALOG_ID} />}
        <div className="card">
          <MusclePair muscles={muscle ? [muscle] : musclesFor(data.sets, byId)} size={220} />
        </div>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontWeight: 700 }}>Распределение нагрузки</div>
          {share.map(({ group, share: v }) => (
            <div key={group}>
              <div className="row-between" style={{ fontSize: 14 }}>
                <span>{groupById(group)?.name}</span>
                <span className="muted">{Math.round(v * 100)}%</span>
              </div>
              <div style={{ height: 8, background: 'var(--dim)', borderRadius: 4, marginTop: 4 }}>
                <div style={{ width: `${v * 100}%`, height: '100%', background: 'var(--accent)', borderRadius: 4 }} />
              </div>
            </div>
          ))}
          <div className="faint" style={{ fontSize: 12 }}>Примерно, по числу подходов: главная мышца упражнения считается целиком, остальные — наполовину.</div>
        </div>
      </div>
    </div>
  );
}
