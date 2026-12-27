// Йога стоя, скрутки: перевёрнутый боковой угол, скручивание в низком выпаде и в позе стула, перевёрнутый треугольник.
import { Body } from './body.mjs';
import { dress, openHand } from './hands.mjs';
import { FORE, THIGH, UPPER, apart, between as gap, fit, kneelOn, on as along, onFloor, prayer, shinSpot, strain } from './still-yogaa.mjs';
import { F, SIDES, V, X, Y, Z, arc, arm, armSpan, armState, between, bothSides, chest, cm, cycle, hump, inLine, leaving, legSpan, lerp, longHand, own, pace, part, posture, quads, rad, report, stance, stride, yogaMat } from './yogstand.mjs';

/**
 * Скрутка вправо с ладонями у груди: левый локоть упёрт снаружи в правое колено. legs() ставит ноги и таз.
 * nominal — привычные углы корпуса, к которым тянется подбор; high — плечо выше колена хотя бы на столько, body — рёбра от оси бедра, м. Перенесено из still-yogaa.mjs.
 * Возвращает { trunk — описание корпуса для posture, hands — { y, z, tilt, l, r }: ладони и куда смотрят локти, в осях груди }.
 */
function wrap(b, H, { legs, nominal, out = 0.107, up = 0.045, high = 0.15, look = -9, spot = [0.02, 0.222], laps = 6, body = 0.17 }, log) {
  const N = { pitch: 45, roll: -8, rot: -10, side: -2, flex: 2, pelvis: -14, ...nominal }, x = { ...N, cy: spot[0], cz: spot[1] }, right = V(-1, -0.4, -0.1);
  const put = (e) => { b.pelvis = { rotation: N.pelvis }; b.spine = { rotation: e.rot, side_bend: e.side, flexion: e.flex }; };
  b.neck = { rotation: look, flexion: 0 };
  Object.assign(b.arm.l, { protraction: 16, elevation: 0 }); Object.assign(b.arm.r, { protraction: -8, elevation: 0 });
  let E, C, wrist, tilt = 30;
  for (let i = 0; i < laps; i++) {
    const at = b.hips(), K = b.joint('shin_r'), H0 = b.joint('thigh_r');
    E = K.clone().add(V(-out, up, 0)).addScaledVector(H0.clone().sub(K).normalize(), 0.03);
    const r = fit(b, { pitch: x.pitch, roll: x.roll, rot: x.rot, side: x.side, flex: x.flex, cy: x.cy * 100, cz: x.cz * 100 }, (e) => {
      b.hipsAt(at);
      const w = b.world(), S = b.joint('upper_arm_l', w), R = b.joint('upper_arm_r', w); C = chest(b, w); wrist = C.point(V(0, e.cy / 100, e.cz / 100));
      const Wl = wrist.clone().addScaledVector(C.dir(X), 0.03), Wr = wrist.clone().addScaledVector(C.dir(X), -0.03), ribs = (k) => gap(b.joint(k, w), b.joint(k, w).add(C.dir(V(0, 0, 0.04))), along(H0, K, 0.25), K);
      return [(S.distanceTo(E) - UPPER) * 1000, (Wl.distanceTo(E) - FORE) * 1000, (R.distanceTo(Wr) - 0.33) * 60, apart(S.y, K.y + high, 0.6), apart(ribs('spine_03'), body, 0.6), apart(ribs('spine_04'), body, 0.6), apart(ribs('spine_05'), body, 0.6),
        (e.cy / 100 - spot[0]) * 220, (e.cz / 100 - spot[1]) * 220, ...[[b.pitch, N.pitch, 1], [b.roll, N.roll, 0.5], [e.rot, N.rot, 2], [e.side, N.side, 1.5], [e.flex, N.flex, 2]].map(([a, c, k]) => (a - c) * k)];
    }, { put, lim: { rot: [-13, 0], side: [-9, 9], flex: [-3, 10] } });
    Object.assign(x, { pitch: b.pitch, roll: b.roll, rot: r.rot, side: r.side, flex: r.flex, cy: r.cy / 100, cz: r.cz / 100, error: r.error });
    legs();
    C = chest(b); wrist = C.point(V(0, x.cy, x.cz));
    const pray = (t, say) => { prayer(b, H, { c: wrist, ax: C.dir(X), dir: C.dir(V(0, Math.cos(rad(t)), Math.sin(rad(t)))) }, { l: (S) => E.clone().sub(S), r: C.dir(right) }, say); return strain(b, 'r') + strain(b, 'l'); };
    // куда смотрят пальцы, выбирают запястья
    let best = Infinity;
    for (let t = -40; t <= 130; t += 10) { const v = pray(t); if (v < best) { best = v; tilt = t; } }
    pray(tilt, i === laps - 1 ? log : null);
  }
  log(`скрутка: ${Object.entries(x).map(([k, v]) => `${k} ${v.toFixed(Math.abs(v) < 1 ? 2 : 1)}`).join(', ')}; пальцы ${tilt}°; локоть мимо на ${(b.joint('forearm_l').distanceTo(E) * 1000).toFixed(0)} мм`);
  return {
    trunk: { pitch: x.pitch, roll: x.roll, hip: [0, 0, N.pelvis], flex: x.flex, side: x.side, turn: x.rot, look, l: [16, 0], r: [-8, 0] },
    hands: { y: x.cy, z: x.cz, tilt, l: E.clone().sub(b.joint('upper_arm_l')).applyQuaternion(C.q.clone().invert()), r: right },
  };
}
/** Ладони вместе между двумя положениями в осях груди: k = 0 — A, 1 — B. */
function pray(b, H, A, B, k, log) {
  const C = chest(b), t = rad(lerp(A.tilt, B.tilt, k));
  prayer(b, H, { c: C.point(V(0, lerp(A.y, B.y, k), lerp(A.z, B.z, k) + 0.022 * hump(k))), ax: C.dir(X), dir: C.dir(V(0, Math.cos(t), Math.sin(t))), press: 0.0004 }, { l: C.dir(arc(A.l, B.l, k)), r: C.dir(arc(A.r, B.r, k)) }, log);
}
/** Ладони у груди, локти в стороны и вниз. */
const CHEST = { y: -0.085, z: 0.242, tilt: 12, l: V(0.75, -1, 0), r: V(-0.75, -1, 0) };

/**
 * Скрутка целиком. Выход: сначала корпус поднимается (локоть уходит от колена вверх), потом разворачивается вперёд; вход — наоборот, поэтому локоть заходит за колено сверху.
 * legs(k) ставит ноги и таз (k = 0 — в позе, 1 — в паузе); up — корпус в паузе.
 */
function twistMove(b, H, { rhythm, W, legs, up }, log) {
  const state = leaving(rhythm);
  let all;
  const pose = (t, say) => {
    const { out, breath } = state(t), rise = part(out, 0, 0.82), turn = part(out, 0.22, 1), a = part(out, 0.1, 0.95);
    posture(b, W.trunk, up, rise, { turn, hip: turn, look: turn, side: turn, l: a, r: a }, breath);
    pray(b, H, W.hands, CHEST, a, say);
    all = legs(part(out, 0, 1));
    return {};
  };
  return { pose, legs: () => all };
}

// Правая нога впереди, задняя прямая на носке. Корпус скручен к переднему бедру, левый локоть снаружи колена, ладони вместе. Выход — корпус поднимается и разворачивается вперёд, ладони у груди
export const revolvedAngle = (fig, log) => {
  const b = new Body(fig), H = openHand(fig, { spread: -9 }), rhythm = pace({ hold: 3, out: 2.3, rest: 0.4, back: 2.5 });
  dress(b, H);
  const S = stride(b, { bend: 88, back: { heel: 62 }, trunk: () => { b.pitch = 50; b.pelvis = { rotation: -8 }; } }, log);
  const W = wrap(b, H, { legs: () => S.set(), nominal: { pitch: 64, rot: -11, flex: 1 } }, log);
  const M = twistMove(b, H, { rhythm, W, legs: (k) => S.set(lerp(88, 84, k), lerp(5, 7, k)), up: { pitch: 8, flex: [-3, -2, -1, -1, -1], girdle: [4, -2] } }, log);
  const res = cycle(b, log, { rhythm, pose: (_, t) => M.pose(t), levels: { ...quads('r', 1), 'gluteus_maximus@r': 0.8, 'gluteus_medius@r': 0.6, obliques: 1, abs: 0.6, lower_back: 0.4, 'calves@l': 0.35 }, gear: () => [yogaMat(0)] });
  for (const t of [0, 4, 5.5]) { M.pose(t, log); report(b, log, `${t}`, M.legs()); }
  return res;
};

// То же с задним коленом на коврике
export const revolvedLunge = (fig, log) => {
  const b = new Body(fig), H = openHand(fig, { spread: -9 }), rhythm = pace({ hold: 3, out: 2.3, rest: 0.4, back: 2.5 }), foot = { x: 0.095, z: 0.42, y: F, yaw: 3 }, hipY = 0.4, on = shinSpot(fig, 'l', { x: 0.1, z: -0.25, knee: 0.0445 });
  dress(b, H);
  b.pitch = 52; b.pelvis = { rotation: -8 };
  // место заднего колена: таз на заданной высоте, переднее колено над голеностопом
  const settle = () => {
    for (let i = 0; i < 6; i++) { const h = b.hips(); b.shift.y += hipY - h.y; b.step('r', foot); b.shift.z += b.joint('foot_r').z + 0.005 - b.joint('shin_r').z; b.step('r', foot); }
    const h = b.joint('thigh_l'), z = h.z - Math.sqrt(THIGH ** 2 - (h.y - on.K.y) ** 2 - (h.x - on.K.x) ** 2), d = z - on.K.z;
    on.K.z += d; on.A.z += d;
    return kneelOn(b, 'l', on);
  };
  b.hipsAt(V(0, hipY, 0)); settle();
  const W = wrap(b, H, { legs: settle, out: 0.1, nominal: { pitch: 48, rot: -11, flex: 2 } }, log);
  settle();
  // дальше стопа и колено стоят, таз на той же высоте
  const legs = (k) => {
    for (let i = 0; i < 5; i++) { const h = b.hips(); b.shift.x -= h.x; b.shift.y += lerp(hipY, hipY + 0.004, k) - h.y; const T = b.joint('thigh_l'); b.shift.z += on.K.z + Math.sqrt(THIGH ** 2 - (T.y - on.K.y) ** 2 - (T.x - on.K.x) ** 2) - T.z; }
    return [b.step('r', foot), kneelOn(b, 'l', on)];
  };
  const M = twistMove(b, H, { rhythm, W, legs, up: { pitch: 4, flex: [-3, -2, -1, -1, -1], girdle: [4, -2] } }, log);
  const res = cycle(b, log, { rhythm, pose: (_, t) => M.pose(t), levels: { ...quads('r', 0.8), 'gluteus_maximus@r': 0.8, 'gluteus_medius@r': 0.5, obliques: 1, abs: 0.6, lower_back: 0.4, 'iliacus@l': 0.6, 'psoas_major@l': 0.6 }, gear: () => [yogaMat(-0.12)] });
  for (const t of [0, 4, 5.5]) { M.pose(t, log); report(b, log, `${t}`, M.legs()); log(`   заднее колено мимо ${(b.joint('shin_l').distanceTo(on.K) * 1000).toFixed(1)} мм`); }
  return res;
};

// Поза стула со скруткой вправо, потом влево: колени вместе, таз низко. В паузе — поза стула с ладонями у груди
export const revolvedChair = (fig, log) => {
  const b = new Body(fig), H = openHand(fig, { spread: -9 }), rhythm = pace({ hold: 3, out: 1.6, rest: 0.4, back: 1.8 }), foot = Object.fromEntries(SIDES.map((s) => [s, { x: 0.07, z: 0, y: F, yaw: 0, pole: own(s, V(-0.07, 0, 1)) }]));
  dress(b, H);
  b.pitch = 50; b.pelvis = { rotation: -4 };
  // центр тяжести остаётся над стопами: таз чуть отходит в сторону, противоположную повороту
  const legs = (k = 0, times = 8) => {
    const L = legSpan(b, lerp(94, 88, k));
    for (let i = 0; i < times; i++) { b.steps(foot); const a = b.joint('foot_r'), hr = b.joint('thigh_r'); b.shift.z += b.arch(foot.r) - 0.01 - b.com().z; b.shift.y += a.y + Math.sqrt(Math.max(0.02, L ** 2 - (hr.z - a.z) ** 2 - (hr.x - a.x) ** 2)) - hr.y; b.shift.x += lerp(-0.066, 0, k) - b.com().x; }
    return b.steps(foot);
  };
  b.hipsAt(V(0, 0.55, -0.3)); legs();
  const W = wrap(b, H, { legs, nominal: { pitch: 45, rot: -11, flex: 2, pelvis: -4 }, laps: 8 }, log);
  const M = twistMove(b, H, { rhythm, W, legs: (k) => legs(k, 12), up: { pitch: 38, flex: [0, -1, -2, -2, -2], nod: -3, girdle: [4, -2] } }, log);
  const res = cycle(b, log, { rhythm, pose: (_, t) => M.pose(t), levels: { quadriceps: 1, gluteal: 0.8, obliques: 1, abs: 0.7, lower_back: 0.5 }, gear: () => [yogaMat(0.05)] });
  for (const t of [0, 3.8, 4.8]) { M.pose(t, log); report(b, log, `${t}`, M.legs()); }
  return bothSides(fig, res, log);
};

// Узкая стойка, обе ноги прямые, корпус наклонён к правой ноге и скручен вправо: левая ладонь на полу снаружи стопы, правая рука отвесно вверх. Выход — корпус поднимается и разворачивается, руки остаются в одну линию
export const revolvedTriangle = (fig, log) => {
  const b = new Body(fig), H = openHand(fig, { spread: 2 }), rhythm = pace({ hold: 3, out: 2.7, rest: 0.4, back: 2.8 }), state = leaving(rhythm);
  dress(b, longHand, ['r']); b.fingers.l = H.fingers;
  const long = 0.86, feet = { r: { x: 0.085, z: long / 2, y: F, yaw: 2 }, l: { x: 0.11, z: -long / 2, y: F, yaw: 38 } }, HIP = -14, LOOK = -12;
  b.pitch = 84; b.pelvis = { rotation: HIP }; b.spine = { rotation: -11, flexion: 1 };
  let aside = 0; // таз отходит влево, чтобы центр тяжести остался между стопами, когда ладонь оторвётся от пола
  const stand = stance(b, feet), span = { r: legSpan(b, 4), l: legSpan(b, 4) };
  const legs = (x = -0.042) => { let all; for (let i = 0; i < 5; i++) { all = stand(span, aside); aside += b.com().x - x; } return all; };
  const palm = onFloor(H, 'l', { x: -0.2, z: long / 2 + 0.07, yaw: 0 });
  legs();
  let r;
  const high = () => inLine(b, 'r', V(-0.03, 1, 0), chest(b).dir(V(0, 0.6, 0.8)), { bend: 4, twist: 0 });
  for (let i = 0; i < 6; i++) {
    const at = b.hips();
    b.aimAt('l', palm.p, V(1, 0, -0.4), -80);
    r = fit(b, { pitch: b.pitch, roll: b.roll, rot: r?.rot ?? -11, flex: r?.flex ?? 1, side: r?.side ?? 0 }, (e) => { b.hipsAt(at); const S = b.joint('upper_arm_l'), v = S.clone().sub(palm.p); return [(v.length() - armSpan(b, 5, 'l')) * 1000, v.x * 200, v.z * 200, (b.pitch - 88) * 1, b.roll * 1.2, (e.rot + 12) * 3, (e.flex - 1) * 4, e.side * 4]; }, { put: (e) => { b.spine = { rotation: e.rot, flexion: e.flex, side_bend: e.side }; }, lim: { rot: [-14, 0], flex: [-3, 8] } });
    legs();
    arm(b, 'l', palm, V(1, 0, -0.4), i === 5 ? log : null); high();
  }
  const DOWN = { pitch: b.pitch, roll: b.roll, hip: [0, 0, HIP], flex: r.flex, side: r.side, turn: r.rot, look: LOOK, girdle: [0, 0] }, TALL = { pitch: 5, flex: [-1, -1, -1.5, -1, -1], girdle: [-2, -3] };
  log(`корпус ${JSON.stringify(r.all)}, ошибка ${r.error.toFixed(1)}`);
  let rest, both;
  const pose = (t) => {
    const { out, breath } = state(t), rise = part(out, 0, 0.88), turn = part(out, 0.3, 1);
    posture(b, DOWN, TALL, rise, { turn, hip: turn, look: part(out, 0.2, 0.95), side: turn }, 0);
    both = legs(lerp(-0.042, 0, rise));
    if (out > 0) {
      const a = part(out, 0, 0.85), C = chest(b);
      b.fingers.l = longHand.fingers; b.fingers.r = longHand.fingers;
      inLine(b, 'r', C.dir(V(-1, 0, 0.02)), C.dir(V(0, 0, 1)), { bend: 3 }); inLine(b, 'l', C.dir(V(1, 0, 0.02)), C.dir(V(0, 0, 1)), { bend: 3 });
      const T = Object.fromEntries(SIDES.map((s) => [s, armState(b, s)]));
      for (const s of SIDES) between(b, s, rest[s], T[s], a);
    } else { b.fingers.l = H.fingers; arm(b, 'l', palm, V(1, 0, -0.4)); high(); }
    if (breath) b.arm.r.elevation += 0.5 * breath;
    return {};
  };
  for (let i = 0; i < 5; i++) pose(0);
  rest = Object.fromEntries(SIDES.map((s) => [s, armState(b, s)]));
  const res = cycle(b, log, { rhythm, pose: (_, t) => pose(t), levels: { 'hamstring@r': 1, 'gluteus_maximus@r': 0.8, 'gluteus_medius@r': 0.7, lower_back: 0.8, obliques: 0.6, 'hamstring@l': 0.4 }, gear: () => [yogaMat(0.02)] });
  for (const t of [0, 4, 5.7]) { pose(t); report(b, log, `${t}`, both); log(`   кисть l ${SIDES.map((s) => b.hand(s).wrist.toArray().map(cm).join(' ')).reverse().join(', r ')}`); }
  return res;
};
