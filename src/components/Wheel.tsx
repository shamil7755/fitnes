import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { flushSync } from 'react-dom';
import { click } from '../sound';

const ROW = 40;

/** Закончить ввод цифрами: телефон сам не убирает клавиатуру, когда нажимают на кнопку. */
export function doneTyping() {
  const el = document.activeElement;
  if (el instanceof HTMLInputElement && el.closest('.wheel-type')) el.blur();
}

/** Ввод цифрами вместо прокрутки: нажали на число посередине — на его месте поле. Значение принимается сразу, по мере набора. */
function useTyping({ on, label, value, min, max, step, onChange }: { on?: boolean; label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void }) {
  const [text, setText] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null), was = useRef(value);
  const close = () => setText(null);
  const open = () => {
    was.current = value;
    flushSync(() => setText(String(Math.round(value * 1000) / 1000).replace('.', ',')));
    input.current?.focus(); // сразу, внутри нажатия: иначе iPhone не покажет клавиатуру
    input.current?.select();
  };
  const type = (raw: string) => {
    const t = raw.replace(/[^\d.,]/g, '').slice(0, 7);
    setText(t);
    const v = Number(t.replace(',', '.'));
    if (t && Number.isFinite(v)) onChange(Math.round(Math.min(max, Math.max(min, Math.round(v / step) * step)) * 1000) / 1000);
  };
  const field = text !== null && (
    <div className="wheel-type">
      <input ref={input} inputMode={step % 1 ? 'decimal' : 'numeric'} enterKeyHint="done" autoComplete="off" aria-label={`Ввести: ${label}`} value={text} onChange={(e) => type(e.target.value)} onBlur={close}
        onKeyDown={(e) => { if (e.key === 'Enter') close(); if (e.key === 'Escape') (e.stopPropagation(), onChange(was.current), close()); }} />
    </div>
  );
  return { open: on ? open : undefined, typing: text !== null, field };
}

/** Барабан выбора, как в будильнике iPhone: щелчок и лёгкая вибрация на каждом значении. */
export function Wheel({ values, value, onChange, format = String, label, width = 96, suffix, typed, onType, typing: outer }: {
  values: number[];
  value: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
  label: string;
  width?: number;
  suffix?: string;
  /** Можно ввести цифрами, нажав на выбранное число. */
  typed?: boolean;
  /** Поле ввода — у двойного барабана, одно на оба: open и открыто ли оно. */
  onType?: () => void;
  typing?: boolean;
}) {
  const own = useTyping({ on: typed, label, value, min: values[0], max: values[values.length - 1], step: values.length > 1 ? values[1] - values[0] : 1, onChange });
  const type = onType ?? own.open, typing = outer || own.typing;
  const ref = useRef<HTMLDivElement>(null);
  const last = useRef(-1);
  const idx = Math.max(0, values.findIndex((v) => v >= value - 1e-9));

  // Встать на значение при открытии, при возвращении на экран и при смене снаружи. Пока крутят пальцем, значение меняет сам барабан —
  // такое не трогаем; а что палец убрали после прокрутки, телефон не говорит, поэтому смотрим, откуда пришло число.
  const touching = useRef(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (typing) touching.current = false; // барабан догоняет то, что набирают
    if (!el || (touching.current && idx === last.current)) return;
    if (Math.round(el.scrollTop / ROW) !== idx) el.scrollTop = idx * ROW;
    last.current = idx;
  }, [idx, typing]);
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
    <div className={'wheel' + (suffix ? ' has-suffix' : '')} style={{ '--w': `${width}px` } as CSSProperties}>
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
          if (e.key === 'Enter' && type) (e.preventDefault(), type());
        }}
      >
        <div style={{ height: ROW }} />
        {values.map((v, i) => (
          <div key={i} className={'wheel-row' + (i === idx ? ' on' : '')} onClick={() => (i === idx && type ? type() : step(i - idx))}>
            {format(v)}
          </div>
        ))}
        <div style={{ height: ROW }} />
      </div>
      {suffix && <span className="wheel-suffix">{suffix}</span>}
      {own.field}
    </div>
  );
}

export const range = (from: number, to: number, step: number) =>
  Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => Math.round((from + i * step) * 100) / 100);

/** Два барабана: целая часть и доли (граммы, миллиметры, десятые). */
export function SplitWheel({ value, onChange, min, max, frac, intSuffix, fracFormat, fracSuffix, label, intWidth = 96, fracWidth = 84, typed, caption }: {
  typed?: boolean;
  /** Надпись над барабанами: «помощь», «доп. вес». */
  caption?: string;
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
  const { open, typing, field } = useTyping({ on: typed, label, value, min, max: max + 1 - frac, step: frac, onChange });
  return (
    <div className="wheels split">
      {caption && <span className="wheel-cap" aria-hidden="true">{caption}</span>}
      <Wheel label={`${label}: ${intSuffix}`} values={ints} value={whole} onChange={(w) => set(w, part)} suffix={intSuffix} width={intWidth} onType={open} typing={typing} />
      <Wheel label={`${label}: ${fracSuffix ?? 'доли'}`} values={parts} value={part} onChange={(p) => set(whole, p)} format={fracFormat} suffix={fracSuffix} width={fracWidth} onType={open} typing={typing} />
      {field}
    </div>
  );
}
