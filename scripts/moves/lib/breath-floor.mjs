// Лёжа на спине: видно, как дышит живот и как двигается таз.
import { V, lerp } from './kit.mjs';
import { Body, SIDES, Y, cm } from './body.mjs';
import { alongside, backOf, lieDown, liftsText, matGear } from './supine.mjs';
import { F, mix } from './situps-floor.mjs';
import { BREATHING, breathe, lungs } from './breath-air.mjs';

export { F };
/** Коврик под лежащим с согнутыми коленями и само дыхание. */
export const bed = (z = -0.05, length = 1.76) => [matGear(z, { length }), BREATHING];
/** Стопы целиком на коврике, колени смотрят вверх. */
export const feet = (b, foot) => SIDES.map((s) => b.step(s, { y: F, yaw: 8, ...foot, pole: V(s === 'r' ? -0.1 : 0.1, 1, 0) }));

/**
 * Человек лежит на спине и дышит. legs(b) ставит ноги, shapes — какие положения корпуса понадобятся: по каждому, на сколько мм над полом ягодицы, поясница и рёбра (как want у lieDown).
 * Возвращает { b, trunk(u) — корпус между первым и вторым положением, air([живот, рёбра]) }. Лопатки всё время лежат на одном месте.
 */
export function onBack(fig, { legs, shapes }, log) {
  const own = lungs(fig), b = new Body(own), B = backOf(b), stand = () => legs(b);
  const poses = shapes.map((want) => { const o = lieDown(b, F, stand, { want }, log); return { pitch: o.pitch, spine: [...o.spine], neck: [...o.neck] }; }), [p, q = p] = poses;
  let z0 = b.joint('spine_05').z;
  const trunk = (u = 0) => {
    b.pitch = lerp(p.pitch, q.pitch, u);
    b.spine = { flexion: mix(p.spine, q.spine, u) };
    b.neck = { flexion: mix(p.neck, q.neck, u) };
    let r;
    for (let i = 0; i < 2; i++) { b.rest(B.blades, Y, F, 0.004); b.shift.z += z0 - b.joint('spine_05').z; r = stand(); }
    return r;
  };
  trunk(0);
  return { b, trunk, air: (a) => { breathe(own, a); return a; }, report: (u) => log(`положение ${u}: таз ${(b.pitch + 90).toFixed(1)}°, ${liftsText(b, F)}; тазобедренные ${b.hips().toArray().map(cm).join(':')}`) };
}

/** Руки широко в стороны, ладони на полу: туловище видно сбоку. Возвращает put() — поставить руки в этом кадре. */
export const wideArms = (b, log) => alongside(b, 0, { out: 0.46, toe: 55, bend: 40, pole: V(-0.2, -0.3, -1) }, log);
