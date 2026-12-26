// Жимы над головой, часть вторая: руки по очереди, гриф за головой, жим с подседом.
import * as THREE from 'three';
import { V, lerp, rad, round, s5 } from './kit.mjs';
import { SIDES, X, at, cm, elbowTo, facing, spin, toLine } from './body.mjs';
import { openHand } from './hands.mjs';
import { fingersOf, handSkin, nearest, pads, wristOf } from './neck-hands.mjs';
import { cycle } from './cycle.mjs';
import { overhead } from './delts-press.mjs';
import { sink } from './squat-body.mjs';
import { minimize, root } from './solve.mjs';

/** Точка на кривой с двумя опорными точками. */
export const bezier = (a, b, c, d, t) => a.clone().multiplyScalar((1 - t) ** 3).addScaledVector(b, 3 * t * (1 - t) ** 2).addScaledVector(c, 3 * t * t * (1 - t)).addScaledVector(d, t ** 3);

/** Насколько гриф не достаёт до лица, шеи и груди: самое тесное место за повтор. */
export const clear = (b, log, r = 0.014) => ({ frames, extra }) => {
  for (const [name, part] of [['головы', b.patch('skull', /^(head|neck)/)], ['корпуса', b.patch('chest', /^(spine|scapula|clavicle|upper_arm)/)]]) {
    const gaps = frames.map((f, i) => { const [y, z] = extra.bar[i]; return toLine(b.surface(part, f.world), V(-0.2, y, z), V(0.2, y, z)).gap - r; }), low = Math.min(...gaps);
    log(`гриф до ${name}: ${cm(low)} см (${frames[gaps.indexOf(low)].t.toFixed(2)} с)`);
  }
};

/**
 * Жим по очереди: правая рука считается как в обычном жиме, левая повторяет её через полцикла. Тело при этом стоит неподвижно.
 * rhythm — из taking(): пока работает другая сторона, рука ждёт у плеча.
 */
export function turns(b, log, { rhythm, gear, levels, ...how }) {
  const arms = [], n = Math.round(rhythm.total * 15);
  overhead(b, () => {}, { ...how, rhythm, levels, gear: () => [], track: () => { arms.push(b.arm.r); return {}; } });
  const own = arms.slice(-n);
  return cycle(b, log, {
    rhythm, levels, grips: 'rl', warm: false,
    pose: (_, t) => { const i = Math.round(t * 15); b.arm.r = own[(i + n / 2) % n]; b.mirror('r', ['arm']); b.arm.r = own[i % n]; },
    gear,
  });
}

/** Колени и руки в жимовом швунге по времени: подсед → толчок ногами → гриф идёт дальше на руках → назад на плечи. */
export function drive({ stand, dip, soft }) {
  const T = { legs: 0.46, arms: [0.2, 1.3], top: 1.8, back: 3.3, land: [3.0, 3.85], sit: 3.9, end: 4.6 }, ease = (a, z, t) => s5(Math.min(1, Math.max(0, (t - a) / (z - a))));
  return {
    total: T.end, phases: [{ id: 'up', from: 0, to: T.arms[1] }, { id: 'top', from: T.arms[1], to: T.top }, { id: 'down', from: T.top, to: T.back }, { id: 'touch', from: T.back, to: T.end }],
    knee: (t) => { const x = t % T.end, mid = (T.land[0] + T.land[1]) / 2; return stand + (dip - stand) * (1 - ease(0, T.legs, x) + ease(T.sit, T.end, x)) + (soft - stand) * (x < mid ? ease(T.land[0], mid, x) : 1 - ease(mid, T.land[1], x)); },
    u: (t) => { const x = t % T.end; return x < T.top ? ease(...T.arms, x) : 1 - ease(T.top, T.back, x); },
  };
}

/** Стоит с почти отвесным корпусом, колени согнуты на knee °, центр тяжести вместе с грузом load — над серединой стоп. */
export function dipped(b, { feet, knee, lean, load }) {
  const mid = b.arch(feet), set = (z) => sink(b, { feet, knee, z, lean });
  const z = root((v) => { set(v); return b.com(load).z - mid; }, dipped.z ?? mid - 0.05, (dipped.z ?? mid - 0.05) + 0.004, 1e-6);
  dipped.z = z;
  return set(z);
}

/** Гриф в шарнире на полу: конец ходит по дуге вокруг него. Место кисти на высоте y и на расстоянии x от середины. */
export const hinged = ({ x, y, z, hold }) => (px, py) => V(px, py, z - Math.sqrt(hold ** 2 - (py - y) ** 2 - (px - x) ** 2));

/**
 * Подъём блина, который держат за края прямо перед собой. hold — кисть на блине (holdPlate) в его осях: a = +z, верх = +y, середина в нуле.
 * arm(u) → { raise, tilt }: насколько руки подняты от отвеса и насколько лицо блина смотрит вверх (минус — вниз), °. body(u, C) — поза тела.
 */
export function plateRaise(b, log, { hold, arm, body, bend = 12, protraction = [6, 8], elevation = [-2, 0], pole, wrist = 12, rhythm, levels, gear, near }) {
  let L = 0.56, worst = 0, tilt = 0;
  for (const s of SIDES) b.fingers[s] = hold.fingers;
  const where = (d, l) => b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5).addScaledVector(d, l);
  const pose = (u, iters) => {
    const w = arm(u), d = V(0, -Math.cos(rad(w.raise)), Math.sin(rad(w.raise))), R = spin(X, -w.tilt), q = R.clone().multiply(hold.q), p0 = hold.p.clone().applyQuaternion(R), po = pole(u);
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(protraction[0], protraction[1], u), elevation: lerp(elevation[0], elevation[1], u) });
    body(u, where(d, L));
    let C, r;
    for (let i = 0; i < 2; i++) { // плечи чуть двигаются вслед за руками, поэтому в два прохода
      const from = where(d, 0);
      r = b.reach('r', (h, [l]) => [at(h.wrist, C = from.clone().addScaledVector(d, l).add(p0)), facing(h.m, q, 12), elbowTo(h, po, 120), (h.a.elbow - bend) * 3], { extra: [[L, 0.3, 0.8]], iters, wrist, stiff: 0.2, lim: { hand: [-45, 45], deviation: [-32, 34] } });
      L = r.extra[0];
      C = from.addScaledVector(d, L);
      b.mirror('r', ['arm']);
    }
    // кисть ставится точно по блину, остаток поворота берёт запястье
    const t = b.plant('r', q);
    b.mirror('r', ['arm']);
    C = b.hand('r').wrist.sub(p0).setX(0);
    worst = Math.max(worst, r.error); tilt = Math.max(tilt, t);
    return { tracks: { disc: [...C.toArray().map((v) => round(v)), ...R.toArray().map((v) => round(v, 1e5))] }, C, R };
  };
  const w0 = arm(0), d0 = V(0, -Math.cos(rad(w0.raise)), Math.sin(rad(w0.raise)));
  body(0, V(0, 0.9, 0.3));
  for (const s of SIDES) b.aim(s, { u: d0, m: V(0, Math.sin(rad(w0.raise)), Math.cos(rad(w0.raise))), bend, twist: 0 });
  for (let i = 0; i < 6; i++) pose(0, 120);
  const r0 = rhythm.u(0, 'r');
  for (let i = 1; i <= 16; i++) pose(r0 * i / 16, 60);
  worst = tilt = 0;
  const res = cycle(b, log, { rhythm, levels, gear, pose: (u) => ({ tracks: pose(u, 40).tracks }) });
  log(`самая большая ошибка подбора ${worst.toFixed(1)}, кисть довёрнута до ${tilt.toFixed(0)}°`);
  for (const u of [0, 0.5, 1]) { for (let i = 0; i < 5; i++) pose(u, 80); const { C, R } = pose(u, 80), h = b.hand('r'); log(`u ${u}: блин ${C.toArray().map(cm).join(' ')}, плечо ${h.shoulder.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')} (${b.arm.r.elbow.toFixed(0)}°), запястье ${h.wrist.toArray().map(cm).join(' ')}, сгиб/отклонение/скрутка ${wristOf(b, 'r').map((v) => v.toFixed(0)).join('/')}, супинация ${b.arm.r.supination.toFixed(0)}`); near?.(u, C, R); }
  return res;
}

/**
 * Правая кисть держит блин за край, как руль: обод лежит у основания пальцев, пальцы согнуты и прижаты к дальней стороне, большой — к ближней.
 * disc — из onHead (neck-plate.mjs) с осью +z и серединой в нуле; tilt — насколько ладонь повёрнута от плоскости блина (90 — кисть смотрит точно вперёд), °;
 * out — на сколько сустав у основания пальцев выступает за дальнюю сторону (минус — не доходит до неё), м.
 */
export function wheelGrip(fig, disc, { tilt = 70, out = -0.006, bend = [45, 40], thumb = [10, 20, 10, 10, 15], roll = 8, same = 0.06, level = 0.6 } = {}, log) {
  const f = X, a = V(0, 0, 1), c = Math.cos(rad(tilt)), s = Math.sin(rad(tilt)), flat = openHand(fig, { spread: 3 });
  const q0 = flat.turn(a.clone().multiplyScalar(c).addScaledVector(f, -s), f.clone().multiplyScalar(c).addScaledVector(a, s));
  const knuckle = fig.rig.joints[fig.rig.index.get('middle_01_r')].offset, p0 = V(-disc.R - 0.014, 0, disc.w / 2 + out).sub(knuckle.clone().applyQuaternion(q0));
  const F = ['index', 'middle', 'ring', 'little'], spread = [6, 1, -4, -9], own = [...F.flatMap(() => bend), ...thumb], names = Object.keys(pads(fig)).filter((k) => k !== 'all'), whole = (x, y, z) => Math.max(disc.outer(x, y, z), disc.inner(x, y, z));
  const look = (x) => {
    const w = V(x[3], x[4], x[5]), l = w.length(), q = (l > 1e-9 ? new THREE.Quaternion().setFromAxisAngle(w.divideScalar(l), rad(l)) : new THREE.Quaternion()).multiply(q0), p = p0.clone().add(V(x[0], x[1], x[2]).multiplyScalar(0.001)), k = x.slice(6);
    const fingers = fingersOf([...F.flatMap((_, i) => [k[i * 2], k[i * 2 + 1], spread[i]]), ...k.slice(8)]), skin = handSkin(fig, fingers, names);
    return { p, q, fingers, gap: Object.fromEntries(names.map((n) => [n, nearest(skin[n], p, q, /^thumb[23]/.test(n) ? disc.inner : /[23]$/.test(n) ? disc.outer : whole)])) };
  };
  const lim = [[-6, 8], [-15, 15], [-16, 16], [-20, 20], [-20, 20], [-roll, roll], ...F.flatMap(() => [[10, 80], [5, 70]]), [-25, 50], [-5, 65], [-30, 45], [-5, 55], [-5, 60]];
  const r = minimize([0, 0, 0, 0, 0, 0, ...own], (x) => {
    const { gap: g } = look(x), e = [Math.min(g.indexBase, g.littleBase, g.middle1, g.ring1, g.palm) + 1.5, (g.indexBase - g.littleBase) * level, Math.min(0, g.heel - 0.5), Math.min(0, g.thumb1 + 1.5)];
    for (const n of F) e.push(Math.min(0, g[n + 1] + 1.5), (g[n + 2] - 0.5) * 0.35, g[n + 3] + 1);
    e.push(g.thumb3 + 1, Math.min(0, g.thumb2 + 0.5), Math.max(0, g.thumb2 - 4) * 0.3, x[1] * 0.1, (x[2]) * 0.15, x[3] * 0.1, x[4] * 0.1, x[5] * 0.1);
    own.forEach((v, i) => e.push((x[6 + i] - v) * 0.04));
    for (const j of [0, 1]) for (let n = 0; n < 3; n++) e.push((x[6 + n * 2 + j] - x[8 + n * 2 + j]) * same);
    return e;
  }, lim, { h: 0.05, iters: 120 });
  const o = look(r.x);
  log?.(`хват за край блина: ошибка ${Math.sqrt(r.cost).toFixed(1)}, мм: ${Object.entries(o.gap).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ')}; сдвиг и пальцы ${r.x.map((v) => v.toFixed(0)).join(' ')}`);
  return o;
}
