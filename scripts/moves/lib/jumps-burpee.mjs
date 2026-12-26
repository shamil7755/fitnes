// Бёрпи: присед с ладонями на полу → прыжком в упор лёжа → отжимание → прыжком к рукам → прыжок вверх.
// Тело ставится двумя способами. Руки свободны (free): центр тяжести летит по параболе и опускается на ноги, руки идут по дуге над плечами.
// Ладони на полу (held): они стоят на месте, над ними держатся плечи, а таз и ноги — от плеч. На стыках скорости совпадают.
import * as THREE from 'three';
import { V, deg, lerp, rad, s5, tempo } from './kit.mjs';
import { Body, Y, at, cm, elbowTo } from './body.mjs';
import { openHand, planted } from './hands.mjs';
import { span } from './hang.mjs';
import { root } from './solve.mjs';
import { FPS, aloft, balance, curve, foot, leap, legLength, legText, loop, onBall, rise } from './jumps-air.mjs';

const MAT = { width: 0.86, length: 1.96, thick: 0.012 }, F = MAT.thick;
const T = 140 / FPS, AIR = 13 / FPS, HALF = AIR / 2;
// моменты: приземлился, ладони на полу, стопы ушли назад, упор лёжа, тело выпрямилось, низ отжимания (с … по), верх, стопы ушли вперёд, стопы у рук, ладони оторвались, отрыв
const AT = { land: HALF, hands: 0.9, back: 1.1, plank: 1.4667, settle: 1.7, low: 2.4, press: 2.4667, top: 3.1667, forth: 3.3, near: 3.6667, rise: 3.9333, off: T - HALF };
const HAND = { x: 0.285, z: 0.48, yaw: 8 }, FEET = { x: 0.125, z: 0, yaw: 10 }, BACK = { x: 0.095, yaw: 5 };
const PLANK = { knee: 5, elbow: 9, over: 0.06, heel: [66, 57], gap: 0.04, spine: -3, neck: -4, sag: 3.5 };
const UPPER = 0.2708, FORE = 0.2476; // плечо и предплечье, м
const SHARE = [0.22, 0.24, 0.22, 0.18, 0.14]; // как прогиб делится между позвонками
const share = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));

/** Пальцы между раскрытой ладонью (k = 0) и свободной, чуть согнутой кистью (k = 1). */
const mixHand = (a, b, k) => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map((n) => [n, Object.fromEntries([...new Set([...Object.keys(a[n] ?? {}), ...Object.keys(b[n] ?? {})])].map((x) => [x, lerp(a[n]?.[x] ?? 0, b[n]?.[x] ?? 0, k)]))]));

export function burpee(fig, log, loose) {
  const palm = openHand(fig, { spread: 5 }, log), b = new Body(fig, { grip: palm.fingers }), rest = fig.pose({}).world, S5 = b.id('spine_05'), back5 = rest[S5].clone().invert();
  const shoulder = fig.joint(rest, 'upper_arm_r').applyMatrix4(back5), middle = shoulder.clone().setX(0); // плечо и середина между плечами в осях грудной клетки
  const chest = () => middle.clone().applyMatrix4(b.world()[S5]);
  const W = V(-HAND.x, F + palm.lift, HAND.z), flat = palm.turn(Y, V(-Math.sin(rad(HAND.yaw)), 0, Math.cos(rad(HAND.yaw))));
  const trunk = (pitch, spine, neck) => { b.pitch = pitch; b.spine = { flexion: SHARE.map((k) => k * spine) }; b.neck = { flexion: neck }; };
  const chestAt = (y, z) => { const c = chest(); b.shift.y += y - c.y; b.shift.z += z - c.z; b.shift.x -= c.x; };
  /** Колено смотрит вперёд от ноги и чуть наружу — и в приседе, и в упоре лёжа. */
  const front = (f, out) => { const h = b.hips(), d = V(0, onBall(b, f).p.y + (f.up ?? 0) - h.y, f.z - h.z).normalize(); return V(-Math.sin(rad(out)), d.z * Math.cos(rad(out)), -d.y * Math.cos(rad(out))); };
  const leg = (f) => { const r = foot(b, 'r', { floor: F, ...f, pole: front(f, f.yaw + 1) }); b.mirror('r', ['leg']); return { ...r, heel: f.heel }; };

  // ---------- упор лёжа и отжимание: тело — прямая линия, стопы стоят на носках ----------
  const line = (pitch, heel, z) => { // таз на линии от голеностопа, спина продолжает ноги
    trunk(pitch, PLANK.spine, PLANK.neck);
    const a = onBall(b, { ...BACK, z, floor: F, heel }).p, slope = rad(90 - pitch + PLANK.sag), l = legLength(b, PLANK.knee);
    b.hipsAt(V(0, a.y + l * Math.sin(slope), a.z + l * Math.cos(slope)));
  };
  b.setArm('r', { flexion: 80, abduction: 5, rotation: -20, elbow: 15, supination: -160, hand: -72, protraction: 6 }); b.mirror('r', ['arm']);
  const reach = span(PLANK.elbow), sr = () => b.joint('upper_arm_r');
  const pitch0 = root((p) => { line(p, PLANK.heel[0], 0); const s = sr(); return s.y - W.y - Math.sqrt(reach ** 2 - PLANK.over ** 2 - (s.x - W.x) ** 2); }, 72, 76);
  line(pitch0, PLANK.heel[0], 0);
  const zBack = W.z + PLANK.over - sr().z, skin = b.patch('chest', /^(spine|clavicle|scapula)/, (p, n) => n[2] > 0.2);
  const pitch1 = root((p) => { line(p, PLANK.heel[1], zBack); return b.gap(skin, Y, F) - PLANK.gap; }, 82, 86);
  const push = (u) => { line(lerp(pitch0, pitch1, u), lerp(...PLANK.heel, u), zBack); return chest(); };
  const down = (t) => (t < AT.low ? s5(share(t, AT.settle, AT.low)) : t < AT.press ? 1 : 1 - s5(share(t, AT.press, AT.top)));
  const C0 = push(0), C1 = push(1);
  log(`упор: корпус ${pitch0.toFixed(1)}° вверху, ${pitch1.toFixed(1)}° внизу; носки на ${cm(zBack)}; плечи ${cm(C0.y)} ${cm(C0.z - W.z)} → ${cm(C1.y)} ${cm(C1.z - W.z)}`);

  // ---------- корпус на весь повтор ----------
  const pushing = (t) => t >= AT.settle && t <= AT.top;
  const pitch = curve([[0, -2], [AT.land, 8], [0.38, 25], [0.62, 48], [AT.hands, 62], [AT.back, 67], [1.28, 77], [AT.plank, 76], [AT.settle, pitch0, 0], [AT.top, pitch0, 0], [AT.forth, pitch0 + 1], [3.48, 84], [AT.near, 69], [AT.rise, 64], [4.14, 46], [4.31, 20], [AT.off, 4]], T);
  const spine = curve([[0, -8], [AT.land, -2], [0.45, 5], [AT.hands, 21], [AT.back, 22], [AT.plank, 1], [AT.settle, PLANK.spine, 0], [AT.top, PLANK.spine, 0], [3.48, 12], [AT.near, 23], [AT.rise, 20], [4.2, 6], [AT.off, -5]], T);
  const neck = curve([[0, -4], [AT.land, -5], [0.45, -12], [AT.hands, -20], [AT.back, -20], [AT.settle, PLANK.neck, 0], [AT.top, PLANK.neck, 0], [AT.near, -20], [AT.rise, -20], [AT.off, -8]], T);
  const posture = (t) => trunk(pitch(t), spine(t), neck(t));

  // ---------- стопы на опоре ----------
  const heel1 = curve([[AT.land, 40, -700], [AT.land + 0.1, 7, -90], [0.42, 3], [0.62, 4], [AT.hands, 13], [AT.back, 42, 260]]), heel2 = curve([[AT.near, 40, -160], [AT.rise, 18], [4.2, 9], [AT.off - 0.1, 14], [AT.off, 45, 650]]);

  // ---------- ладони на полу ----------
  const degOf = (v) => (Math.atan2(v.z, -v.y) * 180) / Math.PI; // куда смотрит рука: 0 — вниз, 90 — вперёд, 180 — вверх
  /** Локоть: у опущенной руки смотрит назад и чуть наружу, у поднятой — в сторону и вперёд. */
  const elbowOut = (a) => V(-0.6 - 0.3 * share(a, 0, 180), -0.85 * Math.sin(rad(a)), -0.85 * Math.cos(rad(a))), TUCK = V(-0.5, 0.65, -0.57);
  const plant = (p, q, pole) => { const r = planted(b, 'r', { p, q, pole, lim: { hand: [-105, 10] } }); b.mirror('r', ['arm']); return r; };
  const onFloor = (u = 0) => { for (let i = 0; i < 2; i++) { const r = plant(W, flat, elbowOut(degOf(W.clone().sub(b.joint('upper_arm_r')))).lerp(TUCK, u)); if (i || u) return r; } };
  /** Поза с ладонями на полу: плечи на dy над кистями и на dz впереди них. */
  const DOWN = { dy: 0.488, dz: -0.035 }, UP = { dy: 0.49, dz: -0.05 };
  const seen = (t, { dy, dz }, heel) => { posture(t); chestAt(W.y + dy, W.z + dz); leg({ ...FEET, heel }); onFloor(); const v = W.clone().sub(b.joint('upper_arm_r')); return { c: b.com(), r: v.length(), turn: degOf(v), out: v.x / Math.hypot(v.y, v.z) }; };
  const s1 = seen(AT.hands, DOWN, heel1(AT.hands)), s2 = seen(AT.rise, UP, heel2(AT.rise));

  // ---------- руки свободны: кисть идёт по дуге вокруг плеча ----------
  const t2 = AT.rise - T;
  const swing = curve([[t2, s2.turn], [-0.45, 70], [-HALF, 157], [0, 174], [AT.land, 164], [0.6, 80], [AT.hands, s1.turn]]), far = curve([[t2, s2.r], [-0.42, 0.495], [-HALF, 0.508], [0, 0.514], [AT.land, 0.508], [0.55, 0.495], [AT.hands, s1.r]]), out = curve([[t2, s2.out], [-HALF, -0.03], [0, 0.02], [AT.land, -0.02], [AT.hands, s1.out]]);
  const hang = (t) => {
    const a = swing(t), bend = 180 - deg(Math.acos((UPPER ** 2 + FORE ** 2 - far(t) ** 2) / (2 * UPPER * FORE))), v = V(out(t), -Math.cos(rad(a)), Math.sin(rad(a))).normalize().multiplyScalar(far(t)), pole = elbowOut(a), turn = lerp(-160, -90, s5(share(a, 20, 150)));
    b.aimAt('r', b.joint('upper_arm_r').add(v), pole, turn + 90);
    Object.assign(b.arm.r, { hand: 0, deviation: 0 });
    b.reach('r', (h) => [at(h.wrist, h.shoulder.clone().add(v)), elbowTo(h, pole, 200), (h.a.supination - turn) * 0.3, (h.a.elbow - bend) * 0.7], { stiff: 5, calm: 0 });
    b.mirror('r', ['arm']);
    return a;
  };

  // ---------- прыжок: центр тяжести летит по параболе ----------
  const zc = 0.1;
  const height = (t, heel, knee) => { posture(t); hang(t); let lo = 0.8, hi = 1.3; for (let i = 0; i < 24; i++) { const y = (lo + hi) / 2, r = balance(b, V(0, y, zc), () => leg({ ...FEET, heel })); if (r.knee > knee) lo = y; else hi = y; } return lo; };
  b.hipsAt(V(0, 0.9, 0));
  const y0 = height(-HALF, heel2(AT.off), 24), y1 = height(AT.land, heel1(AT.land), 28);
  const cy = curve([[t2, s2.c.y, 0.25], ...leap(-HALF, AIR, y0, y1), [AT.land + 0.16, y1 - 0.235, -1.15, 2], [AT.hands, s1.c.y, -0.35]]), cz = curve([[t2, s2.c.z, -0.45], [-HALF, zc, 0], [AT.land, zc, 0], [0.55, zc - 0.005], [AT.hands, s1.c.z, 0.5]]);
  log(`отрыв: центр тяжести на ${cm(y0)} см, касание ${cm(y1)}, прыжок на ${cm(rise(AIR))} см; присед: ${cm(s1.c.y)} ${cm(s1.c.z)}, вставание: ${cm(s2.c.y)} ${cm(s2.c.z)}`);
  const legs = (t, f) => { posture(t); hang(t); return balance(b, V(0, cy(t), cz(t)), () => leg({ ...FEET, ...f })); };
  const h2 = (t) => heel2(t + T), air = aloft({ off: -HALF, on: AT.land, heel: 60, knee: 8, settle: { heel: 0.12, knee: 0.08 } }, { heel: h2, knee: (t) => legs(t, { heel: h2(t) }).knee }, { heel: heel1, knee: (t) => legs(t, { heel: heel1(t) }).knee });
  const free = (t) => {
    const flying = t > -HALF && t < AT.land, f = flying ? { heel: air.heel(t), knee: Math.max(3, air.knee(t)) } : { heel: t < 0 ? h2(t) : heel1(t) }, l = legs(t, f), h = b.hand('r'), k = 1 - s5(share(h.wrist.y - W.y, 0.06, 0.4));
    if (k > 0) Object.assign(l, { arm: plant(h.wrist, new THREE.Quaternion().setFromRotationMatrix(h.m).slerp(flat, k), elbowOut(swing(t))), aim: h.wrist }); // у самого пола ладонь разворачивается плашмя
    return l;
  };

  // ---------- ладони на полу: плечи над кистями ----------
  const e = 1 / 480, near = (t, d) => { free(t); const p = chest(); free(t + d); const q = chest(); return [(q.y - p.y) / d, (q.z - p.z) / d]; };
  const v1 = near(AT.hands, -e), v2 = near(t2, e), q0 = { y: C0.y, z: C0.z };
  const sy = curve([[AT.hands, W.y + DOWN.dy, v1[0]], [AT.back, W.y + 0.472], [1.28, W.y + 0.488], [AT.plank, q0.y - 0.012], [AT.settle, q0.y, 0], [AT.top, q0.y, 0], [AT.forth, q0.y - 0.008], [3.48, W.y + 0.492], [AT.near, W.y + 0.474], [AT.rise, W.y + UP.dy, v2[0]]]);
  const sz = curve([[AT.hands, W.z + DOWN.dz, v1[1]], [AT.back, W.z + 0.025], [1.28, W.z + 0.06], [AT.plank, q0.z + 0.004], [AT.settle, q0.z, 0], [AT.top, q0.z, 0], [AT.forth, q0.z + 0.006], [3.48, W.z + 0.045], [AT.near, W.z + 0.015], [AT.rise, W.z + UP.dz, v2[1]]]);
  const place = (t) => { if (pushing(t)) push(down(t)); else { posture(t); chestAt(sy(t), sz(t)); } };
  /** В упоре лёжа колени почти прямые: пятка сама находит высоту, при которой нога достаёт до носков. */
  const bent = curve([[AT.plank, 12, -60], [AT.settle, PLANK.knee, 0], [AT.top, PLANK.knee, 0], [AT.forth, 13, 120]]);
  const stretch = (t) => { place(t); const h = b.joint('thigh_r'), l = legLength(b, bent(t)); return root((a) => onBall(b, { ...BACK, z: zBack, floor: F, heel: a }).p.distanceTo(h) - l, 60, 64); };
  const slope = (g, t) => (g(t + e) - g(t - e)) / (2 * e), h3 = stretch(AT.plank), h4 = stretch(AT.forth);
  const hop = [curve([[AT.back, heel1(AT.back), 260], [1.27, 74], [AT.plank, h3, slope(stretch, AT.plank)]]), curve([[AT.forth, h4, slope(stretch, AT.forth)], [3.46, 72], [AT.near, heel2(AT.near), -160]])];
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
    return { ...l, arm: onFloor(pushing(t) ? down(t) : 0), aim: W };
  };

  const rows = [], res = loop(b, log, {
    rhythm: tempo([{ id: 'down', dur: AT.low }, { id: 'touch', dur: AT.press - AT.low }, { id: 'up', dur: T - AT.press }]),
    levels: { quadriceps: 1, chest: 0.8, gluteal: 0.8, triceps: 0.6, abs: 0.6 }, gear: () => [{ kind: 'mat', ...MAT, z: -0.11 }],
    pose: (t) => {
      const l = t >= AT.hands && t <= AT.rise ? held(t) : free(t > AT.rise ? t - T : t), h = b.hand('r');
      for (const s of ['r', 'l']) b.fingers[s] = mixHand(palm.fingers, loose, s5(share(h.wrist.y - W.y, 0.01, 0.3)));
      rows.push(`${t.toFixed(3)} ${legText(b, l)}, z таза ${cm(b.hips().z)}, корпус ${b.pitch.toFixed(0)}, ц.т. ${cm(b.com().y)} ${cm(b.com().z)} | кисть ${h.wrist.toArray().map(cm).join(' ')}, локоть ${b.arm.r.elbow.toFixed(0)}${l.arm ? `, мимо ${(h.wrist.distanceTo(l.aim) * 1000).toFixed(1)} мм, доворот ${l.arm.tilt.toFixed(0)}` : ''}`);
      return {};
    },
  });
  rows.slice(-res.frames.length).forEach((r) => log(r));
  return res;
}
