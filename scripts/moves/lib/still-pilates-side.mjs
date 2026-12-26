// Лёжа на левом боку: голова — к +z, лицом к −x (зритель видит человека спереди). Левая рука и нога — нижние.
import { V, lerp, rad } from './kit.mjs';
import { Body, SIDES, X, Y, along, at, cm, flip, flipQ, spin } from './body.mjs';
import { dress, openHand, planted } from './hands.mjs';
import { minimize } from './solve.mjs';
import { nearest, skinOf } from './pilates2-mat.mjs';
import { footTurn } from './yoga-floor.mjs';
import { F } from './still-pilates.mjs';
import { bisect } from './bridges-floor.mjs';

const mm = (v) => (v * 1000).toFixed(0);
/** Полосы левого бока: таз сбоку и рёбра. */
const parts = (b) => ({
  hip: b.patch('бок таза', /^(pelvis|thigh)(_ease\d)?(_l)?$/, (p) => p[0] > 0.1 && p[1] > 0.7 && p[1] < 0.95),
  ribs: b.patch('бок рёбер', /^(spine|scapula|clavicle)/, (p) => p[0] > 0.06 && p[1] > 1.02 && p[1] < 1.3),
  arm: b.patch('нижнее плечо', /^(upper_arm|scapula|clavicle)(_ease\d)?_l$/),
  head: b.patch('голова', /^head/, (p) => p[0] > 0.01), trunk: b.patch('бок', /^(pelvis|spine|scapula|clavicle|thigh)/),
});
/** Стопа правой или левой ноги: носок вдоль toe, от подошвы вверх — up (мир). */
export const foot = (fig, s, toe, up) => (s === 'r' ? footTurn(fig, toe, up) : flipQ(footTurn(fig, flip(toe), flip(up))));
/** Опустить ногу s до коврика: put(угол) ставит её, больше — ниже. */
export const down = (b, s, put, from, to) => { const p = b.patch('вся нога ' + s, new RegExp(`^(shin|foot|toes)(_ease\\d)?_${s}$`)); return bisect((k) => { put(k); return F - 0.004 - b.gap(p, Y, 0); }, from, to, 18); };

/**
 * Лечь на бок: legs() ставит ноги; tip — на сколько ° тело завалено вперёд (плюс) от отвесной плоскости; lower(b) — нижняя рука (по умолчанию вытянута под головой),
 * waist — боковой изгиб поясницы, °, pillow — высота подушки под головой, м (тогда голова лежит на ней).
 */
export function onSide(b, { legs, tip = 0, flexion = [1, 2, 2, 1, 0], twist = [0, 0, 0, 0, 0], neck = 2, look = 0, lower, pillow = 0, ahead = 0.16 }, log) {
  const { fig } = b, P = parts(b), H = openHand(fig, { spread: 0, curl: [6, 8, 6] });
  dress(b, H);
  b.yaw = -90; b.pitch = 0; b.pelvis = { quat: spin(Y, tip) };
  Object.assign(b.arm.l, { protraction: 2, elevation: lower ? 0 : 14 }); Object.assign(b.arm.r, { protraction: 6, elevation: 0 });
  const reach = lower ?? (() => { // прямая рука лежит за головой ладонью вверх
    const sh = b.joint('upper_arm_l'), y = F + 0.032, p = V(sh.x - ahead * 0.5, y, 0), d = 0.509;
    p.z = sh.z + Math.sqrt(d * d - (p.x - sh.x) ** 2 - (y - sh.y) ** 2);
    return planted(b, 'l', { p, q: flipQ(H.turn(V(0.25, -1, 0), V(0.1, 0, 1))), pole: V(-0.3, 0.25, -0.1), wrist: 0, k: 60 });
  });
  let x = [90, 0, 0, 0], r;
  b.shift.set(0, 0.2, 0);
  const set = (v) => { b.roll = v[0]; b.shift.y = v[1] / 100 + 0.2; b.spine = { flexion, rotation: twist, side_bend: [v[2], v[2], (v[2] + v[3]) / 2, v[3], v[3]] }; };
  set(x);
  b.aimAt('l', b.joint('upper_arm_l').add(lower ? V(-0.4, -0.05, 0.1) : V(-0.1, 0, 0.48)), V(-0.3, 0.3, -0.1), -90);
  for (let i = 0; i < 3; i++) {
    legs();
    x = minimize(x, (v) => { set(v); const w = b.world(), g = b.gap(P.trunk, Y, F, w); return [b.gap(P.hip, Y, F, w) * 1000 + 8, (b.gap(P.ribs, Y, F, w) * 1000 + 3) * 0.6, b.gap(P.arm, Y, F, w) * 1000 + 6, Math.min(0, g * 1000 + 14), (v[0] - 90) * 0.8, v[2] * 0.6, v[3] * 0.6]; }, [[70, 110], [-40, 40], [-9, 9], [-9, 9]], { h: 0.02, iters: 25 }).x;
    set(x);
    const c = b.hips(); b.shift.x -= c.x; b.shift.z -= c.z;
    r = reach();
  }
  legs();
  // голова лежит на руке или на подушке
  const arm = pillow ? null : skinOf(b, b.patch('рука под головой', /^(upper_arm|forearm|radius)(_ease\d)?_l$/), undefined, 0.05);
  const gap = () => (pillow ? b.gap(P.head, Y, F + pillow) : nearest(b, P.head, arm).gap);
  const bend = bisect((k) => { b.neck = { flexion: neck, side_bend: k, rotation: look }; return 0 - gap() - (pillow ? 0.014 : 0.004); }, -14, 16, 14);
  const w = b.world();
  log?.(`на боку: завалено ${b.roll.toFixed(1)}°, изгиб вбок ${x[2].toFixed(1)}/${x[3].toFixed(1)}°, шея ${bend.toFixed(1)}°, до коврика мм: таз ${mm(b.gap(P.hip, Y, F, w))}, рёбра ${mm(b.gap(P.ribs, Y, F, w))}, плечо ${mm(b.gap(P.arm, Y, F, w))}, голова ${mm(gap())}; нижняя рука ошибка ${r?.error?.toFixed(1)}, довёрнута ${r?.tilt?.toFixed(0)}°, ${b.text('l')}`);
  return b;
}
/** Верхняя рука стоит на коврике перед грудью. */
export function prop(b, { x = -0.3, z = -0.12, dir = V(-0.35, 0, 1), pole = V(-0.35, 0.8, -0.6) } = {}, log) {
  const H = openHand(b.fig, { spread: 2 });
  b.fingers.r = H.fingers;
  const sh = b.joint('upper_arm_r'), p = V(x, F + H.lift, sh.z + z);
  b.aimAt('r', p.clone().add(V(0, 0.06, 0)), pole, -90);
  const r = planted(b, 'r', { p, q: H.turn(Y, dir), pole, wrist: -50 });
  log?.(`верхняя рука: ошибка ${r.error.toFixed(1)}, довёрнута на ${r.tilt.toFixed(0)}°, ${b.text()}`);
  return r;
}
export { X, SIDES, along, at, cm, lerp, rad, Body, V, Y };
