// Упор присев — упор лёжа в четыре счёта: присед с ладонями на полу → прыжком в упор лёжа → прыжком обратно → встать.
// Устроено как бёрпи (jumps-burpee.mjs), только без отжимания и прыжка вверх. Тело ставится двумя способами:
// руки свободны (free) — центр тяжести идёт над стопами, руки висят; ладони на полу (held) — они стоят на месте, над ними держатся плечи. На стыках скорости совпадают.
import * as THREE from 'three';
import { V, deg, lerp, rad, s5, tempo } from './kit.mjs';
import { Body, Y, at, cm, elbowTo } from './body.mjs';
import { openHand, planted } from './hands.mjs';
import { span } from './hang.mjs';
import { root } from './solve.mjs';
import { FPS, balance, curve, foot, legLength, legText, loop, onBall } from './jumps-air.mjs';

const MAT = { width: 0.86, length: 1.96, thick: 0.012 }, F = MAT.thick;
const T = 120 / FPS, FROM = 1.1; // FROM — с какого момента начинается показ: ладони на полу, стопы ещё у рук
// моменты, отсчёт от положения стоя: пошёл вниз, ладони на полу, стопы ушли назад, упор лёжа, тело выпрямилось, стопы ушли вперёд, стопы у рук, ладони оторвались, снова стоит
const AT = { go: 0.15, hands: 1, back: 1.2, plank: 1.5667, settle: 1.8, forth: 2.1, near: 2.4667, rise: 2.7333, up: 3.75 };
const HAND = { x: 0.285, z: 0.48, yaw: 8 }, FEET = { x: 0.125, z: 0, yaw: 10 }, BACK = { x: 0.095, yaw: 5 };
const PLANK = { knee: 5, elbow: 7, over: 0.05, heel: 66, spine: -2, neck: -4, sag: 3 };
const UPPER = 0.2708, FORE = 0.2476; // плечо и предплечье, м
const SHARE = [0.22, 0.24, 0.22, 0.18, 0.14]; // как прогиб делится между позвонками
const share = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
/** Пальцы между раскрытой ладонью (k = 0) и свободной, чуть согнутой кистью (k = 1). */
const mixHand = (a, b, k) => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map((n) => [n, Object.fromEntries([...new Set([...Object.keys(a[n] ?? {}), ...Object.keys(b[n] ?? {})])].map((x) => [x, lerp(a[n]?.[x] ?? 0, b[n]?.[x] ?? 0, k)]))]));

export function thrust(fig, log, loose) {
  const palm = openHand(fig, { spread: 5 }, log), b = new Body(fig, { grip: palm.fingers }), rest = fig.pose({}).world, S5 = b.id('spine_05');
  const middle = fig.joint(rest, 'upper_arm_r').applyMatrix4(rest[S5].clone().invert()).setX(0), chest = () => middle.clone().applyMatrix4(b.world()[S5]); // середина между плечами
  const W = V(-HAND.x, F + palm.lift, HAND.z), flat = palm.turn(Y, V(-Math.sin(rad(HAND.yaw)), 0, Math.cos(rad(HAND.yaw))));
  const trunk = (pitch, spine, neck) => { b.pitch = pitch; b.spine = { flexion: SHARE.map((k) => k * spine) }; b.neck = { flexion: neck }; };
  const chestAt = (y, z) => { const c = chest(); b.shift.y += y - c.y; b.shift.z += z - c.z; b.shift.x -= c.x; };
  /** Колено смотрит вперёд от ноги и чуть наружу — и в приседе, и в упоре лёжа. */
  const front = (f, out) => { const h = b.hips(), d = V(0, onBall(b, f).p.y + (f.up ?? 0) - h.y, f.z - h.z).normalize(); return V(-Math.sin(rad(out)), d.z * Math.cos(rad(out)), -d.y * Math.cos(rad(out))); };
  const leg = (f) => { const r = foot(b, 'r', { floor: F, ...f, pole: front(f, f.yaw + 1) }); b.mirror('r', ['leg']); return { ...r, heel: f.heel }; };

  // ---------- упор лёжа: тело — прямая линия, стопы стоят на носках ----------
  const line = (pitch, heel, z) => { // таз на линии от голеностопа, спина продолжает ноги
    trunk(pitch, PLANK.spine, PLANK.neck);
    const a = onBall(b, { ...BACK, z, floor: F, heel }).p, slope = rad(90 - pitch + PLANK.sag), l = legLength(b, PLANK.knee);
    b.hipsAt(V(0, a.y + l * Math.sin(slope), a.z + l * Math.cos(slope)));
  };
  b.setArm('r', { flexion: 80, abduction: 5, rotation: -20, elbow: 15, supination: -160, hand: -72, protraction: 6 }); b.mirror('r', ['arm']);
  const reach = span(PLANK.elbow), sr = () => b.joint('upper_arm_r');
  const pitch0 = root((p) => { line(p, PLANK.heel, 0); const s = sr(); return s.y - W.y - Math.sqrt(reach ** 2 - PLANK.over ** 2 - (s.x - W.x) ** 2); }, 72, 76);
  line(pitch0, PLANK.heel, 0);
  const zBack = W.z + PLANK.over - sr().z;
  line(pitch0, PLANK.heel, zBack);
  const q0 = chest();
  log(`упор лёжа: корпус ${pitch0.toFixed(1)}°, носки на ${cm(zBack)}, плечи ${cm(q0.y)} ${cm(q0.z - W.z)}`);

  // ---------- корпус на весь повтор ----------
  const pitch = curve([[AT.go, 1, 0], [0.42, 18], [0.7, 45], [AT.hands, 62], [AT.back, 67], [1.37, 85], [AT.plank, 78], [AT.settle, pitch0, 0], [AT.forth - 0.06, pitch0, 0], [2.28, 83], [AT.near, 69], [AT.rise, 64], [3.02, 46], [3.36, 18], [AT.up, 1, 0]], T);
  const spine = curve([[AT.go, -2, 0], [0.5, 6], [AT.hands, 21], [AT.back, 22], [AT.plank, 1], [AT.settle, PLANK.spine, 0], [AT.forth - 0.06, PLANK.spine, 0], [2.28, 12], [AT.near, 23], [AT.rise, 20], [3.1, 8], [AT.up, -2, 0]], T);
  const neck = curve([[AT.go, 0, 0], [0.5, -10], [AT.hands, -20], [AT.back, -20], [AT.settle, PLANK.neck, 0], [AT.forth - 0.06, PLANK.neck, 0], [AT.near, -20], [AT.rise, -20], [3.2, -9], [AT.up, 0, 0]], T);
  const posture = (t) => trunk(pitch(t), spine(t), neck(t));
  // пятки: почти всё время на полу, у самых рук подняты — человек стоит на носках
  const heel1 = curve([[AT.go, 0, 0], [0.6, 0, 0], [AT.hands, 13], [AT.back, 42, 260]]), heel2 = curve([[AT.near, 40, -160], [AT.rise, 18], [3.15, 0, 0], [AT.up, 0, 0]]);

  // ---------- ладони на полу ----------
  const degOf = (v) => (Math.atan2(v.z, -v.y) * 180) / Math.PI; // куда смотрит рука: 0 — вниз, 90 — вперёд
  const ELBOW = V(-0.6, 0, -0.85); // локоть опущенной руки смотрит назад и чуть наружу
  const plant = (p, q) => { const r = planted(b, 'r', { p, q, pole: ELBOW, lim: { hand: [-105, 10] } }); b.mirror('r', ['arm']); return r; };
  const onFloor = () => plant(W, flat);
  /** Поза с ладонями на полу: плечи на dy над кистями и на dz впереди них. */
  const DOWN = { dy: 0.488, dz: -0.035 }, UP = { dy: 0.49, dz: -0.05 };
  const seen = (t, { dy, dz }, heel) => { posture(t); chestAt(W.y + dy, W.z + dz); leg({ ...FEET, heel }); onFloor(); const v = W.clone().sub(b.joint('upper_arm_r')); return { c: b.com(), r: v.length(), turn: degOf(v), out: v.x / Math.hypot(v.y, v.z) }; };
  const s1 = seen(AT.hands, DOWN, heel1(AT.hands)), s2 = seen(AT.rise, UP, heel2(AT.rise));

  // ---------- руки свободны: висят от плеч ----------
  const t2 = AT.rise - T, stood = AT.up - T;
  const hangs = (a, stand, z) => curve([[t2, a], [stood, stand, 0], [AT.go, stand, 0], [AT.hands, z]]);
  const swing = hangs(s2.turn, 4, s1.turn), far = hangs(s2.r, 0.51, s1.r), out = hangs(s2.out, -0.13, s1.out);
  const hang = (t) => {
    const a = swing(t), bend = 180 - deg(Math.acos((UPPER ** 2 + FORE ** 2 - far(t) ** 2) / (2 * UPPER * FORE))), v = V(out(t), -Math.cos(rad(a)), Math.sin(rad(a))).normalize().multiplyScalar(far(t)), s = b.joint('upper_arm_r'), turn = lerp(-150, -105, s5(share(s.y + v.y - W.y, 0.05, 0.6)));
    b.aimAt('r', s.add(v), ELBOW, turn + 90);
    Object.assign(b.arm.r, { hand: 0, deviation: 0 });
    b.reach('r', (h) => [at(h.wrist, h.shoulder.clone().add(v)), elbowTo(h, ELBOW, 200), (h.a.supination - turn) * 0.3, (h.a.elbow - bend) * 0.7], { stiff: 5, calm: 0 });
    b.mirror('r', ['arm']);
  };
  const zc = b.arch({ z: 0, yaw: FEET.yaw });
  b.hipsAt(V(0, 0.9, 0));
  let top = 0; { let lo = 0.8, hi = 1.3; posture(0); hang(0); for (let i = 0; i < 24; i++) { top = (lo + hi) / 2; const r = balance(b, V(0, top, zc), () => leg({ ...FEET, heel: 0 })); if (r.knee > 6) lo = top; else hi = top; } }
  const cy = curve([[t2, s2.c.y, 0.25], [stood, top, 0], [AT.go, top, 0], [AT.hands, s1.c.y, -0.35]]), cz = curve([[t2, s2.c.z, -0.4], [stood, zc, 0], [AT.go, zc, 0], [AT.hands, s1.c.z, 0.4]]);
  log(`центр тяжести: стоя ${cm(top)} ${cm(zc)}, ладони на полу ${cm(s1.c.y)} ${cm(s1.c.z)}, ладони оторвались ${cm(s2.c.y)} ${cm(s2.c.z)}`);
  const free = (t) => {
    posture(t); hang(t);
    const l = balance(b, V(0, cy(t), cz(t)), () => leg({ ...FEET, heel: t < stood ? heel2(t + T) : heel1(t) })), h = b.hand('r'), k = 1 - s5(share(h.wrist.y - W.y, 0.06, 0.4));
    if (k > 0) Object.assign(l, { arm: plant(h.wrist, new THREE.Quaternion().setFromRotationMatrix(h.m).slerp(flat, k)), aim: h.wrist }); // у самого пола ладонь разворачивается плашмя
    return l;
  };

  // ---------- ладони на полу: плечи над кистями ----------
  const e = 1 / 480, near = (t, d) => { free(t); const p = chest(); free(t + d); const q = chest(); return [(q.y - p.y) / d, (q.z - p.z) / d]; };
  const v1 = near(AT.hands, -e), v2 = near(t2, e);
  const sy = curve([[AT.hands, W.y + DOWN.dy, v1[0]], [AT.back, W.y + 0.472], [1.38, W.y + 0.486], [AT.plank, q0.y - 0.012], [AT.settle, q0.y, 0], [AT.forth - 0.06, q0.y, 0], [AT.forth, q0.y - 0.008], [2.28, W.y + 0.488], [AT.near, W.y + 0.474], [AT.rise, W.y + UP.dy, v2[0]]]);
  const sz = curve([[AT.hands, W.z + DOWN.dz, v1[1]], [AT.back, W.z + 0.025], [1.38, W.z + 0.055], [AT.plank, q0.z + 0.004], [AT.settle, q0.z, 0], [AT.forth - 0.06, q0.z, 0], [AT.forth, q0.z + 0.006], [2.28, W.z + 0.045], [AT.near, W.z + 0.015], [AT.rise, W.z + UP.dz, v2[1]]]);
  const place = (t) => { posture(t); chestAt(sy(t), sz(t)); };
  /** В упоре лёжа колени почти прямые: пятка сама находит высоту, при которой нога достаёт до носков. */
  const bent = curve([[AT.plank, 12, -60], [AT.settle, PLANK.knee, 0], [AT.forth - 0.06, PLANK.knee, 0], [AT.forth, 10, 160]]);
  const stretch = (t) => { place(t); const h = b.joint('thigh_r'), l = legLength(b, bent(t)); return root((a) => onBall(b, { ...BACK, z: zBack, floor: F, heel: a }).p.distanceTo(h) - l, 60, 64); };
  const slope = (g, t) => (g(t + e) - g(t - e)) / (2 * e), h3 = stretch(AT.plank), h4 = stretch(AT.forth);
  const hop = [curve([[AT.back, heel1(AT.back), 260], [1.37, 74], [AT.plank, h3, slope(stretch, AT.plank)]]), curve([[AT.forth, h4, slope(stretch, AT.forth)], [2.26, 72], [AT.near, heel2(AT.near), -160]])];
  const held = (t) => {
    place(t);
    let f;
    if (t <= AT.back) f = { ...FEET, heel: heel1(t) };
    else if (t < AT.plank || (t > AT.forth && t < AT.near)) { // стопы перелетают назад или вперёд невысоко над полом
      const go = t < AT.plank, k = go ? share(t, AT.back, AT.plank) : share(t, AT.forth, AT.near), w = go ? s5(k) : 1 - s5(k);
      f = { x: lerp(FEET.x, BACK.x, w), z: lerp(FEET.z, zBack, w), yaw: lerp(FEET.yaw, BACK.yaw, w), heel: hop[go ? 0 : 1](t), up: 0.075 * 16 * (k * (1 - k)) ** 2 };
    } else if (t <= AT.forth) f = { ...BACK, z: zBack, heel: stretch(t) };
    else f = { ...FEET, heel: heel2(t) };
    const l = leg(f);
    return { ...l, arm: onFloor(), aim: W };
  };

  const knees = b.patch('колено над ковриком', /^(thigh|shin)(_ease\d)?_r/);
  const rows = [], res = loop(b, log, {
    rhythm: tempo([{ id: 'back', dur: AT.settle - FROM }, { id: 'plank', dur: AT.forth - 0.06 - AT.settle }, { id: 'forth', dur: AT.rise - 0.1 - AT.forth + 0.06 }, { id: 'up', dur: AT.up - AT.rise + 0.1 }, { id: 'top', dur: T + AT.go - AT.up }, { id: 'down', dur: FROM - AT.go }]),
    levels: { quadriceps: 1, gluteal: 0.8, abs: 0.8, front_deltoids: 0.5, triceps: 0.4, calves: 0.35 }, gear: () => [{ kind: 'mat', ...MAT, z: -0.11 }],
    pose: (x) => {
      const t = (x + FROM) % T, l = t >= AT.hands && t <= AT.rise ? held(t) : free(t > AT.rise ? t - T : t), h = b.hand('r');
      for (const s of ['r', 'l']) b.fingers[s] = mixHand(palm.fingers, loose, s5(share(h.wrist.y - W.y, 0.01, 0.3)));
      rows.push(`${x.toFixed(3)} (${t.toFixed(2)}) ${legText(b, l)}, z таза ${cm(b.hips().z)}, колено над ковриком ${cm(b.gap(knees, Y, F))}, корпус ${b.pitch.toFixed(0)}, ц.т. ${cm(b.com().y)} ${cm(b.com().z)} | кисть ${h.wrist.toArray().map(cm).join(' ')}, локоть ${b.arm.r.elbow.toFixed(0)}${l.arm ? `, мимо ${(h.wrist.distanceTo(l.aim) * 1000).toFixed(1)} мм, доворот ${l.arm.tilt.toFixed(0)}` : ''}`);
      return {};
    },
  });
  rows.slice(-res.frames.length).filter((_, i) => i % 3 === 0).forEach((r) => log(r));
  return res;
}
