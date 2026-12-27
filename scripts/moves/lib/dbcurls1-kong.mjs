// Сгибания рук по очереди на двух тросах от нижних роликов: кулак идёт к середине груди, предплечье повёрнуто между «молотком» и хватом сверху.
import { V, deg, lerp, rad, round } from './kit.mjs';
import { Body, cm, taking } from './body.mjs';
import { elbowOnly, square, stand } from './base.mjs';
import { arc } from './cablefly.mjs';
import { HAMMER, curling, held } from './dbcurls1.mjs';

const HANDLE = 0.0165, UPPER = 0.2708, FORE = 0.3276; // рукоять кроссовера; плечо; предплечье с кистью до рукояти
/** Скоба рукояти (как в src/body/gear/cablefly.ts): её угол — на END от точки хвата к большому пальцу, отсюда она идёт к ролику на LEG и потом сходится к карабину. */
const END = 0.061, LEG = 0.085, WIRE = 0.0062;

/** Плечо, сторона сгиба и сгиб локтя, при которых рукоять оказывается в точке p, а локоть смотрит в сторону pole. */
function reaching(S, p, pole) {
  const w = p.clone().sub(S), d = w.length(), dir = w.normalize(), out = square(dir, pole), c = (UPPER ** 2 + d * d - FORE ** 2) / (2 * UPPER * d);
  const u = dir.clone().multiplyScalar(c).addScaledVector(out, Math.sqrt(1 - c * c)), f = p.clone().sub(S).addScaledVector(u, -UPPER).normalize();
  return { u, m: square(u, f), bend: deg(u.angleTo(f)) };
}
/** Сколько от точек до кожи груди, м (минус — внутри). */
function toChest(b, points, world = b.world()) {
  const skin = b.fig.surface(world, b.patch('breast', /^(spine|clavicle|scapula)/, (p, n) => n[2] > 0 && p[1] > 1.05)), d = V(0, 0, 0);
  return Math.min(...points.map((p) => {
    let best = Infinity, at = 0;
    for (let k = 0; k < skin.P.length; k += 3) { const q = d.fromArray(skin.P, k).distanceToSquared(p); if (q < best) { best = q; at = k; } }
    return d.fromArray(skin.P, at).negate().add(p).dot(V(skin.N[at], skin.N[at + 1], skin.N[at + 2]));
  }));
}
/** Насколько до груди не достают рукоять со скобой и сам кулак, м. from — ролик. */
export function gaps(b, from, world = b.world()) {
  const { hold, dir } = b.hand('r', world), rope = square(dir, from.clone().sub(hold)), corner = hold.clone().addScaledVector(dir, -END), leg = [0, 0.2, 0.4, 0.6, 0.8, 1].map((k) => corner.clone().addScaledVector(rope, LEG * k)), fist = b.fig.surface(world, b.patch('fist', /^(hand|index|middle|ring|little|thumb)(_\d\d)?_r$/, undefined, 0.5)).P;
  return { metal: toChest(b, [corner.clone().addScaledVector(dir, -0.004), ...leg], world) - WIRE, fist: toChest(b, Array.from({ length: fist.length / 3 }, (_, i) => V(fist[i * 3], fist[i * 3 + 1], fist[i * 3 + 2])), world) };
}

/** pulley — ролик: x — от середины, y — высота, back — на сколько он позади плеч; turn — поворот предплечья (0 — «молоток», −90 — хват сверху); chest — где рукоять у груди [x, y]. */
export function kongArm(b, { pulley, turn, chest, clear = 0.002, pole = V(-1, -0.6, 0) }) {
  const S = b.joint('upper_arm_r'), from = V(-pulley.x, pulley.y, S.z - pulley.back), low = { u: V(-0.62, -0.78, 0.02).normalize(), m: V(0.8, 0, 0.6), bend: 16 }, want = V(chest[0], chest[1], S.z + 0.2);
  let top = reaching(S, want, pole);
  const arm = (k) => {
    const u = arc(low.u, top.u, k), m = square(u, arc(low.m, top.m, k)), bend = lerp(low.bend, top.bend, k), c = Math.cos(rad(bend)), n = Math.sin(rad(bend));
    const f = u.clone().multiplyScalar(c).addScaledVector(m, n), p = S.clone().addScaledVector(u, UPPER).addScaledVector(f, FORE), rope = from.clone().sub(p).normalize();
    // рукоять стоит поперёк троса: из таких поворотов предплечья берётся ближайший к нужному
    const a0 = m.clone().multiplyScalar(-c).addScaledVector(u, n), a1 = m.clone().cross(u), miss = (t) => (a0.dot(rope) * Math.cos(rad(t)) + a1.dot(rope) * Math.sin(rad(t))) ** 2 * 4 + ((t - turn) / 57) ** 2;
    let best = turn;
    for (let t = -110; t <= 30; t += 0.5) if (miss(t) < miss(best)) best = t;
    return { u, m, bend, twist: best, axis: a0.multiplyScalar(Math.cos(rad(best))).addScaledVector(a1, Math.sin(rad(best))), wrist: -2 };
  };
  b.aim('r', arm(0.4));
  for (let k = 4; k <= 10; k++) elbowOnly(b, 'r', arm(k / 10));
  // рукоять — у середины груди, скоба касается кожи: кисть лежит на рукояти чуть в стороне от оси предплечья, поэтому цель поправляется по месту
  const aim = want.clone();
  for (let i = 0; i < 14; i++) {
    top = reaching(S, aim, pole);
    elbowOnly(b, 'r', arm(1));
    const g = gaps(b, from);
    want.z -= (Math.min(g.metal, g.fist) - clear) * 0.8;
    aim.add(want.clone().sub(b.hand('r').hold));
  }
  return { arm, from, top };
}

export function kong(fig, log, { pulley = { x: 1.13, y: 0.32, back: -0.16 }, turn = -60, chest = [-0.05, 1.28] } = {}) {
  const b = stand(new Body(fig, held(fig, 14, log, HANDLE)), { feet: { x: 0.16, z: 0, yaw: 11 }, hip: 0.862, lean: 3, spine: 0, neck: 0 }, log), { arm, from, top } = kongArm(b, { pulley, turn, chest }), g = gaps(b, from);
  log(`у груди: рукоять ${b.hand('r').hold.toArray().map(cm).join(' ')}, до кожи: скоба ${cm(g.metal)} см, кулак ${cm(g.fist)} см, плечо смотрит ${top.u.toArray().map((v) => v.toFixed(2)).join(' ')}, локоть согнут на ${top.bend.toFixed(0)}°`);
  const rhythm = taking([{ id: 'up', dur: 1.5 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.1 }, { id: 'touch', dur: 0.2 }], { first: 1 });
  log(`поворот предплечья: ${[0, 0.25, 0.5, 0.75, 1].map((k) => arm(k).twist.toFixed(0)).join(' ')}°`);
  return curling(fig, log, {
    b, rhythm, turns: true, grips: 'rl', levels: HAMMER, arm,
    near: (_, frames) => log(`рукоять к тросу: ${frames.filter((_, i) => !(i % 8)).map((f) => { const h = b.hand('r', f.world); return deg(Math.acos(Math.abs(h.dir.dot(from.clone().sub(h.hold).normalize())))).toFixed(0); }).join(' ')}°`),
    gear: (body, frames) => [{ kind: 'pulleys', pulley: [pulley.x, pulley.y, round(from.z)], r: HANDLE, rope: round(Math.min(...frames.map((f) => body.hand('r', f.world).hold.distanceTo(from)))), picked: 4 }],
  });
}
