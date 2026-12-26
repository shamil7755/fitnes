// Общее для пресса на коврике: коврик, мягкая кисть, подъём корпуса по частям, повороты по очереди.
import * as THREE from 'three';
import { V, lerp, rad, round, tempo } from './kit.mjs';
import { cm, flip, flipQ } from './body.mjs';
import { glide, step } from './pilates-roll.mjs';
import { contact, trunkOf } from './pilates-supine.mjs';
import { openHand } from './hands.mjs';

/** Верх коврика. */
export const F = 0.012;
export const mix = (a, b, u) => a.map((v, i) => lerp(v, b[i], u)), sum = (a) => a.reduce((s, v) => s + v, 0);
/** Цикл начинается с верхней точки: это кадр для картинки. */
export const fromTop = (top, down, touch, up) => tempo([{ id: 'top', dur: top }, { id: 'down', dur: down }, { id: 'touch', dur: touch }, { id: 'up', dur: up }]);
/** Доля пути без разгона — когда ход задаёт evenly. */
export const share = (rhythm, t) => { const p = rhythm.phases.find((k) => t < k.to - 1e-9) ?? rhythm.phases.at(-1), x = (t - p.from) / (p.to - p.from); return p.id === 'top' ? 1 : p.id === 'touch' ? 0 : p.id === 'up' ? x : 1 - x; };
/** Вытянутая мягкая кисть: пальцы вместе, чуть согнуты, большой палец рядом. */
export const longHand = (fig) => openHand(fig, { spread: -4, curl: [[10, 12, 14, 16], [14, 16, 18, 20], [8, 10, 12, 12]], thumb: { thumb_01: { flexion: 0, abduction: -5, rotation: 0 }, thumb_02: { flexion: 10 }, thumb_03: { flexion: 12 } } });

/**
 * Движение из стороны в сторону, half секунд в каждую. at(t): s от −1 (до конца вправо, с этого начинается цикл) до 1 (до конца влево); в крайних точках ход медленнее.
 */
export const swing = (half) => ({
  at: (t) => { const x = (t / half) % 2, a = Math.PI * (x - 0.3 * Math.sin(2 * Math.PI * x) / (2 * Math.PI)); return -Math.cos(a); },
  rhythm: { total: half * 2, phases: [0, half].flatMap((o) => [['top', 0, 0.2], ['down', 0.2, half / 2], ['up', half / 2, half]].map(([id, a, z]) => ({ id, from: round(o + a), to: round(o + z) }))), u: () => 0 },
});

/**
 * Подъём корпуса из положения лёжа по частям: голова, лопатки, поясница, потом таз. low — от lieDown, top — { pitch, spine, neck }; legs() ставит ноги.
 * Тазобедренные суставы остаются в z = 0. Возвращает позы через равные доли пути (их читает along из pilates-roll).
 */
export function rise(b, { low, top, legs, spine = [[0.36, 0.8], [0.28, 0.7], [0.2, 0.6], [0.1, 0.48], [0.03, 0.36]], neck = [0, 0.25], pelvis = [0.2, 1], knots = 48, sink = [4, 7] }, log) {
  const poses = [];
  for (let i = 0; i <= knots; i++) {
    const w = i / knots;
    b.pitch = lerp(low.pitch, top.pitch, glide((w - pelvis[0]) / (pelvis[1] - pelvis[0]), 0.35));
    b.spine = { flexion: low.spine.map((v, j) => lerp(v, top.spine[j], step(w, ...spine[j]))) };
    b.neck = { flexion: low.neck.map((v, j) => lerp(v, top.neck[j], step(w, ...neck))) };
    ground(b, legs, lerp(...sink, step(w, 0.3, 0.7)));
    poses.push(trunkOf(b));
    if (log && i % 12 === 0) log(`  ${w.toFixed(2)}: таз ${(b.pitch + 90).toFixed(0)}°, грудь ${(b.pitch + 90 + sum(b.spine.flexion)).toFixed(0)}°, тазобедренный сустав ${cm(b.hips().y)} см`);
  }
  return poses;
}
/** Положить тело нижней точкой на коврик, тазобедренные суставы — над z. */
export function ground(b, legs, sink = 4, z = 0, times = 3) {
  for (let k = 0; k < times; k++) { b.hipsAt(V(0, b.hips().y, z)); legs?.(); b.shift.y -= contact(b, F) + sink / 1000; }
  legs?.();
}

/** Рука вытянута от плеча к точке to: где запястье и как повёрнута кисть (тыл — к back). l — от плеча до запястья, м. */
export function toward(b, H, s, { to, back, l = 0.505 }) {
  const sh = b.joint('upper_arm_' + s), d = to.clone().sub(sh), far = d.length();
  d.normalize();
  return { p: sh.addScaledVector(d, Math.min(l, far)), q: s === 'r' ? H.turn(back, d) : flipQ(H.turn(flip(back), flip(d))), d };
}
export { THREE };
