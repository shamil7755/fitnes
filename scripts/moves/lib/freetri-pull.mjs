// Разгибания из-за головы, когда руки назад тянет трос или полотенце: сани за спиной и партнёр.
import * as THREE from 'three';
import { V, lerp, rad, round, s5 } from './kit.mjs';
import { Body, cm, toLine } from './body.mjs';
import { elbowOnly, square } from './base.mjs';
import { cycle } from './cycle.mjs';
import { gripFor } from './grip.mjs';
import { BACK, take } from './freetri.mjs';
import { handMesh } from './legmach-partner.mjs';
import { wayTrack } from './traps-walk.mjs';

/**
 * Ладони смотрят друг на друга, кисти рядом: spec(сгиб, tilt) — рука для elbowOnly. tilt — насколько большой палец отклонён от локтя, °:
 * трос выходит из кулака со стороны большого пальца, и так он меньше переламывается.
 */
export function together(u, { half = 0.05, wrist = 0, m = square(u, BACK) } = {}) {
  return (bend, tilt = 0) => {
    const c = Math.cos(rad(bend)), n = Math.sin(rad(bend)), fore = u.clone().multiplyScalar(c).addScaledVector(m, n), axis = u.clone().multiplyScalar(n).addScaledVector(m, -c);
    return { u, m, bend, twist: 0, axis: axis.multiplyScalar(Math.cos(rad(tilt))).addScaledVector(fore, -Math.sin(rad(tilt))).setX(0).normalize(), half, wrist };
  };
}
/** Где трос сворачивает у кулака: far — сколько от середины ладони в сторону большого пальца. */
const corner = (h, far) => h.hold.clone().addScaledVector(h.dir, -far);
/** Сколько от прямой a–c до кожи головы, шеи и спины: трос и полотенце идут у самого затылка. wide — половина их ширины. */
const behind = (b, a, c, wide = 0) => {
  const P = b.surface(b.patch('nape', /^(head|neck|spine|scapula|clavicle|pelvis)/)).slice();
  for (let i = 0; i < P.length; i += 3) P[i] = Math.sign(P[i]) * Math.max(0, Math.abs(P[i]) - wide);
  return toLine(P, a, c).gap;
};
/** Плавно через точки [[момент, значение], …], в каждой — остановка. */
const keys = (pts) => (t) => { const i = pts.findIndex(([x]) => x > t); if (i < 0) return pts.at(-1)[1]; if (!i) return pts[0][1]; const [a, p] = pts[i - 1], [b, q] = pts[i]; return lerp(p, q, s5((t - a) / (b - a))); };
const part = (t, [a, b]) => Math.min(1, Math.max(0, (t - a) / (b - a)));

/** Как TURN в src/body/gear/freetri.ts: на таком расстоянии от середины ладони канат сворачивает к саням. */
const TURN = 0.09;
/**
 * Сани на канатах за спиной: руки разгибаются — сани едут вперёд по неподвижному полу; руки сгибаются — человек двумя шагами догоняет их, и в кадре назад едут пол и сани.
 * arm(k) — рука, far — где кольцо саней, когда руки прямые (z от человека назад), eye — его высота; feet — стопы в стойке; go — отрезки шагов каждой ноги от начала опускания, с;
 * lag — насколько шаг отстаёт от рук (канат чуть провисает), marks — сколько меток дорожки в одном шаге.
 */
export function tow(b, log, { arm, far, eye, feet, go, heel, lag = 0.055, marks = 2, rhythm, levels, gear, sway = 0.024, rise = 0.04, dip = 0.012 }) {
  const home = b.hips(), hand = (k, iters = 40) => { const r = elbowOnly(b, 'r', { ...arm(k), iters }); b.mirror('r', ['arm']); return { r, c: corner(b.hand('r'), TURN) }; };
  take(b, arm(1));
  for (let i = 0; i < 6; i++) hand(1);
  const N = 60, row = [], c1 = hand(1).c, long = Math.hypot(c1.x, c1.y - eye, c1.z + far), ring = (c) => c.z - Math.sqrt(long ** 2 - c.x ** 2 - (c.y - eye) ** 2);
  for (let i = N; i >= 0; i--) row[i] = ring(hand(i / N).c);
  /** Где кольцо, если канат натянут, а руки пройдены на k. */
  const taut = (k) => { const x = Math.min(1, Math.max(0, k)) * N, i = Math.min(N - 1, Math.floor(x)), f = x - i, [p, q, r, s] = [-1, 0, 1, 2].map((e) => row[Math.min(N, Math.max(0, i + e))]); return q + 0.5 * f * (r - p + f * (2 * p - 5 * q + 4 * r - s + f * (3 * (q - r) + s - p))); };
  const D = row[N] - row[0], mark = round(D / marks, 1e5), down = rhythm.phases.find((p) => p.id === 'down'), dur = down.to - down.from;
  const lift = (x) => rise * 64 * (x * (1 - x)) ** 3, tilt = { r: keys(heel.r), l: keys(heel.l) }, side = keys([[0, 0], [(go.r[0] + go.r[1]) / 2, sway], [(go.l[0] + go.l[1]) / 2, -sway], [dur, 0]]);
  const drop = keys([[0, 0], [(go.r[1] + go.l[0]) / 2, -dip], [dur, 0]]); // таз ниже всего, когда на полу обе стопы
  const seen = { miss: 0, knee: { r: [], l: [] }, error: 0, wrist: [], slack: 0, near: Infinity };
  const res = cycle(b, log, {
    rhythm, levels, grips: 'rl', gear: () => gear({ rear: row[0], long: round(long), mark }),
    pose: (u, t) => {
      const s = Math.min(dur, Math.max(0, t - down.from)), w = s / dur;
      b.hipsAt(home);
      const { r, c } = hand(u, 60), z = s > 0 ? taut(1 - s5(w - lag * Math.sin(Math.PI * w) ** 2)) : ring(c), moved = s > 0 ? row[N] - z : 0;
      seen.error = Math.max(seen.error, r.error); seen.wrist.push(b.arm.r.deviation); seen.slack = Math.max(seen.slack, long - Math.hypot(c.x, c.y - eye, c.z - z)); seen.near = Math.min(seen.near, behind(b, c, V(0, eye, z)));
      b.hipsAt(home.clone().add(V(side(s), drop(s), 0)));
      const legs = b.steps(Object.fromEntries(['r', 'l'].map((e) => { const x = part(s, go[e]); return [e, { ...feet[e], z: feet[e].z + D * s5(x) - moved, y: feet[e].y + lift(x), heel: tilt[e](s) }]; })));
      legs.forEach((l, i) => { seen.miss = Math.max(seen.miss, l.miss); seen.knee[i ? 'l' : 'r'].push(l.knee); });
      return { tracks: { sled: [round(z)], way: wayTrack(moved, mark) } };
    },
  });
  const n = res.frames.length, row2 = (a) => a.slice(-n).filter((_, i) => i % 3 === 0).map((v) => v.toFixed(0)).join(' ');
  log(`колени каждые 0,2 с: ${row2(seen.knee.r)} | ${row2(seen.knee.l)}`);
  const range = (a) => `${Math.min(...a).toFixed(0)}–${Math.max(...a).toFixed(0)}°`;
  log(`сани: кольцо от ${cm(row[0])} до ${cm(row[N])} см, едут на ${cm(D)} см, канат ${cm(long)} см, провисает на ${cm(seen.slack)} см длины, до головы и спины не ближе ${cm(seen.near)} см; ошибка руки ${seen.error.toFixed(1)}, кисть вбок ${range(seen.wrist)}; колени ${range(seen.knee.r)} и ${range(seen.knee.l)}${seen.miss > 0.5 ? `, НОГА НЕ ДОСТАЁТ ${seen.miss.toFixed(0)} мм` : ''}`);
  return res;
}

/**
 * Полотенце от рук человека к рукам партнёра за спиной: натянуто, long — от одних кулаков до других, angle(k) — его наклон к полу, °. turn — где оно сворачивает у кулака.
 * Место между кулаками партнёра — tracks.mate, ось z смотрит к человеку.
 */
export function pulled(b, log, { arm, long, angle, turn, rhythm, levels, gear }) {
  const X1 = V(1, 0, 0), m = new THREE.Matrix4(), q = new THREE.Quaternion(), seen = { error: 0, wrist: [], near: Infinity };
  take(b, arm(0));
  const pose = (u) => {
    const r = elbowOnly(b, 'r', { ...arm(u), iters: 60 });
    b.mirror('r', ['arm']);
    const a = rad(angle(u)), z = V(0, Math.sin(a), Math.cos(a)), p = corner(b.hand('r'), turn).setX(0).addScaledVector(z, -long);
    q.setFromRotationMatrix(m.makeBasis(X1, z.clone().cross(X1), z));
    seen.error = Math.max(seen.error, r.error); seen.wrist.push(b.arm.r.deviation); seen.near = Math.min(seen.near, behind(b, corner(b.hand('r'), turn).setX(0), p, 0.075));
    return { p, tracks: { mate: [...p.toArray().map((v) => round(v)), ...q.toArray().map((v) => round(v, 1e5))] } };
  };
  const res = cycle(b, log, { rhythm, levels, grips: 'r', gear, pose });
  for (const k of [0, 1]) { const { p } = pose(k), h = b.hand('r'); log(`${k ? 'наверху' : 'внизу'}: кулак ${h.hold.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, кулаки партнёра ${cm(p.y)} ${cm(p.z)}, ${b.text()}`); }
  log(`самая большая ошибка подбора ${seen.error.toFixed(1)}, кисть вбок ${Math.min(...seen.wrist).toFixed(0)}…${Math.max(...seen.wrist).toFixed(0)}°, полотенце до головы и спины не ближе ${cm(seen.near)} см`);
  return res;
}
/** Два кулака партнёра, ладони друг к другу, большие пальцы к человеку: сетка правого для снаряда twofists в осях tracks.mate. half — от середины до ладони, r — радиус того, что в кулаке. */
export function mates(fig, { r, half = 0.05, deviation = 24, hand = -6, slant = 6, faces = 3400 }, log) {
  const p = new Body(fig, { ...gripFor(fig, r, slant, log), slant });
  p.setArms({ flexion: 20, abduction: 12, elbow: 80, supination: -90, hand, deviation });
  const g = p.grip('r', p.world()), G = new THREE.Matrix4().compose(V(...g.slice(0, 3)), new THREE.Quaternion(...g.slice(3)), V(1, 1, 1));
  // в осях партнёра рукоять идёт от большого пальца (к +z) к мизинцу, ладонь смотрит к середине
  return handMesh(p, G.multiply(new THREE.Matrix4().makeBasis(V(0, 0, -1), V(1, 0, 0), V(0, -1, 0)).setPosition(-half, 0, 0).invert()), { faces }, log);
}
