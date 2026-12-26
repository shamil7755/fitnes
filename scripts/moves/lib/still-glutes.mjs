// Общее для неподвижных картинок раздела «ягодицы»: одна поза, стойка на одной ноге, лента и утяжелитель на ногах, мостик, свободные руки.
import { V, deg, rad, round } from './kit.mjs';
import { Body, SIDES, X, Y, Z, flip, sign, spin } from './body.mjs';
import { ring, strap } from './bands-ring.mjs';
import { clasp } from './bands-clasp.mjs';
import { cycle } from './cycle.mjs';
import { dress, openHand, planted } from './hands.mjs';
import { LEG, footAt, put, reachOf } from './lunge-kit.mjs';
import { LOOSE } from './posterior-arms.mjs';
import { lay, touch } from './stretch-touch.mjs';
import { ONE } from './still.mjs';

export const T = 0.012; // толщина коврика
export const mat = (z, length = 1.74, width = 0.72) => ({ kind: 'mat', width, length, thick: T, z: round(z) });

/** Тело уже стоит как нужно: записать позу. */
export const still = (b, log, { levels, gear = [], tracks = {}, grips = '' }) =>
  cycle(b, log, { rhythm: ONE, warm: false, grips, levels, pose: () => ({ tracks }), gear: typeof gear === 'function' ? gear : () => gear });

/** Корень делением пополам: f растёт от lo к hi. */
export const bisect = (f, lo, hi, n = 24) => { for (let i = 0; i < n; i++) { const m = (lo + hi) / 2; if (f(m) > 0) hi = m; else lo = m; } const m = (lo + hi) / 2; f(m); return m; };

/** Готовый кадр, в котором меняются только ноги: b.leg[s] = null — как было. */
export class Ghost extends Body {
  constructor(fig, frame) { super(fig); this.frame = frame; this.leg = { r: null, l: null }; this.shift = frame.shift.clone(); }
  q() {
    const q = this.frame.q.map((v) => v.clone());
    for (const s of SIDES) if (this.leg[s]) for (const n of ['thigh', 'shin', 'foot', 'toes']) { const i = this.id(`${n}_${s}`); q[i] = this.rig.compose(i, this.leg[s][n]); }
    for (const j of this.rig.joints) if (j.ease && /thigh|shin|foot/.test(j.name)) q[j.i].identity().slerp(q[j.ease.of], j.ease.share);
    return q;
  }
  world() { return this.rig.world(this.q(), this.shift); }
  save(res) { const f = { ...res.frames[0], q: this.q(), world: this.world(), shift: this.shift.clone() }; return { ...res, frames: [f, f, f] }; }
}

/** Петля на обеих ногах: limb — thigh (над коленями) или shin (на щиколотках). Возвращает { tracks, gear(tracks) }. */
export function loop(b, limb, log, { above = limb === 'thigh' ? 0.1 : 0.07, width = limb === 'thigh' ? 0.055 : 0.045, tight = 1.25 } = {}) {
  const k = strap(limb, SIDES.map((s) => ring(b, s, limb, { above, ...(limb === 'shin' ? { reach: 0.036 } : {}) })), { width, tight }), tracks = k.tracks(b.world());
  return { tracks, gear: (all) => k.gear(all, log) };
}
/** Утяжелители на голенях. */
export function bags(b, sides = SIDES) {
  const list = sides.map((s) => { const g = ring(b, s, 'shin', { above: 0.085, reach: 0.055, rows: 9 }); return { s, g }; }), w = b.world();
  return { tracks: Object.fromEntries(list.map(({ s, g }) => ['bag' + s, g.pose(w)])), gear: list.map(({ s, g }) => ({ kind: 'anklebag', track: 'bag' + s, skin: g.skin, half: 0.05 })) };
}

/** Стойка на ноге s: колено согнуто на knee, центр тяжести (вместе с грузом load()) — над стопой. free() — поставить остальное после каждого сдвига. */
export function onOne(b, s, { foot, knee, free, load = () => [], lead = [0, 0] }) {
  const f = footAt(b.fig, foot), a = s === 'r' ? f.p : flip(f.p), over = V(a.x + sign(s) * lead[0], 0, b.arch(foot) + lead[1]);
  let l;
  for (let i = 0; i < 14; i++) {
    free?.();
    const c = b.com(load());
    b.shift.x += over.x - c.x; b.shift.z += over.z - c.z;
    const h = b.joint('thigh_' + s);
    b.shift.y += a.y + Math.sqrt(reachOf(knee) ** 2 - (h.x - a.x) ** 2 - (h.z - a.z) ** 2) - h.y;
    l = put(b, s, f);
  }
  free?.();
  return l;
}

/** Нога по направлениям: бедро — вдоль thigh, голень — вдоль shin (в мире), q — поворот стопы (или null — стопа по углам foot). */
export function legBy(b, s, thigh, shin, q, foot = { dorsiflexion: 0 }) {
  const h = b.joint('thigh_' + s), t = thigh.clone().normalize(), k = h.clone().addScaledVector(t, LEG.up), p = k.clone().addScaledVector(shin.clone().normalize(), LEG.low * 0.9999);
  const r = b.legTo(s, { p, q: q ?? spin(X, 0), pole: t.clone().sub(p.clone().sub(h).normalize().multiplyScalar(t.dot(p.clone().sub(h).normalize()))) });
  if (!q) { b.leg[s].foot = foot; b.leg[s].toes = {}; }
  return r;
}

/** Кисти сложены перед грудью. */
export function together(b, log, { down = 0.12, out = 0.27 } = {}) {
  const m = b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5);
  return clasp(b, { p: m.add(V(0, -down, out).applyQuaternion(spin(X, b.pitch * 0.7))) }, log);
}
/** Кисти на поясе; sides — какие. Корпус симметричный. */
export function akimbo(b, log, sides = SIDES) {
  const w = b.world(), m = w[b.id('pelvis')], rest = b.fig.pose({}).world, put = (v) => V(...v).applyMatrix4(rest[b.id('pelvis')].clone().invert()).applyMatrix4(m), dir = (v) => V(...v).transformDirection(m);
  const hr = b.fig.joint(rest, 'thigh_r'), pole = dir([-1, 0, -0.25]), keep = { ...b.arm.l }, fl = b.fingers.l;
  Object.assign(b.arm.r, { protraction: 0, elevation: 0 });
  const held = lay(b, 'r', { host: /^(pelvis|spine|thigh)/, hold: 'pelvis', to: put([hr.x - 0.065, hr.y + 0.165, hr.z]), n: dir([-1, 0.36, 0]), dir: dir([0.2, -0.35, 1]), thumb: [-10, 50, 5], flex: [12, 22], pole, wrist: -45 }, log);
  const r = touch(b, 'r', held, { pole, iters: 100, wrist: -45 });
  b.fingers.r = held.fingers;
  b.mirror('r', ['arm']); b.fingers.l = held.fingers;
  if (!sides.includes('l')) { b.arm.l = keep; b.fingers.l = fl; }
  return r;
}
/** Рука свободно висит. */
export function loose(b, s, more = {}) {
  b.fingers[s] = openHand(b.fig, LOOSE).fingers;
  b.setArm(s, { flexion: 3, abduction: 9, rotation: 4, elbow: 16, supination: -72, ...more });
}

/**
 * Мостик: лопатки и затылок на коврике, плечи — таз — колени на одной линии (или таз ниже на drop °). feet — стопы, как в Body.step; ладони лежат на коврике.
 * Плечи — в z = 0, голова — к −z.
 */
export function bridge(fig, log, { feet, spine = [0, 0, 0, 2, 3], drop = 0, palmZ = 0.482, out = 0 }) {
  const b = new Body(fig), H = openHand(fig, { spread: 3 }, log);
  dress(b, H);
  const back = b.patch('upper', /^(spine_0[2345]|scapula|clavicle)/, (p, n) => n[2] < -0.2 && p[1] > 1.05), nape = b.patch('nape', /^(head|neck)/, (p, n) => n[2] < -0.1);
  for (const s of SIDES) Object.assign(b.arm[s], { protraction: -2, elevation: -4 });
  const p = V(-0.295, T + H.lift, palmZ), q = H.turn(Y, V(0.06, 0, 1)), pole = V(-1, -0.2, 0), arm = b.patch('elbow', /^(forearm|radius)(_ease\d)?_r/);
  let legs, first = true;
  const lie = (tilt) => {
    b.pitch = -90 - tilt; b.spine = { flexion: spine }; b.shift.set(0, 0, 0);
    b.shift.y = T - 0.004 - b.gap(back, Y, 0);
    bisect((k) => { b.neck.flexion = k; return b.gap(nape, Y, T) + 0.003; }, -20, 25, 18);
    b.shift.z -= b.joint('upper_arm_r').z;
    const f = { ...feet, y: feet.y ?? T }; // колени смотрят вверх, а не туда, куда носки: иначе у широко стоящих стоп они сходятся
    legs = b.steps({ r: { ...f, pole: V(-out, 1, 0) }, l: { ...f, pole: V(out, 1, 0) } });
  };
  const line = () => { const [s, h, k] = ['upper_arm_r', 'thigh_r', 'shin_r'].map((n) => b.joint(n)); return deg(Math.atan2(h.y - s.y, h.z - s.z) - Math.atan2(k.y - h.y, k.z - h.z)) + drop; };
  let tilt, tip;
  for (let i = 0; i < 3; i++) {
    tilt = bisect((t) => { lie(t); return line(); }, 0, 45, 18);
    if (first) { b.aimAt('r', p, pole, -80); first = false; }
    tip = planted(b, 'r', { p, q, pole, rest: (h) => Math.min(0, b.gap(arm, Y, T, h.world) + 0.003) * 1500 });
    b.mirror('r', ['arm']);
  }
  log(`мостик: корпус ${tilt.toFixed(1)}°, шея ${b.neck.flexion.toFixed(0)}°, колено ${legs[0].knee.toFixed(0)}°, не достаёт ${legs[0].miss.toFixed(0)} мм, кисть довёрнута ${tip.tilt.toFixed(0)}°, мимо ${(b.joint('hand_r').distanceTo(p) * 1000).toFixed(1)} мм`);
  return b;
}
export { Body, SIDES, V, X, Y, Z, deg, flip, rad, round, sign, spin };
