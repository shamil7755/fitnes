// Звуки приложения — синтез Web Audio, без файлов. На заблокированном iPhone веб-приложение звук не играет.
import { getSettings, type SoundEvent, type SoundId } from './data/settings';

let ctx: AudioContext | null = null;
function ac() {
  // iPhone «усыпляет» звук (состояние suspended или interrupted) после паузы, звонка, сворачивания.
  if (ctx && (ctx.state as string) === 'closed') ctx = null;
  ctx ??= new AudioContext();
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  return ctx;
}

/**
 * Сигналы таймера должны звучать и при переключателе «Без звука» (как будильник), и поверх музыки:
 * «transient» — короткий звук, музыка на это время приглушается, а не останавливается.
 */
function audioSession(kind: 'transient' | 'auto') {
  const s = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
  if (s) try { s.type = kind; } catch { /* не поддерживается */ }
}

/** Разбудить звук и сыграть, когда он реально готов (иначе ноты «проигрываются» в тишину). */
function whenReady(play: () => void) {
  try {
    const a = ac();
    if (a.state === 'running') return play();
    let done = false;
    const go = () => { if (!done && a.state === 'running') { done = true; play(); } };
    a.resume().then(go, () => {});
    a.addEventListener('statechange', go, { once: true });
    setTimeout(() => { if (!done) { ctx = null; try { done = true; play(); } catch { /* нет звука */ } } }, 400);
  } catch {
    /* звук недоступен */
  }
}

// Вернулись в приложение — сразу будим звук, чтобы следующий сигнал не потерялся.
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && ctx) ctx.resume().catch(() => {}); });

/** Нота: частота, начало, длительность, форма, громкость, сдвиг частоты к концу. */
function tone(f: number, at: number, dur: number, type: OscillatorType = 'sine', gain = 0.3, toF?: number) {
  const a = ac();
  const t = a.currentTime + at;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (toF) o.frequency.exponentialRampToValueAtTime(toF, t + dur);
  const v = gain * getSettings().volume;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(v, 0.0002), t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

const RECIPES: Record<Exclude<SoundId, 'none'>, () => void> = {
  triple: () => [0, 0.22, 0.44].forEach((t) => tone(880, t, 0.16, 'sine', 0.35)),
  chime: () => { tone(1046.5, 0, 0.5, 'sine', 0.3); tone(1318.5, 0.12, 0.7, 'sine', 0.25); },
  bell: () => [1, 2.76, 5.4, 8.9].forEach((k, i) => tone(523 * k, 0, 1.6 / (i + 1), 'sine', 0.3 / (i + 1))),
  soft: () => tone(660, 0, 0.35, 'sine', 0.22),
  gong: () => [1, 1.5, 2.3, 3.1].forEach((k, i) => tone(98 * k, 0, 2.4 / (i * 0.5 + 1), 'sine', 0.35 / (i + 1))),
  whistle: () => { tone(1800, 0, 0.18, 'sine', 0.25, 2600); tone(1800, 0.24, 0.3, 'sine', 0.25, 2600); },
  fanfare: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.11, i === 3 ? 0.6 : 0.14, 'triangle', 0.28)),
  pop: () => tone(900, 0, 0.07, 'sine', 0.3, 300),
};

const VIBRO: Record<SoundEvent, number[]> = {
  restSoon: [60],
  restEnd: [200, 100, 200],
  workoutStart: [40, 60, 40],
  workoutEnd: [80, 60, 80, 60, 160],
  record: [50, 40, 50, 40, 200],
  goal: [100, 50, 250],
};

export function playSound(id: SoundId) {
  if (id === 'none') return;
  try {
    RECIPES[id]();
  } catch {
    /* звук недоступен */
  }
}

/** Событие: свой звук из настроек плюс вибрация. */
export function signal(ev: SoundEvent) {
  const s = getSettings();
  if (s.vibrate) navigator.vibrate?.(VIBRO[ev]);
  if (!s.sound || s.sounds[ev] === 'none') return;
  audioSession('transient');
  whenReady(() => playSound(s.sounds[ev]));
  setTimeout(() => audioSession('auto'), 3000);
}

/** Сигналы упражнения Кегеля: сжатие — короткий восходящий, ступень — щелчок выше, расслабление — мягкий нисходящий. */
export function kegelCue(kind: 'squeeze' | 'step' | 'relax' | 'done') {
  const s = getSettings();
  if (s.vibrate) navigator.vibrate?.(kind === 'squeeze' ? [70] : kind === 'step' ? [30] : kind === 'done' ? [80, 60, 160] : [20, 40, 20]);
  if (!s.sound) return;
  audioSession('transient');
  whenReady(() => {
    if (kind === 'squeeze') { tone(440, 0, 0.12, 'triangle', 0.3, 660); tone(660, 0.1, 0.16, 'sine', 0.3, 880); }
    else if (kind === 'step') tone(880, 0, 0.1, 'triangle', 0.28, 1100);
    else if (kind === 'relax') tone(620, 0, 0.6, 'sine', 0.22, 330);
    else RECIPES.chime();
  });
}

/** Короткий щелчок для колеса прокрутки и кнопок. */
export function click(kind: 'tick' | 'tap' = 'tick') {
  const s = getSettings();
  if (!s.clicks) return;
  navigator.vibrate?.(kind === 'tick' ? 4 : 10);
  if (!s.sound) return;
  try {
    const a = ac();
    const t = a.currentTime;
    const len = kind === 'tick' ? 0.012 : 0.03;
    const buf = a.createBuffer(1, Math.ceil(a.sampleRate * len), a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 4);
    const src = a.createBufferSource();
    const f = a.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = kind === 'tick' ? 3200 : 1800;
    const g = a.createGain();
    g.gain.value = (kind === 'tick' ? 0.5 : 0.7) * s.volume;
    src.buffer = buf;
    src.connect(f).connect(g).connect(a.destination);
    src.start(t);
  } catch {
    /* звук недоступен */
  }
}

/** iOS разрешает звук только после касания — «будим» звук при первом касании. */
export function unlockAudio() {
  // Каждое касание поддерживает звук «бодрым»: iPhone может усыпить его в любой момент.
  const go = () => { try { if (!ctx || ctx.state !== 'running') ac(); } catch { /* нет звука */ } };
  window.addEventListener('pointerdown', go);
}
