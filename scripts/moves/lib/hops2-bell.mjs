// Равновесие на правой ноге с гирей: «самолёт» с поворотом таза и круги гирей вокруг корпуса.
import * as THREE from 'three';
import { V, deg, lerp, rad, round, tempo } from './kit.mjs';
import { Body, SIDES, X, Y, along, at, cm, elbowTo, flip, spin } from './body.mjs';
import { curve, loop, onBall } from './jumps-air.mjs';
import { LOOSE, hullOf, under } from './plyo-body.mjs';
import { settleOne } from './calves2-stand.mjs';
import { gripFor } from './grip.mjs';
import { mixFingers } from './balls.mjs';
import { bellGap } from './deads2-gear.mjs';

/** Стоящая правая стопа для settleOne: голеностоп в [x, z], середина подошвы — на 6 см впереди него. */
const stood = (b, { x = 0, z = 0, yaw = 5 }) => { const o = onBall(b, { x: -x, z, yaw, floor: 0 }); return { p: o.p, q: o.q, toes: o.q, dir: o.dir }; };
/** Гиря висит на рукояти: c — середина рукояти, a — куда она смотрит от оси x вокруг вертикали, °. */
const hung = (c, a) => [...c.toArray().map((v) => round(v)), ...spin(Y, a).toArray().map((v) => round(v, 1e5))];
/** Повернуть корпус: сначала наклон вперёд на pitch °, потом вокруг его длинной оси влево на open °. */
export function leaned(b, pitch, open) {
  const e = new THREE.Euler().setFromQuaternion(spin(X, pitch).multiply(spin(Y, open)), 'YXZ');
  b.yaw = deg(e.y); b.pitch = deg(e.x); b.roll = -deg(e.z);
}

/** «Самолёт»: корпус и левая нога — одна линия, таз медленно раскрывается влево вокруг стоящего бедра и закрывается; гиря всё время висит отвесно в правой руке. */
export function airplane(fig, log, levels, { kg = 12, r = 0.016 } = {}) {
  const T = 6, b = new Body(fig, { ...gripFor(fig, r, 6, log), slant: 6 }), foot = stood(b, { x: 0, z: 0 }), LONG = 0.572;
  b.fingers.l = LOOSE;
  const open = curve([[0, 1, 0], [0.7, 1, 0], [2.75, 0, 0], [3.4, 0, 0], [T - 0.15, 1, 0]], T);
  b.setArm('r', { flexion: 62, abduction: 4, elbow: 8, supination: -100 });
  b.hipsAt(V(0, 0.8, -0.1));
  let hold = V(-0.17, 0.4, 0.3);
  const pose = (u, iters) => {
    const hip = lerp(-7, 38, u), chest = lerp(-1, 13, u);
    leaned(b, lerp(68, 64, u), hip);
    b.spine = { flexion: [0, 0, -1, -1, -1], rotation: chest / 5 }; b.neck = { flexion: lerp(-6, -3, u), rotation: lerp(0, 5, u) };
    b.setArm('l', { flexion: lerp(4, -4, u), abduction: lerp(80, 88, u), elbow: 9, supination: lerp(-96, -84, u), hand: 4 });
    b.leg.l = { thigh: { flexion: lerp(3, -3, u), abduction: lerp(1, 4, u) }, shin: { flexion: 5 }, foot: { dorsiflexion: -14 }, toes: { extension: 0 } };
    const turn = lerp(-58, -14, u); // ладонь смотрит туда же, куда грудь: рукоять поворачивается вместе с плечами
    let leg, e;
    for (let i = 0; i < 3; i++) {
      leg = settleOne(b, foot, { knee: lerp(17, 15, u), x: -0.006, over: 0.058, load: () => [[kg / 78, hold.clone().add(V(0, -0.15, 0))]] });
      const s = b.joint('upper_arm_r');
      hold = V(s.x + 0.004, s.y - LONG, s.z + 0.012);
      e = b.reach('r', (h) => [at(h.hold, hold), along(h.dir, V(-1, 0, 0).applyAxisAngle(Y, rad(turn))), elbowTo(h, V(-0.3, 0, -0.95).applyAxisAngle(Y, rad(lerp(0, 50, u))), 60)], { iters, lim: { hand: [-28, 28] } });
    }
    return { leg, e, turn };
  };
  pose(1, 200);
  const rows = [];
  const res = loop(b, log, {
    fps: 15, rhythm: tempo([{ id: 'top', dur: 0.7 }, { id: 'down', dur: 2.05 }, { id: 'touch', dur: 0.65 }, { id: 'up', dur: T - 3.4 }]), levels, gear: () => [{ kind: 'kettlebell', kg, hold: 'bell' }],
    pose: (t) => {
      const u = open(t), { leg, e, turn } = pose(u, 40), c = b.com([[kg / 78, hold.clone().add(V(0, -0.15, 0))]]), h = b.hand('r');
      rows.push(`${t.toFixed(2)} u ${u.toFixed(2)}: таз ${b.joint('thigh_r').toArray().map(cm).join(' ')} | ${b.joint('thigh_l').toArray().map(cm).join(' ')}, плечи ${b.joint('upper_arm_r').toArray().map(cm).join(' ')} | ${b.joint('upper_arm_l').toArray().map(cm).join(' ')}, колено ${leg.knee.toFixed(0)}${leg.miss > 0.5 ? ' НОГА НЕ ДОСТАЁТ' : ''}, левая стопа ${b.joint('foot_l').toArray().map(cm).join(' ')}, ц.т. ${c.toArray().map(cm).join(' ')}, рукоять ${hold.toArray().map(cm).join(' ')}, ошибка ${e.error.toFixed(1)}, ${b.text('r')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, пол ${under(b).toFixed(0)}`);
      return { at: { r: hold }, tracks: { bell: hung(hold, turn) } };
    },
  });
  rows.slice(-res.frames.length).forEach((r, i) => { if (i % 6 === 0) log(r); });
  res.extra.hull = hullOf(b, res.frames);
  return res;
}

/**
 * Круги гирей вокруг корпуса на правой ноге: левая рука ведёт гирю спереди через левый бок назад, правая — сзади через правый бок вперёд; спереди и сзади короткое время держат обе.
 * Гиря висит под держащей кистью, поэтому на боку чуть наклонена; тело отклоняется ей навстречу, и центр тяжести остаётся над стопой.
 */
export function bellCircles(fig, log, levels, { kg = 8, r = 0.0165, half = 0.043 } = {}) {
  const T = 4, b = new Body(fig, { ...gripFor(fig, r, 6, log), slant: 6 }), grip = b.fingers.r, foot = stood(b, { x: 0, z: 0 }), share = kg / 78, START = T * 0.89, PASS = 0.17, OPEN = 0.17;
  const free = mixFingers(grip, LOOSE, 0.72), mod = (t) => ((t % T) + T) % T, smooth = (x, p, q) => { const k = Math.min(1, Math.max(0, (x - p) / (q - p))); return k * k * (3 - 2 * k); };
  /** Гиря в момент t: 0 — передача спереди, T/4 — слева, T/2 — передача сзади, 3T/4 — справа; у передач она идёт медленнее. */
  const path = (t) => {
    const w = (2 * Math.PI * t) / T - 0.31 * Math.sin((4 * Math.PI * t) / T), sn = Math.sin(w), cs = Math.cos(w), f = (1 + cs) / 2, R = ((Math.abs(sn) / 0.315) ** 2.5 + (Math.abs(cs) / lerp(0.222, 0.25, f)) ** 2.5) ** -0.4;
    const c = V(R * sn, lerp(0.888, 0.87, f) - 0.052 * sn * sn, 0.05 + R * cs), yaw = 42 * sn, tilt = Math.sign(sn) * 14.5 * smooth(Math.abs(sn), 0.25, 0.8), q = spin(Y, yaw).multiply(spin(V(0, 0, 1), tilt));
    return { c, q, e: V(1, 0, 0).applyQuaternion(q), yaw };
  };
  const onBell = (t) => { const g = path(t); return g.c.addScaledVector(g.e, -half); };
  // свободная правая кисть возвращается спереди назад тем же путём, что несла гирю, только чуть дальше от тела
  const E = 1e-3, ways = ['x', 'y', 'z', 'yaw'].map((k) => {
    const v = (t) => (k === 'yaw' ? path(t).yaw : onBell(t)[k]), more = { x: -0.012, y: 0.022, z: 0, yaw: 0 }[k];
    return curve([[PASS, v(PASS), (v(PASS + E) - v(PASS - E)) / (2 * E)], ...[0.3, 0.5, 0.7].map((q) => [(q * T) / 2, v(T - (q * T) / 2) + more]), [T / 2 - PASS, v(T / 2 - PASS), (v(T / 2 - PASS + E) - v(T / 2 - PASS - E)) / (2 * E)]]);
  });
  /** Правая кисть; левая — то же в зеркале с обратным ходом времени. h — насколько она держит гирю. */
  const right = (t) => {
    if (t > PASS && t < T / 2 - PASS) { const [x, y, d, yaw] = ways.map((g) => g(t)); return { p: V(x, y, d), dir: V(-1, 0, 0).applyAxisAngle(Y, rad(yaw)), h: Math.max(1 - smooth(t, PASS - 0.02, PASS + OPEN), smooth(t, T / 2 - PASS - OPEN, T / 2 - PASS + 0.02)) }; }
    return { p: onBell(t), dir: path(t).e.negate(), h: 1 };
  };
  const palm = (s, t) => { if (s === 'r') return right(mod(t)); const m = right(mod(T - t)); return { p: flip(m.p), dir: flip(m.dir), h: m.h }; };
  b.setArm('r', { flexion: 20, abduction: 10, elbow: 10, supination: -120 }); b.setArm('l', { flexion: 20, abduction: 10, elbow: 10, supination: -120 });
  b.hipsAt(V(0, 0.87, -0.04));
  const skin = b.patch('trunk+legs', /^(pelvis|spine|thigh|shin|foot|toes)/), gap = bellGap(16);
  const pose = (t, iters) => {
    const g = path(t), w = (2 * Math.PI * t) / T, lean = Math.sin(w), fore = Math.cos(w), hands = {};
    b.pitch = 3.5 - 1.6 * fore; b.yaw = 3 * lean; b.roll = -1.2 + 1.3 * lean; // корпус чуть уходит от гири
    b.spine = { flexion: [0, 0, 0, 0.2, 0.3].map((v) => v * (1 + fore)), rotation: 0.7 * lean, side_bend: -0.25 * lean }; b.neck = { flexion: 1, rotation: -1.2 * lean };
    b.leg.l = { thigh: { flexion: 0, abduction: 6 }, shin: { flexion: 54 }, foot: { dorsiflexion: -18 }, toes: { extension: 0 } };
    const load = () => [[share, g.c.clone().add(V(0, -0.15, 0))]];
    let leg;
    for (let i = 0; i < 2; i++) {
      leg = settleOne(b, foot, { knee: 17, x: -0.006, over: 0.058, load });
      for (const s of SIDES) {
        const m = palm(s, t), k = s === 'r' ? 1 : -1, ahead = m.p.z;
        Object.assign(b.arm[s], { protraction: lerp(-6, 9, smooth(ahead, -0.15, 0.3)), elevation: -2 });
        b.fingers[s] = mixFingers(free, grip, m.h);
        const e = b.reach(s, (h) => [at(h.hold, m.p), along(h.dir, m.dir), elbowTo(h, V(-0.55 * k, 0, -0.84), 90)], { iters, lim: { hand: [-34, 34] } });
        hands[s] = { ...m, error: e.error };
      }
    }
    return { g, leg, hands, load };
  };
  for (let i = 0; i < 24; i++) pose((START + (i / 24) * T) % T, i ? 40 : 300);
  const rows = [];
  let near = Infinity;
  const res = loop(b, log, {
    fps: 15, rhythm: tempo([{ id: 'front', dur: 0.75 }, { id: 'side', dur: 1.15 }, { id: 'rear', dur: 0.85 }, { id: 'other', dur: 1.25 }]), levels, gear: () => [{ kind: 'passbell', kg, track: 'bell' }],
    pose: (time) => {
      const t = mod(time + START), { g, leg, hands, load } = pose(t, 40), d = gap(b.surface(skin), g.c, g.e.clone().setY(0).normalize()), c = b.com(load());
      near = Math.min(near, d);
      rows.push(`${time.toFixed(2)} (${t.toFixed(2)}): гиря ${g.c.toArray().map(cm).join(' ')} поворот ${g.yaw.toFixed(0)}°, до тела ${cm(d)} см | ${SIDES.map((s) => `${s}: держит ${hands[s].h.toFixed(2)}, ошибка ${hands[s].error.toFixed(1)}, ${b.text(s)}`).join(' | ')} | таз ${b.hips().toArray().map(cm).join(' ')}, колено ${leg.knee.toFixed(0)}, ц.т. ${cm(c.x)} ${cm(c.z)}`);
      return { tracks: { bell: [...g.c.toArray().map((v) => round(v)), ...g.q.toArray().map((v) => round(v, 1e5))] } };
    },
  });
  rows.slice(-res.frames.length).forEach((r, i) => { if (i % 4 === 0) log(r); });
  log(`гиря ближе всего к телу: ${cm(near)} см`);
  res.extra.hull = hullOf(b, res.frames);
  return res;
}
