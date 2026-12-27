import { useRef, useState, type PointerEvent } from 'react';
import { BACK, FRONT, type Poly } from './muscles';
import { partsOf } from './works';
import { click } from '../sound';

const COLORS = { on: 'var(--accent)', off: 'var(--dim)', head: 'var(--head)', pick: 'var(--pick)' };

/** Названия частей фигуры для подписи при касании. */
export const PART_NAMES: Record<string, string> = {
  chest: 'Грудные мышцы',
  front_deltoids: 'Передняя дельта',
  back_deltoids: 'Задняя дельта',
  biceps: 'Бицепс',
  brachialis: 'Плечевая мышца (брахиалис)',
  triceps: 'Трицепс',
  forearm: 'Мышцы предплечья',
  neck: 'Мышцы шеи',
  trapezius: 'Трапециевидная мышца',
  abs: 'Прямая мышца живота (пресс)',
  obliques: 'Косые мышцы живота',
  upper_back: 'Широчайшие мышцы спины',
  teres: 'Большая круглая мышца',
  lower_back: 'Разгибатели спины',
  gluteal: 'Ягодичные мышцы',
  abductors: 'Приводящие мышцы бедра',
  quadriceps: 'Квадрицепс',
  hamstring: 'Бицепс бедра',
  calves: 'Икроножная мышца',
  soleus: 'Камбаловидная мышца',
  head: 'Голова',
  hand: 'Кисть',
  knee: 'Колено',
  foot: 'Стопа',
};

/** Часть фигуры: мышца; у серых частей (не мышц) — по высоте: голова, кисть, колено, стопа. */
function partOf([m, , b]: Poly) {
  if (m !== 'head') return m;
  const cy = (b[1] + b[3]) / 2;
  return cy < 300 ? 'head' : cy < 880 ? 'hand' : cy < 1150 ? 'knee' : 'foot';
}
const FRONT_PARTS = FRONT.map(partOf);
const BACK_PARTS = BACK.map(partOf);

function Figure({ polys, parts, hot, w, h, viewBox, label, stroke = 3, levels, pick }: {
  polys: Poly[]; parts?: string[]; hot: Set<string>; w: number; h: number; viewBox: string; label: string; stroke?: number; levels?: Record<string, number>; pick?: string | null;
}) {
  return (
    <svg width={w} height={h} viewBox={viewBox} role="img" aria-label={label}>
      <g stroke="var(--bg)" strokeWidth={stroke} strokeLinejoin="round">
        {polys.map(([m, d], i) => (
          <g key={i} data-part={parts?.[i]}>
            <path d={d} fill={m === 'head' ? COLORS.head : COLORS.off} />
            {hot.has(m) && <path d={d} fill={COLORS.on} fillOpacity={levels ? 0.3 + 0.7 * (levels[m] ?? 0) : 1} className="lit" />}
            {pick && pick === parts?.[i] && <path d={d} fill={COLORS.pick} />}
          </g>
        ))}
      </g>
    </svg>
  );
}

const area = (polys: Poly[], hot: Set<string>) => polys.reduce((a, [m, , b]) => a + (hot.has(m) ? (b[2] - b[0]) * (b[3] - b[1]) : 0), 0);

/** Квадратная рамка вокруг подсвеченных мышц (для маленьких значков). */
function cropBox(polys: Poly[], hot: Set<string>): string {
  const boxes = polys.filter(([m]) => hot.has(m)).map(([, , b]) => b);
  if (!boxes.length) return '0 60 724 1310';
  const x1 = Math.min(...boxes.map((b) => b[0])), y1 = Math.min(...boxes.map((b) => b[1]));
  const x2 = Math.max(...boxes.map((b) => b[2])), y2 = Math.max(...boxes.map((b) => b[3]));
  const side = Math.max(x2 - x1, y2 - y1, 320) * 1.15;
  return `${(x1 + x2) / 2 - side / 2} ${(y1 + y2) / 2 - side / 2} ${side} ${side}`;
}

/**
 * Рисованная фигура спереди и сзади; подсвечены переданные мышцы. Стоит, пока загружается 3D-фигура на главной,
 * а в остальных местах — вместо картинки, которая не загрузилась (MusclePicture.tsx).
 * icon — значок: та сторона, где нужные мышцы видно лучше, приближенная к ним.
 * interactive — касание мышцы подсвечивает её и подписывает; при ведении пальцем подсветка идёт за пальцем.
 * info — дополнительная строка к подписи (например, сколько было подходов на эту мышцу).
 */
export function BodyMap({ muscles, size = 160, icon, levels, interactive, info, onPick }: {
  muscles: string[]; size?: number; icon?: boolean; levels?: Record<string, number>; interactive?: boolean; info?: (part: string) => string | undefined; onPick?: (part: string | null) => void;
}) {
  const [pick, setPick] = useState<string | null>(null);
  const current = useRef<string | null>(null);
  const hot = new Set(muscles.length ? muscles : Object.keys(levels ?? {}));
  if (icon) {
    const front = area(FRONT, hot) >= area(BACK, hot), polys = front ? FRONT : BACK;
    return <Figure polys={polys} hot={hot} w={size} h={size} viewBox={cropBox(polys, hot)} stroke={5} label={front ? 'Вид спереди' : 'Вид сзади'} />;
  }

  const choose = (p: string | null) => {
    if (p === current.current) return;
    current.current = p;
    setPick(p);
    onPick?.(p);
    if (p) click('tick');
  };
  // Палец «захвачен» элементом, где коснулся, поэтому мышцу под пальцем ищем по координатам.
  const partAt = (e: PointerEvent) => (document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-part]') as SVGElement | null)?.dataset.part ?? null;
  const touch = interactive
    ? {
        onPointerDown: (e: PointerEvent) => choose(partAt(e)),
        onPointerMove: (e: PointerEvent) => {
          if (!e.buttons) return;
          const p = partAt(e);
          if (p) choose(p);
        },
      }
    : {};

  const figures = (
    <div className={interactive ? 'body-pair touchable' : 'body-pair'} style={{ display: 'flex', justifyContent: 'center', gap: size / 8 }} {...touch}>
      <Figure polys={FRONT} parts={interactive ? FRONT_PARTS : undefined} hot={hot} w={size / 2} h={size} viewBox="0 60 724 1310" label="Вид спереди" levels={levels} pick={pick} />
      <Figure polys={BACK} parts={interactive ? BACK_PARTS : undefined} hot={hot} w={size / 2} h={size} viewBox="724 60 724 1310" label="Вид сзади" levels={levels} pick={pick} />
    </div>
  );
  if (!interactive) return figures;
  const extra = pick ? info?.(pick) : undefined;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {/* Подпись над фигурой: под пальцем её закрыла бы рука. */}
      <div className="pick-label" aria-live="polite">
        {pick ? (
          <>
            <b>{PART_NAMES[pick] ?? pick}</b>
            {extra && <span className="muted">{extra}</span>}
          </>
        ) : (
          <span className="faint">Коснитесь мышцы или проведите по фигуре пальцем</span>
        )}
      </div>
      {figures}
    </div>
  );
}

/** Вместо объёмной фигуры, если телефон её не показал: те же мышцы и те же подписи на рисунке. levels — по мышцам объёмной фигуры, как у неё. */
export function FlatFigure({ levels, info, onPick }: { levels?: Record<string, number>; info?: (part: string) => string | undefined; onPick?: (part: string | null) => void }) {
  return (
    // Внизу — место под кнопку «Что пора?»: иначе она закрывает пояснение.
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingBottom: 46 }}>
      <BodyMap muscles={[]} levels={levels && partsOf(levels)} size={300} interactive info={info} onPick={onPick} />
      <div className="faint" style={{ fontSize: 12, textAlign: 'center' }}>Объёмная фигура не загрузилась, поэтому здесь рисунок. Обычно помогает открыть дневник заново с интернетом.</div>
    </div>
  );
}
