// Лёжа на левом боку с гантелью в верхней руке: ноги согнуты и лежат одна на другой, плечо рабочей руки лежит вдоль бока. Голова — к +z, лицом к −x.
import * as THREE from 'three';
import { V, deg, lerp, rad, round } from './kit.mjs';
import { Y, at, cm, facing, flip, flipQ, spin, xyz } from './body.mjs';
import { F, X0, floorText, legDown, lieOnArm, matGear, partOf, shellLeg, stacked } from './sidelying.mjs';
import { bisect } from './bridges-floor.mjs';
import { minimize } from './solve.mjs';
import { dress, openHand } from './hands.mjs';

/**
 * Согнутые ноги: нижняя лежит на опоре, верхняя — на ней. ahead — куда смотрит линия «таз — голеностоп», bend — колени, foot — стопы.
 * Возвращает { legs, close }: legs() ставит ноги, close() один раз кладёт верхнюю на нижнюю, когда тело уже лежит.
 */
export function bentLegs(b, { ahead = 16, bend = 38, foot = -14 }, log) {
  const down = () => legDown(b, { ahead, bend, foot }), hip = ahead + bend / 2;
  let top = null, phi = 6;
  const legs = () => { const r = down(); if (top) top(phi); else b.leg.r = { thigh: { flexion: hip, abduction: -4 }, shin: { flexion: bend }, foot: { dorsiflexion: foot }, toes: {} }; return r; };
  const close = () => {
    legs();
    top = shellLeg(b, { foot });
    const knee = (s) => b.patch('knee ' + s, new RegExp(`^(thigh|shin)(_ease\\d)?_${s}$`), (p) => p[1] > 0.2 && p[1] < 0.6), gap = (a) => { top(a); return stacked(b, knee('r'), knee('l')); };
    let lo = -4, hi = 40;
    for (let i = 0; i < 10; i++) { const m = (lo + hi) / 2; if (gap(m) < -0.004) lo = m; else hi = m; }
    phi = hi;
    legs();
    log?.(`ноги: колени ${bend}°, верхнее поднято на ${phi.toFixed(1)}°, зазор колен ${(gap(phi) * 1000).toFixed(0)} мм, бёдер ${(stacked(b, partOf(b, 'бедро r'), partOf(b, 'бедро l')) * 1000).toFixed(0)} мм`);
  };
  return { legs, close };
}

/** Голова на вытянутой или согнутой нижней руке: reach и bend — как в lieOnArm; tip — на сколько ° тело завалено (плюс — вперёд, минус — назад). */
export function headOnArm(b, { reach = 14, bend = 24, tip = 0, legs, spine = 2, neck = 2 }, log) {
  const L = bentLegs(b, legs, log);
  lieOnArm(b, { legs: L.legs, reach, bend, lean: tip, spine, neck }, log);
  L.close();
  log?.(`   грудь завалена на ${tilted(b).toFixed(1)}°; ${floorText(b)}`);
  return L;
}

const HIP = [/^(pelvis|thigh)(_ease\d)?(_l)?$/, (p) => p[0] > 0.08 && p[1] > 0.5], RIBS = [/^(spine_0\d|scapula_l|clavicle_l)$/, (p) => p[0] > 0.06 && p[1] > 1.1];
/**
 * Голова на подушке высотой pillow, нижняя рука лежит перед грудью ладонью вверх: elbow и hand — локоть и кисть от плеча [вперёд, к голове], м.
 * tip — на сколько ° тело завалено (плюс — вперёд). own(b) — вместо этого своя нижняя рука (например, с гантелью).
 */
export function headOnPillow(b, { pillow = 0.14, legs, tip = 0, elbow = [0.23, -0.13], hand = [0.29, 0.1], spine = 2, neck = 2, own = null, protraction = 22 }, log) {
  const L = bentLegs(b, legs, log), H = openHand(b.fig, { spread: 0, curl: [22, 28, 18], thumb: { thumb_01: { flexion: 4, abduction: 6, rotation: 0 }, thumb_02: { flexion: 14 }, thumb_03: { flexion: 14 } } });
  const fore = b.patch('side fore', /^(forearm|radius)(_ease\d)?_l$/), arm = b.patch('side arm', /^upper_arm(_ease\d)?_l$/), palm = b.patch('side hand', /^(hand|index_0\d|middle_0\d|ring_0\d|little_0\d|thumb_0\d)_l$/), hip = b.patch('side hip', ...HIP), ribs = b.patch('side chest', ...RIBS), head = b.patch('щека', /^head/, (p) => p[0] > 0.01);
  Object.assign(b, { yaw: -90, roll: 90, pitch: tip }); if (!own) b.fingers.l = H.fingers;
  Object.assign(b.arm.l, { protraction, elevation: 4 }); Object.assign(b.arm.r, { protraction: 0, elevation: 0 });
  b.setArm('r', { flexion: 0, abduction: 20, rotation: 0, elbow: 90, supination: -80 });
  b.spine = { flexion: spine }; b.neck = { flexion: neck };
  b.hipsAt(V(X0, F + 0.16, 0));
  let ey = F + 0.045, wy = F + 0.03, side = 0, r;
  const lower = own ? () => { r = own(b); } : (first) => { // тыльная сторона кисти, предплечье и плечо лежат на коврике
    for (let i = 0; i < 4; i++) {
      const sh = b.joint('upper_arm_l'), E = V(sh.x - elbow[0], ey, sh.z + elbow[1]), W = V(sh.x - hand[0], wy, sh.z + hand[1]), d = W.clone().sub(E).setY(0).normalize(), q = flipQ(H.turn(V(0, -1, 0), flip(d)));
      if (first && !i) b.aimAt('l', W, E.clone().sub(sh.clone().add(W).multiplyScalar(0.5)), -90);
      r = b.reach('l', (h) => [at(h.elbow, E, 500), at(h.wrist, W, 500), facing(h.m, q, 8)], { iters: 80, stiff: 1, wrist: 0 });
      const w = b.world();
      ey -= b.gap(fore, Y, F, w) + 0.004; wy -= b.gap(palm, Y, F, w) + 0.002;
    }
  };
  for (let i = 0; i < 7; i++) {
    L.legs(); lower(!i);
    const x = minimize([b.roll, b.hips().y * 100, side], ([roll, y, k]) => {
      b.roll = roll; b.spine = { flexion: spine, side_bend: [k, k, k, k, k * 0.6] }; b.shift.y += y / 100 - b.hips().y;
      const w = b.world();
      return [(b.gap(hip, Y, F, w) + 0.018) * 1000, Math.min(b.gap(ribs, Y, F, w) + 0.008, b.gap(arm, Y, F, w) + 0.006) * 1000, (roll - 90) * 1.5, k * 1.2];
    }, [[65, 115], [5, 40], [-8, 8]], { h: 1e-2, iters: 25 }).x;
    b.roll = x[0]; side = x[2];
    b.hipsAt(b.hips().setX(X0).setZ(0));
  }
  L.close(); lower();
  const bend = bisect((k) => { b.neck = { flexion: neck, side_bend: k }; return -b.gap(head, Y, F + pillow) - 0.014; }, -14, 16, 14), sh = [b.joint('upper_arm_l'), b.joint('upper_arm_r')];
  log?.(`на боку: крен ${b.roll.toFixed(1)}°, спина вбок ${side.toFixed(1)}°, шея вбок ${bend.toFixed(1)}° на сустав, таз ${xyz(b.hips())}, плечи ${sh.map(xyz).join(' | ')}, нижняя рука: ошибка ${r.error.toFixed(1)}, ${b.text('l')}`);
  log?.(`   грудь завалена на ${tilted(b).toFixed(1)}°; ${floorText(b)}`);
  return L;
}

/** На сколько ° лежащий на боку завален: плюс — грудью вниз, минус — назад, грудь смотрит чуть вверх. */
export const tilted = (b) => { const i = b.id('spine_04'), q = (w) => new THREE.Quaternion().setFromRotationMatrix(w[i]), f = V(0, 0, 1).applyQuaternion(q(b.world()).multiply(q(b.fig.pose({}).world).invert())); return -deg(Math.asin(f.y)); };

/**
 * Плечо верхней руки лежит на боку: ahead — на сколько ° локоть вынесен вперёд; lift — на сколько ° поднят от бока (null — найти, чтобы рука легла на рёбра). Возвращает направление плеча.
 */
export function armOnSide(b, { ahead = 0, lift = null, soft = 0.004 } = {}, log) {
  const dir = (a) => V(-Math.sin(rad(ahead)) * Math.cos(rad(a)), Math.sin(rad(a)), -Math.cos(rad(ahead)) * Math.cos(rad(a)));
  if (lift !== null) return dir(lift);
  const rest = b.fig.pose({}).world, e = b.fig.joint(rest, 'forearm_r'), near = b.patch('у локтя', /^(upper_arm|forearm)(_ease\d)?_r$/, (p) => Math.hypot(p[0] - e.x, p[1] - e.y, p[2] - e.z) < 0.12), trunk = b.patch('бок под рукой', /^(spine|pelvis)/);
  let lo = -25, hi = 40;
  for (let i = 0; i < 12; i++) { const a = (lo + hi) / 2; b.aim('r', { u: dir(a), m: V(-1, 0, 0), bend: 90, twist: 0 }); if (stacked(b, near, trunk) > -soft) hi = a; else lo = a; }
  log?.(`рука лежит на боку: локоть поднят на ${hi.toFixed(1)}° от линии тела`);
  return dir(hi);
}

/**
 * Свёрнутое полотенце между верхней рукой и боком, поперёк руки: k — место от плеча (0) до локтя (1), thick — толщина зажатого валика, long — длина.
 * Сначала рука приподнимается ровно настолько. Возвращает { u, roll }: направление плеча и снаряд towelroll.
 */
export function overRoll(b, { ahead = 0, k = 0.7, thick = 0.06, r = 0.038, long = 0.26, shift = 0 } = {}, log) {
  const arm = b.patch('низ руки', /^(upper_arm|forearm)(_ease\d)?_r$/), trunk = b.patch('бок под рукой', /^(spine|pelvis)/), dir = (a) => V(-Math.sin(rad(ahead)) * Math.cos(rad(a)), Math.sin(rad(a)), -Math.cos(rad(ahead)) * Math.cos(rad(a)));
  const look = (a) => {
    b.aim('r', { u: dir(a), m: V(-1, 0, 0), bend: 90, twist: 0 });
    const w = b.world(), s = b.joint('upper_arm_r', w), c = s.clone().lerp(b.joint('forearm_r', w), k), span = (part, way) => { const P = b.surface(part, w); let y = way < 0 ? Infinity : -Infinity; for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i + 2] - c.z) < 0.02 && Math.abs(P[i] - c.x) < 0.045) y = way < 0 ? Math.min(y, P[i + 1]) : Math.max(y, P[i + 1]); return y; };
    return { c, low: span(arm, -1), top: span(trunk, 1) };
  };
  let lo = -10, hi = 50;
  for (let i = 0; i < 14; i++) { const a = (lo + hi) / 2, g = look(a); if (g.low - g.top > thick) hi = a; else lo = a; }
  const { c, low, top } = look(hi);
  log?.(`полотенце: рука поднята на ${hi.toFixed(1)}°, между рукой и боком ${cm(low - top)} см, середина ${cm(c.x)} ${cm((low + top) / 2)} ${cm(c.z)}`);
  return { u: dir(hi), roll: { kind: 'towelroll', at: [round(c.x + shift), round((low + top) / 2), round(c.z)], q: [0, 0, 0, 1], r, long, flat: round((low - top + 0.008) / 2 / r, 1e3) } };
}

/** Поднять всё, что решено на коврике, на скамью с верхом top. */
export const onto = (b, top) => { b.shift.y += top - F; };
export { F, THREE, V, Y, deg, dress, lerp, matGear, rad, round, spin, stacked, partOf };
