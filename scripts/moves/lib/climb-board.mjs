// Человек на фингерборде: кисти неподвижно стоят на зацепках, тело висит под ними, подтягивается или стоит на полу.
import * as THREE from 'three';
import { V, lerp, rad, round, s5 } from './kit.mjs';
import { Body, SIDES, Y, at, cm, elbowTo, facing, flip, flipQ, spin, xyz } from './body.mjs';
import { footTurn } from './asana-pose.mjs';
import { onHold } from './climb-fingers.mjs';
import { sum } from './hanglegs.mjs';
import { track } from './muscleup.mjs';

/** Плавная доля отрезка [a, b] при ходе k. */
export const part = (k, a, b) => s5(Math.min(1, Math.max(0, (k - a) / (b - a))));
/** Доска: радиус слоперов и полки под ними — [верх от верха доски, глубина, скругление кромки], м. Те же числа уходят снаряду. */
export const BOARD = { round: 0.065, rows: [[-0.135, 0.04, 0.007], [-0.193, 0.02, 0.005]] };
/** Ниже этого доска кончается, м от её верха. */
export const BOTTOM = BOARD.rows.at(-1)[0] - 0.026;
export const board = (top) => ({ kind: 'fingerboard', top: round(top), ...BOARD });

const row = (i) => ({ depth: BOARD.rows[i][1], r: BOARD.rows[i][2] });
/** Как кисть держит зацепку: dy — её верх от верха доски, load — под какой точкой висит тело (от лица доски вглубь), м. */
export const GRIPS = {
  sloper: (fig, log) => ({ ...onHold(fig, { r: BOARD.round }, { pip: [30, 35, 35, 30], tip: 48, round: true, lean: 13, away: -1 }, log), dy: 0, load: 0.008 }),
  deep: (fig, log) => ({ ...onHold(fig, row(0), { pip: [80, 88, 88, 80], tip: 38, flat: 2 }, log), dy: BOARD.rows[0][0], load: 0.02 }),
  edge: (fig, log) => ({ ...onHold(fig, row(1), { pip: [80, 92, 90, 72], tip: 19, flat: 4 }, log), dy: BOARD.rows[1][0], load: 0.01 }),
};

/** Взяться рукой s за зацепку: точка кромки p (для правой, левая — отражение), кисть стоит как в подгонке; extra и more — ещё неизвестные и требования. */
export function grab(b, H, s, { p, pole, twist = 12 }, { extra, more, iters = 30 } = {}) {
  const [P, q, e] = s === 'r' ? [p, H.q, pole] : [flip(p), flipQ(H.q), flip(pole)], t = P.clone();
  return b.reach(s, (h, x) => [at(h.hold, t.setY(P.y + (extra ? x[0] : 0))), facing(h.m, q, 25), elbowTo(h, e, 120), more?.(h, x) ?? 0], { extra, iters, stiff: 0.15, lim: { hand: [-48, 48] } });
}
/** Поставить руку перед началом подбора: почти прямая, вверх. */
export function start(b, H, s, p, pole) {
  const w = p.clone().sub(V(...H.offset).applyQuaternion(H.q)), [W, e] = s === 'r' ? [w, pole] : [flip(w), flip(pole)];
  b.aimAt(s, W, e, 0);
}
/**
 * Повиснуть на двух руках: высоту тела задаёт сгиб локтя straight, °; центр тяжести — под зацепкой. after(b) — ноги, если они стоят на своих местах.
 */
export function hang(b, H, { p, pole, straight = 7, over = H.load, after }, { times = 3, iters = 30 } = {}) {
  let r;
  const arm = () => {
    r = grab(b, H, 'r', { p, pole }, { extra: [[0, -0.4, 0.4]], more: (h) => (h.a.elbow - straight) * 3, iters });
    b.mirror('r', ['arm']);
    b.shift.y -= r.extra[0];
  };
  for (let i = 0; i < times; i++) { arm(); after?.(b); b.shift.z += over - b.com().z; after?.(b); }
  arm();
  after?.(b);
  return r;
}

/** Корпус, шея и лопатки: chest — наклон груди от отвеса, ° (таз получается сам). */
export function trunk(b, { chest = 0, spine = [0, 0, 0, 0, 0], neck = [0, 0, 0], pro = 0, up = 0 }) {
  b.pitch = chest - sum(spine); b.spine = { flexion: spine }; b.neck = { flexion: neck };
  for (const s of SIDES) Object.assign(b.arm[s], { protraction: pro, elevation: up });
}

/**
 * Ноги от пола к вису: k = 0 — стопы стоят, потом поднимаются пятки, последними пол покидают носки, k = 1 — колени согнуты, стопы позади.
 * x, z — где стоят голеностопы, yaw — носки наружу; swing — бедро вперёд, knee — сгиб колена в висе, °. Возвращает функцию (b, k).
 */
export function lifting(b, { x = 0.1, z = -0.04, yaw = 8, heel = 46, swing = 10, knee = 72, point = 24 }) {
  const long = (n) => b.rig.joints[b.id(n)].offset.length(), T = long('shin_r'), S = long('foot_r'), dir = V(-Math.sin(rad(yaw)), 0, Math.cos(rad(yaw)));
  const ground = (h) => { b.step('r', { x, z, yaw, heel: h }); return b.joint('foot_r'); };
  return (body, k) => {
    const h = heel * part(k, 0, 0.6), p = ground(h), end = body.joint('thigh_r'), a = rad(swing), c = rad(swing - knee), f = part(k, 0.2, 1);
    // в висе голеностоп — там, куда его приводят бедро и голень
    end.add(V(-0.012, 0, 0)).addScaledVector(V(0, -Math.cos(a), Math.sin(a)), T).addScaledVector(V(0, -Math.cos(c), Math.sin(c)), S);
    const last = ground(heel), g = h + f * (knee - swing + point - heel), d = dir.clone().lerp(V(-0.03, 0, 1), f).normalize();
    p.addScaledVector(end.sub(last), f);
    const toe = d.clone().multiplyScalar(Math.cos(rad(g))).addScaledVector(Y, -Math.sin(rad(g))), up = d.clone().multiplyScalar(Math.sin(rad(g))).addScaledVector(Y, Math.cos(rad(g)));
    const r = body.legTo('r', { p, q: footTurn(body, 'r', up, toe), pole: V(-0.12 * (1 - f) - 0.03, 0.25 * f, 1) });
    body.leg.r.toes = { extension: h * (1 - f) - 8 * f };
    body.mirror('r', ['leg']);
    return r;
  };
}
/** Углы пальцев между двумя кистями: k = 0 — первая, 1 — вторая. */
export const mixed = (a, b, k) => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map((n) => [n, Object.fromEntries([...new Set([...Object.keys(a[n] ?? {}), ...Object.keys(b[n] ?? {})])].map((d) => [d, lerp(a[n]?.[d] ?? 0, b[n]?.[d] ?? 0, k)]))]));

/** Чем задана рука s сейчас: запястье, куда отведён локоть от прямой плечо — запястье, повороты предплечья и кисти. */
export function state(b, s) {
  const h = b.hand(s), d = h.wrist.clone().sub(h.shoulder).normalize(), e = h.elbow.clone().sub(h.shoulder), a = b.arm[s];
  return { p: h.wrist, pole: e.addScaledVector(d, -e.dot(d)).normalize(), supination: a.supination, hand: a.hand, deviation: a.deviation };
}
/** Поставить руку по такому описанию: запястье приходит в точку точно. */
export function put(b, s, { p, pole, supination, hand, deviation }) {
  const t = p.clone();
  for (let i = 0; i < 4; i++) {
    b.aimAt(s, t, pole);
    Object.assign(b.arm[s], { supination, hand, deviation, fixed: undefined });
    t.add(p).sub(b.joint('hand_' + s));
  }
}
/** Рука между двумя описаниями: путь запястья — через точки via (доля пути, точка, локоть), остальное меняется плавно. */
export function passing(a, z, via) {
  const list = [{ k: 0, p: a.p, pole: a.pole }, ...via, { k: 1, p: z.p, pole: z.pole }], way = track(list);
  return (k) => { const v = way(k), e = part(k, 0.05, 0.9); return { p: v.p, pole: v.pole.normalize(), supination: lerp(a.supination, z.supination, e), hand: lerp(a.hand, z.hand, e), deviation: lerp(a.deviation, z.deviation, e) }; };
}
export const say = (b, s = 'r') => { const h = b.hand(s); return `плечо ${xyz(h.shoulder)}, локоть ${xyz(h.elbow)}, запястье ${xyz(h.wrist)}, таз ${xyz(b.hips())}, стопа ${xyz(b.joint('foot_' + s))}, тяжесть z ${cm(b.com().z)}, ${b.text(s)}`; };
export { Body, SIDES, THREE, V, Y, cm, flip, flipQ, lerp, rad, round, s5, spin, xyz };
