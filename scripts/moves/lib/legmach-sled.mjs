// Варианты жима ногами и гакк-приседаний: те же тренажёры (lib/legs-sled.mjs), другие стопы, колени и ритм.
import { V, rad, round } from './kit.mjs';
import { X, cm, spin } from './body.mjs';
import { cycle } from './cycle.mjs';
import { HACK, atBend, evenly, propped, ray, reclined } from './legs-sled.mjs';

const say = (p) => p.toArray().map(cm).join(' ');
/** Куда смотрит правое колено над площадкой с наклоном tip: на out ° наружу. */
export const kneeWay = (out, tip) => V(-Math.sin(rad(out)), 0, Math.cos(rad(out))).applyQuaternion(spin(X, -tip));
/** Просвет между стопами, см. */
export function footGap(b) { const P = b.surface(b.patch('стопа', /^(foot|toes)_r/)); let x = -Infinity; for (let i = 0; i < P.length; i += 3) x = Math.max(x, P[i]); return -x * 200; }

/**
 * Жим ногами. x — голеностоп от середины, yaw — носок наружу, knees — колено наружу, °; bend — сгиб колена [внизу, наверху].
 * one — работает только правая нога: левая стоит на полу в стороне { x, z — впереди таза, yaw, seat — подушка сиденья: [длина, подъём к краю, °], короткая и пологая не мешает бедру опуститься }; plates — блины с одной стороны.
 */
export function legPress(fig, log, { x, yaw, knees = yaw, bend = [93, 10], one = null, plates, rhythm, levels }) {
  const { b, H, foot, tip, bar, P, gear } = reclined(fig, log), pole = kneeWay(knees, tip);
  const put = (r) => {
    const q = foot(r), l = b.step('r', { x, z: q.z, y: q.y, yaw, tip, pole });
    if (one) b.step('l', { x: one.x, z: H.z + one.z, yaw: one.yaw }); else b.mirror('r', ['leg']);
    return l.knee;
  };
  const low = atBend(put, bend[0], 0.3, 0.95), high = atBend(put, bend[1], 0.3, 0.95), way = evenly(put, low, high);
  for (const [r, name] of [[low, 'внизу'], [high, 'наверху']]) { const k = put(r); log(`${name}: колено ${k.toFixed(0)}° у ${say(b.joint('shin_r'))}, между стопами ${footGap(b).toFixed(1)} см${one ? `, левое колено ${say(b.joint('shin_l'))}, стопа ${say(b.joint('foot_l'))}` : ''}`); }
  log(`ход каретки ${cm(high - low)} см`);
  return cycle(b, log, {
    rhythm, levels, gear: () => gear(low, high + 0.08).map((g) => ({ ...g, ...(plates ? { plates } : {}), ...(one ? { seat: { ...g.seat, seat: one.seat[0], rise: one.seat[1] } } : {}) })),
    pose: (w) => { const r = way(w), c = bar(r); put(r); return { at: { r: P }, tracks: { bar: [round(c.y), round(c.z)] } }; },
  });
}

/** Гакк-приседания: x, yaw, knees — как в жиме, up — голеностоп вдоль площадки от её середины к носкам, м. */
export function hackSquat(fig, log, { x, yaw, knees = yaw, up = -0.06, bend = [95, 10], plates, rhythm, levels }) {
  const { b, put: ride, bar, P, gear } = propped(fig, log), M = HACK, d = ray(M.tip), Q = V(0, 0.076 + M.high / 2 * d.y, 0).addScaledVector(d, up), pole = kneeWay(knees, M.tip);
  const put = (r) => { ride(r); const l = b.step('r', { x, z: Q.z, y: Q.y, yaw, tip: M.tip, pole }); b.mirror('r', ['leg']); return l.knee; };
  const low = atBend(put, bend[0], -0.25, 0.6), high = atBend(put, bend[1], -0.25, 0.6), way = evenly(put, low, high);
  for (const [r, name] of [[low, 'внизу'], [high, 'наверху']]) { const k = put(r); log(`${name}: колено ${k.toFixed(0)}° у ${say(b.joint('shin_r'))}, таз ${say(b.hips())}, голеностоп ${say(b.joint('foot_r'))}, между стопами ${footGap(b).toFixed(1)} см`); }
  log(`ход каретки ${cm(high - low)} см`);
  return cycle(b, log, {
    rhythm, levels, gear: () => gear(low, high).map((g) => ({ ...g, ...(plates ? { plates } : {}) })),
    pose: (w) => { const r = way(w), c = bar(r); put(r); return { at: { r: P(r) }, tracks: { bar: [round(c.y), round(c.z)] } }; },
  });
}
