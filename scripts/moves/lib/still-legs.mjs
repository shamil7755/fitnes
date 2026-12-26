// Общее для неподвижных картинок «ноги»: записать уже поставленную позу, присед и выпад на месте, свободная кисть.
import { V, round } from './kit.mjs';
import { Body, SIDES, Y, cm, other } from './body.mjs';
import { cycle } from './cycle.mjs';
import { dress, openHand } from './hands.mjs';
import { footAt, halve, put } from './lunge-kit.mjs';
import { LOOSE } from './posterior-arms.mjs';
import { ONE } from './still.mjs';
import { barOnBack, squatting, tell } from './squat-body.mjs';

export const QUADS = { rectus_femoris: 1, vastus_lateralis: 1, vastus_medialis: 1, vastus_intermedius: 1 };
export const SQUAT = { ...QUADS, gluteus_maximus: 0.8, adductor_magnus: 0.4, erector_spinae: 0.35, hamstring: 0.3 };
/** Спина ровная: небольшой прогиб только в груди. */
export const FLAT = [0, 0, -1, -1, -1];

/** Тело уже стоит как надо: записать эту позу. out — { at, tracks }, gear — список снарядов. */
export const hold = (b, log, { levels, gear = [], grips = '', ...out }) => cycle(b, log, { rhythm: ONE, warm: false, levels, grips, gear: typeof gear === 'function' ? gear : () => gear, pose: () => out });

/** Рука свободна и чуть согнута, пальцы расслаблены. */
export function loose(b, sides = SIDES, arm = {}) {
  dress(b, openHand(b.fig, LOOSE), sides);
  for (const s of sides) b.setArm(s, { flexion: 4, abduction: 10, rotation: 0, elbow: 18, supination: -75, ...arm });
}

/** Нижняя точка приседа со штангой на спине. Возвращает тело и место грифа. */
export function barSquat(fig, log, { feet, half = 0.32, lean, knee, neck = -6, over = 0.006, load = 0.8 }) {
  const b = new Body(fig, { slant: 18 });
  b.spine = { flexion: FLAT }; b.hipsAt(V(0, 0.87, 0.05)); b.pitch = 10; b.steps(feet);
  const bar = barOnBack(b, { half }, log), body = squatting(b, { feet, lean: [lean, 10], knee: [knee, 8], neck: [neck, -2], over: [over, -0.012], what: () => bar().z });
  for (const u of [1, 0.6, 0.3, 0]) body(u);
  tell(b, log, 'внизу', feet, [[load, bar()]]);
  const p = bar();
  return { b, p, out: { at: { r: V(-half, p.y, p.z) }, tracks: { bar: [round(p.y), round(p.z)] } } };
}

/** Сколько от колена до пола. */
export const kneeGap = (b, s) => b.gap(b.patch('knee_' + s, new RegExp(`^(shin|thigh)(_ease\\d)?_${s}`)), Y, 0);
/** Нижняя точка выпада: F — передняя нога; задний носок в z = 0, hip — таз впереди него, shin — колено впереди голеностопа, gap — заднее колено над полом. */
export function split(b, { F = 'l', x = 0.1, hip = 0.48, heel = 60, shin = 0.1, lean = 6, neck = -3, gap = 0.03 }, log) {
  const { fig } = b, foot = { x, z: 0, yaw: 6 }, B = other(F);
  b.pitch = lean; b.neck = { flexion: neck };
  const low = halve((y) => { b.hipsAt(V(0, y, hip)); put(b, B, footAt(fig, foot, heel)); return kneeGap(b, B) - gap; }, 0.4, 0.7);
  const long = halve((z) => { put(b, F, footAt(fig, { ...foot, z })); return shin - (b.joint('shin_' + F).z - z); }, 0.6, 1.1);
  log?.(`выпад: таз ${cm(low)}, шаг ${cm(long)}, колени ${b.leg[F].shin.flexion.toFixed(0)}° и ${b.leg[B].shin.flexion.toFixed(0)}°, центр тяжести z ${cm(b.com().z)}`);
  return { long, low };
}
