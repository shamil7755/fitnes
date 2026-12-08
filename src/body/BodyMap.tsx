import { BACK, FRONT, type Poly } from './muscles';

const COLORS = { on: 'var(--accent)', off: 'var(--dim)', head: 'var(--head)' };

function Figure({ polys, hot, w, h, viewBox, label, stroke = 3, levels }: { polys: Poly[]; hot: Set<string>; w: number; h: number; viewBox: string; label: string; stroke?: number; levels?: Record<string, number> }) {
  return (
    <svg width={w} height={h} viewBox={viewBox} role="img" aria-label={label}>
      <g stroke="var(--bg)" strokeWidth={stroke} strokeLinejoin="round">
        {polys.map(([m, d], i) => (
          <g key={i}>
            <path d={d} fill={m === 'head' ? COLORS.head : COLORS.off} />
            {hot.has(m) && <path d={d} fill={COLORS.on} fillOpacity={levels ? 0.3 + 0.7 * (levels[m] ?? 0) : 1} className="lit" />}
          </g>
        ))}
      </g>
    </svg>
  );
}

const area = (polys: Poly[], hot: Set<string>) => polys.reduce((a, [m, , b]) => a + (hot.has(m) ? (b[2] - b[0]) * (b[3] - b[1]) : 0), 0);

/** Квадратная рамка вокруг подсвеченных мышц (для маленьких значков). */
function cropBox(polys: Poly[], hot: Set<string>, back: boolean): string {
  const boxes = polys.filter(([m]) => hot.has(m)).map(([, , b]) => b);
  if (!boxes.length) return back ? '724 60 724 1310' : '0 60 724 1310';
  const x1 = Math.min(...boxes.map((b) => b[0])), y1 = Math.min(...boxes.map((b) => b[1]));
  const x2 = Math.max(...boxes.map((b) => b[2])), y2 = Math.max(...boxes.map((b) => b[3]));
  const side = Math.max(x2 - x1, y2 - y1, 320) * 1.15;
  return `${(x1 + x2) / 2 - side / 2} ${(y1 + y2) / 2 - side / 2} ${side} ${side}`;
}

/** Фигура спереди и сзади; подсвечены переданные мышцы. side — значок одной стороны, приближенный к нужным мышцам. */
export function BodyMap({ muscles, size = 160, side, levels }: { muscles: string[]; size?: number; side?: 'front' | 'back' | 'auto'; levels?: Record<string, number> }) {
  const hot = new Set(muscles.length ? muscles : Object.keys(levels ?? {}));
  if (side) {
    const front = side === 'front' || (side === 'auto' && area(FRONT, hot) >= area(BACK, hot));
    const polys = front ? FRONT : BACK;
    return <Figure polys={polys} hot={hot} w={size} h={size} viewBox={cropBox(polys, hot, !front)} stroke={5} label={front ? 'Вид спереди' : 'Вид сзади'} />;
  }
  return (
    <div style={{ display: 'flex', justifyContent: 'center', gap: size / 8 }}>
      <Figure polys={FRONT} hot={hot} w={size / 2} h={size} viewBox="0 60 724 1310" label="Вид спереди" levels={levels} />
      <Figure polys={BACK} hot={hot} w={size / 2} h={size} viewBox="724 60 724 1310" label="Вид сзади" levels={levels} />
    </div>
  );
}
