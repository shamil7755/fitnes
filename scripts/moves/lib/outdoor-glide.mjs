// Коньковый шаг: ролики, коньки, лыжи. Человек остаётся на месте, а дорога, лёд или снег едут под ним назад со скоростью speed.
// Опорный конёк катится только вдоль себя: стоит он под углом yaw к пути, поэтому сам собой уходит наружу, и толчок получается вбок, а не назад.
// Правая нога считается для времени t (0 — касание), левая — то же самое, но отражённое и на полцикла позже.
import * as THREE from 'three';
import { V, deg, rad, round } from './kit.mjs';
import { Body, SIDES, Y, cm, flip, flipQ, spin } from './body.mjs';
import { clamped } from './walks-drill.mjs';
import { curve } from './jumps-air.mjs';
import { SOFT } from './gait.mjs';
import { bootTracks, soleOf } from './outdoor-boot.mjs';

const TAU = Math.PI * 2;
export const wave = (f, at = 0) => Math.cos(TAU * (f - at));
const mod = (t, T) => ((t % T) + T) % T;

/** Конёк стоит на опоре в точке c: yaw — носок наружу, roll — верх стопы наклонён к середине, pitch — носок вниз, °; drop — от подошвы до опоры. Для правой ноги. */
export function onEdge(fig, { c, yaw, roll = 0, pitch = 0, drop }) {
  const sole = soleOf(fig), d = V(-Math.sin(rad(yaw)), 0, Math.cos(rad(yaw))), side = Y.clone().cross(d), q0 = spin(Y, sole.yaw - yaw);
  const R = new THREE.Quaternion().setFromAxisAngle(d, rad(-roll)).multiply(new THREE.Quaternion().setFromAxisAngle(side, rad(pitch)));
  return { p: V(0, drop + sole.lift, 0).applyQuaternion(R).add(c), q: R.clone().multiply(q0), d: d.clone().applyQuaternion(R), up: V(0, 1, 0).applyQuaternion(R) };
}

/**
 * spec:
 *   period — секунд на два шага, speed — м/с, off — доля цикла, в которой нога отрывается; ground — высота опоры, drop — от подошвы до неё (лезвие, колёса, лыжа);
 *   start — где конёк касается опоры: [наружу от середины пути, вдоль]; yaw и along — кривые за время опоры: [[доля опоры, значение], …] — разворот носка, ° и где стопа вдоль пути, м;
 *   swing — мах: [[доля маха, наружу, вдоль, высота, разворот, носок вниз], …]; наружу — от середины пути;
 *   sway — [размах, доля цикла, в которой таз посередине и идёт на правую ногу]; height — [[доля полуцикла, высота таза], …];
 *   trunk(f) — { pitch, roll, yaw, spine, twist, look }; arms(f, s) — углы для setArm (у левой своя доля); after(b, t, s…) — что сделать после ног (палки): возвращает { at, tracks };
 *   from — с какого времени показ, cycles, fps.
 */
export function skate(fig, log, spec) {
  const { period: T, speed: v, off, ground, drop, start, yaw, along, swing, sway, height, trunk, arms, hands = SOFT, after, from = 0, cycles = 1, fps = 30, levels, gear, edge = 1 } = spec;
  const b = new Body(fig), t1 = off * T, d = 1e-3, J = (n) => fig.rig.joints[fig.rig.index.get(n)].offset, half = Math.abs(J('thigh_r').x), full = J('shin_r').length() + J('foot_r').length();
  for (const s of SIDES) b.fingers[s] = hands;
  const keyed = (k) => curve(k.map(([f, ...r]) => [f * t1, ...r])), th = keyed(yaw), z = keyed(along), dz = (t) => (z(Math.min(t1, t + d)) - z(Math.max(0, t - d))) / (Math.min(t1, t + d) - Math.max(0, t - d));
  // уход наружу: без проскальзывания поперёк
  const N = 400, out = [start[0]];
  for (let i = 0; i < N; i++) { const t = (t1 * (i + 0.5)) / N; out.push(out[i] + Math.tan(rad(th(t))) * (v + dz(t)) * (t1 / N)); }
  const o = (t) => { const x = Math.min(N - 1e-6, Math.max(0, (t / t1) * N)), i = Math.floor(x); return out[i] + (out[i + 1] - out[i]) * (x - i); };
  const up = curve(height.map(([f, ...r]) => [f * T / 2, ...r]), T / 2), hipsOf = (t) => V(-sway[0] * Math.sin(TAU * (t / T - sway[1])), up(mod(t, T / 2)) + ground, 0);
  const lean = (t, out0, y) => { const h = hipsOf(t); return deg(Math.atan2(out0 + h.x - half, h.y - y)) * edge; }; // нога наружу от таза — конёк на внутреннем ребре
  const stand = (t) => ({ o: o(t), z: z(t), up: 0, yaw: th(t), pitch: 0, roll: lean(t, o(t), ground + drop + 0.08) });
  const A = stand(t1), A1 = stand(t1 - d), B = stand(0), B1 = stand(d), len = T - t1, own = {};
  ['o', 'z', 'up', 'yaw', 'pitch'].forEach((k, j) => { own[k] = clamped([[t1, A[k]], ...swing.map((p) => [t1 + p[0] * len, p[j + 1]]), [T, B[k]]], (A[k] - A1[k]) / d, (B1[k] - B[k]) / d); });
  const leg = (t0) => {
    const t = mod(t0, T);
    if (t <= t1) return { ...stand(t), air: false };
    const g = Object.fromEntries(Object.entries(own).map(([k, f]) => [k, f(t)]));
    return { ...g, roll: lean(t0, g.o, ground + drop + 0.08), air: true };
  };
  const miss = { mm: 0, t: 0 }, knees = [];
  const pose = (t) => {
    const f = t / T, k = trunk(f), h = hipsOf(t);
    b.pitch = k.pitch; b.roll = k.roll ?? 0; b.yaw = k.yaw ?? 0;
    b.pelvis = {};
    b.spine = { flexion: k.spine ?? 0, rotation: (k.twist ?? 0) / 5, side_bend: (k.side ?? 0) / 5 };
    const bend = [k.spine ?? 0].flat().reduce((s, x) => s + x, 0) * (Array.isArray(k.spine) ? 1 : 5);
    b.neck = { flexion: ((k.look ?? 5) - k.pitch - bend) / 3, rotation: -((k.yaw ?? 0) + (k.twist ?? 0)) / 3, side_bend: -((k.side ?? 0) - (k.roll ?? 0)) / 3 };
    if (arms) for (const s of SIDES) b.setArm(s, arms(f + (s === 'r' ? 0 : 0.5), s));
    b.hipsAt(h);
    const feet = {};
    for (const s of SIDES) {
      const g = leg(t + (s === 'r' ? 0 : T / 2)), left = s === 'l', side = (x) => (left ? flip(x) : x);
      // у левой ноги путь отражён: её «наружу» — в другую сторону
      const e = onEdge(fig, { c: V(-g.o, ground + g.up, g.z), yaw: g.yaw, roll: g.roll, pitch: g.pitch, drop });
      const pole = e.d.clone().addScaledVector(Y, 0.15).add(V(0.12 * Math.min(1, Math.max(0, g.roll / 25)), 0, 0)), r = b.legTo(s, { p: side(e.p), q: left ? flipQ(e.q) : e.q, pole: side(pole) });
      if (r.miss > miss.mm) Object.assign(miss, { mm: r.miss, t: mod(t, T) });
      feet[s] = { ...g, knee: r.knee, dir: side(e.d), up: side(e.up), sole: side(e.p.clone().addScaledVector(e.up, -soleOf(fig).lift)) };
    }
    return feet;
  };
  const n = Math.round(T * fps), total = (n * cycles) / fps;
  if (Math.abs(n / fps - T) > 1e-6 || n % 2) throw new Error('цикл не делится на кадры');
  const rhythm = { total, phases: [{ id: 'hold', from: 0, to: round(total) }], u: () => 1 };
  if (after) for (let i = -n; i < 0; i++) after(b, from + i / fps, pose(from + i / fps), hipsOf);
  const res = b.repeat(rhythm, (_, i) => {
    const t = from + i / fps, feet = pose(t), more = after?.(b, t, feet, hipsOf) ?? {}, a = (TAU * i) / (n * cycles);
    return { at: more.at, tracks: { belt: [round(Math.cos(a), 1e5), round(Math.sin(a), 1e5)], ...bootTracks(fig, b.world()), ...more.tracks } };
  }, { fps, log });
  for (let i = 0; i <= 20; i++) { const t = (i / 20) * T, g = pose(t), c = b.com(), h = hipsOf(t); knees.push(`${(t).toFixed(2)}${g.r.air ? '*' : ' '} колено ${g.r.knee.toFixed(0)}, стопа ${cm(g.r.o)} (от таза ${cm(g.r.o + h.x)}) вдоль ${cm(g.r.z)} выс ${cm(g.r.up?.y !== undefined ? g.r.sole.y : 0)} носок ${g.r.yaw.toFixed(0)}° ребро ${g.r.roll.toFixed(0)}°; центр тяжести ${cm(-c.x)} ${cm(c.z)}; таз ${cm(-h.x)} ${cm(h.y)}; между стопами ${cm(g.l.sole.distanceTo(g.r.sole))}`); }
  if (process.env.TABLE) log(knees.join('\n'));
  if (miss.mm > 0.5) log(`НОГА НЕ ДОСТАЁТ ${miss.mm.toFixed(1)} мм на ${miss.t.toFixed(2)} с`);
  return { frames: res.frames, tempo: rhythm, extra: { fps, tracks: res.tracks, levels, gear: gear(round(v * T * cycles)) }, full };
}
