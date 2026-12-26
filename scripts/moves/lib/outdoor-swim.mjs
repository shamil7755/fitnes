// Плавание кролем, на спине и брассом. Пловец остаётся на месте, вода течёт ему навстречу.
// Кисть идёт по ключевым точкам (плавная замкнутая кривая), локоть смотрит в заданную сторону, ладонь повёрнута к воде; углы руки подбираются по кадрам.
import * as THREE from 'three';
import { V, rad, round } from './kit.mjs';
import { Body, SIDES, X, Y, at, cm, elbowTo, flip, flipQ, spin } from './body.mjs';
import { loop } from './gait.mjs';
import { openHand } from './hands.mjs';

const TAU = Math.PI * 2, LEVEL = 0.72, FPS = 30;
const wave = (f, a = 0) => Math.cos(TAU * (f - a));
/** Замкнутая кривая через [[доля, a, b, …], …]. */
const path = (keys) => { const own = keys[0].slice(1).map((_, i) => loop(keys.map((k) => [k[0], k[i + 1]]))); return (f) => own.map((g) => g(f)); };
/** Замкнутый путь поворотов через [[доля, поворот], …]: сглажен между соседями. */
const turns = (keys) => (f0) => {
  const f = ((f0 % 1) + 1) % 1, n = keys.length;
  let i = keys.findLastIndex((k) => k[0] <= f);
  if (i < 0) i = n - 1;
  const a = keys[i], b = keys[(i + 1) % n], x = (((f - a[0]) % 1) + 1) % 1, len = (((b[0] - a[0]) % 1) + 1) % 1 || 1, u = x / len;
  return a[1].clone().slerp(b[1], u * u * (3 - 2 * u));
};
/** Поворот стопы: куда смотрит носок и куда — её верх. Для правой. */
const sole = (toe, up) => { const z = toe.clone().normalize(), y = up.clone().addScaledVector(z, -up.dot(z)).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z)); };

function swimmer(fig, log, { period: T, speed, back = false, from, levels, pose, water }) {
  const b = new Body(fig), palm = openHand(fig, { spread: 1, curl: [5, 7, 5] }), n = Math.round(T * FPS), state = { worst: 0, elbow: [180, 0], hand: [0, 0], sup: [0, -180] };
  if (Math.abs(n / FPS - T) > 1e-6) throw new Error('цикл не делится на кадры');
  for (const s of SIDES) b.fingers[s] = palm.fingers;
  /** Рука: кисть в точке P (запястье), локоть смотрит вдоль pole, ладонь — вдоль palm (для правой; у левой всё отражено); bend — насколько важно направление локтя (у прямой руки — почти нет), ahead — насколько важно, чтобы пальцы смотрели вперёд, а не к середине. */
  const arm = (s, { P, pole, face, k = 8, girdle = {}, ahead = 0, bend = 90 }) => {
    const side = (v) => (s === 'r' ? v : flip(v)), p = side(P), e = side(pole), w = side(face).normalize();
    if (!b.arm[s].ready) { b.aimAt(s, p, e, -40); }
    Object.assign(b.arm[s], { protraction: 0, elevation: 0, ...girdle });
    const r = b.reach(s, (h) => [at(h.wrist, p, 1500), elbowTo(h, e, bend), (1 - h.palm.dot(w)) * k, ahead * h.hold.clone().sub(h.wrist).normalize().x], { iters: 60, calm: 0.03, stiff: 1.2, lim: { elbow: [4, 145], supination: [back ? -158 : -170, 0], hand: [-30, 40], deviation: ahead ? [-28, 28] : [-15, 20] } });
    b.arm[s].ready = true;
    const miss = b.hand(s).wrist.distanceTo(p) * 1000;
    state.worst = Math.max(state.worst, miss);
    const a = b.arm[s];
    state.elbow = [Math.min(state.elbow[0], a.elbow), Math.max(state.elbow[1], a.elbow)]; state.hand = [Math.min(state.hand[0], a.hand), Math.max(state.hand[1], a.hand)]; state.sup = [Math.min(state.sup[0], a.supination), Math.max(state.sup[1], a.supination)];
    return { miss, r };
  };
  const step = (i) => pose(b, from + i / n, arm);
  for (let i = -n; i < 0; i++) step(i);
  state.worst = 0;
  const total = n / FPS, rhythm = { total, phases: [{ id: 'hold', from: 0, to: round(total) }], u: () => 1 };
  const res = b.repeat(rhythm, (_, i) => { step(i); const a = (TAU * i) / n; if (process.env.TABLE && i % 3 === 0) log(`${(((from + i / n) % 1) + 1).toFixed(2).slice(-3)} плечо ${b.joint('upper_arm_r').toArray().map(cm).join(' ')} локоть ${b.joint('forearm_r').toArray().map(cm).join(' ')} кисть ${b.joint('hand_r').toArray().map(cm).join(' ')} ${b.text()} | голова ${b.joint('head').toArray().map(cm).join(' ')}, голеностоп ${b.joint('foot_r').toArray().map(cm).join(' ')}`); return { tracks: { belt: [round(Math.cos(a), 1e5), round(Math.sin(a), 1e5)] } }; }, { fps: FPS, log });
  log(`кисть от пути до ${state.worst.toFixed(1)} мм, локоть ${state.elbow.map((v) => v.toFixed(0)).join('…')}°, запястье ${state.hand.map((v) => v.toFixed(0)).join('…')}°, поворот предплечья ${state.sup.map((v) => v.toFixed(0)).join('…')}°`);
  return { frames: res.frames, tempo: rhythm, extra: { fps: FPS, tracks: res.tracks, levels, gear: [{ kind: 'water', level: LEVEL, length: 2.7, width: 1.5, loop: round(speed * T), ...(back ? { back: true } : {}), ...water }] } };
}

/** Удары ногами вверх-вниз от бедра: beats — ударов одной ногой за цикл. Носки вытянуты, колено мягкое. Правая и левая — навстречу. */
function flutter(b, f, { beats = 3, thigh = [3, 10], knee = [15, 12], face = 1 }) {
  for (const [s, at0] of [['r', 0], ['l', 0.5]]) {
    const a = TAU * (beats * f + at0), up = Math.cos(a), lag = face * Math.cos(a + Math.PI / 2);
    b.leg[s] = { thigh: { flexion: thigh[0] + thigh[1] * up, abduction: 1, rotation: -7 }, shin: { flexion: knee[0] + knee[1] * lag }, foot: { dorsiflexion: -38 - 5 * lag, inversion: 6 }, toes: { extension: -8 } };
  }
}

/** Кроль: руки по очереди, корпус поворачивается вокруг своей оси вслед за рукой, вдох — вправо, пока правая рука над водой. */
export function crawl(fig, log, { levels }) {
  const T = 2.6;
  // запястье: доля, наружу от середины, над водой, вперёд от таза
  const hand = path([[0, 0.19, -0.03, 1.0], [0.1, 0.18, -0.12, 1.07], [0.2, 0.2, -0.23, 1.03], [0.3, 0.23, -0.43, 0.79], [0.4, 0.17, -0.5, 0.52], [0.49, 0.17, -0.42, 0.24], [0.57, 0.22, -0.22, 0.04], [0.63, 0.26, 0.0, 0.0], [0.72, 0.37, 0.07, 0.18], [0.81, 0.4, 0.09, 0.46], [0.91, 0.29, 0.07, 0.79]]);
  const pole = path([[0, 0.6, 0.8, 0.1], [0.2, 0.75, 0.7, 0.2], [0.35, 0.9, 0.5, 0.2], [0.5, 0.8, 0.6, -0.1], [0.62, 0.45, 1, -0.2], [0.8, 0.3, 1, 0], [0.92, 0.45, 0.9, 0.1]]);
  const face = path([[0, 0.1, -1, 0], [0.12, 0, -1, -0.1], [0.3, 0, -0.5, -1], [0.42, 0.1, 0, -1], [0.55, 0, 0.1, -1], [0.65, -0.8, 0.1, -0.7], [0.8, -0.5, -0.4, -0.8], [0.92, 0, -1, -0.4]]);
  const breath = loop([[0, 0], [0.3, 0], [0.47, 0.25], [0.6, 0.95], [0.7, 1], [0.84, 0.35], [0.94, 0]]);
  return swimmer(fig, log, {
    period: T, speed: 1.1, from: 0.8, levels, water: { z: 0.12 },
    pose(b, f, arm) {
      const roll = wave(f, 0.17), hips = 17 * roll, chest = 32 * roll; // плюс — правая сторона внизу
      b.turn = () => spin(X, 87).multiply(spin(Y, hips));
      b.pelvis = {}; b.spine = { flexion: 0, rotation: (chest - hips) / 5 };
      const air = Math.max(0, breath(f));
      b.neck = { flexion: -5, rotation: (-chest * (1 - air) - air * 38) / 3, side_bend: 0 };
      flutter(b, f, { thigh: [6, 9], knee: [13, 11] });
      b.hipsAt(V(0, LEVEL - 0.115, 0));
      for (const s of SIDES) {
        const g = f + (s === 'r' ? 0 : 0.5), [o, y, z] = hand(g), [po, py, pz] = pole(g), [fo, fy, fz] = face(g), long = Math.max(0, wave(g, 0.1));
        arm(s, { P: V(-o, LEVEL + y, z), pole: V(-po, py, pz), face: V(-fo, fy, fz), girdle: { elevation: -2 + 14 * long, protraction: 4 * long } });
      }
    },
  });
}

/** На спине: прямые руки по очереди проходят над водой, под водой локоть сгибается; голова неподвижна, взгляд вверх. Человек плывёт в сторону −z. */
export function backstroke(fig, log, { levels }) {
  const T = 2.8;
  const hand = path([[0, 0.2, -0.05, 1.062], [0.09, 0.29, -0.17, 1.0], [0.2, 0.46, -0.24, 0.74], [0.31, 0.47, -0.23, 0.46], [0.41, 0.35, -0.24, 0.21], [0.49, 0.25, -0.2, 0.05], [0.57, 0.23, -0.05, 0.0], [0.65, 0.22, 0.2, 0.05], [0.74, 0.21, 0.44, 0.26], [0.83, 0.2, 0.49, 0.6], [0.92, 0.19, 0.275, 0.94]]);
  const pole = path([[0, 1, -0.5, 0], [0.2, 0.3, -1, -0.2], [0.4, 0.3, -1, -0.1], [0.55, 1, -0.5, 0], [0.75, 1, -0.1, 0], [0.9, 1, -0.2, 0]]);
  const face = path([[0.03, 0.9, -0.3, -0.35], [0.12, 0.7, -0.5, -0.6], [0.28, 0.1, -0.1, -1], [0.42, -0.1, -0.5, -1], [0.5, -0.2, -1, -0.2], [0.58, -1, -0.2, -0.2], [0.68, -0.8, 0, -0.6], [0.77, -0.2, 0, -1], [0.88, 0.45, 0, -0.85], [0.97, 0.9, -0.2, -0.4]]);
  return swimmer(fig, log, {
    period: T, speed: 1, back: true, from: 0.78, levels, water: { z: -0.12 },
    pose(b, f, arm) {
      const roll = wave(f, 0.2), hips = 14 * roll, chest = 29 * roll; // плюс — правая сторона внизу
      b.turn = () => spin(X, -86).multiply(spin(Y, -hips));
      b.pelvis = {}; b.spine = { flexion: 0.8, rotation: -(chest - hips) / 5 };
      b.neck = { flexion: 4, rotation: chest / 3 };
      flutter(b, f, { thigh: [8, 10], knee: [16, 13] });
      b.hipsAt(V(0, LEVEL - 0.13, 0));
      for (const s of SIDES) {
        const g = f + (s === 'r' ? 0 : 0.5), [o, y, z] = hand(g), [po, py, pz] = pole(g), [fo, fy, fz] = face(g), long = Math.max(0, wave(g, 0.0));
        arm(s, { P: V(-o, LEVEL + y, -z), pole: V(-po, py, -pz), face: V(-fo, fy, -fz), bend: 90 - 80 * Math.max(0, wave(g, 0.82)) ** 0.7, girdle: { elevation: -2 + 12 * long } });
      }
    },
  });
}

/** Брасс: руки разводятся и сходятся под грудью, голова поднимается на вдох, руки уходят вперёд, и только потом толкаются ноги; дальше — скольжение. */
export function breaststroke(fig, log, { levels }) {
  const T = 3;
  const lift = loop([[0, 0], [0.12, 0], [0.24, 0.12], [0.4, 0.92], [0.46, 1], [0.6, 0.3], [0.72, 0], [0.88, 0]]); // насколько поднята грудь: 1 — вдох
  // запястье: доля, наружу, над водой, вперёд от таза
  const hand = path([[0, 0.105, -0.14, 1.055], [0.12, 0.13, -0.15, 1.05], [0.24, 0.32, -0.2, 0.9], [0.33, 0.41, -0.29, 0.7], [0.4, 0.25, -0.36, 0.6], [0.46, 0.165, -0.27, 0.64], [0.54, 0.145, -0.15, 0.78], [0.64, 0.115, -0.12, 0.97], [0.8, 0.1, -0.13, 1.065]]);
  const pole = path([[0, 0.85, 0.4, 0], [0.24, 0.8, 0.6, 0], [0.34, 0.8, 0.6, -0.1], [0.44, 0.8, -0.5, -0.4], [0.56, 0.8, -0.45, -0.2], [0.75, 0.9, 0.15, 0]]);
  const face = path([[0, 0.1, -1, 0], [0.14, 0.7, -0.7, -0.1], [0.28, 0.3, -0.5, -0.9], [0.37, -0.7, -0.3, -0.7], [0.46, -0.9, -0.4, 0], [0.58, -0.3, -1, 0], [0.75, 0, -1, 0]]);
  // голеностоп: доля, наружу, вниз от таза, вперёд от таза
  const foot = path([[0, 0.07, -0.02, -0.81], [0.2, 0.07, -0.03, -0.81], [0.36, 0.08, 0.0, -0.75], [0.47, 0.13, 0.05, -0.56], [0.56, 0.21, 0.04, -0.4], [0.62, 0.35, -0.02, -0.42], [0.69, 0.42, -0.08, -0.59], [0.76, 0.25, -0.08, -0.76], [0.84, 0.09, -0.03, -0.81]]);
  const knee = path([[0, 0.1, -1, 0], [0.36, 0.25, -1, 0.1], [0.5, 0.6, -0.9, 0.3], [0.62, 0.7, -0.8, 0.4], [0.74, 0.6, -0.9, 0.1], [0.86, 0.15, -1, 0]]);
  const long = sole(V(-0.12, -0.35, -1), V(0, -1, 0.3)), drawn = sole(V(-0.35, 0.55, -0.7), V(0, -0.7, -0.6)), out = sole(V(-1, -0.25, -0.1), V(0.1, -0.35, 1));
  const ankle = turns([[0.02, long], [0.36, long], [0.6, out], [0.68, out], [0.82, long]]);
  void drawn;
  return swimmer(fig, log, {
    period: T, speed: 0.9, from: 0.34, levels, water: { z: 0.1 },
    pose(b, f, arm) {
      const k = lift(f);
      b.turn = () => spin(X, 88 - 17 * k);
      b.pelvis = {}; b.spine = { flexion: [-1.5 * k, -2 * k, -2 * k, -2 * k, -2 * k] };
      b.neck = { flexion: -3 - 7 * k };
      b.hipsAt(V(0, LEVEL - 0.13 - 0.03 * k, 0));
      const h = b.hips(), [o, y, z] = foot(f), [ko, ky, kz] = knee(f);
      const r = b.legTo('r', { p: V(-o, h.y + y, z), q: ankle(f), pole: V(-ko, ky, kz) });
      if (r.miss > 1) log(`НОГА НЕ ДОСТАЁТ ${r.miss.toFixed(0)} мм в ${f.toFixed(2)}`);
      b.mirror('r', ['leg']);
      const [ho, hy, hz] = hand(f), [po, py, pz] = pole(f), [fo, fy, fz] = face(f), far = Math.max(0, wave(f, 0.92));
      arm('r', { P: V(-ho, LEVEL + hy, hz), pole: V(-po, py, pz), face: V(-fo, fy, fz), ahead: 5, girdle: { elevation: -1 + 12 * far, protraction: 5 * far } });
      b.mirror('r', ['arm']);
    },
  });
}
export { Y, flipQ, rad };
