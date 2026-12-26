// Маховые движения от таза: руки прямые, как верёвки, и качаются от плеч; ноги и корпус складываются и выпрямляются.
import { V, rad } from './kit.mjs';
import { SIDES, X, along, at, cm, elbowTo, spin } from './body.mjs';
import { root } from './solve.mjs';
import { sink } from './squat-body.mjs';
import { step } from './delts-press.mjs';
export { step };

/** Чуть чаще обычного: быстрые движения при 15 кадрах в секунду срезали бы дугу. */
export const FPS = 30;
/** Направление от плеч к кистям в плоскости yz: 0 — отвесно вниз, 90 — вперёд, минус — назад между ног, °. */
export const swingTo = (a) => V(0, -Math.cos(rad(a)), Math.sin(rad(a)));
/** Поворот снаряда, который висит вдоль swingTo(a): его ось −y смотрит туда. */
export const hung = (a) => spin(X, -a);

/** Повтор с кадрами чаще 15 в секунду; первый круг — разгон. pose(u, t) → { at, tracks }. */
export function fast(b, log, { rhythm, pose, levels, gear, grips = '', fps = FPS }) {
  const n = Math.round(rhythm.total * fps);
  for (let i = 0; i < n; i += 2) pose(rhythm.u(i / fps, 'r'), i / fps);
  const { frames, tracks } = b.repeat(rhythm, (t) => pose(rhythm.u(t, 'r'), t), { log, grips, fps }), own = {}, more = {};
  for (const [k, v] of Object.entries(tracks)) (['bar', 'lever', 'grip', 'gripL'].includes(k) ? own : more)[k] = v;
  return { frames, tempo: rhythm, extra: { fps, ...own, ...(Object.keys(more).length ? { tracks: more } : {}), levels, gear: gear(frames, tracks) } };
}

/**
 * Поза маха. path(s) → { lean, knee, arm, neck, over, share, axis, wrist, protraction }: наклон корпуса, сгиб колен, куда смотрят прямые руки (swingTo), сгибы шеи,
 * на сколько центр тяжести впереди середины стоп, вес снаряда в долях тела, направление рукояти правой руки, наклон кисти, лопатки вперёд.
 * half — кисть от середины, straight — сгиб локтя, °. Возвращает (s) → { hold, C, L, error }: место правой рукояти, середина плеч, длина до рукоятей.
 */
export function swinger(b, { feet, path, half, straight = 6, pole, spine = [0, 0, -1, -1, -1], lim }) {
  const mid = b.arch(feet);
  let z = mid - 0.05, L = 0.59, hold = V(-half, 0.75, 0.1), begun = false;
  const shoulders = () => b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5);
  return (s, iters = 30, rounds = 2) => {
    const p = path(s), d = swingTo(p.arm), e = pole(d);
    b.spine = { flexion: spine }; b.neck = { flexion: p.neck };
    for (const k of SIDES) Object.assign(b.arm[k], { protraction: p.protraction ?? 4, elevation: p.elevation ?? -4 });
    let r, C, legs;
    for (let i = 0; i < rounds; i++) {
      const set = (v) => sink(b, { feet, knee: p.knee, z: v, lean: p.lean });
      z = root((v) => { set(v); const c = shoulders().addScaledVector(d, L); return b.com([[p.share, c]]).z - mid - p.over; }, z, z + 0.004, 1e-6);
      legs = set(z);
      C = shoulders();
      if (!begun) { b.aimAt('r', C.clone().addScaledVector(d, 0.48).setX(-half - 0.03), e, p.twist ?? -90); begun = true; iters = 200; }
      const q = V(0, 0, 0), to = (len) => q.copy(C).addScaledVector(d, len).setX(-half);
      r = b.reach('r', (h, [len]) => [at(h.hold, to(len)), along(h.dir, p.axis), elbowTo(h, e, 160), (h.a.elbow - straight) * 3], { extra: [[L, 0.3, 0.75]], wrist: p.wrist ?? 0, iters, lim: { hand: [-40, 40], ...lim } });
      b.mirror('r', ['arm']);
      L = r.extra[0]; hold = to(L).clone();
    }
    return { p, hold, C, L, error: r.error, legs };
  };
}

/** Просвет между участками тела и шаром (c, R), м. */
export const toBall = (P, c, R) => { let m = Infinity; for (let i = 0; i < P.length; i += 3) m = Math.min(m, Math.hypot(P[i] - c.x, P[i + 1] - c.y, P[i + 2] - c.z)); return m - R; };
/** Строка о позе. */
export const say = (b, f) => { const H = b.hips(), K = b.joint('shin_r'), W = b.hand('r').wrist; return `таз ${cm(H.y)} ${cm(H.z)}, колено ${K.toArray().map(cm).join(' ')}, плечи ${cm(f.C.y)} ${cm(f.C.z)}, рукоять ${cm(f.hold.y)} ${cm(f.hold.z)}, запястье ${W.toArray().map(cm).join(' ')}, длина ${cm(f.L)}, ошибка ${f.error.toFixed(1)}, ${b.text()}`; };
/** Точка на кривой с двумя опорными точками. */
export const bezier = (a, b, c, d, t) => a.clone().multiplyScalar((1 - t) ** 3).addScaledVector(b, 3 * t * (1 - t) ** 2).addScaledVector(c, 3 * t * t * (1 - t)).addScaledVector(d, t ** 3);
/** Тот же ритм, но цикл начинается с момента t0: отрезок, на который он попал, делится на две части. */
export function shifted(r, t0) {
  const T = r.total, at = (t) => Math.round((((t - t0) % T) + T) % T * 1e4) / 1e4, k = r.phases.find((p) => t0 >= p.from && t0 < p.to), i = r.phases.indexOf(k);
  const rest = [...r.phases.slice(i + 1), ...r.phases.slice(0, i)].map((p) => ({ ...p, from: at(p.from), to: at(p.to) || T }));
  return { ...r, u: (t, s) => r.u((t + t0) % T, s), phases: [{ ...k, from: 0, to: at(k.to) }, ...rest, ...(t0 > k.from ? [{ ...k, from: at(k.from), to: T }] : [])] };
}
