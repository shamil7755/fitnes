// Пакет womband: длинная лента в руках — за спиной, под стопами, под одной стопой, от кулака за спиной к кулаку над головой.
import * as THREE from 'three';
import { V, lerp, round } from './kit.mjs';
import { Body, SIDES, Y, along, at, elbowTo, spin, xyz } from './body.mjs';
import { elbowOnly, stand } from './base.mjs';
import { strap } from './bands-ring.mjs';
import { cycle } from './cycle.mjs';
import { gripFor } from './grip.mjs';
import { Skin, lay, touch } from './stretch-touch.mjs';
import { bandSkin, reachTo } from './womband.mjs';

/** Сложенная в кулаке лента: кулак закрыт почти до конца. */
export const TAPE = 0.0085;
export const held = (fig, log, slant = 10) => ({ ...gripFor(fig, TAPE, slant, log), slant });
/** Всё, мимо чего идёт натянутая лента: тело без кистей и стоп. */
export const BODY = /^(spine|scapula|clavicle|pelvis|neck|head|upper_arm|forearm|radius|thigh|shin)/;

/** Выпуклая оболочка точек [x, z], против часовой стрелки. */
const hull = (pts) => {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => { const h = []; for (const q of list) { while (h.length > 1 && turn(h.at(-2), h.at(-1), q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
  return [...half(p), ...half([...p].reverse())];
};
/**
 * Туловище как опора ленты (место для strap): выпуклое сечение кожи без рук поперёк позвоночника на высоте y, вмещает все позы worlds.
 * back — насколько ось опоры впереди кожи спины, м: рядом со спиной лента держится на одной высоте, как бы ни шли пряди.
 * Местная ось y смотрит вниз: тогда пряди, уходящие вперёд, огибают спину, а не грудь. Кулаки не должны сходиться намного у́же рёбер, иначе лента «перескочит» на грудь.
 */
export function torso(b, worlds, { y, back = 0.05, reach = 0.09, rows = 9, less = 2, parts = /^(spine|scapula|clavicle|pelvis)/ }) {
  const ANGLES = 36, [w0] = worlds, id = b.id('spine_03'), part = b.patch('torso ' + parts, parts), x = V(-1, 0, 0), down = b.joint('spine_01', w0).sub(b.joint('spine_05', w0)).setX(0).normalize(), z = x.clone().cross(down);
  const P0 = b.surface(part, w0);
  let rear = Infinity;
  for (let i = 0; i < P0.length; i += 3) if (Math.abs(P0[i + 1] - y) < 0.01) rear = Math.min(rear, P0[i + 2]);
  const local = w0[id].clone().invert().multiply(new THREE.Matrix4().makeBasis(x, down, z).setPosition(V(0, y, rear + back))), step = (reach * 2) / (rows - 1), v = V(0, 0, 0);
  const cuts = worlds.map((w) => {
    const P = b.surface(part, w), inv = w[id].clone().multiply(local).invert(), lists = Array.from({ length: rows }, () => []);
    for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(inv); lists.forEach((l, k) => { if (Math.abs(v.y - (k - (rows - 1) / 2) * step) < 0.007) l.push([v.x, v.z]); }); }
    return lists.map((l) => { const h = hull(l); return Array.from({ length: ANGLES }, (_, i) => { const a = (i / ANGLES) * Math.PI * 2; return reachTo(h, Math.sin(a), Math.cos(a)) * 1000; }); });
  });
  const r = cuts[0].map((row, k) => row.map((_, i) => { const all = cuts.map((c) => c[k][i]), mean = all.reduce((p, q) => p + q, 0) / all.length; return Math.round(Math.max(mean, Math.max(...all) - less) * 10) / 10; }));
  return {
    skin: { r, step: round(step) },
    pose(world) { const p = V(0, 0, 0), q = new THREE.Quaternion(); world[id].clone().multiply(local).decompose(p, q, V(0, 0, 0)); return [...p.toArray().map((k) => round(k)), ...q.toArray().map((k) => round(k))]; },
  };
}

/** Насколько кисть s (без пальцев other) отстоит от кожи тела, мм: минус — внутри. */
export function fistGap(b, s, parts = /^(spine|scapula|clavicle|pelvis|neck|head)/) {
  const w = b.world(), skin = new Skin(b.fig.surface(w, b.patch('fist gap ' + parts, parts))), P = b.surface(b.patch('fist ' + s, new RegExp(`^(hand|thumb_0\\d|index_0\\d|middle_0\\d|ring_0\\d|little_0\\d|radius)_${s}$`)), w);
  return skin.low(P);
}

/**
 * Кулак за спиной: x и y — где лента в кулаке (глубину он находит сам: тыльная сторона кисти касается спины, press — на сколько мм вдавлена), axis — куда смотрит ось кулака (от большого пальца к мизинцу),
 * pole — куда уходит локоть. Рука пробуется из нескольких начальных положений. Возвращает { p, hold(iters) }: место кулака и удержание для каждого кадра.
 */
export function fistBehind(b, s, { x, y, axis, pole, press = 1, wrist = 0, lim = {} }, log) {
  const p = V(x, y, -0.13), goal = (h) => [at(h.hold, p), along(h.dir, axis, 40), elbowTo(h, pole, 60)], hold = (iters = 30) => b.reach(s, goal, { iters, wrist, lim: { hand: [-40, 40], ...lim } });
  let best = Infinity, arm = null;
  for (const rotation of [-90, -60, -30]) for (const supination of [-120, -80, -30]) {
    b.setArm(s, { flexion: -30, abduction: 20, rotation, elbow: 95, supination });
    let r;
    for (let i = 0; i < 3; i++) r = hold(150);
    if (r.error < best) { best = r.error; arm = { ...b.arm[s] }; }
  }
  b.arm[s] = arm;
  for (let i = 0; i < 6; i++) { p.z += (fistGap(b, s) + press) / 1000; best = hold(120).error; }
  const h = b.hand(s);
  log(`кулак ${s} за спиной: ошибка ${best.toFixed(1)}, ${b.text(s)}, рукоять ${xyz(h.hold)}, ось ${xyz(h.dir)}, локоть ${xyz(h.elbow)}, до кожи спины ${fistGap(b, s).toFixed(1)} мм`);
  return { p, hold };
}

/** Ладонь стороны s лежит на своём бедре: k — место от таза (0) до колена (1), up — с какой стороны бедра, dir — куда пальцы, pole — куда локоть. Возвращает touch-удержание. */
export function palmOnThigh(b, s, { k = 0.72, up = V(0, 0.6, 1), dir = V(0, -1, 0.5), pole, wrist = -30 }, log) {
  const a = b.joint('thigh_' + s), d = b.joint('shin_' + s).sub(a), c = a.clone().addScaledVector(d, k), host = new RegExp(`^(thigh|shin)(_ease\\d)?_${s}$`);
  d.normalize();
  const n = up.clone().addScaledVector(d, -up.dot(d)).normalize(), side = d.clone().cross(n), P = b.surface(b.patch('бедро ' + s, host)), v = V(0, 0, 0);
  let r = 0;
  for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).sub(c); if (Math.abs(v.dot(d)) < 0.03 && Math.abs(v.dot(side)) < 0.03) r = Math.max(r, v.dot(n)); }
  const held = lay(b, s, { host, hold: 'thigh_' + s, to: c.addScaledVector(n, r), n, dir, pole, wrist, twist: -60 }, log), put = (iters) => touch(b, s, held, { pole, wrist, iters }), e = put(200);
  log(`ладонь ${s} на бедре: ошибка ${e.error.toFixed(1)}, довёрнута на ${e.tilt.toFixed(0)}°, локоть ${xyz(b.joint('forearm_' + s))}, ${b.text(s)}`);
  return put;
}

/**
 * Жим вперёд с лентой за спиной. y — высота ленты на спине, from и to — кулак внизу и вверху от плечевого сустава [наружу, вверх, вперёд], м;
 * axis и pole — ось кулака и куда смотрит локоть: [внизу, вверху]; girdle — лопатки [внизу, вверху].
 */
export function backPress(fig, log, { stance, y, from, to, axis, pole, girdle, rhythm, levels, width = 0.045, wrist = -4 }) {
  const b = stand(new Body(fig, held(fig, log)), stance, log), mix = ([p, q], u) => p.clone().lerp(q, u);
  const blades = (u) => { for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(girdle[0].protraction, girdle[1].protraction, u), elevation: lerp(girdle[0].elevation, girdle[1].elevation, u) }); };
  blades(0.5);
  const S = b.joint('upper_arm_r').clone(), way = (u) => S.clone().add(V(-lerp(from[0], to[0], u), lerp(from[1], to[1], u), lerp(from[2], to[2], u)));
  const press = (u, iters = 40) => { blades(u); const p = way(u), r = b.reach('r', (h) => [at(h.hold, p), along(h.dir, mix(axis, u), 40), elbowTo(h, mix(pole, u), 150)], { iters, wrist, lim: { hand: [-32, 32] } }); b.mirror('r', ['arm']); return { p, r }; };
  let best = Infinity, arm;
  blades(0);
  for (const twist of [60, 0, -60]) { b.aimAt('r', way(0).add(V(0, 0, -0.08)), pole[0], twist); let e; for (let i = 0; i < 3; i++) e = press(0, 200).r.error; if (e < best) { best = e; arm = { ...b.arm.r }; } }
  b.arm.r = arm; b.mirror('r', ['arm']);
  const worlds = [];
  for (const u of [0, 0.15, 0.3, 0.5, 0.7, 0.85, 1]) {
    const { p, r } = press(u, 120), h = b.hand('r');
    worlds.push(b.world());
    log(`u ${u}: кулак ${xyz(p)}, ошибка ${r.error.toFixed(1)}, локоть ${xyz(h.elbow)}, ${b.text()}`);
  }
  const tape = strap('chest', [{ fist: 'r' }, torso(b, worlds, { y }), { fist: 'l' }], { width, thick: 0.0045, loop: false, tight: 1.12 });
  const res = cycle(b, log, { rhythm, levels, grips: 'rl', pose: (u) => { const { p } = press(u); return { at: { r: p, l: V(-p.x, p.y, p.z) }, tracks: tape.tracks(b.world()) }; }, gear: (_, tracks) => [tape.gear(tracks, log)] });
  bandSkin(b, res, log, { body: BODY });
  return res;
}

/**
 * Конец ленты под одной стопой: две опоры для strap — у наружного и у внутреннего края подошвы. half — половина ширины стопы под сводом, out — насколько конец выглядывает с внутренней стороны, м;
 * turn — лента лежит чуть наискось: наружный край на столько ° ближе к пятке.
 */
export function sole(b, s, { half = 0.05, out = 0.02, turn = 12, world = b.world() } = {}) {
  const p = b.joint('foot_' + s, world).lerp(b.joint('toes_' + s, world), 0.55), k = s === 'r' ? 1 : -1, q = spin(Y, -k * turn), d = V(k, 0, 0).applyQuaternion(q), own = 0.013;
  return [own - half, half + out - own].map((x) => ({ at: [round(p.x + d.x * x), 0.0005, round(p.z + d.z * x), ...q.toArray().map((v) => round(v, 1e5))], half: own }));
}
/** Неподвижный кулак как опора ленты: она в нём собрана, плоскость — вдоль flat. Нужен там, где прядь выходит вдоль самого кулака: по { fist } её плоскость в этом случае перескакивает. */
export function still({ hold, dir }, flat) {
  const z = flat.clone().addScaledVector(dir, -flat.dot(dir)).normalize(), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(dir, z.clone().cross(dir), z));
  return { at: [...hold.toArray().map((v) => round(v)), ...q.toArray().map((v) => round(v, 1e5))], half: 0.047, squeeze: 0.5 };
}

/**
 * Разгибание одной руки над головой: второй конец ленты держит кулак за спиной. arm(k) — рабочая правая рука, как в elbows; low — левый кулак для fistBehind.
 */
export function behindHead(fig, log, { stance, girdle, arm, low, rhythm, levels, width = 0.04 }) {
  const b = stand(new Body(fig, held(fig, log)), stance, log);
  for (const s of SIDES) Object.assign(b.arm[s], girdle[s]);
  b.setArm('r', { flexion: 0, abduction: 8, elbow: 12, supination: -80 });
  const { p, hold } = fistBehind(b, 'l', low, log), a0 = arm(rhythm.u(0, 'r'));
  b.aim('r', a0);
  for (let i = 0; i < 6; i++) elbowOnly(b, 'r', a0);
  const tape = strap('tail', [{ fist: 'r' }, still(b.hand('l'), V(-0.7, 0, 0.7))], { width, thick: 0.0045, loop: false, tight: 1.12 });
  let worst = 0;
  const res = cycle(b, log, {
    rhythm, levels, grips: 'rl',
    pose: (u) => { const { error } = elbowOnly(b, 'r', arm(u)); worst = Math.max(worst, error); hold(20); return { at: { l: p } }; },
    gear: (_, tracks) => [tape.gear(tracks, log)],
  });
  const edge = (k) => res.frames.reduce((p, f) => ((k ? rhythm.u(f.t, 'r') > rhythm.u(p.t, 'r') : rhythm.u(f.t, 'r') < rhythm.u(p.t, 'r')) ? f : p));
  for (const [k, name] of [[0, 'согнута'], [1, 'прямая']]) { const h = b.hand('r', edge(k).world); log(`${name}: плечо ${xyz(h.shoulder)}, локоть ${xyz(h.elbow)}, рукоять ${xyz(h.hold)}, ось ${xyz(h.dir)}`); }
  log(`самая большая ошибка подбора ${worst.toFixed(1)}, ${b.text()}`);
  bandSkin(b, res, log, { body: BODY });
  return res;
}
