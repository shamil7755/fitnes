import { useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Measure } from '../data/db';
import { keptCopy, putBack, readCopy, restore, saveCopy, sumNow, sumOf, type Copy, type Sum } from '../data/backup';
import { drop } from '../data/drop';
import { Popup } from '../components/Popup';
import { explain } from '../components/Guard';
import { updateNow } from '../update';
import { MEASURE_RULES, MEASURES } from '../data/catalog';
import { Bar, Icon, useNav, type Route } from '../nav';
import { Stopwatch, TIMER_STYLES } from '../components/Stopwatch';
import { doneTyping, SplitWheel, Wheel, range } from '../components/Wheel';
import { toast } from '../toast';
import { screenInfo } from '../screen';
import { click, playSound, signal, soundError, startTrack, stopTrack, trackPlays } from '../sound';
import { awakeInfo } from '../awake';
import { timer, useTimer } from '../data/timer';
import { LineChart } from '../components/LineChart';
import { DateInput, useDay } from '../components/DateInput';
import { fmt, fromLength, fromMass, lengthLabel, massLabel, setSettings, SOUND_EVENTS, SOUNDS, THEMES, type SoundId, toLength, toMass, useSettings, type Settings } from '../data/settings';
import { fullDate } from '../data/dates';
import { known, resetTours } from '../tour/state';
import { TourButton } from '../tour/Tour';

const MENU: { icon: string; title: string; sub: string; to: Route }[] = [
  { icon: 'camera', title: 'Мои фото', sub: 'Фото формы по датам, до и после', to: { s: 'photos' } },
  { icon: 'ruler', title: 'Замеры тела', sub: 'Вес, объёмы, процент жира', to: { s: 'measures' } },
  { icon: 'trend', title: 'Графики результатов', sub: 'Рабочий вес и тоннаж по упражнениям', to: { s: 'progress' } },
  { icon: 'clock', title: 'Таймер и секундомер', sub: 'Отдых между подходами', to: { s: 'timer' } },
  { icon: 'bell', title: 'Звуки и уведомления', sub: 'Свой звук на каждое событие, предупреждение', to: { s: 'notify' } },
  { icon: 'gear', title: 'Настройки', sub: 'Оформление, единицы, звук, обучение', to: { s: 'settings' } },
  { icon: 'save', title: 'Резервная копия', sub: 'Сохранить и восстановить данные', to: { s: 'backup' } },
];

export function MoreMenu() {
  const nav = useNav();
  return (
    <div className="screen">
      <div className="top-pad" />
      <div className="title-row"><h1 className="big-title">Ещё</h1><TourButton id="more" /></div>
      <div className="body">
        <div className="card flush list">
          {MENU.map((m) => (
            <button className="item" key={m.title} data-tour={`more-${m.icon}`} onClick={() => nav.push(m.to)}>
              <span style={{ color: 'var(--accent)' }}><Icon name={m.icon} /></span>
              <span className="grow">
                {m.title}
                <div className="sub">{m.sub}</div>
              </span>
              <span className="chev"><Icon name="chev" size={18} /></span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function unitFor(kind: string, s: Settings) {
  const u = MEASURES.find((m) => m.id === kind)?.unit;
  if (u === 'mass') return { label: massLabel(s), to: (v: number) => toMass(v, s), from: (v: number) => fromMass(v, s) };
  if (u === 'percent') return { label: '%', to: (v: number) => v, from: (v: number) => v };
  return { label: lengthLabel(s), to: (v: number) => toLength(v, s), from: (v: number) => fromLength(v, s) };
}

export function Measures() {
  const nav = useNav();
  const s = useSettings();
  const all = useLiveQuery(() => db.measures.orderBy('date').toArray());
  return (
    <div className="screen">
      <Bar title="Замеры тела" />
      <div className="body">
        <details className="card how">
          <summary>Как мерить правильно</summary>
          <ul>{MEASURE_RULES.map((r) => <li key={r}>{r}</li>)}</ul>
          <div className="faint" style={{ fontSize: 12 }}>У каждого замера внутри — инструкция именно для этой части тела.</div>
        </details>
        <div className="card flush list">
          {MEASURES.map((m) => {
            const list = (all ?? []).filter((x) => x.kind === m.id);
            const u = unitFor(m.id, s);
            const last = list.at(-1);
            const delta = list.length > 1 ? u.to(last!.value) - u.to(list[0].value) : 0;
            return (
              <button className="item" key={m.id} onClick={() => nav.push({ s: 'measure', kind: m.id })}>
                <span className="grow">
                  {m.name}
                  {last && <div className="sub">{fullDate(last.date)}{delta ? `, с начала ${delta > 0 ? '+' : ''}${fmt(delta)} ${u.label}` : ''}</div>}
                </span>
                <span className="num">{last ? `${fmt(u.to(last.value))}` : '—'}</span>
                <span className="faint" style={{ fontSize: 13 }}>{u.label}</span>
                <span className="chev"><Icon name="chev" size={18} /></span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function MeasureDetail({ kind }: { kind: string }) {
  const s = useSettings();
  const meta = MEASURES.find((m) => m.id === kind);
  const u = unitFor(kind, s);
  const list = useLiveQuery(() => db.measures.where('kind').equals(kind).sortBy('date'), [kind]);
  const [value, setValue] = useState<number | null>(null); // в кг и см: единицы могут сменить, пока экран открыт
  const [day, setDay] = useDay();
  const [goalOpen, setGoalOpen] = useState(false);
  const isMass = meta?.unit === 'mass';
  const step = 0.1;
  const lb = s.mass === 'lb';
  const split = meta?.unit === 'percent'
    ? { min: 2, max: 60, frac: 0.1, intSuffix: '%', fracFormat: (f: number) => ',' + Math.round(f * 10), fracSuffix: undefined }
    : isMass
      ? { min: lb ? 50 : 25, max: lb ? 550 : 250, frac: 0.1, intSuffix: u.label, fracFormat: (f: number) => (lb ? ',' + Math.round(f * 10) : String(Math.round(f * 1000))), fracSuffix: lb ? undefined : 'г' }
      : s.length === 'cm'
        ? { min: 5, max: 200, frac: 0.1, intSuffix: 'см', fracFormat: (f: number) => String(Math.round(f * 10)), fracSuffix: 'мм' }
        : { min: 2, max: 80, frac: 0.1, intSuffix: 'дюйм', fracFormat: (f: number) => ',' + Math.round(f * 10), fracSuffix: undefined };
  const last = list?.at(-1);
  const v = value !== null ? Math.round(u.to(value) * 1000) / 1000 : Math.round((last ? u.to(last.value) : isMass ? u.to(70) : meta?.unit === 'percent' ? 20 : 40) / step) * step;
  const goal = s.goals[kind];
  const add = async () => {
    doneTyping();
    const prev = last ? u.to(last.value) : null;
    await db.measures.add({ kind, date: day(), value: u.from(v) } as Measure);
    if (goal != null && prev != null) {
      const g = u.to(goal);
      const reached = prev > g ? v <= g : prev < g ? v >= g : false;
      if (reached) {
        signal('goal');
        toast('Цель достигнута!', `${meta?.name}: ${fmt(v)} ${u.label}. Поставьте следующую цель.`, 'win', 7000);
        return;
      }
    }
    click('tap');
  };
  return (
    <div className="screen">
      <Bar title={meta?.name} />
      <div className="body">
        <div className="card">
          <LineChart points={(list ?? []).map((m) => ({ date: m.date, value: u.to(m.value) }))} unit={u.label} />
        </div>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <SplitWheel label="Значение" value={v} onChange={(x) => setValue(u.from(x))} {...split} typed />
          <div style={{ display: 'flex', gap: 8 }}>
            <DateInput value={day()} onChange={setDay} />
            <button className="btn" onClick={add} aria-label="Записать замер" style={{ flex: 1 }}>Записать</button>
          </div>
        </div>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="row-between">
            <span>Цель{goal != null ? `: ${fmt(u.to(goal))} ${u.label}` : ''}</span>
            <button className="link" onClick={() => setGoalOpen(!goalOpen)}>{goal != null ? 'Изменить' : 'Поставить'}</button>
          </div>
          {goal != null && last && (
            <div className="muted" style={{ fontSize: 13 }}>
              Осталось {fmt(Math.abs(u.to(goal) - u.to(last.value)))} {u.label}. Когда дойдёте — прозвучит сигнал.
            </div>
          )}
          {goalOpen && (
            <>
              <SplitWheel label="Цель" value={goal != null ? Math.round(u.to(goal) * 10) / 10 : v} onChange={(x) => setSettings({ goals: { ...s.goals, [kind]: u.from(x) } })} {...split} typed />
              {goal != null && <button className="link" onClick={() => { const g = { ...s.goals }; delete g[kind]; setSettings({ goals: g }); setGoalOpen(false); }}>Убрать цель</button>}
            </>
          )}
        </div>
        {meta && 'how' in meta && (
          <details className="card how" open={!list?.length}>
            <summary>Как мерить</summary>
            <p>{meta.how}</p>
          </details>
        )}
        {list && list.length > 0 && (
          <div className="card flush list">
            {[...list].reverse().map((m) => (
              <div className="item" key={m.id}>
                <span className="grow">{fullDate(m.date)}</span>
                <span className="num">{fmt(u.to(m.value))}</span>
                <span className="faint" style={{ fontSize: 13 }}>{u.label}</span>
                <button className="icon-btn" style={{ color: 'var(--faint)' }} aria-label="Удалить замер" onClick={() => void drop({ measures: [m] }, 'Замер удалён', `${fullDate(m.date)}: ${fmt(u.to(m.value))} ${u.label}`)}>
                  <Icon name="trash" size={18} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function Progress() {
  const s = useSettings();
  const [exId, setExId] = useState<number | null>(null);
  const [metric, setMetric] = useState<'max' | 'tonnage'>('max');
  const data = useLiveQuery(async () => ({ sets: await db.sets.toArray(), exercises: await db.exercises.orderBy('name').toArray() }));
  if (!data) return <div className="screen"><Bar /></div>;
  const used = data.exercises.filter((e) => data.sets.some((x) => x.exerciseId === e.id));
  const current = exId ?? used[0]?.id ?? null;
  const byDate = new Map<string, { max: number; tonnage: number }>();
  data.sets
    .filter((x) => x.exerciseId === current)
    .forEach((x) => {
      const p = byDate.get(x.date) ?? { max: 0, tonnage: 0 };
      byDate.set(x.date, { max: Math.max(p.max, x.weight), tonnage: p.tonnage + x.weight * x.reps });
    });
  const points = [...byDate.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, v]) => ({ date, value: toMass(v[metric], s) }));
  return (
    <div className="screen">
      <Bar title="Графики результатов" />
      <div className="body">
        {used.length === 0 ? (
          <div className="empty">Запишите подходы хотя бы в одном упражнении — здесь появится график.</div>
        ) : (
          <>
            <select className="input" value={current ?? ''} onChange={(e) => setExId(Number(e.target.value))} aria-label="Упражнение">
              {used.map((e) => (
                <option key={e.id} value={e.id}>{e.name}</option>
              ))}
            </select>
            <div className="seg">
              <button aria-pressed={metric === 'max'} onClick={() => setMetric('max')}>Рабочий вес</button>
              <button aria-pressed={metric === 'tonnage'} onClick={() => setMetric('tonnage')}>Тоннаж</button>
            </div>
            <div className="card">
              <LineChart points={points} unit={massLabel(s)} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function TimerScreen() {
  const s = useSettings();
  return (
    <div className="screen">
      <Bar title="Таймер и секундомер" />
      <div className="body">
        <Stopwatch />
        <div className="section-label">Вид таймера</div>
        <div className="seg">
          {TIMER_STYLES.map((t) => (
            <button key={t.id} aria-pressed={s.timerStyle === t.id} onClick={() => (click('tick'), setSettings({ timerStyle: t.id }))}>{t.name}</button>
          ))}
        </div>
        <div className="muted" style={{ fontSize: 14 }}>
          Таймер общий: идёт на любом экране, а над вкладками видно оставшееся время. За {s.soonSeconds || '…'} сек до конца прозвучит предупреждение — настраивается в «Звуки и уведомления».
        </div>
      </div>
    </div>
  );
}

const DAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

function Toggle({ label, sub, on, set }: { label: string; sub?: string; on: boolean; set: (v: boolean) => void }) {
  return (
    <div className="item">
      <span className="grow">
        {label}
        {sub && <div className="sub">{sub}</div>}
      </span>
      <div className="seg" style={{ width: 130 }}>
        <button aria-pressed={on} onClick={() => set(true)}>Вкл</button>
        <button aria-pressed={!on} onClick={() => set(false)}>Выкл</button>
      </div>
    </div>
  );
}

/** Проверка: сигнал через 5 секунд тем же путём, что и в конце отдыха, и что ответил телефон. */
function SignalCheck({ perm }: { perm: string }) {
  const s = useSettings();
  const resting = useTimer().running;
  const [end, setEnd] = useState(0);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [, tick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => tick((x) => x + 1), 250);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (!end) return;
    let late = 0;
    const id = setInterval(() => {
      if (Date.now() < end) return;
      clearInterval(id);
      signal('restEnd', trackPlays());
      toast('Проверка сигнала', 'Так закончится отдых.', 'info', 4000);
      late = window.setTimeout(() => {
        const e = soundError();
        setResult(!s.sound || s.sounds.restEnd === 'none' ? { ok: false, text: 'выключен в настройках ниже' } : e ? { ok: false, text: `телефон не дал включить (${e})` } : { ok: true, text: 'сигнал сыгран' });
        setEnd(0);
      }, 1200);
    }, 100);
    return () => { clearInterval(id); clearTimeout(late); };
  }, [end]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { if (!timer.running()) stopTrack(); setEnd(0); }, []); // ушли с экрана — проверка отменяется
  const go = () => {
    setResult(null);
    startTrack(5000, 0, { pause: () => {}, play: () => {} });
    setEnd(Date.now() + 5000);
  };
  const left = Math.ceil((end - Date.now()) / 1000);
  const awake = awakeInfo();
  const rows: [string, boolean, string][] = [
    ['Экран', awake.ok, awake.text],
    ['Уведомления', perm === 'granted', perm === 'granted' ? 'разрешены' : perm === 'unsupported' ? 'появятся, если открыть дневник со значка на экране «Домой»' : perm === 'denied' ? 'запрещены в настройках телефона' : 'не разрешены — кнопка внизу'],
  ];
  if (result) rows.unshift(['Звук', result.ok, result.text]);
  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <button className="btn" onClick={go} disabled={resting || end > 0}>{resting ? 'Идёт отдых — проверьте после него' : end ? (left > 0 ? `Сигнал через ${left}…` : 'Сигнал') : 'Проверить сигнал'}</button>
      <div className="muted" style={{ fontSize: 13 }}>
        Прозвучит через 5 секунд, как в конце отдыха.{s.lockSound ? ' Успейте заблокировать телефон — так видно, слышен ли сигнал при выключенном экране.' : ''}
      </div>
      {rows.map(([name, ok, text]) => (
        <div className="check-row" key={name}><i className={ok ? 'ok' : ''} aria-hidden="true" /><span><b>{name}:</b> {text}</span></div>
      ))}
      {result?.ok && <div className="faint" style={{ fontSize: 12 }}>Не услышали? Прибавьте громкость боковой кнопкой{s.lockSound ? '' : ' и проверьте, что телефон не в беззвучном режиме'}.</div>}
    </div>
  );
}

export function NotifyScreen() {
  const s = useSettings();
  const [perm, setPerm] = useState(() => ('Notification' in window ? Notification.permission : 'unsupported'));
  const toggleDay = (d: number) =>
    setSettings({ remindDays: s.remindDays.includes(d) ? s.remindDays.filter((x) => x !== d) : [...s.remindDays, d].sort() });
  useEffect(() => { if ('Notification' in window) setPerm(Notification.permission); }, []); // могли разрешить в настройках телефона, пока экран был спрятан
  const ask = async () => setPerm(await Notification.requestPermission());
  return (
    <div className="screen">
      <Bar title="Звуки и уведомления" />
      <div className="body">
        <div className="section-label">Когда слышен сигнал</div>
        <div className="card flush list">
          <Toggle label="Слышно всегда" on={s.lockSound} set={(v) => { setSettings({ lockSound: v }); if (timer.running()) timer.sync(); }}
            sub={s.lockSound ? 'И на заблокированном экране, и в беззвучном режиме. Музыка из других приложений на время отдыха остановится.' : 'Сигнал идёт поверх музыки, но только пока дневник на экране и телефон не в беззвучном режиме.'} />
        </div>
        <SignalCheck perm={perm} />

        <div className="section-label">Предупреждение до конца отдыха</div>
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <Wheel label="За сколько секунд предупредить" values={range(0, 60, 5)} value={s.soonSeconds} onChange={(v) => setSettings({ soonSeconds: v })}
            format={(v) => (v ? `${v} с` : 'выкл')} width={100} />
          <div className="muted" style={{ fontSize: 13, flex: 1 }}>
            Короткий сигнал заранее, чтобы успеть подойти к снаряду. Отдых можно запускать сам после каждого подхода — переключатель ниже.
          </div>
        </div>

        <div className="section-label">Звук на каждое событие</div>
        <div className="card flush list">
          {SOUND_EVENTS.map((e) => (
            <div className="item" key={e.id}>
              <span className="grow">
                {e.name}
                <div className="sub">{e.sub}</div>
              </span>
              <select className="select" aria-label={`Звук: ${e.name}`} value={s.sounds[e.id]}
                onChange={(x) => { const v = x.target.value as SoundId; setSettings({ sounds: { ...s.sounds, [e.id]: v } }); playSound(v); }}>
                {SOUNDS.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
              </select>
              <button className="icon-btn" aria-label={`Прослушать: ${e.name}`} onClick={() => signal(e.id)}><Icon name="play" size={18} /></button>
            </div>
          ))}
        </div>

        <div className="section-label">Общие</div>
        <div className="card flush list">
          <Toggle label="Звуковые сигналы" on={s.sound} set={(v) => setSettings({ sound: v })} />
          <Toggle label="Вибрация" on={s.vibrate} set={(v) => setSettings({ vibrate: v })} />
          <div className="item">
            <span className="grow">Громкость</span>
            <input type="range" min={0.1} max={1} step={0.1} value={s.volume} aria-label="Громкость"
              onChange={(e) => setSettings({ volume: Number(e.target.value) })} onPointerUp={() => playSound('soft')} style={{ width: 150, accentColor: 'var(--accent)' }} />
          </div>
          <Toggle label="Щелчки колёс и кнопок" on={s.clicks} set={(v) => setSettings({ clicks: v })} />
          <Toggle label="Отдых после подхода сам" on={s.autoRest} set={(v) => setSettings({ autoRest: v })} />
        </div>

        <div className="section-label">Подсказки</div>
        <div className="card flush list">
          <Toggle label="Советы во время отдыха" sub="Только про мышцы упражнения, которое вы делаете" on={s.restTips} set={(v) => setSettings({ restTips: v })} />
          <Toggle label="Совет дня на главной" on={s.homeTip} set={(v) => setSettings({ homeTip: v })} />
        </div>

        <div className="section-label">Уведомления, когда приложение свёрнуто</div>
        <div className="card flush list">
          <Toggle label="Время отдыха" sub={s.lockSound ? '«Скоро подход» и «Отдых закончился»' : 'На iPhone приходят, только если включено «Слышно всегда»'} on={s.pushRest} set={(v) => setSettings({ pushRest: v })} />
          <Toggle label="Советы" sub="Если включены советы во время отдыха" on={s.pushTips} set={(v) => setSettings({ pushTips: v })} />
        </div>

        <div className="section-label">Дни тренировок</div>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="chips">
            {DAYS.map((d, i) => (
              <button key={d} className="chip" aria-pressed={s.remindDays.includes(i)} onClick={() => toggleDay(i)}>{d}</button>
            ))}
          </div>
          <div className="muted" style={{ fontSize: 13 }}>В эти дни на главной будет напоминание, пока вы не запишете первый подход.</div>
        </div>

        <div className="section-label">Уведомления системы</div>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {perm === 'granted' ? (
            <div className="muted" style={{ fontSize: 13 }}>Разрешены. Если свернуть дневник во время отдыха, вместе с сигналом придёт уведомление.</div>
          ) : perm === 'unsupported' ? (
            <div className="muted" style={{ fontSize: 13 }}>На iPhone уведомления доступны, только когда приложение добавлено на экран «Домой».</div>
          ) : (
            <button className="btn" onClick={ask} disabled={perm === 'denied'}>{perm === 'denied' ? 'Запрещены в настройках телефона' : 'Разрешить уведомления'}</button>
          )}
          <div className="faint" style={{ fontSize: 12 }}>
            Если во время отдыха включить видео или музыку в другом приложении, телефон остановит дневник и сигнала не будет.
          </div>
        </div>
      </div>
    </div>
  );
}

function Seg<T extends string>({ label, value, options, set }: { label: string; value: T; options: [T, string][]; set: (v: T) => void }) {
  return (
    <div className="item">
      <span className="grow">{label}</span>
      <div className="seg" style={{ width: 150 }}>
        {options.map(([v, t]) => (
          <button key={v} aria-pressed={value === v} onClick={() => set(v)}>{t}</button>
        ))}
      </div>
    </div>
  );
}

export function SettingsScreen() {
  const s = useSettings();
  return (
    <div className="screen">
      <Bar title="Настройки" />
      <div className="body">
        <div className="section-label">Единицы измерения</div>
        <div className="card flush list">
          <Seg label="Масса" value={s.mass} options={[['kg', 'кг'], ['lb', 'фунты']]} set={(v) => setSettings({ mass: v })} />
          <Seg label="Длина" value={s.length} options={[['cm', 'см'], ['in', 'дюймы']]} set={(v) => setSettings({ length: v })} />
          <Seg label="Расстояние" value={s.distance} options={[['km', 'км'], ['mi', 'мили']]} set={(v) => setSettings({ distance: v })} />
        </div>
        <div className="section-label">Оформление</div>
        <div className="themes">
          {THEMES.map((t) => (
            <button key={t.id} className={'theme' + (s.theme === t.id ? ' on' : '')} onClick={() => setSettings({ theme: t.id })} aria-pressed={s.theme === t.id}>
              <span className="swatch" style={{ background: t.bg }}>
                <span style={{ background: t.card }} />
                <span style={{ background: t.accent }} />
              </span>
              {t.name}
            </button>
          ))}
        </div>
        <div className="section-label">Экран</div>
        <div className="card flush list">
          <Toggle label="Не гасить экран" sub="Пока открыт дневник. Заряд тратится быстрее" on={s.awake} set={(v) => setSettings({ awake: v })} />
        </div>
        <div className="section-label">Звук</div>
        <div className="card flush list">
          <Toggle label="Звуковые сигналы" on={s.sound} set={(v) => setSettings({ sound: v })} />
          <Toggle label="Вибрация" on={s.vibrate} set={(v) => setSettings({ vibrate: v })} />
        </div>
        <div className="section-label">Обучение</div>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button className="btn ghost" onClick={resetTours}>Показать обучение заново</button>
          <div className="muted" style={{ fontSize: 13 }}>Знакомство, подсказки в карточке и первые анимации появятся снова. Ваши записи не изменятся.</div>
        </div>
        <VersionInfo />
        <div className="faint" style={{ fontSize: 12, textAlign: 'center', lineHeight: 1.6 }}>
          Данные хранятся только на этом устройстве.
          <br />
          Каталог упражнений: free-exercise-db (общественное достояние) и wger.de (CC BY-SA 4.0). Фигура мышц: react-native-body-highlighter (MIT). 3D-фигура: human-muscle-rig © Robin Neubauer (CC BY 4.0) по BodyParts3D © DBCLS (CC BY 4.0).
        </div>
      </div>
    </div>
  );
}

/** Две колонки: что в файле и что сейчас. */
function Compare({ file, now }: { file: Sum; now: Sum }) {
  const rows: [string, (s: Sum) => string][] = [
    ['Тренировок', (s) => fmt(s.days)], ['Подходов', (s) => fmt(s.sets)], ['Программ', (s) => fmt(s.programs)], ['Замеров', (s) => fmt(s.measures)], ['Последняя запись', (s) => (s.last ? fullDate(s.last) : 'нет')],
  ];
  return (
    <table className="compare-copy">
      <thead><tr><th /><th>В файле</th><th>Сейчас</th></tr></thead>
      <tbody>{rows.map(([name, of]) => <tr key={name}><th>{name}</th><td>{of(file)}</td><td>{of(now)}</td></tr>)}</tbody>
    </table>
  );
}

export function BackupScreen() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [found, setFound] = useState<{ copy: Copy; bad: number; sum: Sum; now: Sum } | null>(null);
  const kept = useLiveQuery(keptCopy);
  const open = async (f: File) => {
    setMsg('');
    try {
      const { copy, bad } = readCopy(await f.text());
      setFound({ copy, bad, sum: sumOf(copy), now: await sumNow() });
    } catch (e) {
      setMsg((e as Error).message);
    }
  };
  /** Подменить записи: work — из файла или те, что были. */
  const change = async (work: () => Promise<void>, done: string) => {
    setBusy(true);
    try {
      await work();
      known();
      setMsg(done);
    } catch (e) {
      setMsg(`Не получилось, записи остались прежними. ${/Error$/.test((e as Error).name) && (e as Error).name !== 'Error' ? explain(e as Error) : (e as Error).message}`);
    }
    setBusy(false);
  };
  const load = () => {
    const { copy } = found!;
    setFound(null);
    void change(() => restore(copy), `Записи восстановлены${copy.exportedAt ? ` из копии от ${builtAt(copy.exportedAt)}` : ''}.`);
  };
  return (
    <div className="screen">
      <Bar title="Резервная копия" />
      <div className="body">
        <div className="muted" style={{ fontSize: 14 }}>
          Все тренировки, программы и замеры — в одном файле. Фото и настройки в него не входят.
        </div>
        <button className="btn" disabled={busy} onClick={() => void saveCopy().then(setMsg)}>Сохранить в файл</button>
        <button className="btn ghost" disabled={busy} onClick={() => fileRef.current?.click()}>{busy ? 'Восстанавливаю…' : 'Восстановить из файла'}</button>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void open(f); }} />
        {msg && <div className="card" role="status">{msg}</div>}
        {kept && (
          <section className="card" aria-label="Прежние записи" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <b>Прежние записи сохранены</b>
            <div className="muted" style={{ fontSize: 14 }}>
              То, что было до восстановления {builtAt(new Date(kept.at).toISOString())}: тренировок {fmt(kept.sum.days)}, подходов {fmt(kept.sum.sets)}, программ {fmt(kept.sum.programs)}, замеров {fmt(kept.sum.measures)}.
            </div>
            <button className="btn ghost" disabled={busy} onClick={() => void change(putBack, 'Прежние записи вернулись.')}>Вернуть как было</button>
          </section>
        )}
        {found && (
          <Popup label="Восстановить из файла" title="Восстановить из файла?" onClose={() => setFound(null)}>
            {found.copy.exportedAt && <div className="muted" style={{ fontSize: 14, marginTop: -6 }}>Копия от {builtAt(found.copy.exportedAt)}</div>}
            <Compare file={found.sum} now={found.now} />
            {found.now.sets > found.sum.sets && <div className="warn">В файле записей меньше, чем сейчас.</div>}
            {found.bad > 0 && <div className="warn">Испорченных строк в файле: {fmt(found.bad)}. Они не восстановятся.</div>}
            <div className="muted" style={{ fontSize: 14, lineHeight: 1.5 }}>Нынешние записи заменятся записями из файла. Если передумаете, их вернёт кнопка «Вернуть как было».</div>
            <button className="btn" onClick={load}>Восстановить</button>
            <button className="btn ghost" onClick={() => setFound(null)}>Отмена</button>
          </Popup>
        )}
      </div>
    </div>
  );
}

const builtAt = (iso: string) =>
  new Date(iso).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

/** Версия, время сборки и проверка: не старая ли версия осталась в памяти телефона. */
function VersionInfo() {
  const [state, setState] = useState<'checking' | 'latest' | 'offline' | { version: string; built: string }>('checking');
  const [busy, setBusy] = useState(false);
  const [late, setLate] = useState(false);
  useEffect(() => {
    fetch('./version.json', { cache: 'no-store' })
      .then((r) => r.json() as Promise<{ version: string; built: string }>)
      .then((v) => setState(v.built > __BUILD_TIME__ ? v : 'latest'))
      .catch(() => setState('offline'));
  }, []);
  const update = async () => {
    setBusy(true);
    if (await updateNow()) return; // страница перезагрузится сама
    setBusy(false);
    setLate(true);
  };
  const sc = screenInfo();
  return (
    <section className="card" aria-label="Версия приложения" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div className="row-between">
        <b>Версия {__APP_VERSION__.replace(/\.0$/, '')}</b>
        <span className="muted" style={{ fontSize: 13 }}>от {builtAt(__BUILD_TIME__)}</span>
      </div>
      {state === 'checking' && <div className="faint" style={{ fontSize: 13 }}>Проверяю, нет ли новой версии…</div>}
      {state === 'latest' && <div style={{ fontSize: 13, color: 'var(--accent)' }}>Это последняя версия.</div>}
      {state === 'offline' && <div className="faint" style={{ fontSize: 13 }}>Нет интернета — не удалось проверить обновление.</div>}
      {typeof state === 'object' && (
        <>
          <div style={{ fontSize: 13 }}>На сайте есть новая версия от {builtAt(state.built)}.</div>
          <button className="btn" onClick={update} disabled={busy}>{busy ? 'Обновляю…' : 'Обновить'}</button>
          {late && <div className="faint" style={{ fontSize: 13 }}>Пока не скачалась. Проверьте интернет и попробуйте через пару минут.</div>}
        </>
      )}
      {sc && (
        <div className="faint" style={{ fontSize: 11, lineHeight: 1.5 }}>
          Экран {sc.screen}, окно {sc.window}, страница {sc.page}, слой {sc.fixed}; отступы сверху {sc.top}, снизу {sc.bottom}; {sc.standalone ? 'с экрана «Домой»' : 'в браузере'}
          {sc.standalone ? (sc.top > 0 ? '; страница под строкой состояния (старый значок)' : '; строка состояния отдельно') : ''}
        </div>
      )}
    </section>
  );
}
