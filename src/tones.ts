// Сами звуки сигналов: считаются формулами, без файлов и без браузера.
// Нужны готовые отсчёты, а не Web Audio: из них собирается и короткий сигнал, и дорожка на весь отдых.
import type { SoundId } from './data/settings';

interface Tone {
  /** Частота, Гц; to — к чему она плавно придёт к концу. */
  f: number; to?: number;
  at: number; dur: number;
  gain: number;
  /** Доля длительности на полной громкости; остальное — затухание. 0 — как удар колокола. */
  hold?: number;
  tri?: boolean;
}

const bell = (base: number, parts: number[], dur: (i: number) => number): Tone[] =>
  parts.map((k, i) => ({ f: base * k, at: 0, dur: dur(i), gain: 1 / (i + 1) }));
/** Нота с призвуком на октаву выше: чистый тон в шуме зала теряется. */
const note = (t: Tone): Tone[] => [t, { ...t, f: t.f * 2, to: t.to && t.to * 2, gain: t.gain * 0.35 }];

const TONES: Record<Exclude<SoundId, 'none'>, Tone[]> = {
  triple: [0, 0.22, 0.44].flatMap((at) => note({ f: 880, at, dur: 0.17, gain: 1, hold: 0.6 })),
  chime: [...note({ f: 1046.5, at: 0, dur: 0.6, gain: 1, hold: 0.1 }), ...note({ f: 1318.5, at: 0.14, dur: 0.8, gain: 0.85, hold: 0.1 })],
  bell: bell(523, [1, 2.76, 5.4, 8.9], (i) => 1.8 / (i + 1)),
  soft: note({ f: 660, at: 0, dur: 0.5, gain: 1, hold: 0.3 }),
  // Ниже 200 Гц динамик телефона почти не звучит, поэтому у гонга много призвуков повыше.
  gong: bell(165, [1, 1.5, 2.3, 3.1, 4.2, 5.4], (i) => 2.4 / (i * 0.4 + 1)),
  whistle: [{ f: 1800, to: 2600, at: 0, dur: 0.2, gain: 1, hold: 0.6 }, { f: 1800, to: 2600, at: 0.26, dur: 0.32, gain: 1, hold: 0.6 }],
  fanfare: [523, 659, 784, 1046].map((f, i) => ({ f, at: i * 0.11, dur: i === 3 ? 0.65 : 0.15, gain: 1, hold: 0.5, tri: true })),
  pop: [{ f: 900, to: 300, at: 0, dur: 0.09, gain: 1, hold: 0.2 }],
};

/** Отсчёты звука −1…1. volume — громкость из настроек: пик одинаковый у всех звуков. */
export function render(id: Exclude<SoundId, 'none'>, rate: number, volume: number): Float32Array<ArrayBuffer> {
  const tones = TONES[id];
  const out = new Float32Array(Math.ceil(Math.max(...tones.map((t) => t.at + t.dur)) * rate));
  const attack = 0.008;
  for (const { f, to = f, at, dur, gain, hold = 0, tri } of tones) {
    const from = Math.round(at * rate);
    const flat = Math.max(attack, dur * hold);
    let phase = 0;
    for (let i = 0; i < dur * rate && from + i < out.length; i++) {
      const t = i / rate;
      phase += (f * (to / f) ** (t / dur)) / rate;
      const p = phase % 1;
      const wave = tri ? 1 - 4 * Math.abs(((p + 0.25) % 1) - 0.5) : Math.sin(2 * Math.PI * p);
      const env = t < attack ? t / attack : t < flat ? 1 : 0.001 ** ((t - flat) / (dur - flat));
      out[from + i] += wave * env * gain;
    }
  }
  let peak = 0;
  for (const v of out) peak = Math.max(peak, Math.abs(v));
  const k = (0.8 * volume) / (peak || 1);
  return out.map((v) => v * k);
}

/** Звуковой файл WAV (моно, 16 бит): тишина нужной длины и звуки в указанных местах. */
export function wav(seconds: number, rate: number, parts: { at: number; data: Float32Array }[]): ArrayBuffer {
  const n = Math.ceil(seconds * rate);
  const buf = new ArrayBuffer(44 + n * 2);
  const v = new DataView(buf);
  const text = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  text(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); text(8, 'WAVEfmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  text(36, 'data'); v.setUint32(40, n * 2, true);
  const pcm = new Int16Array(buf, 44);
  for (const { at, data } of parts) {
    const from = Math.round(at * rate);
    for (let i = 0; i < data.length && from + i < n; i++) if (from + i >= 0) pcm[from + i] = Math.round(data[i] * 32767);
  }
  return buf;
}
