// Баттерфляй, на спине и брасс для пловца из swim.mjs: каждый стиль — функция от доли цикла, поэтому их можно соединять в одном показе (relay).
import * as THREE from 'three';
import { V, round } from './kit.mjs';
import { SIDES, X, Y, Z, spin } from './body.mjs';
import { loop } from './gait.mjs';
import { LEVEL, TAU, path, soft, wave } from './swim.mjs';

// ---------- баттерфляй ----------
// Доля цикла: 0 — кисти входят в воду, 0.24 — захват, 0.41 — кисти под грудью, 0.56 — у бёдер, 0.62 — вышли из воды, дальше пронос над водой.
const FLY = {
  hand: path([[0, 0.17, -0.03, 1.01], [0.07, 0.2, -0.1, 1.05], [0.15, 0.31, -0.17, 0.98], [0.24, 0.35, -0.32, 0.81], [0.33, 0.24, -0.44, 0.6], [0.41, 0.14, -0.46, 0.4], [0.49, 0.17, -0.36, 0.17], [0.56, 0.29, -0.14, 0.03], [0.62, 0.44, 0.03, 0.05], [0.7, 0.62, 0.1, 0.29], [0.79, 0.62, 0.14, 0.64], [0.88, 0.42, 0.11, 0.89], [0.95, 0.24, 0.04, 0.99]]),
  pole: path([[0, 0.7, 0.75, 0], [0.12, 0.7, 0.8, 0.1], [0.24, 0.8, 0.65, 0.2], [0.35, 0.95, 0.35, 0.1], [0.48, 0.8, 0.6, -0.2], [0.58, 0.5, 1, -0.2], [0.7, 0.1, 1, -0.1], [0.82, 0.2, 1, 0.1], [0.92, 0.5, 0.9, 0.05]]),
  face: path([[0, 0.5, -0.9, 0], [0.1, 0.6, -0.8, -0.1], [0.22, 0.3, -0.5, -0.9], [0.33, -0.3, -0.1, -1], [0.43, -0.1, 0.05, -1], [0.54, 0.1, 0.15, -1], [0.61, -0.3, 0.2, -0.9], [0.72, 0, -0.1, -1], [0.84, 0.1, -0.5, -0.9], [0.94, 0.4, -0.9, -0.2]]),
  // грудь и таз: на сколько ° приподняты к голове; таз — ещё и на сколько метров выше обычного
  chest: loop([[0, -5], [0.07, -12], [0.16, -10], [0.28, 3], [0.4, 14], [0.5, 20], [0.6, 20], [0.7, 14], [0.8, 7], [0.9, 1]]),
  pelvis: loop([[0, -3], [0.08, -8], [0.2, -1], [0.33, 5], [0.44, 5], [0.55, 1], [0.68, 4], [0.82, 5], [0.92, 2]]),
  rise: loop([[0, 0.03], [0.08, 0.045], [0.2, 0.01], [0.34, -0.025], [0.45, -0.015], [0.55, 0.012], [0.68, -0.015], [0.82, -0.025], [0.92, 0]]),
  // куда смотрит лицо: 0 — прямо вниз, 90 — вперёд
  look: loop([[0, -10], [0.12, -8], [0.24, 2], [0.34, 22], [0.43, 52], [0.52, 66], [0.6, 58], [0.68, 32], [0.77, 2], [0.88, -10]]),
  // ноги: сгиб бедра (плюс — вниз) и колена; удары — под вход и под конец гребка
  thigh: loop([[0.03, 25], [0.1, 22], [0.2, 2], [0.28, -8], [0.36, -4], [0.43, 6], [0.52, 16], [0.58, 15], [0.68, 0], [0.76, -9], [0.85, -2], [0.93, 14]]),
  knee: loop([[0.03, 10], [0.09, 4], [0.2, 4], [0.29, 12], [0.38, 42], [0.43, 48], [0.51, 14], [0.57, 4], [0.67, 4], [0.76, 13], [0.85, 39], [0.91, 44], [0.97, 26]]),
};
/** Баттерфляй в доле цикла f; size — насколько велика волна (0 — тело вытянуто). */
export function fly(S, f, size = 1) {
  const { b } = S, chest = FLY.chest(f) * size, pelvis = FLY.pelvis(f) * size, look = FLY.look(f) * size;
  S.axes(88 - pelvis);
  b.pelvis = {};
  b.spine = { flexion: [0.7, 0.9, 1.1, 1.2, 1.1].map((k) => (-(chest - pelvis) / 5) * k) };
  b.neck = { flexion: -(look - chest) / 3 };
  for (const s of SIDES) b.leg[s] = { thigh: { flexion: 3 + FLY.thigh(f) * size, abduction: 1.5, rotation: -9 }, shin: { flexion: 4 + FLY.knee(f) * size }, foot: { dorsiflexion: -40, inversion: 7 }, toes: { extension: -8 } };
  S.float(FLY.rise(f) * size - 0.015);
  const [o, y, z] = FLY.hand(f), [po, py, pz] = FLY.pole(f), [fo, fy, fz] = FLY.face(f), long = Math.max(0, wave(f, 0.03));
  S.arm('r', { P: V(-o, LEVEL + y, z - (0.008 + 0.016 * (1 - size)) * long), pole: V(-po, py, pz), face: V(-fo, fy, fz), girdle: { elevation: -2 + 14 * long, protraction: 5 * long } });
  b.mirror('r', ['arm']);
}

// ---------- на спине ----------
const BACK = {
  hand: path([[0, 0.2, -0.05, 1.062], [0.09, 0.29, -0.17, 1.0], [0.2, 0.46, -0.24, 0.74], [0.31, 0.47, -0.23, 0.46], [0.41, 0.35, -0.24, 0.21], [0.49, 0.25, -0.2, 0.05], [0.57, 0.23, -0.05, 0.0], [0.65, 0.22, 0.2, 0.05], [0.74, 0.21, 0.44, 0.26], [0.83, 0.2, 0.49, 0.6], [0.92, 0.19, 0.275, 0.94]]),
  pole: path([[0, 1, -0.5, 0], [0.2, 0.3, -1, -0.2], [0.4, 0.3, -1, -0.1], [0.55, 1, -0.5, 0], [0.75, 1, -0.1, 0], [0.9, 1, -0.2, 0]]),
  face: path([[0.03, 0.9, -0.3, -0.35], [0.12, 0.7, -0.5, -0.6], [0.28, 0.1, -0.1, -1], [0.42, -0.1, -0.5, -1], [0.5, -0.2, -1, -0.2], [0.58, -1, -0.2, -0.2], [0.68, -0.8, 0, -0.6], [0.77, -0.2, 0, -1], [0.88, 0.45, 0, -0.85], [0.97, 0.9, -0.2, -0.4]]),
};
/** На спине, головой к +z: g — доля гребка { r, l }, beat — удары ногами; size — насколько велики качание и удары. */
export function back(S, g, beat, size = 1) {
  const { b } = S, c = (x) => wave(x, 0.2), roll = (c(g.r) - c(g.l)) / 2, hips = 14 * roll, chest = 29 * roll, down = 2 * S.axis;
  S.kick(beat, { thigh: [2 + 6 * size, 10 * size], knee: [6 + 10 * size, 13 * size] });
  S.axes(86, 180, -hips);
  b.pelvis = {}; b.spine = { flexion: 0.8, rotation: -(chest - hips) / 5 }; b.neck = { flexion: 4, rotation: chest / 3 };
  S.float(-0.01);
  for (const s of SIDES) {
    const [o, y, z] = BACK.hand(g[s]), [po, py, pz] = BACK.pole(g[s]), [fo, fy, fz] = BACK.face(g[s]), long = Math.max(0, wave(g[s], 0));
    // путь записан в мире, а рука считается в осях лежащего на груди: перевернуть вокруг оси тела
    S.arm(s, { P: V(-o, down - LEVEL - y, z), pole: V(-po, -py, pz), face: V(-fo, -fy, fz), bend: 90 - 80 * Math.max(0, wave(g[s], 0.82)) ** 0.7, girdle: { elevation: -2 + 12 * long }, lim: { supination: [-158, 0] } });
  }
}

// ---------- брасс ----------
/** Поворот стопы: куда смотрит носок и куда — её верх. Для правой. */
const sole = (toe, up) => { const z = toe.clone().normalize(), y = up.clone().addScaledVector(z, -up.dot(z)).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z)); };
/** Замкнутый путь поворотов через [[доля, поворот], …]: сглажен между соседями. */
const turns = (keys) => (f0) => {
  const f = ((f0 % 1) + 1) % 1, n = keys.length;
  let i = keys.findLastIndex((k) => k[0] <= f);
  if (i < 0) i = n - 1;
  const a = keys[i], b = keys[(i + 1) % n], x = (((f - a[0]) % 1) + 1) % 1, len = (((b[0] - a[0]) % 1) + 1) % 1 || 1, u = x / len;
  return a[1].clone().slerp(b[1], u * u * (3 - 2 * u));
};
const LONG = sole(V(-0.12, -0.35, -1), V(0, -1, 0.3)), OUT = sole(V(-1, -0.25, -0.1), V(0.1, -0.35, 1));
const BREAST = {
  lift: loop([[0, 0], [0.12, 0], [0.24, 0.12], [0.4, 0.92], [0.46, 1], [0.6, 0.3], [0.72, 0], [0.88, 0]]),
  hand: path([[0, 0.105, -0.14, 1.055], [0.12, 0.13, -0.15, 1.05], [0.24, 0.32, -0.2, 0.9], [0.33, 0.41, -0.29, 0.7], [0.4, 0.25, -0.36, 0.6], [0.46, 0.165, -0.27, 0.64], [0.54, 0.145, -0.15, 0.78], [0.64, 0.115, -0.12, 0.97], [0.8, 0.1, -0.13, 1.065]]),
  pole: path([[0, 0.85, 0.4, 0], [0.24, 0.8, 0.6, 0], [0.34, 0.8, 0.6, -0.1], [0.44, 0.8, -0.5, -0.4], [0.56, 0.8, -0.45, -0.2], [0.75, 0.9, 0.15, 0]]),
  face: path([[0, 0.1, -1, 0], [0.14, 0.7, -0.7, -0.1], [0.28, 0.3, -0.5, -0.9], [0.37, -0.7, -0.3, -0.7], [0.46, -0.9, -0.4, 0], [0.58, -0.3, -1, 0], [0.75, 0, -1, 0]]),
  foot: path([[0, 0.07, -0.02, -0.81], [0.2, 0.07, -0.03, -0.81], [0.36, 0.08, 0.0, -0.75], [0.47, 0.13, 0.05, -0.56], [0.56, 0.21, 0.04, -0.4], [0.62, 0.35, -0.02, -0.42], [0.69, 0.42, -0.08, -0.59], [0.76, 0.25, -0.08, -0.76], [0.84, 0.09, -0.03, -0.81]]),
  knee: path([[0, 0.1, -1, 0], [0.36, 0.25, -1, 0.1], [0.5, 0.6, -0.9, 0.3], [0.62, 0.7, -0.8, 0.4], [0.74, 0.6, -0.9, 0.1], [0.86, 0.15, -1, 0]]),
  ankle: turns([[0.02, LONG], [0.36, LONG], [0.6, OUT], [0.68, OUT], [0.82, LONG]]),
};
/** Брасс в доле цикла f: 0 — скольжение, 0.4 — вдох, 0.65 — толчок ногами. */
export function breast(S, f) {
  const { b } = S, k = BREAST.lift(f);
  S.axes(88 - 17 * k);
  b.pelvis = {}; b.spine = { flexion: [-1.5, -2, -2, -2, -2].map((v) => v * k) }; b.neck = { flexion: -3 - 7 * k };
  S.float(-0.02 - 0.03 * k);
  const h = b.hips(), [o, y, z] = BREAST.foot(f), [ko, ky, kz] = BREAST.knee(f), r = b.legTo('r', { p: V(-o, h.y + y, z), q: BREAST.ankle(f), pole: V(-ko, ky, kz) });
  S.seen.leg = Math.max(S.seen.leg, r.miss);
  b.mirror('r', ['leg']);
  const [ho, hy, hz] = BREAST.hand(f), [po, py, pz] = BREAST.pole(f), [fo, fy, fz] = BREAST.face(f), far = Math.max(0, wave(f, 0.92));
  S.arm('r', { P: V(-ho, LEVEL + hy, hz), pole: V(-po, py, pz), face: V(-fo, fy, fz), ahead: 5, girdle: { elevation: -1 + 12 * far, protraction: 5 * far } });
  b.mirror('r', ['arm']);
}

// ---------- несколько стилей подряд ----------
const ONE = new THREE.Quaternion();
/**
 * Показ из нескольких расчётов: parts — [{ S, from, to, pose(t), roll }], секунды; отрезки соседей перекрываются, и там позы смешиваются по суставам.
 * roll — на сколько ° тело перекатывается вокруг длинной оси, входя в этот отрезок (знак — в какую сторону). Повтор замкнут: последний отрезок может заходить за total.
 * start — с какой секунды начинается показ (она же — картинка в списке); phases — от нулевой секунды, первый отрезок потом делится на начало и конец повтора.
 */
export function relay(fig, log, { total, fps = 20, parts, phases, start = 0, speed, levels, gear, water, fit }) {
  const n = Math.round(total * fps), { rig } = fig, count = parts.length;
  if (Math.abs(n / fps - total) > 1e-6) throw new Error('повтор не делится на кадры');
  const pose = (p, x) => { p.S.now = x; p.pose(x); const { q, world } = fig.pose(p.S.b.angles(), p.S.b.shift); return { q, hips: p.S.b.hips(world) }; };
  // разгон: у каждого отрезка руки должны прийти в начало плавно
  const frames = Array.from({ length: n }, () => ({ list: [] }));
  parts.forEach((p, k) => {
    for (let i = -Math.round(fps * 0.8); i < 0; i++) p.pose(Math.max(0, i / fps));
    p.S.fresh();
    for (let i = 0; i / fps <= p.to - p.from + 1e-9; i++) { const f = (Math.round(p.from * fps) + i + n) % n; frames[f].list.push({ k, x: i / fps, ...pose(p, i / fps) }); }
    const { miss, when, elbow, hand, sup, leg } = p.S.seen, say = (l) => l.map((v) => v.toFixed(0)).join('…');
    log(`отрезок ${k + 1}: кисть от пути до ${miss.toFixed(1)} мм${miss > 3 ? ` (на ${when.toFixed(2)} с отрезка)` : ''}, локоть ${say(elbow)}°, запястье ${say(hand)}°, предплечье ${say(sup)}°${leg > 1 ? `, НОГА НЕ ДОСТАЁТ ${leg.toFixed(0)} мм` : ''}`);
  });
  const all = frames.map(({ list }, i) => {
    if (!list.length || list.length > 2) throw new Error(`в ${(i / fps).toFixed(2)} с расчётов: ${list.length}`);
    const [a, b] = list.length < 2 ? [list[0], null] : (list[0].k + 1) % count === list[1].k ? list : [list[1], list[0]];
    let q = a.q, hips = a.hips;
    if (b) {
      const part = parts[b.k], before = parts[a.k], over = before.to - before.from - (a.x - b.x), u = soft(b.x / over), roll = part.roll ?? 0; // over — длина перехода
      const qa = a.q[0].clone().premultiply(spin(Z, roll * u)), qb = b.q[0].clone().premultiply(spin(Z, -roll * (1 - u)));
      q = a.q.map((v, j) => (j ? v.clone().slerp(b.q[j], u) : qa.slerp(qb, u)));
      for (const j of rig.joints) if (j.ease) q[j.i].slerpQuaternions(ONE, q[j.ease.of], j.ease.share);
      hips = a.hips.clone().lerp(b.hips, u);
    }
    const w = rig.world(q), h = ['thigh_r', 'thigh_l'].map((s) => fig.joint(w, s)), shift = hips.clone().sub(h[0].add(h[1]).multiplyScalar(0.5));
    return { q, shift, world: rig.world(q, shift) };
  }), first = Math.round(start * fps), out = all.map((_, i) => ({ t: i / fps, ...all[(i + first) % n] }));
  let jump = 0, where = '';
  for (let i = 0; i < n; i++) for (const j of rig.joints) {
    const [a, b, c] = [0, 1, 2].map((e) => out[(i + e) % n].world[j.i].elements), e = [12, 13, 14].reduce((s, k) => s + (a[k] - 2 * b[k] + c[k]) ** 2, 0) ** 0.5 * 1000;
    if (e > jump) { jump = e; where = `${j.name} на ${(((i + 1) % n) / fps).toFixed(2)} с`; }
  }
  log(`кадров ${n}, самый резкий сдвиг ${jump.toFixed(1)} мм (${where})`);
  let from = 0;
  const own = start ? [{ ...phases[0], dur: phases[0].dur - start }, ...phases.slice(1), { ...phases[0], dur: start }] : phases, list = own.map((p) => ({ id: p.id, from: round(from), to: round(from += p.dur) }));
  if (Math.abs(from - total) > 2e-3) throw new Error(`отрезки не закрывают повтор: ${from} и ${total}`);
  list.at(-1).to = round(total);
  const belt = out.map((_, i) => { const a = (TAU * i) / n; return [round(Math.cos(a), 1e5), round(Math.sin(a), 1e5)]; });
  return { frames: out, tempo: { total, phases: list, u: () => 1 }, extra: { fps, tracks: { belt }, levels, gear: [{ kind: 'water', level: LEVEL, length: 2.7, width: 1.5, loop: round(speed * total), z: 0.12, ...water }, ...(gear ?? [])], ...(fit ? { fit } : {}) } };
}
export { X, Y, Z };
