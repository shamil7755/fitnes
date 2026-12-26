// Упражнения Кегеля: не подходы с весом, а программы «сжатие — отдых» под таймер с анимацией и звуком.
import { FavButton } from '../components/Quick';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Exercise, type WorkSet } from '../data/db';
import { Bar, Icon } from '../nav';
import { today } from '../data/dates';
import { kegelCue, kegelSound } from '../sound';
import { holdAwake } from '../awake';
import { toast } from '../toast';
import { DayHead, PopupClose, SetEditor, SetList } from './Exercises';
import { TourLink } from '../tour/Tour';
import { useCardStart } from '../tour/look';

/**
 * Часть программы. hold — секунды сжатия (у лесенки — самое долгое сжатие, у лифта — секунды на ступень),
 * rest — секунды отдыха (у лесенки отдых равен сжатию), reps — повторов (у лесенки — кругов), steps — ступеней лифта.
 */
type Kind = 'hold' | 'ladder' | 'lift';
interface Block { kind: Kind; hold: number; rest: number; reps: number; steps?: number }
interface Program { id: string; name: string; blocks: Block[] }

const PRESETS: Program[] = [
  { id: 'start', name: 'Начало', blocks: [{ kind: 'hold', hold: 3, rest: 3, reps: 10 }] },
  { id: 'mid', name: 'Средний', blocks: [{ kind: 'hold', hold: 5, rest: 5, reps: 10 }, { kind: 'hold', hold: 1, rest: 1, reps: 10 }] },
  { id: 'pro', name: 'Продвинутый', blocks: [{ kind: 'hold', hold: 10, rest: 10, reps: 10 }, { kind: 'hold', hold: 1, rest: 1, reps: 15 }] },
  { id: 'quick', name: 'Быстрые', blocks: [{ kind: 'hold', hold: 1, rest: 1, reps: 20 }] },
  { id: 'ladder', name: 'Лесенка', blocks: [{ kind: 'ladder', hold: 5, rest: 0, reps: 1 }] },
  { id: 'lift', name: 'Лифт', blocks: [{ kind: 'lift', hold: 2, rest: 6, reps: 6, steps: 3 }] },
];

/** Логика и рекомендации готовых программ — для окна «?». */
const ABOUT: Record<string, { how: string; when: string }> = {
  start: {
    how: 'Короткие сжатия по 3 секунды учат находить нужные мышцы и полностью их отпускать. Отдых равен сжатию — мышцы успевают восстановиться, и каждое сжатие получается в полную силу.',
    when: 'Первые 1–2 недели. Лёжа на спине, колени согнуты, 2–3 раза в день. Переходите к «Среднему», когда все 10 сжатий получаются ровными — без помощи ягодиц, бёдер и пресса.',
  },
  mid: {
    how: 'Удержание по 5 секунд развивает выносливость: мышцы учатся держать напряжение. Быстрая добивка в конце — на силу и реакцию: так тазовое дно срабатывает при кашле, смехе, прыжке.',
    when: 'После 1–2 недель «Начала». Можно сидя. Переходите к «Продвинутому», когда удержание по 5 секунд до конца даётся без ослабления.',
  },
  pro: {
    how: '10 секунд — самое долгое удержание, которое обычно советуют: это работа на выносливость. Отдых такой же длинный, чтобы мышцы не «забились». Добивка 1 / 1 × 15 добирает силу быстрых сжатий.',
    when: 'Когда «Средний» стал лёгким — обычно через 3–6 недель занятий. Сидя или стоя: так нагрузка ближе к жизни. Если к концу сжатие слабеет — вернитесь на «Средний».',
  },
  quick: {
    how: 'Сжать изо всех сил на 1 секунду и сразу полностью отпустить. Тренирует быструю реакцию мышц — именно она удерживает при резком напряжении: кашель, чихание, прыжок, подъём тяжести.',
    when: 'Лучше в паре с удержаниями: отметьте её второй после «Начала» или «Среднего». Следите, чтобы между сжатиями мышцы успевали полностью расслабиться.',
  },
  ladder: {
    how: 'Сжатие удлиняется с 1 до 5 секунд и снова укорачивается, отдых равен сжатию. Разная длина сжатий подряд тренирует контроль и выносливость и не даёт привыкнуть.',
    when: 'Для разнообразия 1–2 раза в неделю вместо обычных удержаний — когда освоили «Средний».',
  },
  lift: {
    how: 'Сжатие нарастает ступенями: слабо — сильнее — максимум, как лифт поднимается по этажам. Учит управлять силой сжатия, а не только «включать» и «выключать» мышцы.',
    when: 'Когда освоили «Средний». На верхней ступени не задерживайте дыхание, после неё отпускайте полностью.',
  },
};

const plural = (n: number, one: string, few: string, many: string) => {
  const a = n % 10, b = n % 100;
  return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many;
};
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const ladderHolds = (peak: number) => Array.from({ length: 2 * peak - 1 }, (_, i) => peak - Math.abs(i - (peak - 1)));
const ladderText = (peak: number) => (peak <= 6 ? ladderHolds(peak).join('-') : `1-2-3-…-${peak}-…-3-2-1`);

function blockName(b: Block, i: number) {
  if (b.kind === 'ladder') return 'Лесенка';
  if (b.kind === 'lift') return 'Лифт';
  if (b.hold <= 1) return i > 0 ? 'Быстрая добивка' : 'Быстрые сжатия';
  return 'Удержание';
}
function blockText(b: Block, i: number, single: boolean) {
  if (b.kind === 'ladder') return `${i ? 'затем ' : ''}сжатия ${ladderText(b.hold)} с, отдых столько же${b.reps > 1 ? `, ${b.reps} ${plural(b.reps, 'круг', 'круга', 'кругов')}` : ''}`;
  if (b.kind === 'lift') {
    const st = b.steps ?? 3;
    return `${i ? 'затем лифт: ' : ''}${st} ${plural(st, 'ступень', 'ступени', 'ступеней')} по ${b.hold} с, отдых ${b.rest} с × ${b.reps}`;
  }
  if (single) return `${b.hold} с сжатие, ${b.rest} с отдых × ${b.reps}`;
  return `${i ? (b.hold <= 1 ? 'добивка ' : 'затем ') : ''}${b.hold} с / ${b.rest} с × ${b.reps}`;
}
/** Короткое описание — всегда по текущим настройкам программы. */
const describe = (p: Program) => cap(p.blocks.map((b, i) => blockText(b, i, p.blocks.length === 1)).join(', '));

type Phase = { kind: 'prep' | 'squeeze' | 'relax'; sec: number; prog: number; block: string; n: number; of: number; level: number; step: number; steps: number };
/** Развернуть выбранные программы в одну последовательность фаз: программы идут подряд. */
function phasesOf(list: Program[]): Phase[] {
  const out: Phase[] = [];
  list.forEach((p, prog) =>
    p.blocks.forEach((b, bi) => {
      const base = { prog, block: blockName(b, bi), n: 0, of: 0, level: 0, step: 0, steps: 0 };
      out.push({ ...base, kind: 'prep', sec: out.length ? 5 : 3 });
      if (b.kind === 'ladder') {
        const holds = Array.from({ length: b.reps }, () => ladderHolds(b.hold)).flat();
        holds.forEach((h, i) => {
          out.push({ ...base, kind: 'squeeze', sec: h, n: i + 1, of: holds.length, level: 1 });
          out.push({ ...base, kind: 'relax', sec: Math.max(2, h), n: i + 1, of: holds.length });
        });
        return;
      }
      const steps = b.kind === 'lift' ? b.steps ?? 3 : 0;
      for (let i = 0; i < b.reps; i++) {
        if (steps) for (let st = 1; st <= steps; st++) out.push({ ...base, kind: 'squeeze', sec: b.hold, n: i + 1, of: b.reps, level: st / steps, step: st, steps });
        else out.push({ ...base, kind: 'squeeze', sec: b.hold, n: i + 1, of: b.reps, level: 1 });
        out.push({ ...base, kind: 'relax', sec: b.rest, n: i + 1, of: b.reps });
      }
    }),
  );
  if (out[out.length - 1]?.kind === 'relax') out.pop(); // после последнего сжатия — сразу конец
  return out;
}
const total = (ph: Phase[]) => ph.reduce((s, x) => s + x.sec, 0);
const squeezes = (ph: Phase[]) => ph.filter((x, i) => x.kind === 'squeeze' && ph[i - 1]?.kind !== 'squeeze').length;
function summary(ph: Phase[]) {
  const t = Math.round(total(ph)), m = Math.floor(t / 60), s = t % 60;
  return `Сжатий: ${squeezes(ph)}, займёт ${[m ? `${m} мин` : '', s || !m ? `${s} с` : ''].filter(Boolean).join(' ')}`;
}

/** Хранилище: все программы (готовые можно менять) и выбранные — в порядке выбора. */
const KEY = 'fitnes.kegel';
interface Store { v: 2; programs: Program[]; selected: string[] }
type Saved = Partial<Store> & { v?: number; preset?: string; custom?: { hold?: number; rest?: number; reps?: number; quick?: number } };
const copy = (p: Program): Program => ({ ...p, blocks: p.blocks.map((b) => ({ ...b })) });
const same = (a: Program, b: Program) => a.name === b.name && JSON.stringify(a.blocks) === JSON.stringify(b.blocks);

function load(): Store {
  let raw: Saved | null = null;
  try { raw = JSON.parse(localStorage.getItem(KEY) ?? 'null'); } catch { /* испорченная запись — начнём с готовых программ */ }
  if (raw?.v === 2 && Array.isArray(raw.programs)) {
    const programs = raw.programs.filter((p) => p && typeof p.id === 'string' && Array.isArray(p.blocks) && p.blocks.length > 0);
    for (const p of PRESETS) if (!programs.some((x) => x.id === p.id)) programs.push(copy(p));
    return { v: 2, programs, selected: (raw.selected ?? []).filter((id) => programs.some((p) => p.id === id)) };
  }
  // Запись версии 0.17: одна выбранная программа и настройки «Своей».
  const c = { hold: 5, rest: 5, reps: 10, quick: 10, ...raw?.custom };
  const own: Program = { id: 'custom', name: 'Своя', blocks: [{ kind: 'hold', hold: c.hold, rest: c.rest, reps: c.reps }, ...(c.quick ? [{ kind: 'hold' as const, hold: 1, rest: 1, reps: c.quick }] : [])] };
  const programs = [...PRESETS.map(copy), own];
  const was = raw?.preset;
  return { v: 2, programs, selected: [was && programs.some((p) => p.id === was) ? was : 'start'] };
}

/** Программы — одни на всё приложение: карточка Кегеля бывает открыта сразу в двух разделах. */
let saved = load();
const ls = new Set<() => void>();
function setStore(change: (s: Store) => Store) {
  saved = change(saved);
  ls.forEach((l) => l());
  localStorage.setItem(KEY, JSON.stringify(saved));
}

const NEW_BLOCK = {
  hold: { kind: 'hold', hold: 5, rest: 5, reps: 10 },
  quick: { kind: 'hold', hold: 1, rest: 1, reps: 10 },
  ladder: { kind: 'ladder', hold: 5, rest: 0, reps: 1 },
  lift: { kind: 'lift', hold: 2, rest: 6, reps: 6, steps: 3 },
} satisfies Record<string, Block>;
const ADD: [keyof typeof NEW_BLOCK, string][] = [['hold', 'Удержание'], ['quick', 'Быстрые'], ['ladder', 'Лесенка'], ['lift', 'Лифт']];
const newProgram = (): Program => ({ id: `u${Date.now()}`, name: 'Моя программа', blocks: [{ ...NEW_BLOCK.hold }] });

/** Текст для «?»: у готовых — написанный, у своих — по составу; плюс предупреждения о рискованных настройках. */
function aboutOf(p: Program) {
  const base = PRESETS.find((x) => x.id === p.id);
  const notes: string[] = [];
  if (p.blocks.some((b) => b.kind === 'hold' && b.hold > 10)) notes.push('Сжатия дольше 10 секунд обычно не советуют: мышцы устают, и сжатие получается неполным.');
  if (p.blocks.some((b) => b.kind === 'hold' && b.hold >= 3 && b.rest < b.hold)) notes.push('Отдых короче сжатия — так тяжелее. Если к концу сжатие слабеет, прибавьте отдых.');
  if (squeezes(phasesOf([p])) > 60) notes.push('Сжатий много. Обычно советуют 2–3 коротких подхода в день, а не один длинный: уставшие мышцы сжимаются неполно.');
  if (base) {
    if (!same(base, p)) notes.push(`Вы изменили программу. Исходно: ${describe(base).toLowerCase()}.`);
    return { ...ABOUT[base.id], notes };
  }
  const how = p.blocks.map((b, i) =>
    b.kind === 'ladder' ? 'Лесенка: сжатия разной длины подряд — контроль и выносливость.'
    : b.kind === 'lift' ? 'Лифт: сжатие нарастает ступенями — учит управлять силой сжатия.'
    : b.hold <= 1 ? `${blockName(b, i)}: сжать изо всех сил и сразу отпустить — сила и реакция, так мышцы срабатывают при кашле, смехе, прыжке.`
    : `Удержание по ${b.hold} с — выносливость: мышцы учатся держать напряжение.`,
  );
  return {
    how: [...new Set(how)].join(' '),
    when: 'Своя программа подойдёт, когда освоите готовые: «Начало» → «Средний» → «Продвинутый». Главное — полностью расслабляться между сжатиями; обычно советуют заниматься 2–3 раза в день.',
    notes,
  };
}

function useEsc(onClose: () => void) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);
}

function Num({ label, value, set, min, max }: { label: string; value: number; set: (v: number) => void; min: number; max: number }) {
  return (
    <div className="item">
      <span className="grow">{label}</span>
      <div className="stepper">
        <button className="icon-btn" aria-label={`${label}: меньше`} disabled={value <= min} onClick={() => set(Math.max(min, value - 1))}>−</button>
        <span className="num">{value}</span>
        <button className="icon-btn" aria-label={`${label}: больше`} disabled={value >= max} onClick={() => set(Math.min(max, value + 1))}><Icon name="plus" size={18} /></button>
      </div>
    </div>
  );
}

function Help({ onClose }: { onClose: () => void }) {
  useEsc(onClose);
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
          Начинайте с программы «Начало» лёжа, через 1–2 недели — «Средний», затем сидя и стоя. Можно отметить несколько программ — они пройдут
          подряд за один подход, например «Средний», а за ним «Быстрые». Обычно советуют 2–3 раза в день.
        </div>
        <div className="muted" style={{ fontSize: 14, lineHeight: 1.5 }}>
          Заметный результат — через 6–12 недель регулярных занятий. Если есть боль или проблемы со здоровьем — сначала к врачу.
        </div>
      </div>
    </div>
  );
}

/** Окно «?» у программы: как устроена и когда её выбирать. */
function About({ p, onClose }: { p: Program; onClose: () => void }) {
  useEsc(onClose);
  const a = aboutOf(p);
  return (
    <div className="popup-back" onClick={onClose}>
      <div className="popup" role="dialog" aria-modal="true" aria-label={`Программа «${p.name}»`} onClick={(e) => e.stopPropagation()}>
        <PopupClose onClose={onClose} />
        <div style={{ fontWeight: 700, fontSize: 17, paddingRight: 30 }}>{p.name}</div>
        <div className="muted" style={{ fontSize: 14, marginTop: -6 }}>{describe(p)}</div>
        <div className="faint" style={{ fontSize: 13, marginTop: -6 }}>{summary(phasesOf([p]))}</div>
        <div className="kegel-about">
          <b>Как устроена</b>
          <p>{a.how}</p>
          <b>Когда выбирать</b>
          <p>{a.when}</p>
          {a.notes.map((n) => <p key={n} className="note">{n}</p>)}
        </div>
      </div>
    </div>
  );
}

/** Правка программы: название, части (удержания, быстрые, лесенка, лифт) и их секунды и повторы. */
function Editor({ start, isNew, onSave, onDelete, onClose }: {
  start: Program; isNew: boolean; onSave: (p: Program) => void; onDelete?: () => void; onClose: () => void;
}) {
  useEsc(onClose);
  const [p, setP] = useState(() => copy(start));
  const [sure, setSure] = useState(false);
  const base = PRESETS.find((x) => x.id === start.id);
  const setBlock = (i: number, patch: Partial<Block>) => setP({ ...p, blocks: p.blocks.map((b, j) => (j === i ? { ...b, ...patch } : b)) });
  const title = isNew ? 'Новая программа' : 'Изменить программу';
  return (
    <div className="popup-back" onClick={onClose}>
      <div className="popup" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <PopupClose onClose={onClose} />
        <div style={{ fontWeight: 700, fontSize: 17, paddingRight: 30 }}>{title}</div>
        <input className="input" aria-label="Название программы" placeholder="Название" maxLength={40} value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} />
        {p.blocks.map((b, i) => (
          <div key={i} className="card flush list">
            <div className="item kegel-part">
              <span className="grow">{blockName(b, i)}</span>
              {p.blocks.length > 1 && (
                <button className="icon-btn" aria-label={`Убрать часть «${blockName(b, i)}»`} onClick={() => setP({ ...p, blocks: p.blocks.filter((_, j) => j !== i) })}>
                  <Icon name="trash" size={18} />
                </button>
              )}
            </div>
            {b.kind === 'ladder' ? (
              <>
                <Num label="Самое долгое сжатие, секунд" value={b.hold} set={(v) => setBlock(i, { hold: v })} min={2} max={10} />
                <Num label="Кругов" value={b.reps} set={(v) => setBlock(i, { reps: v })} min={1} max={5} />
              </>
            ) : b.kind === 'lift' ? (
              <>
                <Num label="Ступеней" value={b.steps ?? 3} set={(v) => setBlock(i, { steps: v })} min={2} max={5} />
                <Num label="Секунд на ступень" value={b.hold} set={(v) => setBlock(i, { hold: v })} min={1} max={5} />
                <Num label="Отдых, секунд" value={b.rest} set={(v) => setBlock(i, { rest: v })} min={1} max={60} />
                <Num label="Повторов" value={b.reps} set={(v) => setBlock(i, { reps: v })} min={1} max={30} />
              </>
            ) : (
              <>
                <Num label="Сжатие, секунд" value={b.hold} set={(v) => setBlock(i, { hold: v })} min={1} max={30} />
                <Num label="Отдых, секунд" value={b.rest} set={(v) => setBlock(i, { rest: v })} min={1} max={60} />
                <Num label="Повторов" value={b.reps} set={(v) => setBlock(i, { reps: v })} min={1} max={50} />
              </>
            )}
          </div>
        ))}
        <div className="faint" style={{ fontSize: 13 }}>Добавить часть в конец</div>
        <div className="chips">
          {ADD.map(([k, label]) => (
            <button key={k} className="chip" onClick={() => setP({ ...p, blocks: [...p.blocks, { ...NEW_BLOCK[k] }] })}>+ {label}</button>
          ))}
        </div>
        <div className="muted" style={{ fontSize: 13, textAlign: 'center', lineHeight: 1.45 }}>
          {describe(p)}
          <br />
          {summary(phasesOf([p]))}
        </div>
        <button className="btn" onClick={() => onSave({ ...p, name: p.name.trim() || 'Без названия' })}>Сохранить</button>
        {base && !(same(base, p) && same(base, start)) && <button className="btn ghost" onClick={() => onSave(copy(base))}>Вернуть как было</button>}
        {onDelete && (
          <button className="btn danger" onClick={() => (sure ? onDelete() : setSure(true))}>{sure ? 'Точно удалить? Нажмите ещё раз' : 'Удалить программу'}</button>
        )}
      </div>
    </div>
  );
}

/** Экран упражнения Кегеля: программы (можно отметить несколько — пойдут подряд), запуск, история. */
export function KegelLog({ ex, strip }: { ex: Exercise; strip?: ReactNode }) {
  const store = useSyncExternalStore((l) => (ls.add(l), () => ls.delete(l)), () => saved);
  const [run, setRun] = useState<{ phases: Phase[]; list: Program[] } | null>(null);
  const [help, setHelp] = useState(false);
  const [about, setAbout] = useState<Program | null>(null);
  const [edit, setEdit] = useState<{ p: Program; isNew: boolean } | null>(null);
  const [picked, setPicked] = useState<WorkSet | null>(null);
  const closePicked = useCallback(() => setPicked(null), []);
  const closeHelp = useCallback(() => setHelp(false), []);
  const closeAbout = useCallback(() => setAbout(null), []);
  const closeEdit = useCallback(() => setEdit(null), []);
  const sets = useLiveQuery(() => db.sets.where('exerciseId').equals(ex.id).toArray(), [ex.id]);
  useCardStart('kegel', true);

  const chosen = store.selected.map((id) => store.programs.find((p) => p.id === id)).filter((p): p is Program => !!p);
  const ph = phasesOf(chosen);
  const toggle = (id: string) =>
    setStore((s) => ({ ...s, selected: s.selected.includes(id) ? s.selected.filter((x) => x !== id) : [...s.selected, id] }));
  const save = (p: Program) => {
    setStore((s) => ({ ...s, programs: s.programs.some((x) => x.id === p.id) ? s.programs.map((x) => (x.id === p.id ? p : x)) : [...s.programs, p] }));
    setEdit(null);
    toast('Программа сохранена', `${p.name}: ${describe(p).toLowerCase()}`, 'info', 3000, false);
  };
  const remove = (id: string) => {
    setStore((s) => ({ ...s, programs: s.programs.filter((x) => x.id !== id), selected: s.selected.filter((x) => x !== id) }));
    setEdit(null);
  };

  const byDate = new Map<string, WorkSet[]>();
  [...(sets ?? [])].sort((a, b) => b.date.localeCompare(a.date) || a.createdAt - b.createdAt).forEach((x) => byDate.set(x.date, [...(byDate.get(x.date) ?? []), x]));

  const finish = async (done: number, all: boolean) => {
    const list = run?.list ?? [];
    setRun(null);
    if (!done) return;
    const what = list.length === 1 ? `${list[0].name}: ${describe(list[0]).toLowerCase()}` : list.map((p) => p.name).join(' → ');
    await db.sets.add({ exerciseId: ex.id, date: today(), reps: done, weight: 0, comment: `${what}${all ? '' : ' (не до конца)'}`, createdAt: Date.now() } as WorkSet);
    toast(all ? 'Подход выполнен' : 'Подход остановлен', `Сжатий: ${done}. Записано в историю.`, 'win', 3500, false);
  };

  if (run) return <KegelRun phases={run.phases} names={run.list.map((p) => p.name)} onEnd={finish} />;
  return (
    <div className="screen">
      <Bar title={ex.name} right={<><FavButton ex={ex} /><button className="icon-btn" data-tour="card-how" aria-label="Как делать" onClick={() => setHelp(true)} style={{ fontWeight: 700, fontSize: 19 }}>?</button></>} />
      <div className="body">
        <div className="section-label">Программы</div>
        <div className="faint" style={{ fontSize: 13, margin: '0 4px -4px' }}>Можно отметить несколько — пройдут подряд, по порядку номеров.</div>
        <div className="card flush list" data-tour="kg-list">
          {store.programs.map((p, i) => {
            const pos = store.selected.indexOf(p.id);
            return (
              <div key={p.id} className={'item kegel-prog' + (pos >= 0 ? ' on' : '')}>
                <button className="kegel-pick" aria-pressed={pos >= 0} onClick={() => toggle(p.id)}>
                  <span className="kegel-check" aria-hidden="true">{pos >= 0 ? pos + 1 : ''}</span>
                  <span className="grow">
                    {p.name}
                    <div className="sub">{describe(p)}</div>
                  </span>
                </button>
                <button className="icon-btn kegel-q" data-tour={i ? undefined : 'kg-tools'} aria-label={`О программе «${p.name}»`} onClick={() => setAbout(p)}>?</button>
                <button className="icon-btn" data-tour={i ? undefined : 'kg-tools'} aria-label={`Изменить программу «${p.name}»`} onClick={() => setEdit({ p, isNew: false })}><Icon name="pencil" size={19} /></button>
              </div>
            );
          })}
          <button className="item kegel-add" data-tour="kg-new" onClick={() => setEdit({ p: newProgram(), isNew: true })}>
            <Icon name="plus" size={20} />
            <span className="grow">Новая программа</span>
          </button>
        </div>
        <div className="muted" style={{ fontSize: 13, textAlign: 'center', lineHeight: 1.45 }}>
          {chosen.length > 1 && (
            <>
              По порядку: {chosen.map((p) => p.name).join(' → ')}
              <br />
            </>
          )}
          {chosen.length ? summary(ph) : 'Отметьте хотя бы одну программу'}
        </div>
        <button className="btn" data-tour="kg-start" disabled={!chosen.length} onClick={() => (kegelSound(true), kegelCue('relax'), setRun({ phases: ph, list: chosen }))}>Начать подход</button>
        {strip}

        {byDate.size > 0 && (
          <div className="card flush" data-tour="card-history">
            {[...byDate.entries()].map(([d, list]) => (
              <div key={d}>
                <DayHead date={d} onEdit={() => setPicked(list.at(-1)!)} />
                <SetList sets={list} onTap={setPicked} kegel />
              </div>
            ))}
          </div>
        )}
        <TourLink id="kegel" />
        {picked && <SetEditor set={picked} sets={byDate.get(picked.date)} onClose={closePicked} kegel />}
        {help && <Help onClose={closeHelp} />}
        {about && <About p={about} onClose={closeAbout} />}
        {edit && (
          <Editor
            start={edit.p}
            isNew={edit.isNew}
            onSave={save}
            onDelete={!edit.isNew && !PRESETS.some((x) => x.id === edit.p.id) ? () => remove(edit.p.id) : undefined}
            onClose={closeEdit}
          />
        )}
      </div>
    </div>
  );
}

let quiet = 0;
/** Сам подход: шар сжимается на сжатии и расходится до пунктирной границы на отдыхе, звук на каждой смене. */
function KegelRun({ phases, names, onEnd }: { phases: Phase[]; names: string[]; onEnd: (done: number, all: boolean) => void }) {
  const [i, setI] = useState(0);
  const [left, setLeft] = useState(phases[0].sec);
  const [paused, setPaused] = useState(false);
  const doneRef = useRef(0);
  const ended = useRef(false);
  const p = phases[i];
  const end = useCallback((all: boolean) => {
    if (ended.current) return;
    ended.current = true;
    onEnd(doneRef.current, all);
  }, [onEnd]);

  // Экран не гаснет во время подхода. Ушли в другой раздел — подход ждёт на паузе.
  useEffect(() => {
    const free = holdAwake();
    clearTimeout(quiet);
    kegelSound(true);
    return () => { free(); setPaused(true); quiet = window.setTimeout(() => kegelSound(false), 1500); }; // дать дозвучать последнему сигналу
  }, []);

  useEffect(() => {
    if (paused) return;
    const t0 = performance.now() - (phases[i].sec - left) * 1000; // после паузы — с того же места
    const id = setInterval(() => {
      const rest = phases[i].sec - (performance.now() - t0) / 1000;
      setLeft(Math.max(0, rest));
      if (rest > 0) return;
      if (phases[i].kind === 'squeeze' && phases[i + 1]?.kind !== 'squeeze') doneRef.current++;
      const next = phases[i + 1];
      if (!next) { clearInterval(id); kegelCue('done'); end(true); return; }
      // Подготовка между частями — без звука: следом прозвучит сигнал сжатия.
      if (next.kind === 'squeeze') kegelCue(phases[i].kind === 'squeeze' ? 'step' : 'squeeze');
      else if (next.kind === 'relax') kegelCue('relax');
      setI(i + 1);
      setLeft(next.sec);
    }, 50);
    return () => clearInterval(id);
  }, [i, paused, phases, end]); // eslint-disable-line react-hooks/exhaustive-deps

  // Масштаб шара: на сжатии — меньше (у «лифта» по ступеням), на отдыхе и подготовке — во весь круг.
  const scale = p.kind === 'squeeze' ? 1 - 0.42 * p.level : 1;
  const all = total(phases), passed = total(phases.slice(0, i)) + (p.sec - left);
  const word = p.kind === 'prep' ? 'Приготовьтесь' : p.kind === 'relax' ? 'Расслабьте'
    : !p.steps ? 'Сожмите' : p.step === 1 ? 'Слегка сожмите' : p.step === p.steps ? 'Изо всех сил' : 'Сильнее';
  const head = (names.length > 1 ? `Программа ${p.prog + 1} из ${names.length} · ` : '')
    + (p.kind === 'prep' ? `${i ? 'Дальше' : 'Начинаем'}: ${p.block.toLowerCase()}` : `${p.block} · ${p.n} из ${p.of}`);
  return (
    <div className="screen">
      <Bar title={names[p.prog]} />
      <div className="body kegel-run">
        <div className="faint" style={{ fontSize: 14, textAlign: 'center' }}>{head}</div>
        <div className={`kegel-ring ${p.kind}${paused ? ' paused' : ''}`}>
          <div className="kegel-ball" style={{ transform: `scale(${scale})`, transitionDuration: `${p.kind === 'squeeze' ? Math.min(0.6, p.sec * 0.6) : Math.min(1.6, p.sec * 0.8)}s` }} />
          <div className="kegel-text">
            <b>{Math.ceil(left - 1e-6)}</b>
            <span>{paused ? 'Пауза' : word}</span>
            {p.steps > 0 && !paused && <small>ступень {p.step} из {p.steps}</small>}
          </div>
        </div>
        <div className="tm-bar" aria-hidden="true"><div style={{ width: `${(passed / all) * 100}%`, height: '100%', background: 'var(--accent)' }} /></div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn ghost" style={{ flex: 1 }} onClick={() => setPaused(!paused)}>{paused ? 'Продолжить' : 'Пауза'}</button>
          <button className="btn danger" style={{ flex: 1 }} onClick={() => end(false)}>Закончить</button>
        </div>
        <div className="faint" style={{ fontSize: 12, textAlign: 'center' }}>Сжатие — короткий восходящий звук, расслабление — мягкий нисходящий. Можно не смотреть на экран.</div>
      </div>
    </div>
  );
}
