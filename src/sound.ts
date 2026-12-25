// Звуки приложения. Сигналы (отдых, рекорд, цель) играет элемент <audio>, щелчки и Кегеля — Web Audio.
//
// Почему так — особенности iPhone (проверено по исходному коду Safari, 25.12.2026):
//  · тип звука «ambient» (и «transient») звучит поверх чужой музыки, но молчит в беззвучном режиме и при блокировке;
//  · «playback» слышно всегда, даже в фоне и на заблокированном экране, но музыку других приложений он останавливает;
//  · Web Audio в фоне замирает, а после возврата может «играть» в тишину; <audio> такого не делает;
//  · звук разрешается только из настоящего касания — это click и touchend, а не pointerdown;
//  · элементу <audio> для разрешения хватает load() внутри click: беззвучно и не трогая чужую музыку.
import { getSettings, type SoundEvent, type SoundId } from './data/settings';
import { render, wav } from './tones';

type Audible = Exclude<SoundId, 'none'>;

let ctx: AudioContext | null = null;
/** Приложение сворачивали: старый Web Audio мог онеметь — при касании заведём новый. */
let stale = false;
function ac() {
  if (ctx && (ctx.state as string) === 'closed') ctx = null;
  ctx ??= new AudioContext();
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  return ctx;
}

const clip = new Audio();
const track = new Audio();
clip.preload = track.preload = 'auto';
let clipOn = false;
let kegelOn = false;
/** Дорожка отдыха: starting — запускается, on — играет, done — доиграла, lost — её прервали. */
let trackState: 'off' | 'starting' | 'on' | 'done' | 'lost' = 'off';
let unlocked = false;
let lastError = '';

const always = () => getSettings().lockSound;

/** Тип звука для системы: «слышно всегда» — только когда это включено и что-то действительно звучит. */
function session() {
  const s = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
  if (!s) return;
  const kind = always() && (clipOn || kegelOn || trackState === 'starting' || trackState === 'on') ? 'playback' : 'ambient';
  try { if (s.type !== kind) s.type = kind; } catch { /* не поддерживается */ }
}

// ——— Короткие сигналы ———

const RATE = 22050;
const urls = new Map<string, string>();
function clipUrl(id: Audible) {
  const v = getSettings().volume;
  const key = `${id}:${v}`;
  let u = urls.get(key);
  if (!u) {
    const data = render(id, RATE, v);
    u = URL.createObjectURL(new Blob([wav(data.length / RATE + 0.05, RATE, [{ at: 0, data }])], { type: 'audio/wav' }));
    urls.set(key, u);
  }
  return u;
}

/** Запасной путь, если <audio> не дали: тот же звук через Web Audio. */
function playBuffer(id: Audible) {
  try {
    const a = ac();
    const data = render(id, RATE, getSettings().volume);
    const buf = a.createBuffer(1, data.length, RATE);
    buf.copyToChannel(data, 0);
    const src = a.createBufferSource();
    src.buffer = buf;
    src.connect(a.destination);
    src.start();
  } catch {
    /* звук недоступен */
  }
}

function clipDone() {
  clipOn = false;
  clip.removeAttribute('src');
  clip.load();
  session();
}

let clipNo = 0;
export function playSound(id: SoundId) {
  if (id === 'none') return;
  const no = ++clipNo;
  const fail = (why: string) => {
    if (no !== clipNo || !clipOn) return;
    lastError = why;
    clipDone();
    playBuffer(id);
  };
  clipOn = true;
  lastError = '';
  session();
  try {
    clip.src = clipUrl(id);
    clip.play().catch((e: Error) => fail(e.name));
  } catch (e) {
    return fail((e as Error).name);
  }
  // Бывает, что телефон «играет», а время стоит на месте, — значит, звука нет.
  setTimeout(() => { if (clip.currentTime === 0) fail('Stalled'); }, 900);
}
clip.addEventListener('ended', clipDone);

const VIBRO: Record<SoundEvent, number[]> = {
  restSoon: [60],
  restEnd: [200, 100, 200],
  workoutStart: [40, 60, 40],
  workoutEnd: [80, 60, 80, 60, 160],
  record: [50, 40, 50, 40, 200],
  goal: [100, 50, 250],
};

/** Событие: свой звук из настроек плюс вибрация. played — звук уже идёт в дорожке отдыха, нужна только вибрация. */
export function signal(ev: SoundEvent, played = false) {
  const s = getSettings();
  if (s.vibrate) navigator.vibrate?.(VIBRO[ev]);
  if (!s.sound || played) return;
  playSound(s.sounds[ev]);
}

// ——— Дорожка отдыха: тишина, в нужных местах — сигналы ———
// Пока она играет, телефон не замораживает приложение: сигнал слышно и на заблокированном экране.

const TRACK_RATE = 11025;
/** Длиннее — слишком тяжёлая дорожка; тогда обычные сигналы. */
const TRACK_MAX = 15 * 60000;
let trackUrl = '';

/** Сигналы отдыха сейчас звучат внутри дорожки. */
export const trackPlays = () => trackState === 'on' || trackState === 'done';

/** left — сколько осталось отдыхать, soon — за сколько предупредить (0 — уже предупредили), мс. */
export function startTrack(left: number, soon: number, on: { pause: () => void; play: () => void }) {
  const s = getSettings();
  stopTrack();
  if (!s.lockSound || !s.sound || left <= 0 || left > TRACK_MAX) return;
  const parts: { at: number; data: Float32Array }[] = [];
  const add = (id: SoundId, at: number) => id !== 'none' && at >= 0 && parts.push({ at, data: render(id, TRACK_RATE, s.volume) });
  if (soon > 0 && soon < left) add(s.sounds.restSoon, (left - soon) / 1000);
  add(s.sounds.restEnd, left / 1000);
  trackUrl = URL.createObjectURL(new Blob([wav(left / 1000 + 3, TRACK_RATE, parts)], { type: 'audio/wav' }));
  trackState = 'starting';
  session();
  track.src = trackUrl;
  const mine = trackUrl;
  track.play().then(
    () => { if (mine === trackUrl && trackState === 'starting') trackState = 'on'; },
    (e: Error) => { if (mine === trackUrl) { stopTrack(); lastError = e.name; } },
  );
  // Кнопки на заблокированном экране управляют таймером, а не только звуком.
  const m = navigator.mediaSession;
  if (m) {
    try {
      m.metadata = new MediaMetadata({ title: 'Отдых', artist: 'Дневник тренировок', artwork: [{ src: './icons/icon-512.png', sizes: '512x512', type: 'image/png' }] });
      m.setActionHandler('pause', on.pause);
      m.setActionHandler('play', on.play);
      m.setActionHandler('seekto', () => {});
    } catch { /* без кнопок */ }
  }
}

/** Пауза таймера: дорожка остаётся на заблокированном экране, чтобы оттуда можно было продолжить. */
export function pauseTrack() {
  if (trackState === 'off') return;
  trackState = 'lost';
  track.pause();
  session();
}

export function stopTrack() {
  if (!trackUrl) return;
  trackState = 'off';
  track.removeAttribute('src');
  track.load();
  URL.revokeObjectURL(trackUrl);
  trackUrl = '';
  if (navigator.mediaSession) navigator.mediaSession.metadata = null;
  session();
}

track.addEventListener('ended', () => { stopTrack(); trackState = 'done'; });
// Дорожку прервали (звонок, музыка в другом приложении) — дальше сигналы подаёт сам таймер.
track.addEventListener('pause', () => { if (trackState === 'on' && !track.ended) { trackState = 'lost'; session(); } });

// ——— Щелчки и Кегеля: Web Audio, он точнее по времени ———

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

/** Идёт подход Кегеля: его сигналы должны быть слышны на тех же условиях, что и сигналы отдыха. */
export function kegelSound(on: boolean) {
  kegelOn = on;
  session();
}

/** Сигналы упражнения Кегеля: сжатие — короткий восходящий, ступень — щелчок выше, расслабление — мягкий нисходящий. */
export function kegelCue(kind: 'squeeze' | 'step' | 'relax' | 'done') {
  const s = getSettings();
  if (s.vibrate) navigator.vibrate?.(kind === 'squeeze' ? [70] : kind === 'step' ? [30] : kind === 'done' ? [80, 60, 160] : [20, 40, 20]);
  if (!s.sound) return;
  try {
    if (kind === 'squeeze') { tone(440, 0, 0.12, 'triangle', 0.3, 660); tone(660, 0.1, 0.16, 'sine', 0.3, 880); }
    else if (kind === 'step') tone(880, 0, 0.1, 'triangle', 0.28, 1100);
    else if (kind === 'relax') tone(620, 0, 0.6, 'sine', 0.22, 330);
    else { tone(1046.5, 0, 0.5, 'sine', 0.3); tone(1318.5, 0.12, 0.7, 'sine', 0.25); }
  } catch {
    /* звук недоступен */
  }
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

/** iPhone разрешает звук только из касания: первое же касание «отпирает» всё, что сыграет потом само. */
export function unlockAudio() {
  session();
  const wake = () => {
    if (stale) { ctx?.close().catch(() => {}); ctx = null; stale = false; }
    try { ac(); } catch { /* нет звука */ }
  };
  window.addEventListener('click', (e) => {
    if (e.isTrusted && !unlocked) {
      unlocked = true;
      if (!clipOn) clip.load();
      if (trackState === 'off') track.load();
    }
    wake();
  }, true);
  window.addEventListener('touchend', wake, { capture: true, passive: true });
  window.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') wake(); }, true);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') stale = true;
    else ctx?.resume().catch(() => {});
  });
}

/** Чем кончилась последняя попытка сыграть сигнал: пусто — сыграл. Для проверки в настройках. */
export const soundError = () => lastError;
