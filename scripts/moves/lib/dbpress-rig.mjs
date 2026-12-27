// Тело, которое ведут от позы к позе, а опоры стоят на месте: турецкий подъём, бент-пресс и другие подъёмы с весом над собой.
// Поза задаётся поворотом таза, общими изгибами спины и шеи и местом тазобедренных суставов; руки и ноги в каждом кадре считаются точно.
// Мир — как в body.mjs: y вверх, правая сторона x < 0. Изгибы — [вперёд, влево, поворот влево], всего на весь отдел, °.
import * as THREE from 'three';
import { V, deg, lerp, rad, round, s5 } from './kit.mjs';
import { minimize } from './solve.mjs';
import { Body, SIDES, X, Y, along, at, cm, elbowTo, flip, flipQ, spin } from './body.mjs';
import { armTo, footing } from './flow-limbs.mjs';
import { curve } from './jumps-air.mjs';
import { gripFor } from './grip.mjs';
import { bellOn as layBell } from './still-lifts.mjs';

/** Как общий изгиб делится между позвонками снизу вверх: поясница больше гнётся вперёд и вбок, грудь — поворачивается. */
export const SPINE = { flexion: [0.22, 0.22, 0.2, 0.18, 0.18], side_bend: [0.18, 0.21, 0.21, 0.2, 0.2], rotation: [0.1, 0.15, 0.22, 0.26, 0.27] };
const NECK = { flexion: [0.34, 0.33, 0.33], side_bend: [0.34, 0.33, 0.33], rotation: [0.32, 0.34, 0.34] };
const spread = ([f, s, r], k) => ({ flexion: k.flexion.map((v) => v * f), side_bend: k.side_bend.map((v) => v * s), rotation: k.rotation.map((v) => v * r) });

export class Doll extends Body {
  /** Поворот таза: q, если задан, иначе как у Body — из pitch, yaw, roll. */
  turn() { return this.q ? this.q.clone() : super.turn(); }
  /** Корпус целиком: q — поворот таза, spine и neck — изгибы всего отдела, hips — середина между тазобедренными суставами. */
  trunk({ q, spine, neck, hips }) {
    if (q) this.q = q.clone();
    if (spine) this.spine = spread((this.bends = spine), SPINE);
    if (neck) this.neck = spread((this.nod = neck), NECK);
    if (hips) this.hipsAt(hips);
    return this;
  }
  /** Направление в осях грудной клетки или головы: куда смотрит грудь (0, 0, 1), где верх (0, 1, 0). */
  facing(joint, v = V(0, 0, 1), world = this.world()) { return v.clone().transformDirection(world[this.id(joint)]); }
}

/** Поворот таза: up — куда смотрит поясница, front — куда смотрит живот. */
export function posed(up, front) {
  const y = up.clone().normalize(), z = front.clone().addScaledVector(y, -front.dot(y)).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z));
}

/**
 * Найти позу корпуса: goals(b) → ошибки в мм и °, start — { q, spine }, от которых поза уходит как можно меньше.
 * keep — насколько жалко повернуть таз и согнуть спину на 1°. between — что переставить после каждой пробы (место таза, опора).
 */
export function fitTrunk(b, { q, spine = [0, 0, 0], goals, keep = [0.3, 0.6], between = () => {}, limits = [[-60, 90], [-45, 45], [-45, 45]] }) {
  const set = (x) => {
    const w = V(x[0], x[1], x[2]), a = w.length();
    b.trunk({ q: a > 1e-9 ? new THREE.Quaternion().setFromAxisAngle(w.divideScalar(a), rad(a)).multiply(q) : q, spine: x.slice(3) });
    between();
  };
  const r = minimize([0, 0, 0, ...spine], (x) => { set(x); return [...goals(b).flat(3), ...x.slice(0, 3).map((v) => v * keep[0]), ...x.slice(3).map((v, i) => (v - spine[i]) * keep[1])]; }, [null, null, null, ...limits], { iters: 40, h: 1e-2 });
  set(r.x);
  return { q: b.turn(), spine: r.x.slice(3), cost: Math.sqrt(r.cost) };
}

/** Повернуть голову так, чтобы лицо смотрело в точку p (weight — насколько, 0…1: остаток — как при neck = rest). */
export function look(b, p, { weight = 1, rest = [0, 0, 0], lim = [[-66, 48], [-32, 32], [-64, 64]] } = {}) {
  let r = null;
  for (const start of [b.nod ?? rest, [-40, 0, -40], [-40, 0, 40], [-50, 0, 0]]) {
    const q = minimize(start, (x) => {
      b.trunk({ neck: x });
      const w = b.world(), d = p.clone().sub(b.joint('head', w)).normalize();
      return [...along(b.facing('head', V(0, 0, 1), w), d), x[0] * 0.04, x[1] * 0.25, x[2] * 0.04];
    }, lim, { iters: 40, h: 1e-2 });
    if (!r || q.cost < r.cost - 1e-3) r = q;
  }
  const neck = r.x.map((v, i) => lerp(rest[i], v, weight));
  b.trunk({ neck });
  return neck;
}

/** Плавный ход списка чисел через узлы: rows — [[время, число или числа] …]; крутизна в узлах подбирается сама, на краях 0. */
export function ride(rows) {
  const n = [rows[0][1]].flat().length, c = Array.from({ length: n }, (_, i) => curve(rows.map(([t, v, slope]) => (slope === undefined ? [t, [v].flat()[i]] : [t, [v].flat()[i], [slope].flat()[i]]))));
  return n === 1 && !Array.isArray(rows[0][1]) ? (t) => c[0](t) : (t) => c.map((f) => f(t));
}
/** То же для точек и поворотов: [время, точка, остановка ли]. */
export const rideV = (rows) => { const f = ride(rows.map(([t, v, stop]) => [t, v.toArray(), ...(stop ? [[0, 0, 0]] : [])])); return (t) => V(...f(t)); };
export function rideQ(rows) {
  let was = null;
  const f = ride(rows.map(([t, q, stop]) => { const a = q.clone().normalize(); if (was && a.dot(was) < 0) a.set(-a.x, -a.y, -a.z, -a.w); was = a; return [t, a.toArray(), ...(stop ? [[0, 0, 0, 0]] : [])]; }));
  return (t) => new THREE.Quaternion(...f(t)).normalize();
}
/** Поворот от a к b короткой дорогой. */
export const mix = (a, b, k) => (a.dot(b) < 0 ? new THREE.Quaternion(-a.x, -a.y, -a.z, -a.w) : a.clone()).slerp(b, k);

/**
 * Вес на прямой руке точно над плечом: axis — куда смотрит рукоять (для правой руки), up — направление руки (по умолчанию отвесно),
 * bend — сгиб локтя, °. first — рука ещё не поднята: она сначала ставится рядом.
 */
export function hoist(b, s, { axis, up = Y, bend = 7, wrist = -8, first = false, pole, lim } = {}) {
  const side = (v) => (s === 'r' ? v : flip(v)), A = side(axis), n = side(up), P = pole && side(pole), [e1, e2] = [Math.abs(n.x) < 0.9 ? X : Y].map((v) => v.clone().addScaledVector(n, -v.dot(n)).normalize()).flatMap((v) => [v, v.clone().cross(n)]);
  const errors = (h) => { const d = h.hold.clone().sub(h.shoulder); return [d.dot(e1) * 1000, d.dot(e2) * 1000, Math.min(0, d.dot(n)) * 1000, (h.a.elbow - bend) * 4, along(h.dir, A), P ? elbowTo(h, P, 30) : 0]; };
  const opts = { wrist, iters: first ? 200 : 60, lim: { hand: [-45, 40], ...lim } };
  if (!first) return b.reach(s, errors, opts);
  let best = null;
  const from = b.joint('upper_arm_' + s).addScaledVector(n, 0.49);
  for (const twist of [-90, -40, 10, 60]) {
    b.aimAt(s, from, P ?? side(V(-1, 0, 0.2)), twist);
    const r = b.reach(s, errors, opts);
    if (!best || r.error < best.r.error) best = { r, arm: { ...b.arm[s], quat: b.arm[s].quat.clone() } };
  }
  b.arm[s] = best.arm;
  return best.r;
}

/** Рука упёрлась ладонью в пол: p — сустав кисти, q — её поворот (в мире), pole — куда смотрит локоть. */
export const prop = (b, s, { p, q, pole }) => armTo(b, s, { p, q, pole });

/**
 * Колено на полу: K — сустав колена, turn — куда смотрит голень (от колена к носку вперёд), ° влево; phi — наклон подошвы (80 — стоит на подушечке, 149 — лежит на тыле).
 * Возвращает стопу для legTo: голень ровно от колена до голеностопа.
 */
export function shinFrom(b, s, K, { turn, phi, floor = 0, lift = 0 }) {
  const f = footing(b.fig), side = s === 'r' ? -1 : 1, yaw = side * turn, dir = V(Math.sin(rad(turn)), 0, Math.cos(rad(turn)));
  const a = f.place(s, { x: 0, z: 0, yaw, phi, floor, clear: lift }), flat = Math.sqrt(Math.max(0, SHIN ** 2 - (a.p.y - K.y) ** 2)), p = K.clone().addScaledVector(dir, -flat);
  return { p: V(p.x, a.p.y, p.z), q: a.q, toes: a.toes, x: side * (p.x - a.p.x), z: p.z - a.p.z, yaw };
}
/** Длина бедра и голени этой фигуры, м. */
export const THIGH = 0.4225, SHIN = 0.3995;

/** Хват гири: рукоять 33 мм лежит в ладони наискось, запястье прямое. */
export const bellGrip = (fig, log, slant = 24) => ({ ...gripFor(fig, 0.0165, slant, log), slant });
/** Гиря в правой руке (для правой кисти, как она стоит сейчас): шар лежит на тыльной стороне предплечья. Поворот вокруг рукояти для снаряда kettlebell, радианы. */
export function restSpin(b, kg, log) {
  const { track } = layBell(b, 'r', kg, {}, log), d = V(0, -1, 0).applyQuaternion(new THREE.Quaternion(...track.slice(3))), l = d.applyQuaternion(new THREE.Quaternion(...b.grip('r', b.world()).slice(3)).invert());
  return round(Math.atan2(-l.z, -l.y));
}
export { SIDES, V, X, Y, along, at, cm, curve, deg, elbowTo, flip, flipQ, footing, lerp, rad, round, s5, spin };
