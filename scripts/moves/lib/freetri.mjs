// Французские жимы со штангой: рука с прямым или EZ-грифом, у которой работает только локоть, и место, где гриф останавливается — лоб, подбородок, пол.
import { V, rad, round, tempo } from './kit.mjs';
import { X, along, cm, facing, spin, toLine } from './body.mjs';
import { palmOnShin } from './asana-pose.mjs';
import { elbowOnly, ezAxis, ezBar, square } from './base.mjs';
import { dumbbells, elbows } from './elbow.mjs';
import { openHand, planted } from './hands.mjs';
import { minimize } from './solve.mjs';

export const R = 0.014, BACK = V(0, 0, -1); // радиус грифа; к голове, если человек лежит, и назад, если стоит
/** Внутренние изгибы EZ-грифа: от середины грифа, отклонение волны и её наклон в этом месте. */
export const EZ = { x: 0.108, y: -0.026, slope: -0.4483 };
/** Плечо от плечевого сустава к локтю: 0° — отвесно вверх, плюс — отклонено назад (лёжа — к голове); out — чуть наружу. */
export const upper = (back, out = 0.02) => V(-out, Math.cos(rad(back)), -Math.sin(rad(back))).normalize();

/** EZ-гриф хватом сверху за внутренние изгибы: spec(сгиб) — рука, mid(рука, сгиб) — середина грифа, track — гриф для приложения. */
export function skull(u, { wrist = -8, m = square(u, BACK) } = {}) {
  const out = (bend) => m.clone().multiplyScalar(Math.cos(rad(bend))).addScaledVector(u, -Math.sin(rad(bend))).setX(0).normalize();
  const spec = (bend) => { const o = out(bend - 4), a = ezAxis(o, EZ.slope).multiplyScalar(-1); return { u, m, bend, twist: -65, axis: a.setX(-Math.abs(a.x)), half: EZ.x, wrist, o }; };
  const bar = ({ hold }, bend) => ezBar(hold, spec(bend).o, EZ.y).map((v) => round(v));
  return { spec, mid: (h, bend) => { const [y, z] = bar(h, bend); return V(0, y, z); }, track: (bendOf) => (h, k) => ({ bar: bar(h, bendOf(k)) }) };
}
/** То же с прямым грифом: half — от середины грифа до середины ладони. */
export function straight(u, { half, wrist = -8, m = square(u, BACK) } = {}) {
  const spec = (bend) => ({ u, m, bend, twist: -88, axis: V(-1, 0, 0), half, wrist });
  return { spec, mid: ({ hold }) => V(0, hold.y, hold.z), track: () => ({ hold }) => ({ bar: [round(hold.y), round(hold.z)] }) };
}

/** Сколько от грифа до головы и шеи: mid — середина грифа, half — какая часть грифа считается. */
export const headGap = (b, mid, { half = 0.05, world } = {}) => toLine(b.surface(b.patch('skull', /^(head|neck)/), world), V(-half, mid.y, mid.z), V(half, mid.y, mid.z)).gap - R;
/** Для elbows: сколько от грифа до головы на каждом кадре — самое маленькое. */
export const nearHead = (b, frames, tracks, log, half = 0.05) => {
  let best = Infinity, when = 0;
  frames.forEach((f, i) => { const [y, z] = tracks.bar[i], g = headGap(b, V(0, y, z), { half, world: f.world }); if (g < best) { best = g; when = f.t; } });
  log(`ближе всего гриф к голове: ${cm(best)} см, ${when.toFixed(1)} с`);
};

/** Рука на грифе, пока поза не успокоится. */
export function settle(b, spec, n = 4) {
  let r;
  for (let i = 0; i < n; i++) r = elbowOnly(b, 'r', { ...spec, iters: 60 });
  b.mirror('r', ['arm']);
  return r;
}
/** Подвести руку к грифу: сначала как удобно, потом кисть сдвигается на своё место на нём. */
export function take(b, spec) {
  b.aim('r', spec);
  elbowOnly(b, 'r', { ...spec, half: null });
  const free = -b.hand('r').hold.x;
  for (let k = 1; k <= 8; k++) elbowOnly(b, 'r', { ...spec, half: free + ((spec.half - free) * k) / 8 });
  b.mirror('r', ['arm']);
}

/** На сколько согнуть локти, чтобы гриф остановился в gap от головы: плечо стоит, от from° дальше. */
export function toHead(b, grip, { from = 90, to = 138, gap = 0.008, half = 0.05 }, log) {
  take(b, grip.spec(from));
  let bend = from;
  for (; bend < to; bend += 1) { settle(b, grip.spec(bend), 2); if (headGap(b, grip.mid(b.hand('r'), bend), { half }) < gap) break; }
  log(`у головы: сгиб ${bend.toFixed(0)}°, до кожи ${cm(headGap(b, grip.mid(b.hand('r'), bend), { half }))} см`);
  return bend;
}

/**
 * Наклон плеча и сгиб локтя, при которых середина грифа приходит в точку goal (x не важен). make(наклон) — хват с таким плечом.
 * start — откуда начинать: [наклон, сгиб].
 */
export function through(b, make, goal, [lean0, bend0], log) {
  take(b, make(lean0).spec(bend0));
  const { x } = minimize([lean0, bend0], ([lean, bend]) => {
    const g = make(lean);
    settle(b, g.spec(bend), 2);
    const p = g.mid(b.hand('r'), bend);
    return [(p.y - goal.y) * 1000, (p.z - goal.z) * 1000];
  }, [[-60, 60], [60, 146]], { h: 0.05, iters: 12 });
  const g = make(x[0]);
  settle(b, g.spec(x[1]), 4);
  const p = g.mid(b.hand('r'), x[1]);
  log(`гриф в нужной точке: плечо отклонено на ${x[0].toFixed(1)}°, сгиб ${x[1].toFixed(1)}°, мимо на ${(Math.hypot(p.y - goal.y, p.z - goal.z) * 1000).toFixed(1)} мм`);
  return { lean: x[0], bend: x[1], grip: g };
}

/** Верхняя точка подбородка у лежащего. */
export function chinTop(b) {
  const P = b.surface(b.patch('chin', /^(head|neck)/, (p, n) => p[1] > 1.455 && p[1] < 1.515 && Math.abs(p[0]) < 0.03 && n[2] > 0.2)), top = V(0, -Infinity, 0);
  for (let i = 0; i < P.length; i += 3) if (P[i + 1] > top.y) top.set(P[i], P[i + 1], P[i + 2]);
  return top;
}

// ---------- над головой ----------
/** Лопатки у поднятых рук: вперёд и вверх к ушам. */
export const girdle = (b, protraction = 8, elevation = 6, sides = ['r', 'l']) => { for (const s of sides) Object.assign(b.arm[s], { protraction, elevation }); return b; };

/**
 * Одна гантель в двух руках: верхняя её голова лежит на ладонях. C — ладони (cup из hands.mjs), u — плечо, bend и tip — сгиб локтя и наклон гантели [внизу, наверху], °.
 * Возвращает pose(k) для cycle.
 */
export function cupped(b, C, { u, bend, tip }) {
  const side = V(0.25, 0, -1), mix = ([a, c], k) => a + (c - a) * k;
  b.aim('r', { u, m: square(u, side), bend: bend[1], twist: -80 });
  return (k) => {
    const a = rad(mix(tip, k)), w = V(0, Math.cos(a), Math.sin(a)), { q, from } = C.place(w, BACK), e = mix(bend, k);
    const r = b.reach('r', (h) => [along(h.elbow.clone().sub(h.shoulder).normalize(), u, 40), h.a.elbow - e, (h.wrist.x - from.x) * 1000, facing(h.m, q, 10)], { stiff: 0.1, lim: { hand: [-105, 60] } }), tilt = b.plant('r', q);
    b.mirror('r', ['arm']);
    const c = b.hand('r').wrist.sub(from);
    return { tracks: { bell: C.track(c, w) }, r, tilt, c, w };
  };
}

/** Гири: размеры — как KETTLEBELLS в src/body/gear/squats2.ts. */
export const KETTLES = { 8: { ball: 0.078, drop: 0.144, r: 0.015, half: 0.056 }, 12: { ball: 0.088, drop: 0.156, r: 0.016, half: 0.06 } };
/**
 * Гиря за головой: ладони сжимают дужку с боков (за «рожки»), шар висит за ними. u — плечо, bend — сгиб локтя [внизу, наверху], °, tilt — насколько дужка наклонена вперёд от отвеса [внизу, наверху], °,
 * low — середина ладони ниже рукояти, м. Возвращает pose(k) для cycle: { at, tracks, ball — середина шара }.
 */
export function horned(b, kg, { u, bend, tilt, low = 0.045 }) {
  const K = KETTLES[kg], foot = K.half * 0.86, tall = K.drop - Math.sqrt(K.ball ** 2 - foot ** 2), mix = ([a, c], k) => a + (c - a) * k;
  const horn = (d) => V(-K.half + (K.half - foot) * (d / tall), -d, 0);
  b.aim('r', { u, m: square(u, V(0.2, 0, -1)), bend: bend[0], twist: 0 });
  return (k) => {
    const Q = spin(X, mix(tilt, k)), side = horn(low).applyQuaternion(Q), dir = horn(0).sub(horn(1)).normalize().applyQuaternion(Q), e = mix(bend, k);
    const r = b.reach('r', (h) => [along(h.elbow.clone().sub(h.shoulder).normalize(), u, 40), (h.a.elbow - e) * 1.5, (h.hold.x - side.x) * 1000, along(h.dir, dir), along(h.palm, X, 14)], { stiff: 1.5 });
    b.mirror('r', ['arm']);
    const h = b.hand('r'), top = h.hold.clone().sub(side).setX(0);
    return { r, at: { r: h.hold.clone() }, ball: V(0, -K.drop, 0).applyQuaternion(Q).add(top), tracks: { bell: [...top.toArray().map((v) => round(v)), ...Q.toArray().map((v) => round(v, 1e5))] } };
  };
}
/** Сколько от шара радиуса ball до головы, шеи и спины. */
export const ballGap = (b, c, ball) => {
  const P = b.surface(b.patch('behind', /^(head|neck|spine|scapula|clavicle)/));
  let m = Infinity;
  for (let i = 0; i < P.length; i += 3) m = Math.min(m, Math.hypot(P[i] - c.x, P[i + 1] - c.y, P[i + 2] - c.z));
  return m - ball;
};

// ---------- кикбэки ----------
/** Кикбэк начинается с прямых рук: по ним он узнаётся на картинке. Пауза наверху — почти секунда. */
export const KICK = tempo([{ id: 'top', dur: 0.8 }, { id: 'down', dur: 1.9 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.3 }]);
/** Плечо стоит вдоль корпуса, предплечье поднимается от отвеса (bend[0]) до одной линии с плечом. out — плечо наружу, rise — насколько локоть выше плечевого сустава (на 1 м длины). */
export function kickback(fig, b, log, { out = 0.2, rise = 0.09, swing = -0.12, bend = [94, 12], only = false, kg = 8, levels, gear }) {
  const u = V(-out, rise, -1).normalize(), m = square(u, V(swing, -1, 0));
  return elbows(fig, log, {
    b, only, grips: 'r', rhythm: KICK, levels, arm: (k) => ({ u, m, bend: bend[0] + (bend[1] - bend[0]) * k, twist: 4, wrist: 0 }),
    gear: (body, frames) => [...dumbbells(kg, only ? { only: 'r' } : {})(body, frames), ...gear],
  });
}

/** Сколько от груди и живота до бёдер у сидящего в наклоне, см. */
export const chestToThighs = (b) => {
  const P = b.surface(b.patch('belly', /^(spine|pelvis)/, (p, n) => p[1] > 1.0 && n[2] > 0.3)), T = b.surface(b.patch('laps', /^(thigh|shin)/, (p, n) => p[1] > 0.45 && n[2] > 0.2));
  let m = Infinity;
  for (let i = 0; i < P.length; i += 9) for (let k = 0; k < T.length; k += 9) m = Math.min(m, Math.hypot(P[i] - T[k], P[i + 1] - T[k + 1], P[i + 2] - T[k + 2]));
  return m * 100;
};
/** Свободная левая ладонь лежит на голени своей ноги, пальцы к стопе; up — запястье над голеностопом, м. */
export function handOnShin(b, { up = 0.2, round: side = 30, turn = 6, pole = V(1, 0.1, -0.5), curl = [6, 8, 6] } = {}, log) {
  const H = openHand(b.fig, { spread: 2, curl }, null), on = palmOnShin(b, 'l', H, { up, round: side, turn }, log);
  b.aimAt('l', on.p, pole, -80);
  b.fingers.l = on.wrap();
  let r;
  for (let i = 0; i < 4; i++) r = planted(b, 'l', { p: on.p, q: on.q, pole, wrist: -30, lim: { deviation: [-25, 25] } }, { iters: 120 });
  const h = b.hand('l');
  log(`ладонь на голени: мимо ${(h.wrist.distanceTo(on.p) * 1000).toFixed(1)} мм, ошибка ${r.error.toFixed(1)}, кисть довёрнута на ${r.tilt.toFixed(0)}°, локоть ${h.elbow.toArray().map(cm).join(' ')}, ${b.text('l')}`);
  return b;
}
