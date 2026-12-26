// Растяжка шеи: наклон головы, руки на голове, на бедре, за спиной. Кисть на голове двигается вместе с ней.
import * as THREE from 'three';
import { V, deg, lerp, rad, round } from './kit.mjs';
import { lay } from '../../../src/body/gear/bands.ts';
import { SIDES, Y, Z, at, cm, elbowTo, facing, flip, flipQ, sign } from './body.mjs';
import { openHand, planted } from './hands.mjs';
import { between, layPalm, tangent, touch, wristOf } from './neck-hands.mjs';
import { LOOSE } from './posterior-arms.mjs';
import { limb } from './neck-skull.mjs';
import { cycle } from './cycle.mjs';
import { breath, hold, lowest } from './stretch-pose.mjs';
import { Skin } from './stretch-touch.mjs';
import { footTurn } from './asana-pose.mjs';

export const mix = (a, u) => (Array.isArray(a) ? (Array.isArray(a[0]) ? a[0].map((v, i) => lerp(v, a[1][i], u)) : lerp(a[0], a[1], u)) : a);
/** Направление или точка: [при u = 0, при u = 1] либо одно на всё движение. */
const dirOf = (a, u) => (Array.isArray(a) ? a[0].clone().lerp(a[1], u) : a);
/** Для левой руки всё задаётся так, будто она правая. */
const own = (s) => ({ v: (p) => (s === 'r' ? p : flip(p)), q: (q) => (s === 'r' ? q : flipQ(q)) });

/** Ладонь на голове: spot — { at, dir } для правой руки в осях головы; дальше кисть едет вместе с головой. pole и girdle — [u = 0, u = 1]. */
export function onHead(b, S, s, { at: spot, dir, pole, wrist = -20, girdle = {}, start = -40, sd = S.sd, rest, lim, turnTo = 10, ...more }, log) {
  const H = more.held ?? layPalm(b.fig, sd, { at: spot, dir, name: `${s} на голове`, ...more }, log), f = own(s), state = { worst: 0, H };
  b.fingers[s] = H.fingers;
  const put = (u, iters = 40) => {
    Object.assign(b.arm[s], { protraction: mix(girdle.protraction ?? 4, u), elevation: mix(girdle.elevation ?? 4, u) });
    const m = b.world()[S.joint], q = new THREE.Quaternion().setFromRotationMatrix(m), p = f.v(H.p.clone()).applyMatrix4(m), r = planted(b, s, { p, q: q.multiply(f.q(H.q)), pole: f.v(dirOf(pole, u)), wrist: mix(wrist, u), k: 60, rest: rest && ((h) => rest(h, u)), lim, turnTo }, { iters });
    state.worst = Math.max(state.worst, r.tilt); state.miss = Math.max(state.miss ?? 0, r.error);
    return r;
  };
  return { s, state, put, start(u) {
    const m = b.world()[S.joint];
    b.setArm(s, { flexion: 60, abduction: 60, elbow: 110, supination: -80 });
    b.aimAt(s, f.v(H.p.clone()).applyMatrix4(m), f.v(dirOf(pole, u)), start);
    put(u, 150);
  } };
}

/** Ладонь лежит на своём бедре: t — доля пути от таза к колену. */
export function onLap(b, s, { t = 0.56, turn = 0.55, pole = V(-0.75, 0.1, -1), side = -0.12, girdle = {} } = {}, log) {
  const m0 = b.world(), T = limb(b.fig, m0, /^(thigh|shin)(_ease\d)?_r/, b.joint('thigh_r', m0), b.joint('shin_r', m0)), f = own(s); // ноги стоят одинаково: левое бедро — отражение
  const L = layPalm(b.fig, T.sd, { at: T.at(t, V(side, 1, 0)), dir: T.d.clone().add(V(turn, 0, 0)), relax: [12, 14], spread: [-1, 0, 1, 2], calm: 2, name: `${s} на бедре` }, log), state = { worst: 0 };
  b.fingers[s] = L.fingers;
  const put = (u, iters = 40) => {
    Object.assign(b.arm[s], { protraction: mix(girdle.protraction ?? 0, u), elevation: mix(girdle.elevation ?? -2, u) });
    const r = planted(b, s, { p: f.v(L.p.clone()), q: f.q(L.q), pole: f.v(pole.clone()), wrist: -34, k: 60 }, { iters });
    state.worst = Math.max(state.worst, r.tilt); state.miss = Math.max(state.miss ?? 0, r.error);
    return r;
  };
  return { s, state, L, put, start(u) { b.setArm(s, { flexion: 10, abduction: 10, rotation: 0, elbow: 30, supination: -80 }); b.aimAt(s, f.v(L.p.clone()), f.v(pole.clone()), -70); put(u, 150); } };
}

/** Рука свободно висит вдоль тела; elevation — плечо тянется вниз. */
export function loose(b, s, { arm = {}, elevation = -3 } = {}) {
  const hand = openHand(b.fig, LOOSE);
  const put = (u) => { b.setArm(s, { flexion: 2, abduction: -5, rotation: -14, elbow: 14, supination: -72, hand: 0, deviation: 0, protraction: 0, ...arm, elevation: mix(elevation, u) }); return { error: 0, tilt: 0 }; };
  return { s, state: { worst: 0 }, put, start(u) { b.fingers[s] = hand.fingers; put(u); } };
}

/**
 * Руки в замке на затылке: правая кисть лежит на голове, левая — рядом с другой стороны, её пальцы ложатся в промежутки между пальцами правой.
 * az, y, turn — место и направление правой кисти (см. S.at и tangent), step — на сколько левая выше, м. Возвращает { r, l } для onHead({ held }).
 */
export function lock(fig, S, { az = 140, y = 0.045, turn = 78, step = 0.011, spread = [-9, -3, 3, 9] }, log) {
  const place = (h) => ({ at: S.at(az, h), dir: tangent(az, turn) }), r = layPalm(fig, S.sd, { ...place(y), spread, name: 'правая на затылке' }, log);
  // кожа правой кисти в осях головы: для левой это тоже опора
  const { world } = fig.pose(Object.fromEntries(Object.entries(r.fingers).map(([k, v]) => [k + '_r', v]))), part = fig.select(/^(hand|index_0\d|middle_0\d|ring_0\d|little_0\d|thumb_0\d)_r$/, undefined, 0.5), { P, N } = fig.surface(world, part);
  const m = new THREE.Matrix4().compose(r.p, r.q, V(1, 1, 1)).multiply(world[fig.rig.index.get('hand_r')].clone().invert()), v = V(0, 0, 0);
  for (let i = 0; i < P.length; i += 3) { v.fromArray(P, i).applyMatrix4(m).toArray(P, i); v.fromArray(N, i).transformDirection(m).toArray(N, i); }
  const skin = new Skin({ P, N }), sd = (x, h, z) => { const g = skin.gap(-x, h, z); return Math.min(S.sd(x, h, z), g < -0.02 ? -g : g); }; // левая кисть считается как правая, поэтому x отражён
  return { r, l: layPalm(fig, sd, { ...place(y + step), spread, relax: [2, 14], name: 'левая поверх пальцев правой' }, log) };
}

/** Кисть за спиной: тыльной стороной на пояснице, пальцы к другому боку. to — где сустав кисти, dir — куда пальцы; вдоль z её место находит кожа. */
export function behindBack(b, s, { to = V(-0.075, 1.13, -0.12), dir = V(1, 0.12, 0), pole = V(-1, 0, -1.2), wrist = 0, sink = 1.5, girdle = {} } = {}, log) {
  const { fig } = b, f = own(s), H = openHand(fig, LOOSE), state = { worst: 0 }, q = f.q(H.turn(V(0, 0.05, 1), dir)), p = f.v(to.clone()), P = pole;
  const mine = fig.select(new RegExp(`^(hand|index|middle|ring|little|thumb)\\w*_${s}`)), body = fig.select(/^(pelvis|spine)/, (_, n) => n[2] < 0.2);
  const put = (u, iters = 40) => {
    b.fingers[s] = H.fingers;
    Object.assign(b.arm[s], { protraction: mix(girdle.protraction ?? -4, u), elevation: mix(girdle.elevation ?? -3, u) });
    const r = planted(b, s, { p, q, pole: f.v(P.clone()), wrist, k: 60 }, { iters });
    state.worst = Math.max(state.worst, r.tilt); state.miss = Math.max(state.miss ?? 0, r.error);
    return r;
  };
  return { s, state, put, start(u) {
    b.setArm(s, { flexion: -25, abduction: 20, rotation: -60, elbow: 90, supination: -80 });
    b.aimAt(s, p, f.v(P.clone()), -90);
    put(u, 150);
    for (let i = 0; i < 6; i++) { const w = b.world(), low = new Skin(fig.surface(w, body)).low(fig.surface(w, mine).P); p.z -= (-sink - low) / 1000; put(u, 60); if (Math.abs(low + sink) < 0.3) break; }
    const w = b.world(), skin = new Skin(fig.surface(w, body)), fore = fig.select(new RegExp(`^(forearm|radius)(_ease\\d)?_${s}`));
    log(`кисть за спиной: до спины ${skin.low(fig.surface(w, mine).P).toFixed(1)} мм, предплечье ${skin.low(fig.surface(w, fore).P).toFixed(1)} мм, ${b.text(s)}, запястье ${wristOf(b, s).map((k) => k.toFixed(0)).join('/')}`);
  } };
}

/**
 * Руки, которые меняются: одна через макушку держит голову, другая свободно висит. spot — место ладони (для правой, в осях головы).
 * put(s, k): 1 — ладонь на голове и едет вместе с ней, 0 — рука опущена.
 */
export function swapArms(b, S, { at: spot, dir }, { pole }, log) {
  const { fig } = b, H = layPalm(fig, S.sd, { at: spot, dir }, log), low = openHand(fig, LOOSE).fingers, hang = {}, state = { worst: 0 };
  for (const n of ['thumb_01']) low[n] = { flexion: 0, abduction: 0, rotation: 0, ...low[n] };
  const DOWN = { flexion: 2, abduction: -5, rotation: -14, elbow: 14, supination: -72, hand: 0, deviation: 0, protraction: 0, elevation: -3 };
  b.setArm('r', DOWN);
  { const h = b.hand('r'), q = new THREE.Quaternion().setFromRotationMatrix(h.m); Object.assign(hang, { p: h.wrist.clone(), q, fingers: low }); }
  const poles = [V(-0.9, 0, -0.6), V(-1, -0.35, 0.15), pole], wrists = [0, -10, 25];
  const put = (s, k, iters = 40) => {
    const f = own(s), m = b.world()[S.joint], q = new THREE.Quaternion().setFromRotationMatrix(m), up = { p: H.p.clone().applyMatrix4(s === 'r' ? m : flipM(m)), fingers: H.fingers };
    up.q = (s === 'r' ? q : flipQ(q)).clone().multiply(H.q);
    const h = between(hang, up, { a: V(-0.12, 0.3, 0.36), b: V(-0.08, 0.34, 0.2), curl: 6 })(k), e = k < 0.5 ? [0, k * 2] : [1, k * 2 - 1], P = f.v(poles[e[0]].clone().lerp(poles[e[0] + 1], e[1]));
    b.fingers[s] = h.fingers;
    Object.assign(b.arm[s], { protraction: lerp(0, 4, k), elevation: lerp(-3, 8, k) });
    const p = f.v(h.p), near = Math.max(0, 1 - Math.min(k / 0.45, (1 - k) / 0.45)), turn = near * near * (3 - 2 * near); // у концов кисть стоит точно, в воздухе запястье идёт само
    const r = b.reach(s, (o) => [at(o.wrist, p), elbowTo(o, P, 60), facing(o.m, f.q(h.q), 2 + 10 * turn)], { iters, wrist: lerp(wrists[e[0]], wrists[e[0] + 1], e[1]), stiff: 0.3, lim: { hand: [-70, 60] } });
    const mine = new THREE.Quaternion().setFromRotationMatrix(b.hand(s).m);
    state.worst = Math.max(state.worst, b.plant(s, mine.slerp(f.q(h.q), turn)));
    return r;
  };
  return {
    put,
    start(pose, total) { b.setArm('r', DOWN); b.setArm('l', DOWN); for (let i = 0; i < 40; i++) pose((total * i) / 40 + total / 4); state.worst = 0; },
    finish(res) { touch(fig, S, res.frames, log, SIDES); clearance(b, res.frames, log); log(`доворот кистей ${state.worst.toFixed(0)}°`); return res; },
  };
}
/** Отражённое положение сустава: левая сторона становится правой. */
const flipM = (m) => { const p = V(0, 0, 0), q = new THREE.Quaternion(); m.decompose(p, q, V(0, 0, 0)); return new THREE.Matrix4().compose(flip(p), flipQ(q), V(1, 1, 1)); };

/** Кожа головы и шеи и участки рук: сколько между ними места, мм (издалека знак ненадёжен, поэтому берётся само расстояние). */
export function clearance(b, frames, log, { arms = SIDES } = {}) {
  const { fig } = b, head = fig.select(/^(neck|head)/), out = [];
  for (const s of arms) {
    const parts = { плечо: fig.select(new RegExp(`^upper_arm(_ease\\d)?_${s}`), (p) => p[1] < 1.27), предплечье: fig.select(new RegExp(`^(forearm|radius)(_ease\\d)?_${s}`), (p) => p[1] > 0.9), кисть: fig.select(new RegExp(`^(hand|index|middle|ring|little|thumb)\\w*_${s}`)) };
    for (const [name, part] of Object.entries(parts)) {
      let low = Infinity, when = 0;
      for (let i = 0; i < frames.length; i += 6) { const w = frames[i].world, skin = new Skin(fig.surface(w, head)), { P } = fig.surface(w, part); for (let k = 0; k < P.length; k += 3) { const g = skin.gap(P[k], P[k + 1], P[k + 2]) * 1000, d = g < -20 ? -g : g; if (d < low) { low = d; when = frames[i].t; } } }
      out.push(`${name} ${s} ${low.toFixed(1)} (${when.toFixed(1)} с)`);
    }
  }
  log(`до кожи головы и шеи, мм: ${out.join(', ')}`);
}

/** Сесть на пол: колени в стороны, стопы подошвами друг к другу. out — голеностопы от таза вперёд, м; floor — верх коврика. */
export function onFloor(b, { floor = 0.012, out = 0.42, lean = 4, spine = [1, 1, 1, 0, 0], pelvis = 0, sink = 0.012, slant = 8 } = {}, log) {
  const { fig } = b, n = V(-Math.cos(rad(slant)), Math.sin(rad(slant)), 0), q = footTurn(b, 'r', n, Z), low = lowest(fig, q);
  b.pitch = lean; b.pelvis = { flexion: pelvis }; b.spine = { flexion: spine };
  b.hipsAt(V(0, 0.12, 0));
  // подошвы касаются друг друга: самая близкая к середине точка стопы — на 1 мм от неё
  const part = fig.select(/^(foot|toes)_r/), a = fig.joint(fig.pose({}).world, 'foot_r'), v = V(0, 0, 0);
  let side = -Infinity;
  for (const i of part.ids) side = Math.max(side, v.fromArray(fig.rest.P, i * 3).sub(a).applyQuaternion(q).x);
  const p = V(-side - 0.001, floor - low - 0.002, out), seat = b.patch('floor seat', /^(pelvis|thigh)/, (k) => k[1] > 0.7);
  let leg;
  for (let i = 0; i < 6; i++) { leg = b.legTo('r', { p, q, pole: V(-1, 0.35, 0.1) }); b.mirror('r', ['leg']); b.shift.y -= b.gap(seat, Y, floor) + sink; }
  leg = b.legTo('r', { p, q, pole: V(-1, 0.35, 0.1) }); b.mirror('r', ['leg']);
  log(`сидит на полу: колено ${leg.knee.toFixed(0)}° на высоте ${cm(b.joint('shin_r').y)} см, не достаёт ${leg.miss.toFixed(1)} мм, таз ${cm(b.hips().y)}, плечи ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}, ниже всего ${(Math.min(...SIDES.map(() => b.gap(b.patch('all legs', /^(pelvis|thigh|shin|foot|toes)/), Y, floor))) * 1000).toFixed(1)} мм`);
  return b;
}

/** Удержание и спокойный выход: neck(u) ставит шею и верх спины, arms — руки, которые ставятся по порядку. */
export function stretch(b, S, log, { neck, arms, levels, gear, out = 1.8, back = out, rhythm = hold(out, back), pose: extra }) {
  const set = (u, t) => {
    const n = neck(u), air = -0.4 * breath(t);
    const spine = { flexion: [0, 0, 0, 0, 0], ...n.spine };
    b.spine = { ...spine, flexion: spine.flexion.map((v, i) => v + (i > 2 ? air : 0)) };
    b.neck = n.neck;
  };
  const pose = (u, t) => { set(u, t); for (const a of arms) a.put(u); return extra?.(u, t) ?? {}; };
  set(1, 0);
  for (const a of arms) a.start(1);
  for (let i = 0; i < 4; i++) pose(1, 0);
  for (const a of arms) Object.assign(a.state, { worst: 0, miss: 0 });
  const res = cycle(b, log, { rhythm, pose, levels, gear: () => gear });
  const held = arms.filter((a) => a.state.H).map((a) => a.s);
  if (held.length) touch(b.fig, S, res.frames, log, held);
  clearance(b, res.frames, log);
  for (const u of [1, 0]) {
    for (let i = 0; i < 2; i++) pose(u, 0);
    for (const s of SIDES) { const h = b.hand(s); log(`u ${u} ${s}: плечо ${h.shoulder.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, кисть ${h.wrist.toArray().map(cm).join(' ')}, запястье ${wristOf(b, s).map((v) => v.toFixed(0)).join('/')}, ${b.text(s)}`); }
  }
  log(`доворот кистей: ${arms.map((a) => `${a.s} ${a.state.worst.toFixed(0)}° (ошибка ${(a.state.miss ?? 0).toFixed(1)})`).join(', ')}`);
  return res;
}
/** Кожа головы под полотенцем: строки — высоты вокруг y (над суставом головы), столбцы — углы от лица к левому уху; мм от оси головы. */
export function headSkin(S, y, { rows = 7, step = 0.02, angles = 36 } = {}) {
  return { step, r: Array.from({ length: rows }, (_, i) => Array.from({ length: angles }, (_, k) => { const { p } = S.at(-360 * k / angles, y + (i - (rows - 1) / 2) * step); return round(Math.hypot(p.x, p.z - S.mid.z) * 1000, 10); })) };
}
/** Ось полотенца в этом кадре: точка на оси головы и её поворот. */
export function towelTrack(m, S, y) {
  const p = V(0, y, S.mid.z).applyMatrix4(m), q = new THREE.Quaternion().setFromRotationMatrix(m);
  return [...p.toArray().map((v) => round(v)), ...q.toArray().map((v) => round(v, 1e5))];
}
/** Длина натянутого полотенца между кулаками: по кадру, где руки дальше всего. */
export function towelLength(skin, { width, thick }, tracks) {
  let most = 0;
  tracks.grip.forEach((g, i) => { const { length } = lay({ over: [{ fist: 'r' }, { track: 'towel', skin }, { fist: 'l' }], width, thick, rest: 9 }, { at: { towel: tracks.towel[i] }, grip: { p: V(...g.slice(0, 3)), q: new THREE.Quaternion(...g.slice(3)) } }); most = Math.max(most, length); });
  return round(most);
}
export { deg, V, Y, at, elbowTo, lerp, rad, sign, flip, flipQ, SIDES, breath, hold };
