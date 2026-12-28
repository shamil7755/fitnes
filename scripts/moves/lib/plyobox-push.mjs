// Отжимания с перелётом: обе ладони одновременно уходят с одной опоры и приземляются на другую — выше или ниже, шире или уже. Тело — прямая линия, стопы на месте.
// Время — от первого отрыва ладоней. Плечи в полёте идут по параболе, высоты у опор берутся из сгиба локтя.
import { curve } from './jumps-air.mjs';
import { bones } from './flow-limbs.mjs';
import { Prone, aloft, cm, ease, elbow, film, flip, lerp, palm, placed } from './pushfloor.mjs';
import { MAT, mat } from './pushups.mjs';
import { sideways } from './pushgear.mjs';
import { root } from './solve.mjs';

export const FALL = 10.5; // с таким ускорением идут плечи у прямого тела, которое поворачивается вокруг носков, м/с²
/** Полёт от высоты a до c за d секунд, начиная с t: два узла для curve. */
export const flight = (t, d, a, c) => { const v = (c - a) / d + (FALL * d) / 2; return [[t, a, v, -FALL], [t + d, c, v - FALL * d, -FALL]]; };
const bump = (k) => 16 * k * k * (1 - k) * (1 - k);

/**
 * hand — раскрытая ладонь (palm), feet — стопы для Prone, floor — на чём они стоят. posts — опоры правой ладони по именам (placed);
 * stays — { r, l }: где и когда ладонь стоит, по порядку: { post, on, off, up, x, tilt }. up — узлы высоты кисти на пути сюда [[доля пути, высота], …] вместе с началом и концом, x — какая часть пути идёт вбок.
 * soles — углы подошв при двух высотах плеч [[y, °], [y, °]]; how — куда смотрят локти; knots(h, low) — узлы высоты плеч: h(опора, сгиб локтя, лопатки) и low(просвет, лопатки) → высота;
 * side, roll, blades — сдвиг вбок, наклон плеч (плюс — правое ниже) и лопатки по времени. from — с какого момента показ: он на картинке. show — моменты для журнала.
 */
export function relay(fig, log, { hand, feet, floor = MAT, posts, stays, soles, how, knots, side = () => 0, roll = () => 0, blades, neck = -4, limp = [4, 9, 9], T, from, phases, levels, gear, show = [], fps = 30 }) {
  const b = new Prone(fig, { hand, feet, floor, neck }), A = bones(fig, 'arm', 'r'), far = A.span(9), [[y0, a0], [y1, a1]] = soles, sole = (y) => a0 + ((a1 - a0) * (y - y0)) / (y1 - y0);
  const body = (y, x = 0, twist = 0) => sideways(b, { x, y, phi: sole(y), twist }), wrap = (t) => ((t % T) + T) % T;
  const h = (post, bend, blade = 6) => { b.blades(blade); return root((y) => { body(y); b.prop('r', posts[post], how); return (b.info.r.S.distanceTo(posts[post].p) - A.span(bend)) * 100; }, 0.55, 0.54, 1e-5); };
  const low = (gap, blade = -13) => { b.blades(blade); return root((y) => { body(y); return (b.gapOf() + floor - MAT - gap) * 100; }, 0.27, 0.26, 1e-5); };
  const list = knots(h, low), high = curve(list, T), loose = Object.fromEntries(Object.entries(hand.fingers).map(([n, v]) => { const k = /^thumb/.test(n) ? 0 : limp[n.at(-1) - 1]; return [n, k ? { ...v, flexion: (v.flexion ?? 0) + k } : v]; }));
  log(`высота плеч: ${list.map(([t, y, v]) => `${t.toFixed(2)} — ${cm(y)}${v ? ` (${v.toFixed(2)} м/с)` : ''}`).join(', ')}`);
  // где кисть: стоит или на пути к следующей опоре; k — доля пути
  const spot = (s, t) => {
    const l = stays[s] ?? stays, u = wrap(t), here = l.find((p) => [u, u - T, u + T].some((x) => x >= p.on - 1e-9 && x <= p.off + 1e-9));
    if (here) return { ...posts[here.post], k: 0 };
    const i = l.findIndex((p) => p.on > u), n = l[i < 0 ? 0 : i], p = l[(i < 0 ? l.length : i) - 1] ?? l.at(-1), end = n.on + (i < 0 ? T : 0), start = p.off - (i === 0 ? T : 0), k = (u - start) / (end - start), a = posts[p.post], c = posts[n.post];
    const e = ease(k, ...n.x), at = a.p.clone().lerp(c.p, e);
    at.y = curve(n.up.map(([x, y, v]) => [x, y, ...(v === undefined ? [] : [v])]))(k);
    return { ...aloft({ p: at, q: a.q.clone().slerp(c.q, e), ahead: a.ahead.clone().lerp(c.ahead, e).normalize() }, { tilt: (n.tilt ?? 14) * bump(k) }), k };
  };
  let miss = 0, where = '';
  const rows = [], pose = (t) => {
    b.blades(blades(t)); body(high(t), side(t), roll(t));
    for (const s of ['r', 'l']) {
      const p = spot(s, t), S = b.joint('upper_arm_' + s), o = s === 'r' ? S : flip(S), d = p.p.distanceTo(o), air = p.k > 0;
      if (air && d > far) p.p.sub(o).multiplyScalar(far / d).add(o); // рука не длиннее себя: в начале взлёта кисть уходит вместе с плечом
      const r = b.prop(s, p, how), k = bump(p.k);
      b.fingers[s] = k > 0 ? Object.fromEntries(Object.entries(hand.fingers).map(([n, v]) => [n, Object.fromEntries([...new Set([...Object.keys(v), ...Object.keys(loose[n])])].map((x) => [x, lerp(v[x] ?? 0, loose[n][x] ?? 0, k)]))])) : hand.fingers;
      if (!air && r.miss > miss) { miss = r.miss; where = `${s} ${wrap(t).toFixed(2)} с`; }
    }
  };
  for (const t of show) { pose(t); log(`${t.toFixed(2)}: ${b.text()}, центр тяжести внутри опоры на ${b.balance().toFixed(1)} см`); }
  const res = film(b, log, { fps, dur: T, phases, levels, pose: (t) => { pose(t + from); rows.push(`${t.toFixed(2)} (${wrap(t + from).toFixed(2)}) плечи ${cm(b.chest().y)}, локти ${b.info.r.bend.toFixed(0)} ${b.info.l.bend.toFixed(0)}, кисти над полом ${cm(b.joint('hand_r').y)} ${cm(b.joint('hand_l').y)}, в сторону ${cm(-b.joint('hand_r').x)} ${cm(b.joint('hand_l').x)}, грудь над ковриком ${cm(b.gapOf() + floor - MAT)}`); }, gear: () => { pose(from); return gear(b); } });
  rows.slice(-res.frames.length).forEach((r, i) => { if (process.env.EVERY || i % 4 === 0) log(r); });
  log(`стоящей руке не хватает длины: ${miss.toFixed(1)} мм ${where}`);
  return res;
}

/** Со двух низких тумб — вниз на пол между ними: руки тормозят падение, потом отжаться и по одной переставить ладони обратно. */
export function dropBetween(fig, log, levels, { top = 0.18, gap = 0.78, width = 0.3, depth = 0.36 } = {}) {
  const H = palm(fig, log, 8), Z = 1.262, box = gap / 2 + 0.092, posts = { box: placed(H, box, Z, top - 0.002), mat: placed(H, 0.235, Z) }, [yB, yF] = [posts.box.p.y, posts.mat.p.y];
  const AIR = 0.27, T = 4.8, LOW = AIR + 0.31, HOLD = 0.08, UP = 1.8, R0 = 2.02, R1 = 2.5, L0 = 2.72, L1 = 3.2, SET = 3.45, GO = 4.05, DIP = 4.52;
  const back = { x: [0.2, 0.86], tilt: 9, up: [[0, yF, 0], [0.4, yB + 0.014], [0.62, yB + 0.032, 0], [1, yB, 0]] };
  const fly = { on: AIR, x: [0.02, 0.62], tilt: 14, up: [[0, yB, 0.24], [0.28, yB + 0.036, 0], [0.55, yB - 0.012], [1, yF, -0.2]] };
  return relay(fig, log, {
    hand: H, feet: { x: 0.12 }, posts, T, from: 0.13, soles: [[0.27, 53], [0.56, 68]], levels, how: { straight: elbow(34), bent: elbow(37, 0.75) },
    stays: { r: [{ post: 'mat', off: R0, ...fly }, { post: 'box', on: R1, off: T, ...back }], l: [{ post: 'mat', off: L0, ...fly }, { post: 'box', on: L1, off: T, ...back }] },
    knots: (h, low) => {
      const floor = h('mat', 7, 9), high = h('box', 8, 9), deep = low(0.045);
      return [...flight(0, AIR, h('box', 13, 11), h('mat', 27, 3)), [LOW, deep, 0], [LOW + HOLD, deep, 0], [UP, floor, 0], [R0 + 0.04, floor - 0.012, 0], [R1 - 0.04, floor - 0.004], [L0, floor + 0.008], [L0 + 0.2, floor + 0.045], [L1, floor + 0.066], [SET, high, 0], [GO, high, 0], [DIP, h('box', 52, -2), 0, 9]];
    },
    side: curve([[UP - 0.1, 0, 0], [R0, 0.03], [R0 + 0.18, 0.055, 0], [R1 - 0.1, 0.05], [L0, -0.045], [L0 + 0.16, -0.07, 0], [L0 + 0.26, -0.064], [L1, -0.024], [SET, 0, 0]], T),
    roll: curve([[UP, 0, 0], [R1, -5], [L0 + 0.16, -9, 0], [L1, -3], [SET, 0, 0]], T),
    blades: curve([[0, 11, 0], [AIR, 3], [LOW, -13, 0], [LOW + HOLD, -13, 0], [UP, 9, 0], [GO, 9, 0], [DIP, -2, 0]], T),
    phases: [{ id: 'drop', dur: AIR - 0.13 }, { id: 'down', dur: LOW + HOLD - AIR }, { id: 'up', dur: UP - LOW - HOLD }, { id: 'back', dur: SET - UP }, { id: 'top', dur: GO - SET }, { id: 'drop', dur: T - GO + 0.13 }],
    show: [0, AIR / 2, AIR, LOW, UP, (R0 + R1) / 2, L0 + 0.02, (L0 + L1) / 2, L1, SET, DIP],
    gear: (b) => [mat(b, { from: -0.12, width: gap - 0.08 }), { kind: 'pushblocks', x: (gap + width) / 2, z: Z - 0.045 + depth / 2, width, depth, height: top }],
  });
}

/** Стопы на тумбе: взрывное отжимание от пола — ладони на платформы по бокам, локти смягчают; так же обратно на пол и вниз. */
export function ontoPlatforms(fig, log, levels, { top = 0.11, box = 0.3, inside = 0.335, width = 0.3, depth = 0.4 } = {}) {
  const H = palm(fig, log, 8), Z = 1.27, posts = { mat: placed(H, 0.235, Z), step: placed(H, inside + 0.092, Z, top - 0.002) }, [yF, yS] = [posts.mat.p.y, posts.step.p.y];
  const AIR = 0.24, SOFT = 0.5, OFF = 0.84, LAND = OFF + 0.235, LOW = LAND + 0.36, HOLD = 0.08, UP = 2.5, TOP = 2.85, DOWN = 3.9, T = 4.3, from = 0.145;
  const high = { post: 'step', on: AIR, off: OFF, x: [0.3, 0.95], tilt: 9, up: [[0, yF, 0.32], [0.42, yS + 0.03], [0.68, yS + 0.042, 0], [1, yS, -0.12]] };
  const down = { post: 'mat', on: LAND, off: T, x: [0.02, 0.62], tilt: 12, up: [[0, yS, 0.2], [0.28, yS + 0.032, 0], [0.56, yS - 0.012], [1, yF, -0.18]] };
  return relay(fig, log, {
    hand: H, feet: { x: 0.085 }, floor: box - 0.002, posts, stays: [high, down], T, from, soles: [[0.24, 66], [0.55, 79]], levels, how: { straight: elbow(33), bent: elbow(37, 0.75) }, neck: -5,
    knots: (h, low) => {
      const deep = low(0.05), tall = h('mat', 7, 9), soft = h('step', 88, -7);
      return [...flight(0, AIR, h('mat', 14, 11), h('step', 36, 2)), [SOFT, soft, 0], [SOFT + 0.05, soft, 0], ...flight(OFF, LAND - OFF, h('step', 14, 10), h('mat', 28, 3)), [LOW, deep, 0], [LOW + HOLD, deep, 0], [UP, tall, 0], [TOP, tall, 0], [DOWN, deep, 0], [DOWN + 0.04, deep, 0]];
    },
    blades: curve([[0, 11, 0], [AIR, 2], [SOFT, -7, 0], [SOFT + 0.05, -7, 0], [OFF, 10], [LAND, 3], [LOW, -13, 0], [LOW + HOLD, -13, 0], [UP, 9, 0], [TOP, 9, 0], [DOWN, -13, 0], [DOWN + 0.04, -13, 0]], T),
    phases: [{ id: 'push', dur: AIR - from }, { id: 'land', dur: OFF - AIR }, { id: 'back', dur: TOP - OFF }, { id: 'down', dur: DOWN + 0.04 - TOP }, { id: 'push', dur: T - DOWN - 0.04 + from }],
    show: [0, from, AIR, SOFT, OFF, (OFF + LAND) / 2, LAND, LOW, UP, DOWN],
    gear: (b) => [{ kind: 'stepbox', top: box, width: 0.6, depth: 0.42, at: [0, -0.115] }, mat(b, { from: 0.42, width: inside * 2 - 0.05 }), { kind: 'pushblocks', x: inside + width / 2, z: Z - 0.045 + depth / 2, width, depth, height: top }],
  });
}
