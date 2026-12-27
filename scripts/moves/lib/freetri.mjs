// Французские жимы со штангой: рука с прямым или EZ-грифом, у которой работает только локоть, и место, где гриф останавливается — лоб, подбородок, пол.
import { V, rad, round } from './kit.mjs';
import { cm, toLine } from './body.mjs';
import { elbowOnly, ezAxis, ezBar, square } from './base.mjs';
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
