// Упражнения Кегеля: не подходы с весом, а программа «сжатие — отдых» под таймер с анимацией и звуком.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Exercise, type WorkSet } from '../data/db';
import { Bar, Icon } from '../nav';
import { today, longDate } from '../data/dates';
import { kegelCue } from '../sound';
import { toast } from '../toast';
import { PopupClose, SetEditor, SetList } from './Exercises';

export const KEGEL_CATALOG_ID = 99000;

/** Блок программы: hold секунд сжатия, rest секунд отдыха, reps раз. ladder — сжатия 1-2-…-hold-…-1. steps — сжатие ступенями («лифт»). */
interface Block { name: string; hold: number; rest: number; reps: number; ladder?: boolean; steps?: number }
interface Program { id: string; name: string; sub: string; blocks: Block[] }
interface Custom { hold: number; rest: number; reps: number; quick: number }

const PRESETS: Program[] = [
  { id: 'start', name: 'Начало', sub: '3 с сжатие, 3 с отдых × 10', blocks: [{ name: 'Удержание', hold: 3, rest: 3, reps: 10 }] },
  { id: 'mid', name: 'Средний', sub: '5 с / 5 с × 10, добивка 1 с / 1 с × 10', blocks: [{ name: 'Удержание', hold: 5, rest: 5, reps: 10 }, { name: 'Добивка: быстрые', hold: 1, rest: 1, reps: 10 }] },
  { id: 'pro', name: 'Продвинутый', sub: '10 с / 10 с × 10, добивка 1 с / 1 с × 15', blocks: [{ name: 'Удержание', hold: 10, rest: 10, reps: 10 }, { name: 'Добивка: быстрые', hold: 1, rest: 1, reps: 15 }] },
  { id: 'quick', name: 'Быстрые', sub: '1 с / 1 с × 20 — сила и реакция', blocks: [{ name: 'Быстрые сокращения', hold: 1, rest: 1, reps: 20 }] },
  { id: 'ladder', name: 'Лесенка', sub: 'Сжатия 1-2-3-4-5-4-3-2-1 с, отдых столько же', blocks: [{ name: 'Лесенка', hold: 5, rest: 0, reps: 9, ladder: true }] },
  { id: 'lift', name: 'Лифт', sub: '3 ступени по 2 с: слабо — сильнее — максимум, отдых 6 с × 6', blocks: [{ name: 'Лифт', hold: 6, rest: 6, reps: 6, steps: 3 }] },
];
const KEY = 'fitnes.kegel';
const load = (): { preset: string; custom: Custom } => {
  try { return { preset: 'start', custom: { hold: 5, rest: 5, reps: 10, quick: 10 }, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; }
  catch { return { preset: 'start', custom: { hold: 5, rest: 5, reps: 10, quick: 10 } }; }
};
const customProgram = (c: Custom): Program => ({
  id: 'custom', name: 'Своя', sub: `${c.hold} с / ${c.rest} с × ${c.reps}${c.quick ? `, добивка 1 / 1 × ${c.quick}` : ''}`,
  blocks: [{ name: 'Удержание', hold: c.hold, rest: c.rest, reps: c.reps }, ...(c.quick ? [{ name: 'Добивка: быстрые', hold: 1, rest: 1, reps: c.quick }] : [])],
});

type Phase = { kind: 'prep' | 'squeeze' | 'relax'; sec: number; block: string; n: number; of: number; level: number };
/** Развернуть программу в последовательность фаз. */
function phasesOf(p: Program): Phase[] {
  const out: Phase[] = [{ kind: 'prep', sec: 3, block: p.blocks[0].name, n: 0, of: 0, level: 0 }];
  p.blocks.forEach((b, bi) => {
    if (bi > 0) out.push({ kind: 'prep', sec: 5, block: b.name, n: 0, of: 0, level: 0 });
    for (let i = 0; i < b.reps; i++) {
      const hold = b.ladder ? b.hold - Math.abs(i - (b.hold - 1)) : b.hold;
      if (b.steps) for (let st = 1; st <= b.steps; st++) out.push({ kind: 'squeeze', sec: b.hold / b.steps, block: b.name, n: i + 1, of: b.reps, level: st / b.steps });
      else out.push({ kind: 'squeeze', sec: hold, block: b.name, n: i + 1, of: b.reps, level: 1 });
      const rest = b.ladder ? Math.max(2, hold) : b.rest;
      if (i < b.reps - 1 || bi < p.blocks.length - 1) out.push({ kind: 'relax', sec: rest, block: b.name, n: i + 1, of: b.reps, level: 0 });
    }
  });
  return out;
}
const total = (ph: Phase[]) => ph.reduce((s, x) => s + x.sec, 0);
const squeezes = (ph: Phase[]) => ph.filter((x, i) => x.kind === 'squeeze' && !(ph[i - 1]?.kind === 'squeeze')).length;

function Num({ label, value, set, min, max }: { label: string; value: number; set: (v: number) => void; min: number; max: number }) {
  return (
    <div className="item">
      <span className="grow">{label}</span>
      <div className="stepper">
        <button className="icon-btn" aria-label={`${label}: меньше`} onClick={() => set(Math.max(min, value - 1))}>−</button>
        <span className="num">{value}</span>
        <button className="icon-btn" aria-label={`${label}: больше`} onClick={() => set(Math.min(max, value + 1))}><Icon name="plus" size={18} /></button>
      </div>
    </div>
  );
}

function Help({ onClose }: { onClose: () => void }) {
  return (
    <div className="popup-back" onClick={onClose}>
      <div className="popup" role="dialog" aria-modal="true" aria-label="Как делать" onClick={(e) => e.stopPropagation()}>
        <PopupClose onClose={onClose} />
        <div style={{ fontWeight: 700, fontSize: 17, paddingRight: 30 }}>Как делать упражнения Кегеля</div>
        <div className="muted" style={{ fontSize: 14, lineHeight: 1.5 }}>
          Сожмите мышцы тазового дна — как будто останавливаете мочеиспускание и сдерживаете газы — и подтяните их вверх и внутрь.
          Ягодицы, бёдра и пресс не напрягайте, дыхание не задерживайте. Расслабление так же важно, как сжатие: отпускайте полностью.
        </div>
        <div className="muted" style={{ fontSize: 14, lineHeight: 1.5 }}>
          Начинайте с программы «Начало» лёжа, через 2–3 недели — «Средний», затем сидя и стоя. Обычно советуют 3 раза в день.
          Заметный результат — через 6–12 недель регулярных занятий. Если есть боль или проблемы со здоровьем — сначала к врачу.
        </div>
      </div>
    </div>
  );
}

/** Экран упражнения Кегеля: выбор программы, запуск, история. */
export function KegelLog({ ex }: { ex: Exercise }) {
  const [cfg, setCfg] = useState(load);
  const [run, setRun] = useState<Phase[] | null>(null);
  const [help, setHelp] = useState(false);
  const [picked, setPicked] = useState<WorkSet | null>(null);
  const closePicked = useCallback(() => setPicked(null), []);
  const sets = useLiveQuery(() => db.sets.where('exerciseId').equals(ex.id).toArray(), [ex.id]);
  useEffect(() => localStorage.setItem(KEY, JSON.stringify(cfg)), [cfg]);
  const program = cfg.preset === 'custom' ? customProgram(cfg.custom) : PRESETS.find((p) => p.id === cfg.preset) ?? PRESETS[0];
  const ph = phasesOf(program);
  const c = cfg.custom;
  const setC = (patch: Partial<Custom>) => setCfg({ ...cfg, custom: { ...c, ...patch } });

  const byDate = new Map<string, WorkSet[]>();
  [...(sets ?? [])].sort((a, b) => b.date.localeCompare(a.date) || a.createdAt - b.createdAt).forEach((x) => byDate.set(x.date, [...(byDate.get(x.date) ?? []), x]));

  const finish = async (done: number, all: boolean) => {
    setRun(null);
    if (!done) return;
    await db.sets.add({ exerciseId: ex.id, date: today(), reps: done, weight: 0, comment: `${program.name}: ${program.sub}${all ? '' : ' (не до конца)'}`, createdAt: Date.now() } as WorkSet);
    toast(all ? 'Подход выполнен' : 'Подход остановлен', `Сжатий: ${done}. Записано в историю.`, 'win', 3500, false);
  };

  if (run) return <KegelRun phases={run} title={program.name} onEnd={finish} />;
  return (
    <div className="screen">
      <Bar title={ex.name} right={<button className="icon-btn" aria-label="Как делать" onClick={() => setHelp(true)} style={{ fontWeight: 700, fontSize: 19 }}>?</button>} />
      <div className="body">
        {help && <Help onClose={() => setHelp(false)} />}
        <div className="section-label">Программа</div>
        <div className="card flush list">
          {[...PRESETS, customProgram(c)].map((p) => (
            <button key={p.id} className="item" aria-pressed={cfg.preset === p.id} onClick={() => setCfg({ ...cfg, preset: p.id })}>
              <span className={'radio' + (cfg.preset === p.id ? ' on' : '')} aria-hidden="true" />
              <span className="grow">{p.name}<div className="sub">{p.sub}</div></span>
            </button>
          ))}
        </div>
        {cfg.preset === 'custom' && (
          <div className="card flush list">
            <Num label="Сжатие, секунд" value={c.hold} set={(v) => setC({ hold: v })} min={1} max={30} />
            <Num label="Отдых, секунд" value={c.rest} set={(v) => setC({ rest: v })} min={1} max={30} />
            <Num label="Повторов" value={c.reps} set={(v) => setC({ reps: v })} min={1} max={50} />
            <Num label="Добивка 1 с / 1 с, раз (0 — без)" value={c.quick} set={(v) => setC({ quick: v })} min={0} max={50} />
          </div>
        )}
        <div className="muted" style={{ fontSize: 13, textAlign: 'center' }}>
          Сжатий: {squeezes(ph)}, займёт {Math.floor(total(ph) / 60)} мин {Math.round(total(ph) % 60)} с
        </div>
        <button className="btn" onClick={() => (kegelCue('relax'), setRun(ph))}>Начать подход</button>

        {byDate.size > 0 && (
          <div className="card flush">
            {[...byDate.entries()].map(([d, list]) => (
              <div key={d}>
                <div className="date-head">{longDate(d)}</div>
                <SetList sets={list} onTap={setPicked} kegel />
              </div>
            ))}
          </div>
        )}
        {picked && <SetEditor set={picked} onClose={closePicked} />}
      </div>
    </div>
  );
}

/** Сам подход: круг сжимается на сжатии и плавно расходится на отдыхе, звук на каждой смене. */
function KegelRun({ phases, title, onEnd }: { phases: Phase[]; title: string; onEnd: (done: number, all: boolean) => void }) {
  const [i, setI] = useState(0);
  const [left, setLeft] = useState(phases[0].sec);
  const [paused, setPaused] = useState(false);
  const t0 = useRef(performance.now());
  const pausedAt = useRef(0);
  const doneRef = useRef(0);
  const p = phases[i];

  // Экран не гаснет во время подхода.
  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null;
    (navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<typeof lock> } }).wakeLock?.request('screen').then((l) => (lock = l), () => {});
    return () => { lock?.release().catch(() => {}); };
  }, []);

  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => {
      const el = (performance.now() - t0.current) / 1000;
      const rest = phases[i].sec - el;
      setLeft(Math.max(0, rest));
      if (rest > 0) return;
      if (phases[i].kind === 'squeeze' && phases[i + 1]?.kind !== 'squeeze') doneRef.current++;
      const next = phases[i + 1];
      if (!next) { kegelCue('done'); onEnd(doneRef.current, true); return; }
      t0.current = performance.now();
      if (next.kind === 'squeeze' && phases[i].kind === 'squeeze') kegelCue('step');
      else kegelCue(next.kind === 'squeeze' ? 'squeeze' : 'relax');
      setI(i + 1);
      setLeft(next.sec);
    }, 50);
    return () => clearInterval(id);
  }, [i, paused, phases, onEnd]);

  const pause = () => {
    if (paused) { t0.current += performance.now() - pausedAt.current; setPaused(false); }
    else { pausedAt.current = performance.now(); setPaused(true); }
  };
  // Масштаб круга: сжатие — меньше (по ступеням «лифта»), отдых и подготовка — полный.
  const scale = p.kind === 'squeeze' ? 1 - 0.42 * p.level : 1;
  const all = total(phases), passed = total(phases.slice(0, i)) + (p.sec - left);
  const word = p.kind === 'prep' ? 'Приготовьтесь' : p.kind === 'squeeze' ? (p.level < 1 ? `Сильнее — ступень ${Math.round(p.level * 3)}` : 'Сожмите') : 'Расслабьте';
  return (
    <div className="screen">
      <Bar title={title} />
      <div className="body kegel-run">
        <div className="faint" style={{ fontSize: 14, textAlign: 'center' }}>{p.block}{p.of ? ` · ${p.n} из ${p.of}` : ''}</div>
        <div className={`kegel-ring ${p.kind}${paused ? ' paused' : ''}`}>
          <div className="kegel-ball" style={{ transform: `scale(${scale})`, transitionDuration: `${p.kind === 'squeeze' ? Math.min(0.6, p.sec * 0.6) : Math.min(1.6, p.sec * 0.8)}s` }} />
          <div className="kegel-text">
            <b>{Math.ceil(left - 1e-6)}</b>
            <span>{paused ? 'Пауза' : word}</span>
          </div>
        </div>
        <div className="tm-bar" aria-hidden="true"><div style={{ width: `${(passed / all) * 100}%`, height: '100%', background: 'var(--accent)' }} /></div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn ghost" style={{ flex: 1 }} onClick={pause}>{paused ? 'Продолжить' : 'Пауза'}</button>
          <button className="btn danger" style={{ flex: 1 }} onClick={() => onEnd(doneRef.current, false)}>Закончить</button>
        </div>
        <div className="faint" style={{ fontSize: 12, textAlign: 'center' }}>Сжатие — короткий восходящий звук, расслабление — мягкий нисходящий. Можно не смотреть на экран.</div>
      </div>
    </div>
  );
}
