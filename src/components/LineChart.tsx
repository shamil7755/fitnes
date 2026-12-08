import { fmt } from '../data/settings';
import { shortDate } from '../data/dates';

/** Линия по точкам (дата → значение) в стиле приложения. */
export function LineChart({ points, unit }: { points: { date: string; value: number }[]; unit: string }) {
  if (points.length === 0) return <div className="empty">Пока нет данных для графика.</div>;
  const W = 320;
  const H = 150;
  const vals = points.map((p) => p.value);
  let lo = Math.min(...vals);
  let hi = Math.max(...vals);
  if (lo === hi) (lo -= 1), (hi += 1);
  const pad = (hi - lo) * 0.15;
  lo -= pad;
  hi += pad;
  const x = (i: number) => (points.length === 1 ? W / 2 : 8 + (i * (W - 16)) / (points.length - 1));
  const y = (v: number) => 8 + (1 - (v - lo) / (hi - lo)) * (H - 16);
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`).join(' ');
  const first = points[0];
  const last = points.at(-1)!;
  const delta = last.value - first.value;
  return (
    <div>
      <div className="row-between" style={{ marginBottom: 8 }}>
        <span className="num" style={{ fontSize: 22 }}>
          {fmt(last.value)} <span className="muted" style={{ fontSize: 13, fontFamily: 'var(--body)' }}>{unit}</span>
        </span>
        {points.length > 1 && (
          <span style={{ color: delta === 0 ? 'var(--muted)' : 'var(--accent)', fontWeight: 700 }}>
            {delta > 0 ? '+' : ''}
            {fmt(delta)} {unit}
          </span>
        )}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`График: от ${fmt(first.value)} до ${fmt(last.value)} ${unit}`}>
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1="0" x2={W} y1={H * f} y2={H * f} stroke="var(--line)" />
        ))}
        <path d={d} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        {points.map((p, i) => (
          <circle key={i} cx={x(i)} cy={y(p.value)} r={i === points.length - 1 ? 4.5 : 3} fill={i === points.length - 1 ? 'var(--accent)' : 'var(--bg)'} stroke="var(--accent)" strokeWidth="2" />
        ))}
      </svg>
      <div className="row-between faint" style={{ fontSize: 12, marginTop: 4 }}>
        <span>{shortDate(first.date)}</span>
        <span>{shortDate(last.date)}</span>
      </div>
    </div>
  );
}
