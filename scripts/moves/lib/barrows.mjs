// Тяги штанги для спины: наклон со штангой (на полу и на скамье), одна рука на грифе с закреплённым концом, рычаг Т-грифа, свободное предплечье на бедре.
import { V, deg, lerp, rad, round } from './kit.mjs';
import { along, at, cm, toLine } from './body.mjs';
import { stand } from './base.mjs';
import { OVER } from './hang.mjs';
import { axisOf, curve, press, row, trunk } from './row.mjs';
import { root } from './solve.mjs';
import { Skin } from './stretch-touch.mjs';
import { fromTop } from './cablats1.mjs';
import { chestOn } from './rows-chest.mjs';
import { F, flatLeg } from './yoga-floor.mjs';

export const DOWN = V(0, -1, 0);
/** Блины: вес → [радиус, толщина], как в gear/free.ts. */
const PLATE = { 20: [0.225, 0.044], 15: [0.2, 0.038], 10: [0.1625, 0.03], 5: [0.115, 0.024] };
export const LATS = { latissimus_dorsi: 1, teres_major: 0.85, rhomboids: 0.5, trapezius_middle: 0.5, trapezius_lower: 0.5, deltoid_posterior: 0.45, biceps_brachii_long: 0.45, biceps_brachii_short: 0.45, brachialis: 0.45 };
/** Корпус в наклоне держит поясница. */
export const BENT = { ...LATS, lower_back: 0.4 };
/** Хват снизу: бицепс тянет наравне с широчайшими. */
export const UNDERHAND = { biceps_brachii_long: 0.85, biceps_brachii_short: 0.85, brachialis: 0.6 };
/** Широкий хват снизу разворачивает предплечье почти до предела сустава. */
export const PALMS_UP = { supination: [-175, 30] };

/** Встать в наклон: груз (share — доля веса тела) висит под плечами, центр тяжести — над стопами. */
export function lean(b, log, { share = 0.6, y = 0, ...set }) {
  const load = V(0, y + 0.45, 0.2);
  for (let i = 0; i < 5; i++) { stand(b, { spine: [0, 0, -1, -1, -1], neck: [-7, -7, -7], ...set, load: [[share, load]] }, i > 3 ? log : null); load.z = b.joint('upper_arm_r').z - 0.03; }
  const T = axisOf(b);
  log(`наклон: корпус от отвеса на ${deg(Math.atan2(-T.down.z, -T.down.y)).toFixed(0)}°, плечи ${cm(T.s.y)} ${cm(T.s.z)}, таз ${cm(T.h.y)} ${cm(T.h.z)}`);
  return T;
}

/** Насколько гриф на отрезке ±half не достаёт до ног за весь повтор. */
export const legsGap = (b, log, half = 0.25) => ({ frames, extra }) => {
  const part = b.patch('front', /^(thigh|shin)/);
  let best = { gap: Infinity };
  extra.bar.forEach(([y, z], i) => { const g = toLine(b.surface(part, frames[i].world), V(-half, y, z), V(half, y, z)); if (g.gap < best.gap) best = { ...g, t: frames[i].t, bar: [y, z] }; });
  log(`гриф до ног: самое близкое ${cm(best.gap - 0.014)} см на ${best.t.toFixed(1)} с, гриф ${best.bar.map(cm).join(' ')}, кожа ${best.where.toArray().map(cm).join(' ')}`);
};

/**
 * Тяга штанги в наклоне: T — от lean, half — кисть от середины грифа, k — куда гриф приходит (от плеч 0 до таза 1), low — гриф внизу впереди (+) или позади (−) плеч, bow и rise — изгиб пути: на сколько вперёд и на какой доле высоты.
 */
export function barRow(b, log, T, { half, k, gap = 0.012, low = -0.03, bow = -0.02, rise = 0.5, axis = OVER, twist = -90, wrist = [0, 8], pole = [V(-0.8, 0, -0.6), V(-0.75, 1, -0.35)], plates, gear = [], rhythm = fromTop(), levels = BENT, ...how }) {
  const end = press(b, trunk(b), T.point(k).addScaledVector(T.front, 0.25), T.front.clone().negate(), gap), near = V(-half, end.y, end.z), z = T.s.z + low;
  return row(b, log, {
    far: V(-half, T.s.y - 0.56, z), out: DOWN, path: (v, far) => ({ p: curve(far, V(-half, lerp(far.y, near.y, rise), z + bow), near, v), axis }), twist, wrist, pole, rhythm, levels,
    track: (_, v, p) => ({ bar: [round(p.y), round(p.z)] }), gear: () => [{ kind: 'barbell', plates }, ...gear], near: legsGap(b, log), ...how,
  });
}

/** Гриф с концом на полу (gear/overhead.ts, landmine): точка p приводится на длину hold от шарнира. */
export const pinned = (G) => { const E = V(G.x, G.y, G.z); return { E, on: (p) => E.clone().add(p.clone().sub(E).setLength(G.hold)) }; };

/**
 * Тяга одной правой рукой за гриф с закреплённым концом. way — примерный путь кисти [внизу, изгиб, у корпуса], дальше его правит длина грифа. Большой палец — к свободному концу.
 */
export function mineRow(b, log, G, { way: [far, mid, end], ...how }) {
  const { E, on } = pinned(G), half = mid ?? far.clone().lerp(end, 0.5);
  const path = (v) => { const p = on(curve(far, half, end, v)); return { p, axis: E.clone().sub(p).normalize() }; };
  return row(b, log, { one: true, further: (d) => { far.y -= d; }, out: DOWN, path, track: (_, v, p) => ({ mine: p.toArray().map((x) => round(x)) }), gear: () => [G], ...how });
}
/** Обод блинов на грифе с закреплённым концом, если точка грифа на длине hold — в p: точки по кругу у обеих сторон каждого блина. */
export function rims(G, p, { inner = 1.792, n = 48 } = {}) {
  const E = V(G.x, G.y, G.z), d = p.clone().sub(E).normalize(), a = d.clone().cross(V(0, 1, 0)).normalize(), c = a.clone().cross(d), out = [];
  let l = inner;
  for (const kg of G.plates) { const [r, w] = PLATE[kg]; for (const x of [l, l + w]) for (let i = 0; i < n; i++) { const t = (2 * Math.PI * i) / n; out.push(...E.clone().addScaledVector(d, x).addScaledVector(a, r * Math.cos(t)).addScaledVector(c, r * Math.sin(t)).toArray()); } l += w + 0.002; }
  return out;
}
/** Сколько от блинов до участка re за весь повтор, см. */
export function platesTo(b, log, G, re, name) {
  const part = b.patch('plates' + re.source, re);
  return ({ frames, extra }) => {
    let best = Infinity, when = 0;
    frames.forEach((f, i) => { if (i % 3) return; const g = new Skin(b.fig.surface(f.world, part)).low(rims(G, V(...extra.tracks.mine[i]))) / 10; if (g < best) { best = g; when = f.t; } });
    log(`блины до ${name}: ${best.toFixed(1)} см (${when.toFixed(1)} с)`);
  };
}

/**
 * Левое предплечье лежит поперёк своего бедра. dir — куда оно идёт от локтя к кисти, from — сколько от локтя до бедра, press — насколько продавлено, м; palm — куда смотрит ладонь.
 * Место на бедре k (от таза 0 до колена 1) находится само: плечо должно ровно дотянуться до локтя.
 */
export function forearmOn(b, log, { dir = V(-1, -0.12, 0.12), from = 0.1, press: soft = 0.006, palm = V(0, -1, -0.4), k: [k0, k1] = [0.55, 1], wrist = 10, fingers }) {
  if (fingers) b.fingers.l = fingers;
  const { fig } = b, d = dir.clone().normalize(), hip = b.joint('thigh_l'), knee = b.joint('shin_l'), t = knee.clone().sub(hip).normalize(), n = d.clone().cross(t).normalize();
  if (n.y < 0) n.negate();
  const skin = new Skin(fig.surface(b.world(), fig.select(/^(thigh|shin)(_ease\d)?_l$/))), own = fig.select(/^(forearm|radius)(_ease\d)?_l$/), L1 = b.rig.joints[b.id('forearm_l')].offset.length();
  let high = 0.1, e, E;
  const elbow = (k) => hip.clone().lerp(knee, k).addScaledVector(n, high).addScaledVector(d, -from), miss = (k) => elbow(k).distanceTo(b.joint('upper_arm_l')) - L1;
  let k = k0, best = Infinity;
  const settle = () => { best = Infinity; for (let x = k0; x <= k1 + 1e-9; x += 0.002) { const m = Math.abs(miss(x)); if (m < best) { best = m; k = x; } } };
  settle();
  b.aim('l', { u: elbow(k).sub(b.joint('upper_arm_l')), m: d, bend: 90, twist: -90 });
  for (let i = 0; i < 12; i++) {
    settle(); E = elbow(k);
    e = b.reach('l', (h) => [at(h.elbow, E), along(h.wrist.clone().sub(h.elbow).normalize(), d, 40), along(h.palm, palm.clone().normalize(), 6)], { wrist, iters: i ? 60 : 150 });
    const g = skin.low(fig.surface(b.world(), own).P) / 1000;
    if (i < 11) high -= Math.max(-0.02, Math.min(0.02, g + soft)); // вдали расстояние до кожи неточное, поэтому шаг ограничен
  }
  log(`предплечье на бедре: место ${k.toFixed(2)}, плечо не достало ${(best * 1000).toFixed(1)} мм, ошибка ${e.error.toFixed(1)}, до кожи ${skin.low(fig.surface(b.world(), own).P).toFixed(1)} мм, локоть ${E.toArray().map(cm).join(' ')}, ${b.text('l')}`);
  return e;
}

/**
 * Т-гриф на раме: G — { pivot: [y, z], hold, stem, half, … }: рычаг от шарнира за спиной проходит между ног, рукоять стоит на нём поперёк, на стойке высотой stem.
 * z шарнира ставится так, чтобы рукоять наверху пришла к корпусу в месте k.
 */
export function leverRow(b, log, T, G, { k, gap = 0.012, start = rad(6), ...how }) {
  const end = press(b, trunk(b), T.point(k).addScaledVector(T.front, 0.25), T.front.clone().negate(), gap), [py] = G.pivot;
  const a1 = root((a) => py + G.hold * Math.sin(a) + G.stem * Math.cos(a) - end.y, rad(25), rad(28), 1e-7, 30);
  G.pivot[1] = round(end.z - G.hold * Math.cos(a1) + G.stem * Math.sin(a1));
  const on = (a) => V(-G.half, py + G.hold * Math.sin(a) + G.stem * Math.cos(a), G.pivot[1] + G.hold * Math.cos(a) - G.stem * Math.sin(a));
  let a0 = start;
  const angle = (v) => lerp(a0, a1, v), res = row(b, log, {
    further: (d) => { a0 -= d / G.hold; }, out: V(0, -1, 0.1).normalize(), path: (v) => ({ p: on(angle(v)), axis: OVER }), twist: -90, wrist: [0, 8], pole: [V(-0.8, 0, -0.6), V(-0.75, 1, -0.35)],
    levels: BENT, track: (_, v) => ({ lever: round(angle(v), 1e5) }), gear: () => [Object.assign(G, { low: round(a0 - rad(1.2), 1e5) })], ...how,
  });
  const part = b.patch('front', /^(thigh|shin)/), g = res.frames.map((f, i) => { const p = on(res.extra.lever[i]); return toLine(b.surface(part, f.world), V(-0.25, p.y, p.z), V(0.25, p.y, p.z)).gap - 0.015; });
  log(`рычаг: ${deg(a0).toFixed(1)}…${deg(a1).toFixed(1)}°, шарнир z ${G.pivot[1].toFixed(3)}, рукоять до ног: самое близкое ${cm(Math.min(...g))} см`);
  return res;
}

/**
 * Лечь лицом вниз на высокую скамью (gear: brhigh), ноги прямые. Плечи выступают за край подушки на over, поэтому руки висят свободно, а голова — за краем.
 * Высота скамьи находится сама: прямые руки должны ровно достать до грифа, который лежит на полу на высоте floor; half — кисть от середины грифа.
 */
export function onHigh(b, log, { half, floor = 0.225, width = 0.28, thick = 0.06, length = 1.2, over = 0.05, spine = [0, -1, -1, -1, 0], neck = [-6, -6, -6], sink = 0.012 }) {
  chestOn(b, { edge: V(0, F, 0), slope: 0, width, length }, { over, sink, spine, neck }, log); // сначала на высоте коврика: там flatLeg укладывает ноги
  for (const s of ['r', 'l']) { flatLeg(b, s, { x: 0.095 }); b.aim(s, { u: V(s === 'r' ? -0.12 : 0.12, -1, -0.03), m: V(0, 0, 1), bend: 7, twist: -90 }); } // плечевой сустав сдвигается вслед за висящей рукой
  const sh = b.joint('upper_arm_r'), top = floor + Math.sqrt(0.598 ** 2 - (half + sh.x) ** 2) - 0.018 - (sh.y - F);
  b.shift.y += top - F;
  log(`высокая скамья: верх ${cm(top)} см, плечи ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}, таз ${b.hips().toArray().map(cm).join(' ')}, голеностоп ${b.joint('foot_r').toArray().map(cm).join(' ')}`);
  return { kind: 'brhigh', top: round(top), width, thick, from: 0, length };
}
/** Толщина скамьи brhigh под подушкой: лист и продольные рейки. */
export const UNDER_PAD = 0.044;
