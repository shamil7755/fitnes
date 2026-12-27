// Ходьба с тяжёлым снарядом: тело на экране стоит, полоса под ним едет назад — прямо или по кругу. Шаг — тот же, что в traps-walk.mjs.
import * as THREE from 'three';
import { V, lerp, round, s5, tempo } from './kit.mjs';
import { SIDES, Y, along, at, cm, elbowTo, sign } from './body.mjs';
import { cycle } from './cycle.mjs';
import { gait } from './traps-walk.mjs';

const TAU = Math.PI * 2, mod1 = (x) => x - Math.floor(x);
/** Угол на круге для путей снаряда: так счёт не прыгает на стыке повтора. */
export const onCircle = (a) => [round(Math.cos(a), 1e5), round(Math.sin(a), 1e5)];

/**
 * strides двойных шагов по period секунд. walk — походка (см. gait), hip — высота таза от пола, bob, sway — его ход вверх и вбок, turn и drop — поворот и наклон таза, °; спина их гасит.
 * ring — { R, z }: человек идёт по кругу, ось которого слева от него на расстоянии R (на уровне z): стопы идут по дугам вместе с полосой.
 * arms(b, f, t) ставит руки и снаряд → { at, tracks }. Пути: belt — полоса, полный оборот — двойной шаг.
 */
export function march(b, log, { walk, period, strides, first = 0, hip, z = 0, bob = 0.005, sway = 0.014, turn = 3, drop = 1.4, lean = 2, spine = [0, 0, 0, 0, 0], neck = 0, look = 0, breath = 0.3, ring = null, arms, levels, gear, grips = 'rl' }) {
  const foot = gait(b.fig, walk), wave = (f) => Math.sin(TAU * f), seen = { miss: 0, knee: [], slip: 0 }, total = period * strides, rhythm = tempo([{ id: 'hold', dur: total }]), way = walk.step * 2;
  // стопа развёрнута наружу, но едет строго назад вместе с полосой: вбок она сдвигается только своим перекатом
  const duty = walk.duty ?? 0.6, yaw = ((walk.yaw ?? 6) * Math.PI) / 180, rolled = (f, pz) => (pz + way * (f - (walk.ahead ?? 0.245))) / Math.cos(yaw), ends = [rolled(0, foot(0).p.z), rolled(duty, foot(duty).p.z)];
  /** Прямой шаг, свёрнутый в дугу: путь вперёд — угол вокруг оси. */
  const curl = (k0, f0, s) => {
    const f = mod1(f0), roll = f <= duty ? rolled(f, k0.p.z) : lerp(ends[1], ends[0], s5((f - duty) / (1 - duty))), k = { ...k0, p: V(sign(s) * ((walk.width ?? 0.07) + Math.sin(yaw) * roll), k0.p.y, k0.p.z) };
    if (!ring) return { ...k, p: k.p.clone().add(V(0, 0, z)) };
    const a = (k.p.z + z - ring.z) / ring.R, r = ring.R - k.p.x, q = new THREE.Quaternion().setFromAxisAngle(Y, a);
    return { ...k, p: V(ring.R - r * Math.cos(a), k.p.y, ring.z + r * Math.sin(a)), q: q.clone().multiply(k.q), toes: q.clone().multiply(k.toes), pole: k.pole.clone().applyQuaternion(q) };
  };
  const pose = (_, t) => {
    const f = first + t / period, mid = ((walk.duty ?? 0.6) - 0.5) / 2, r = turn * wave(f + 0.25), l = drop * wave(f + 0.05), air = breath * wave(t / total);
    b.pitch = lean;
    b.pelvis = { rotation: r, side_bend: l };
    b.spine = { flexion: spine.map((v, i) => v - (i > 1 ? air / 3 : 0)), rotation: -r * 1.15 / 5, side_bend: -l / 5 };
    b.neck = { flexion: neck, rotation: r * 0.05 + look };
    b.hipsAt(V(-sway * wave(f - mid), hip + (walk.floor ?? 0) - bob * Math.cos(2 * TAU * (f - mid)), z));
    for (const s of SIDES) { const g = s === 'r' ? f : f + 0.5, { knee, miss } = b.legTo(s, curl(foot(g, s), g, s)); seen.miss = Math.max(seen.miss, miss); if (s === 'r') seen.knee.push([mod1(f), knee]); }
    const out = arms(b, f, t) ?? {};
    return { ...out, tracks: { ...out.tracks, belt: onCircle(TAU * t / period) } };
  };
  const res = cycle(b, log, { rhythm, levels, gear, grips, pose });
  const knees = [...new Map(seen.knee.map(([f, k]) => [f.toFixed(2), k])).entries()].sort((p, q) => p[0] - q[0]).filter((_, i) => i % 2 === 0);
  log(`шаг ${cm(walk.step)} см за ${(period / 2).toFixed(2)} с (${(way / period).toFixed(2)} м/с), колено по циклу: ${knees.map(([f, k]) => `${f} ${k.toFixed(0)}°`).join(', ')}${seen.miss > 0.5 ? `, НОГА НЕ ДОСТАЁТ ${seen.miss.toFixed(0)} мм` : ''}; центр тяжести ${cm(b.com().z)}`);
  // основание пальцев опорной стопы неподвижно относительно полосы
  const n = Math.round(period * 15);
  let was = null;
  for (let i = 0; i <= n; i++) {
    const f = mod1(first + i / n), p = b.joint('toes_r', res.frames[i % res.frames.length].world), on = f >= (walk.flat ?? 0.1) && f <= (walk.duty ?? 0.6), a = way * f / (ring?.R ?? 1), k = on ? (ring ? p.sub(V(ring.R, 0, ring.z)).applyAxisAngle(Y, a) : p.add(V(0, 0, way * f))) : null;
    if (k && was) seen.slip = Math.max(seen.slip, k.distanceTo(was) * 1000);
    was = k;
  }
  log(`опорная стопа скользит до ${seen.slip.toFixed(1)} мм за кадр`);
  return res;
}

/**
 * Прямые руки держат жёсткую раму: рукояти вдоль стоп на half от середины, ahead — на сколько рама впереди плеч, bend — сгиб локтя.
 * Возвращает arms для march: пути — grips и frame [x, y, z] середины между рукоятями.
 */
export function carried({ half, ahead = 0.015, bend = 6, iters = 40 }) {
  let first = true;
  return (b) => {
    const S = SIDES.map((s) => b.joint('upper_arm_' + s)), x = (S[0].x + S[1].x) / 2, z = (S[0].z + S[1].z) / 2 + ahead, lim = { hand: [-32, 32] }, to = {};
    const hold = (s, h, p) => [at(h.hold, p), along(h.dir, V(0, 0, -1)), elbowTo(h, V(sign(s) * 0.6, 0, -0.8), 120)];
    // сначала каждая рука находит высоту сама, потом обе берутся за рукояти на одной высоте
    const own = SIDES.map((s, i) => { const p = V(x + sign(s) * half, S[i].y - 0.59, z), q = p.clone(); return p.y + b.reach(s, (h, [d]) => [hold(s, h, q.copy(p).setY(p.y + d)), (h.a.elbow - bend) * 3], { extra: [[0, -0.2, 0.2]], iters: first ? 200 : iters, lim }).extra[0]; }), y = Math.max(...own);
    for (const s of SIDES) { const p = V(x + sign(s) * half, y, z); b.reach(s, (h) => [hold(s, h, p), (h.a.elbow - bend) * 0.05], { iters, stiff: 4, lim }); to[s] = p; }
    first = false;
    return { at: to, tracks: { frame: [x, y, z].map((v) => round(v)) } };
  };
}
