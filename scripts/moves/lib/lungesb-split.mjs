// Выпады, в которых стопы не шагают: сплит-присед на месте, прыжки со сменой ног под грифом машины Смита; и выпад в сторону.
import { V, deg, lerp, s5, tempo } from './kit.mjs';
import { SIDES, cm, flip } from './body.mjs';
import { cycle } from './cycle.mjs';
import { FPS, curve, leap, loop, rise } from './jumps-air.mjs';
import { flow, footAt, footing, halve, legLevels, put as putLeg, reachOf, stride, sway } from './lunge-kit.mjs';
import { along, course } from './lunge-kit.mjs';
import { chest, deep, floorOf, kneeGap, kneeRow, legsApart, limit, pose, put, swing, under } from './lunges2-step.mjs';

const xyz = (p) => p.toArray().map(cm).join(' ');
/** Наклон бедра ноги s к полу, ° (минус — таз ниже колена). */
export const thighTilt = (b, s) => { const h = b.joint('thigh_' + s), k = b.joint('shin_' + s); return deg(Math.asin((h.y - k.y) / h.distanceTo(k))); };

/**
 * Сплит-присед: левая стопа впереди в нуле, правая сзади на носке, стопы не двигаются (для правой ноги впереди — отразить готовое: otherSide).
 * T — как у deep: hip, heel — задняя пятка внизу, shin, gap, lean: [стоя, внизу]; ещё up — задняя пятка стоя, open — сгиб передней ноги стоя, °.
 * set(first) ставит руки, load() — груз; keep() — что ходит по отвесу (по умолчанию центр тяжести): точка, её x — в середине, drift — насколько она сдвигается вдоль z к верхней точке.
 */
export function splitSquat(fig, log, { b, T, set = () => {}, load = () => [], keep, drift = 0, rhythm, levels, gear = () => [], track = () => ({}), grips = '' }) {
  const stay = { x: 0.1, z: 0, yaw: 6 }, what = keep ?? (() => b.com(load()));
  const torso = (u) => { b.pitch = lerp(T.lean[1], T.lean[0], u); b.spine = { ...b.spine, flexion: chest(lerp(...(T.spine ?? [0, -0.3]), u)) }; b.neck = { flexion: lerp(...(T.neck ?? [-2, -0.8]), u) }; };
  torso(0); b.hipsAt(V(0, 0.6, 0)); set(true);
  const { place, low, long } = deep(b, { stay, over: stay, T });
  place(); set();
  const front = pose(fig, stay), rear = (u) => pose(fig, { ...stay, z: -long }, lerp(T.heel, T.up ?? 48, u)), z0 = what().z, h = V(0, low, T.hip - long), rows = [], knee = [b.leg.l.shin.flexion, T.open ?? 24];
  let miss = 0;
  const body = (u) => {
    torso(u);
    let l, r;
    for (let i = 0; i < 6; i++) {
      b.hipsAt(h); h.y = under([limit(b, 'l', flip(front.p), lerp(...knee, u), h), limit(b, 'r', rear(u).p, 9, h)]); b.hipsAt(h);
      l = put(b, 'l', front); r = put(b, 'r', rear(u)); set();
      if (i < 5) { const p = what(); h.z += z0 + drift * u - p.z; h.x -= p.x; }
    }
    rows.push([r.knee, l.knee]);
    miss = Math.max(miss, r.miss, l.miss);
  };
  for (const u of [0, 0.5, 1]) { body(u); log(`u ${u}: таз ${xyz(b.hips())}, колени ${rows.at(-1).map((v) => v.toFixed(0)).join(' и ')}°, переднее ${xyz(b.joint('shin_l'))}, бедро ${thighTilt(b, 'l').toFixed(0)}° к полу, заднее до пола ${cm(kneeGap(b, 'r'))}, на передней ноге ${((b.com(load()).z + long - 0.1) / (long + b.arch(stay) - 0.1) * 100).toFixed(0)}%`); }
  const res = cycle(b, log, { rhythm: tempo(rhythm), grips, pose: (u) => { body(u); return track(); }, levels, gear });
  if (miss > 0.5) log(`НОГА НЕ ДОСТАЁТ ${miss.toFixed(1)} мм`);
  footing(b, res.frames, 0, log, { load }); floorOf(b, res.frames, log);
  return { ...res, long };
}

/**
 * Прыжки в выпаде, когда плечи ходят строго отвесно (гриф на направляющих): ноги меняются в воздухе. b — тело с грифом на спине, bar() — где гриф, share — его доля массы тела.
 * frames — кадров на прыжок, air — из них в воздухе, start — с какого кадра после отрыва начинается повтор. T — нижнее положение (см. deep), knee — самое прямое колено при отрыве, lift — дуга стопы в полёте.
 */
export function railJump(fig, log, { b, bar, share, frames, air, start, T, knee, lift, levels, gear }) {
  const P = frames / FPS, AIR = air / FPS, half = AIR / 2, D = 2 * P, stay = { x: 0.1, z: 0, yaw: 6 }, mod = (x, m) => ((x % m) + m) % m, com = () => b.com([[share, bar()]]);
  const lean = curve([[0, T.lean[0]], [P / 2, T.lean[1]]], P), torso = (t) => { b.pitch = lean(t); b.spine = { ...b.spine, flexion: chest(-0.5) }; b.neck = { flexion: -2.5 }; };
  // нижнее положение: левая впереди
  torso(P / 2); b.hipsAt(V(0, 0.6, 0));
  const { place, low, long } = deep(b, { stay, over: stay, T });
  place();
  const c = com(), z0 = bar().z, back = { ...stay, z: -long };
  log(`внизу: таз ${xyz(b.hips())}, шаг ${cm(long)} см, гриф ${xyz(bar())}, центр тяжести ${xyz(c)}, заднее колено до пола ${cm(kneeGap(b, 'r'))}, переднее бедро ${thighTilt(b, 'l').toFixed(0)}° к полу`);
  // пятка одной ноги за два прыжка: опора впереди, полёт, опора сзади, полёт. 0 — середина полёта перед опорой впереди
  const heel = curve([[0, 34], [half, 20], [half + 0.2, 0, 0], [P - half - 0.2, 0, 0], [P - half, 30], [P, 52], [P + half, 48], [P + P / 2, T.heel, 0], [D - half, 60]], D);
  const go = { lift, peak: 0.5, soft: 1, when: { z: [0, 1] } }, off = swing(fig, { ...go, from: stay, to: back, tilt: (k) => heel(k), air: [P - half, P + half] }), on = swing(fig, { ...go, from: back, to: stay, tilt: (k) => heel(k), air: [D - half, D + half] });
  const foot = (x) => { const t = mod(x, D); return t < half ? on(t + D) : t < P + P / 2 ? off(t) : on(t); };
  const legs = (t) => { const f = { l: foot(t), r: foot(t + P) }; return Object.fromEntries(SIDES.map((s) => [s, put(b, s, f[s])])); };
  const at = (t, y) => { torso(t); let l; for (let i = 0; i < 9; i++) { l = legs(t); const d = V(-b.hips().x, y - com().y, z0 - bar().z); if (d.length() < 2e-5) break; b.shift.add(d); } return legs(t); };
  // центр тяжести на отрыве и касании: выше всего, где обе ноги ещё чуть согнуты
  const top = (t) => halve((y) => { const l = at(t, y); return knee - Math.min(l.l.knee, l.r.knee); }, 0.7, 1.15), y0 = top(P - half - 1e-6), y1 = top(half + 1e-6) - 0.012;
  const height = curve([...leap(-half, AIR, y0, y1), [P / 2, c.y, 0, 8]], P);
  log(`отрыв ${cm(y0)}, касание ${cm(y1)} см, полёт ${AIR.toFixed(2)} с, прыжок на ${cm(rise(AIR))} см`);
  const rows = [], t0 = -half + start / FPS;
  let miss = 0;
  const res = loop(b, log, {
    rhythm: tempo([{ id: 'hold', dur: D }]), levels, gear: (frameList) => gear(frameList.map((f) => bar(f.world))),
    pose: (time) => { const l = at(time + t0, height(time + t0)); miss = Math.max(miss, l.l.miss, l.r.miss); rows.push([l.r.knee, l.l.knee]); const p = bar(); return { tracks: { bar: [Math.round(p.y * 1e4) / 1e4, Math.round(z0 * 1e4) / 1e4] } }; },
  });
  kneeRow(rows.slice(-res.frames.length), log, 2);
  if (miss > 0.5) log(`НОГА НЕ ДОСТАЁТ ${miss.toFixed(1)} мм`);
  floorOf(b, res.frames, log); legsApart(b, res.frames, log, 2);
  return res;
}

/**
 * Выпад в сторону с шагом: левая нога шагает влево и сгибается, правая стоит и остаётся прямой. set() ставит руки.
 * T: hip — высота таза внизу, knee — сгиб рабочего колена, straight — сгиб стоящей ноги, lean, yaw — носок рабочей стопы наружу, share — доля веса на рабочей ноге внизу.
 */
export function sideLunge(fig, log, { b, set, T, rhythm: list, levels, yaw = 6 }) {
  const W = 'l', S = 'r', rhythm = course(list), stay = { x: 0.1, z: 0, yaw }, over = b.arch(stay), mass = () => b.com();
  const lean = flow([[0, T.lean[0]], [0.5, lerp(...T.lean, 0.35)], [1, T.lean[1]]]);
  const trunk = (k) => { b.pitch = lean(k); b.spine = { flexion: [0, 0, 1, 1, 1].map((v) => v * lerp(...(T.spine ?? [0, 0.8]), k)) }; b.neck = { flexion: lerp(...(T.neck ?? [-0.5, -5]), k) }; };
  // стоя
  trunk(0);
  const h = V(0, 0.872, 0), first = footAt(fig, stay);
  b.hipsAt(h);
  for (let i = 0; i < 6; i++) { b.hipsAt(h); putLeg(b, S, first); putLeg(b, W, first); set(); h.z += over - mass().z; }
  const knee0 = putLeg(b, S, first).knee;
  // внизу: вторая нога прямая — отсюда место таза; колено рабочей согнуто на T.knee — отсюда ширина шага
  trunk(1);
  h.set(0.55, T.hip, h.z - 0.1);
  let wide = 0.85, knee, out = 0.4;
  const far = (joint, foot, bend) => { const dy = joint.y - foot.y, dz = joint.z - foot.z; return Math.sqrt(reachOf(bend) ** 2 - dy * dy - dz * dz); };
  for (let i = 0; i < 16; i++) {
    b.hipsAt(h);
    const s = first.p, w = footAt(fig, { ...stay, x: wide, yaw: T.yaw });
    h.x += s.x + far(b.joint('thigh_' + S), s, T.straight) - b.joint('thigh_' + S).x;
    wide = b.joint('thigh_' + W).x + far(b.joint('thigh_' + W), w.p, T.knee);
    putLeg(b, S, first); knee = putLeg(b, W, w, V(out, 0, 1)); set();
    out += (wide + 0.015 - b.joint('shin_' + W).x) * 3; // колено — над стопой
    h.z += over - mass().z;
  }
  const c1 = mass(), kj = b.joint('shin_' + W);
  log(`внизу: таз ${xyz(h)}, шаг ${cm(wide)}, колено ${knee.knee.toFixed(0)}° ${xyz(kj)}, бедро ${thighTilt(b, W).toFixed(0)}° к полу, голеностоп z ${cm(b.joint('foot_' + W).z)}, центр тяжести ${cm(c1.x)} ${cm(c1.z)}: на рабочей ноге ${((c1.x + stay.x) / (wide + stay.x) * 100).toFixed(0)}%, вынос ${out.toFixed(2)}`);
  // путь: рабочая стопа отрывается, тело само уходит вбок и встаёт на неё; вторая нога почти прямая — она и задаёт высоту таза
  const there = { ...stay, x: wide, yaw: T.yaw }, air = [0.07, 0.59], tilt = flow([[0, 0], [0.2, 13], [0.42, 6], [0.59, 6], [0.84, 0]]);
  const go = stride(fig, { from: stay, to: there, tilt, air, lift: 0.06, via: { x: [[0.5, -(0.1 + wide) / 2 + 0.1]] } }), pole = flow([[0.1, 0], [1, out]]), straight = flow([[0, knee0], [0.33, 27], [0.58, 27], [1, T.straight]]);
  // куда человек давит на пол: на стоящую ногу, пока вторая в воздухе, потом — на рабочую
  const push = [[0, 0], [0.06, -0.1], [0.45, -0.09], [0.57, wide], [0.73, wide], [0.89, c1.x], [1, c1.x]], cx = sway(along(rhythm, push), rhythm.total, 2.1), rows = [];
  let miss = 0;
  const body = (t) => {
    const k = rhythm.down(t), step = go(k);
    let s, w;
    trunk(k);
    for (let i = 0; i < 5; i++) {
      b.hipsAt(h);
      const a = b.joint('thigh_' + S);
      h.y += first.p.y + Math.sqrt(reachOf(straight(k)) ** 2 - (a.x - first.p.x) ** 2 - (a.z - first.p.z) ** 2) - a.y;
      b.hipsAt(h); s = putLeg(b, S, first); w = putLeg(b, W, step, V(pole(k), 0, 1)); set();
      const c = mass(); if (i < 4) { h.x += cx(t) - c.x; h.z += over - c.z; }
    }
    miss = Math.max(miss, s.miss, w.miss); rows.push([s.knee, w.knee]);
    return {};
  };
  h.set(0, 0.872, h.z);
  const res = cycle(b, log, { rhythm, pose: (_, t) => body(t), levels, gear: () => [] });
  kneeRow(rows.slice(-res.frames.length), log);
  if (miss > 0.5) log(`НОГА НЕ ДОСТАЁТ ${miss.toFixed(1)} мм`);
  footing(b, res.frames, 0, log, { load: () => [] });
  return { ...res, wide };
}
export { legLevels };
