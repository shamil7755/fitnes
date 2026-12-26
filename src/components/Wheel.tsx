import { useLayoutEffect, useRef } from 'react';
import { click } from '../sound';

const ROW = 40;

/** Барабан выбора, как в будильнике iPhone: щелчок и лёгкая вибрация на каждом значении. */
export function Wheel({ values, value, onChange, format = String, label, width = 96, suffix }: {
  values: number[];
  value: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
  label: string;
  width?: number;
  suffix?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const last = useRef(-1);
  const idx = Math.max(0, values.findIndex((v) => v >= value - 1e-9));

  // Встать на значение при открытии, при возвращении на экран и при смене снаружи (не во время прокрутки пальцем).
  const touching = useRef(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || touching.current) return;
    if (Math.round(el.scrollTop / ROW) !== idx) el.scrollTop = idx * ROW;
    last.current = idx;
  }, [idx]);
  useLayoutEffect(() => () => { touching.current = false; }, []); // экран прячут — палец с барабана убран

  const onScroll = () => {
    const el = ref.current;
    if (!el?.clientHeight) return; // экран уже спрятан, а барабан ещё докручивался
    const i = Math.min(values.length - 1, Math.max(0, Math.round(el.scrollTop / ROW)));
    if (i !== last.current) {
      last.current = i;
      click('tick');
      onChange(values[i]);
    }
  };

  const step = (d: number) => {
    const i = Math.min(values.length - 1, Math.max(0, idx + d));
    ref.current?.scrollTo({ top: i * ROW, behavior: 'smooth' });
  };

  return (
    <div className={'wheel' + (suffix ? ' has-suffix' : '')} style={{ width }}>
      <div
        ref={ref}
        className="wheel-scroll"
        role="spinbutton"
        tabIndex={0}
        aria-label={label}
        aria-valuenow={value}
        aria-valuetext={format(value) + (suffix ? ` ${suffix}` : '')}
        onScroll={onScroll}
        onPointerDown={() => (touching.current = true)}
        onPointerUp={() => (touching.current = false)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowUp') (e.preventDefault(), step(-1));
          if (e.key === 'ArrowDown') (e.preventDefault(), step(1));
        }}
      >
        <div style={{ height: ROW }} />
        {values.map((v, i) => (
          <div key={i} className={'wheel-row' + (i === idx ? ' on' : '')} onClick={() => step(i - idx)}>
            {format(v)}
          </div>
        ))}
        <div style={{ height: ROW }} />
      </div>
      {suffix && <span className="wheel-suffix">{suffix}</span>}
    </div>
  );
}

export const range = (from: number, to: number, step: number) =>
  Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => Math.round((from + i * step) * 100) / 100);

/** Два барабана: целая часть и доли (граммы, миллиметры, десятые). */
export function SplitWheel({ value, onChange, min, max, frac, intSuffix, fracFormat, fracSuffix, label, intWidth = 96, fracWidth = 84 }: {
  intWidth?: number;
  fracWidth?: number;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  /** Шаг долей: 0.1 — десятые, 0.25 — четверти. */
  frac: number;
  intSuffix: string;
  fracFormat: (f: number) => string;
  fracSuffix?: string;
  label: string;
}) {
  const whole = Math.floor(value + 1e-9);
  const part = Math.round((value - whole) / frac) * frac;
  const ints = range(min, max, 1);
  const parts = range(0, 1 - frac, frac);
  const set = (w: number, p: number) => onChange(Math.round((w + p) * 1000) / 1000);
  return (
    <div className="wheels">
      <Wheel label={`${label}: ${intSuffix}`} values={ints} value={whole} onChange={(w) => set(w, part)} suffix={intSuffix} width={intWidth} />
      <Wheel label={`${label}: ${fracSuffix ?? 'доли'}`} values={parts} value={part} onChange={(p) => set(whole, p)} format={fracFormat} suffix={fracSuffix} width={fracWidth} />
    </div>
  );
}
