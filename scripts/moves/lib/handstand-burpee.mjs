// Бёрпи без отжимания: присед с ладонями на полу между коленями → прыжком в планку → прыжком обратно в присед → встать или выпрыгнуть вверх.
// Тело ставится двумя способами. Ладони на полу: они стоят на месте, над ними держатся плечи, а таз и ноги — от плеч. Руки свободны: центр тяжести идёт над стопами
// (в прыжке — по параболе), руки висят от плеч. Перед касанием и после отрыва ладонь плавно ведётся к своему месту на полу, поэтому кисть и пальцы не прыгают.
import * as THREE from 'three';
import { Y, cm } from './body.mjs';
import { armTo } from './flow-limbs.mjs';
import { fingersBetween } from './handstand-plank.mjs';
import { OnHands, V, bones, curve, deg, ease, film, lerp, palm, placed, rad, root, s5 } from './handstand.mjs';
import { FPS, aloft, balance, foot, leap, legLength, onBall, rise } from './jumps-air.mjs';

const F = 0.012, SHARE = [0.22, 0.24, 0.22, 0.18, 0.14]; // как прогиб делится между позвонками
const share = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const HAND = { x: 0.155, z: 0.42, yaw: 6 }, FEET = { x: 0.2, z: 0, yaw: 20 }, BACK = { x: 0.095, yaw: 5 };
const SOFT = 0.485, LONG = 0.509; // от плеча до запястья: почти прямая рука и прямая
const PLANK = { knee: 5, over: 0.03, heel: 66, spine: -2, neck: -4, sag: 2 };
// моменты от касания ладоней: стопы ушли назад, упор лёжа, тело выпрямилось, подсед, стопы ушли вперёд, стопы у рук, ладони оторвались
const AT = { back: 0.2, plank: 17 / 30, settle: 0.8, ready: 1, forth: 34 / 30, near: 1.5, rise: 53 / 30 };

export function burpee(fig, log, loose, { jump = false } = {}) {
  const AIR = 13 / FPS, D = jump ? { off: AT.rise + 16 / 30, land: AT.rise + 16 / 30 + AIR, T: AT.rise + 16 / 30 + AIR + 21 / 30 } : { up: AT.rise + 1, go: AT.rise + 1 + 11 / 30, T: AT.rise + 1 + 11 / 30 + 26 / 30 }, T = Math.round(D.T * FPS) / FPS;
  const H = palm(fig, log, HAND.yaw), b = new OnHands(fig, { hand: H, floor: F }), spot = placed(H, HAND.x, HAND.z, F), W = spot.p;
  const trunk = (pitch, spine, neck) => { b.pitch = pitch; b.yaw = b.twist = 0; b.spine = { flexion: SHARE.map((k) => k * spine) }; b.neck = { flexion: neck }; b.blades(6, -2); };
  const chestAt = (y, z) => { const c = b.chest(); b.shift.y += y - c.y; b.shift.z += z - c.z; b.shift.x -= c.x; };
  /** Колено смотрит вперёд от ноги и наружу — и в приседе, и в упоре лёжа. */
  const front = (f, out) => { const h = b.hips(), d = V(0, onBall(b, f).p.y + (f.up ?? 0) - h.y, f.z - h.z).normalize(); return V(-Math.sin(rad(out)), d.z * Math.cos(rad(out)), -d.y * Math.cos(rad(out))); };
  const leg = (f) => { const r = foot(b, 'r', { floor: F, ...f, pole: front(f, f.yaw + (f.wide ?? 1)) }); b.mirror('r', ['leg']); return { ...r, heel: f.heel }; };
  const ELBOW = V(-0.45, 0.1, -1), how = { straight: ELBOW, bent: ELBOW }, onFloor = () => { const r = b.prop('r', spot, how); b.mirror('r', ['arm']); return r; };

  // ---------- упор лёжа ----------
  const line = (pitch, z) => { trunk(pitch, PLANK.spine, PLANK.neck); const a = onBall(b, { ...BACK, z, floor: F, heel: PLANK.heel }).p, slope = rad(90 - pitch + PLANK.sag), l = legLength(b, PLANK.knee); b.hipsAt(V(0, a.y + l * Math.sin(slope), a.z + l * Math.cos(slope))); };
  const reach = bones(fig, 'arm', 'r').span(4);
  let zBack = -0.8, pitch0 = 74;
  for (let i = 0; i < 4; i++) { // плечи чуть впереди ладоней, руки почти прямые
    pitch0 = root((p) => { line(p, zBack); const S = onFloor().S; return (S.distanceTo(W) - reach) * 100; }, pitch0, pitch0 + 1, 1e-4);
    line(pitch0, zBack); zBack += W.z + PLANK.over - b.info.r.S.z;
  }
  line(pitch0, zBack); onFloor();
  const q0 = b.chest();
  log(`упор лёжа: корпус ${pitch0.toFixed(1)}°, подушечки стоп на ${cm(zBack)}, плечи над запястьями ${cm(q0.y - W.y)}, впереди них ${cm(q0.z - W.z)}, локоть ${b.info.r.bend.toFixed(0)}°`);

  // ---------- корпус на весь повтор ----------
  const S = PLANK.spine, N = PLANK.neck;
  const upper = jump
    ? { p: [[AT.rise + 0.2, 46], [AT.rise + 0.38, 20], [D.off, 4], [(D.off + D.land) / 2, -2], [D.land, 8], [D.land + 0.16, 25], [D.land + 0.4, 50]], s: [[AT.rise + 0.27, 4], [D.off, -5], [(D.off + D.land) / 2, -8], [D.land, -2], [D.land + 0.23, 4]], n: [[AT.rise + 0.3, -13], [D.off, -8], [(D.off + D.land) / 2, -4], [D.land, -5], [D.land + 0.24, -11]] }
    : { p: [[AT.rise + 0.3, 45], [AT.rise + 0.63, 17], [D.up, 1, 0], [D.go, 1, 0], [D.go + 0.27, 19], [D.go + 0.54, 48]], s: [[AT.rise + 0.4, 5], [D.up, -2, 0], [D.go, -2, 0], [D.go + 0.35, 4]], n: [[AT.rise + 0.47, -9], [D.up, 0, 0], [D.go, 0, 0], [D.go + 0.35, -9]] };
  const pitch = curve([[0, 64, 12], [AT.back, 69], [0.37, 83], [AT.plank, 78], [AT.settle, pitch0, 0], [AT.ready, pitch0, 0], [1.31, 82], [AT.near, 70], [AT.rise, 65, -14], ...upper.p], T);
  const spine = curve([[0, 15], [AT.back, 16], [AT.plank, 1], [AT.settle, S, 0], [AT.ready, S, 0], [1.31, 9], [AT.near, 17], [AT.rise, 14], ...upper.s], T);
  const neck = curve([[0, -17], [AT.back, -17], [AT.settle, N, 0], [AT.ready, N, 0], [AT.near, -17], [AT.rise, -17], ...upper.n], T);
  const posture = (t) => trunk(pitch(t), spine(t), neck(t));
  const heel1 = jump ? curve([[D.land - T, 40, -700], [D.land - T + 0.1, 7, -90], [D.land - T + 0.22, 3], [D.land - T + 0.42, 4], [0, 14], [AT.back, 42, 260]]) : curve([[D.go - T, 0, 0], [D.go - T + 0.45, 0, 0], [0, 14], [AT.back, 42, 260]]);
  const heel2 = jump ? curve([[AT.near, 40, -160], [AT.rise, 18], [AT.rise + 0.27, 9], [D.off - 0.1, 14], [D.off, 45, 650]]) : curve([[AT.near, 40, -160], [AT.rise, 18], [AT.rise + 0.42, 0, 0], [D.up, 0, 0]]);

  // ---------- ладони на полу: где плечи и центр тяжести на стыках ----------
  const degOf = (v) => (Math.atan2(v.z, -v.y) * 180) / Math.PI, DOWN = { dy: 0.5, dz: -0.05 }, UP = { dy: 0.5, dz: -0.06 };
  const wide = { ...FEET, wide: 12 };
  const seen = (t, { dy, dz }, heel) => { posture(t); chestAt(W.y + dy, W.z + dz); leg({ ...wide, heel }); onFloor(); const v = W.clone().sub(b.joint('upper_arm_r')); return { c: b.com(), r: v.length(), turn: degOf(v), out: v.x / Math.hypot(v.y, v.z) }; };
  const s1 = seen(0, DOWN, heel1(0)), s2 = seen(AT.rise, UP, heel2(AT.rise));

  // ---------- руки свободны ----------
  const elbowOut = (a) => V(-0.45 - 0.45 * share(a, 0, 180), -0.9 * Math.sin(rad(a)), -0.9 * Math.cos(rad(a)));
  const mid = jump ? (D.off + D.land) / 2 : 0;
  const swing = curve(jump ? [[AT.rise, s2.turn], [AT.rise + 0.28, 70], [D.off, 157], [mid, 174], [D.land, 164], [D.land + 0.36, 82], [T, s1.turn]] : [[AT.rise, s2.turn], [D.up, 4, 0], [D.go, 4, 0], [T, s1.turn]]);
  const far = curve(jump ? [[AT.rise, s2.r], [AT.rise + 0.3, 0.495], [D.off, 0.506], [mid, 0.51], [D.land, 0.506], [D.land + 0.3, 0.495], [T, s1.r]] : [[AT.rise, s2.r], [D.up, 0.505, 0], [D.go, 0.505, 0], [T, s1.r]]);
  const out = curve(jump ? [[AT.rise, s2.out], [D.off, -0.04], [mid, 0.01], [D.land, -0.03], [T, s1.out]] : [[AT.rise, s2.out], [D.up, -0.13, 0], [D.go, -0.13, 0], [T, s1.out]]);
  const IDLE = new THREE.Quaternion(), quatOf = (m) => new THREE.Quaternion().setFromRotationMatrix(m);
  /** Рука висит от плеча; near — насколько ладонь уже на своём месте на полу (и насколько развернулась и раскрылась). */
  const arm = (t) => {
    const a = swing(t), v = V(out(t), -Math.cos(rad(a)), Math.sin(rad(a))).normalize().multiplyScalar(far(t)), pole = elbowOut(a), turn = jump ? lerp(-150, -95, s5(share(a, 25, 150))) : lerp(-140, -100, s5(share(b.joint('upper_arm_r').y, 0.7, 1.2)));
    const r = armTo(b, 'r', { p: (P) => P.clone().add(v), q: IDLE, pole }, { straight: 3 });
    Object.assign(b.arm.r, { supination: turn, hand: 0, deviation: 0, fixed: undefined });
    const near = t < T - 1 ? 1 - ease(t, AT.rise, AT.rise + 0.3) : ease(t, T - 0.3, T), open = t < T - 1 ? 1 - ease(t, AT.rise + 0.05, AT.rise + 0.45) : ease(t, T - 0.5, T - 0.1);
    b.fingers.r = b.fingers.l = fingersBetween(loose, H.fingers, open);
    if (near > 0 || open > 0) {
      const m = b.world()[b.id('hand_r')], S0 = b.joint('upper_arm_r'), d = V(0, 0, 0).setFromMatrixPosition(m).lerp(W, near).sub(S0), l = d.length(), q = quatOf(m).slerp(spot.q, open);
      d.multiplyScalar((l < SOFT ? l : SOFT + (LONG - SOFT) * (1 - Math.exp(-(l - SOFT) / (LONG - SOFT)))) / l); // рука не вытягивается до щелчка в локте
      Object.assign(r, armTo(b, 'r', { p: (P) => P.clone().add(d), q, pole: pole.lerp(ELBOW, near) }, { straight: 0 }));
    }
    b.mirror('r', ['arm']);
    return r;
  };
  const zc = b.arch({ z: 0, yaw: FEET.yaw });
  let cy, cz, fly = null;
  b.hipsAt(V(0, 0.9, 0));
  if (jump) {
    const height = (t, heel, knee) => { posture(t); arm(t); let lo = 0.8, hi = 1.3; for (let i = 0; i < 24; i++) { const y = (lo + hi) / 2, r = balance(b, V(0, y, zc), () => leg({ ...wide, heel })); if (r.knee > knee) lo = y; else hi = y; } return lo; };
    const y0 = height(D.off, heel2(D.off), 24), y1 = height(D.land, heel1(D.land - T), 28);
    cy = curve([[AT.rise, s2.c.y, 0.1], ...leap(D.off, AIR, y0, y1), [D.land + 0.16, y1 - 0.225, -1.1, 2], [T, s1.c.y, -0.1]]); cz = curve([[AT.rise, s2.c.z, -0.25], [D.off, zc, 0], [D.land, zc, 0], [D.land + 0.33, zc - 0.005], [T, s1.c.z, 0.25]]);
    log(`отрыв: центр тяжести на ${cm(y0)} см, касание ${cm(y1)}, прыжок на ${cm(rise(AIR))} см`);
  } else {
    let top = 0, lo = 0.8, hi = 1.3; posture(D.up); arm(D.up);
    for (let i = 0; i < 24; i++) { top = (lo + hi) / 2; const r = balance(b, V(0, top, zc), () => leg({ ...wide, heel: 0 })); if (r.knee > 5) lo = top; else hi = top; }
    cy = curve([[AT.rise, s2.c.y, 0.1], [D.up, top, 0], [D.go, top, 0], [T, s1.c.y, -0.1]]); cz = curve([[AT.rise, s2.c.z, -0.25], [D.up, zc, 0], [D.go, zc, 0], [T, s1.c.z, 0.22]]);
  }
  const legs = (t, f) => { let l, r; posture(t); for (let i = 0; i < 4; i++) { r = arm(t); l = balance(b, V(0, cy(t), cz(t)), () => leg({ ...wide, ...f })); } return { ...l, arm: r }; };
  const h1 = (t) => heel1(t - T);
  if (jump) fly = aloft({ off: D.off, on: D.land, heel: 60, knee: 8, settle: { heel: 0.12, knee: 0.08 } }, { heel: heel2, knee: (t) => legs(t, { heel: heel2(t) }).knee }, { heel: h1, knee: (t) => legs(t, { heel: h1(t) }).knee });
  const free = (t) => (jump && t > D.off && t < D.land ? legs(t, { heel: fly.heel(t), knee: Math.max(3, fly.knee(t)), loose: 0.4 * ease(t, D.off, D.off + 0.17) * (1 - ease(t, D.land - 0.17, D.land)) }) : legs(t, { heel: t < (jump ? D.land : D.go) ? heel2(t) : h1(t) }));

  // ---------- ладони на полу: путь плеч ----------
  const e = 1 / 480, still = (t) => { for (let i = 0; i < 4; i++) free(t); return b.chest(); }, near = (t, d) => { const p = still(t), q = still(t + d); return [(q.y - p.y) / d, (q.z - p.z) / d]; }, v1 = near(T, -1 / 120), v2 = near(AT.rise, 1 / 120);
  log(`скорость плеч у касания ${v1.map((v) => v.toFixed(2)).join(' ')}, после отрыва ладоней ${v2.map((v) => v.toFixed(2)).join(' ')} м/с`);
  const sy = curve([[0, W.y + DOWN.dy, v1[0]], [AT.back, W.y + 0.484], [0.38, W.y + 0.5], [AT.plank, q0.y - 0.012], [AT.settle, q0.y, 0], [AT.ready, q0.y, 0], [AT.forth, q0.y - 0.01], [1.31, W.y + 0.5], [AT.near, W.y + 0.486], [AT.rise, W.y + UP.dy, v2[0]]]);
  const sz = curve([[0, W.z + DOWN.dz, v1[1]], [AT.back, W.z + 0.02], [0.38, W.z + 0.05], [AT.plank, q0.z + 0.004], [AT.settle, q0.z, 0], [AT.ready, q0.z, 0], [AT.forth, q0.z + 0.012], [1.31, W.z + 0.045], [AT.near, W.z + 0.01], [AT.rise, W.z + UP.dz, v2[1]]]);
  const place = (t) => { posture(t); chestAt(sy(t), sz(t)); };
  const bent = curve([[AT.plank, 13, -60], [AT.settle, PLANK.knee, 0], [AT.ready, PLANK.knee, 0], [AT.forth, 12, 150]]);
  const stretch = (t) => { place(t); const h = b.joint('thigh_r'), l = legLength(b, bent(t)); return root((a) => onBall(b, { ...BACK, z: zBack, floor: F, heel: a }).p.distanceTo(h) - l, 60, 64); };
  const slope = (g, t) => (g(t + e) - g(t - e)) / (2 * e), h3 = stretch(AT.plank), h4 = stretch(AT.forth);
  const hop = [curve([[AT.back, heel1(AT.back), 260], [0.37, 74], [AT.plank, h3, slope(stretch, AT.plank)]]), curve([[AT.forth, h4, slope(stretch, AT.forth)], [1.3, 72], [AT.near, heel2(AT.near), -160]])];
  const held = (t) => {
    place(t);
    let f;
    if (t <= AT.back) f = { ...wide, heel: heel1(t) };
    else if (t < AT.plank || (t > AT.forth && t < AT.near)) { // стопы перелетают назад или вперёд невысоко над полом
      const go = t < AT.plank, k = go ? share(t, AT.back, AT.plank) : share(t, AT.forth, AT.near), w = go ? s5(k) : 1 - s5(k);
      f = { x: lerp(FEET.x, BACK.x, w), z: lerp(FEET.z, zBack, w), yaw: lerp(FEET.yaw, BACK.yaw, w), wide: lerp(wide.wide, 1, w), heel: hop[go ? 0 : 1](t), up: 0.07 * 16 * (k * (1 - k)) ** 2, loose: 0.4 * 16 * (k * (1 - k)) ** 2 };
    } else if (t <= AT.forth) f = { ...BACK, z: zBack, heel: stretch(t) };
    else f = { ...wide, heel: heel2(t) };
    const l = leg(f);
    b.fingers.r = b.fingers.l = H.fingers;
    return { ...l, arm: onFloor() };
  };

  const rows = [], FROM = jump ? (D.off + D.land) / 2 : 0.05, start = Math.round(FROM * FPS) / FPS;
  const knees = b.patch('колено над ковриком', /^(thigh|shin)(_ease\d)?_r/);
  // отрезки от касания ладоней; показ начинается с самой узнаваемой позы
  const plan = jump
    ? [['back', 0, AT.settle], ['plank', AT.settle, AT.ready], ['forth', AT.ready, AT.rise], ['up', AT.rise, (D.off + D.land) / 2], ['down', (D.off + D.land) / 2, T]]
    : [['back', 0, AT.settle], ['plank', AT.settle, AT.ready], ['forth', AT.ready, AT.rise], ['up', AT.rise, D.up], ['top', D.up, D.go], ['down', D.go, T]];
  const cuts = plan.flatMap(([id, a, c]) => { const p = Math.round(a * FPS) / FPS, q = Math.round(c * FPS) / FPS; return start > p + 1e-6 && start < q - 1e-6 ? [{ id, from: p, dur: start - p }, { id, from: start, dur: q - start }] : [{ id, from: p, dur: q - p }]; });
  const phases = [...cuts.filter((p) => p.from >= start - 1e-6), ...cuts.filter((p) => p.from < start - 1e-6)].map(({ id, dur }) => ({ id, dur }));
  const res = film(b, log, {
    dur: T, fps: FPS, phases, gear: () => [{ kind: 'mat', width: 0.86, length: 1.96, thick: F, z: -0.16 }],
    levels: jump ? { quadriceps: 1, gluteal: 0.8, calves: 0.6, abs: 0.6, front_deltoids: 0.5, triceps: 0.4 } : { quadriceps: 1, gluteal: 0.8, abs: 0.8, front_deltoids: 0.5, triceps: 0.4, calves: 0.35 },
    pose: (x) => {
      const t = (x + start) % T, l = t <= AT.rise ? held(t) : free(t);
      rows.push(`${x.toFixed(2)} (${t.toFixed(2)}): таз ${cm(b.hips().y)} ${cm(b.hips().z)}, корпус ${b.pitch.toFixed(0)}°, колено ${l.knee.toFixed(0)}°${l.miss > 0.5 ? ` НОГА НЕ ДОСТАЁТ ${l.miss.toFixed(0)}` : ''}, пятка ${l.heel.toFixed(0)}°, стопа над полом ${cm(l.up)}, колено над ковриком ${cm(b.gap(knees, Y, F))}, ц.т. ${cm(b.com().y)} ${cm(b.com().z)}, запястье ${b.joint('hand_r').toArray().map(cm).join(' ')}, локоть ${b.arm.r.elbow.toFixed(0)}°${l.arm.miss > 0.5 ? ` РУКА НЕ ДОСТАЁТ ${l.arm.miss.toFixed(0)}` : ''}`);
    },
  });
  rows.filter((_, i) => i % 5 === 0).forEach((r) => log(r));
  return res;
}
export { deg };
