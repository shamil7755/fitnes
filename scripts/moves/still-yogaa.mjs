// Йога, только картинки: стойки, скрутки, балансы, перевёрнутые позы и прогибы. Общее — lib/still-yogaa.mjs.
import { nearest, skin } from './lib/pilates-hold.mjs';
import { frameAt, freeze } from './lib/still.mjs';
import { minimize } from './lib/solve.mjs';
import { clasp } from './lib/absfloor-clasp.mjs';
import { lay } from './lib/stretch-touch.mjs';
import { inLine, longHand, stance } from './lib/asana-pose.mjs';
import { F, FORE, SIDES, SOFT, THIGH, UPPER, V, X, Y, Z, THREE, air, arm, armSpan, chest, cm, deg, dress, fit, footTurn, kneelOn, legSpan, near, onFloor, own, palmOn, prayer, apart, between, on as part, strain, quads, rad, relimb, say, shinSpot, still, yogaMat, yogi } from './lib/still-yogaa.mjs';
import { moves as yoga } from './yoga.mjs';
import { moves as posterior } from './posterior.mjs';

const HANDS_UP = { front_deltoids: 0.4 };

/** Выпад вдоль коврика, правая нога впереди: длина шага такая, чтобы колено стояло над голеностопом. trunk() ставит корпус; back — задняя стопа. */
function lunge(b, { bend = 85, straight = 5, front = {}, back, trunk, long = 1.1 }, log) {
  let stand;
  for (let i = 0; i < 12; i++) {
    const feet = { r: { x: 0.095, z: long / 2, y: F, yaw: 3, ...front }, l: { x: 0.1, z: -long / 2, y: F + (back.heel ? 0.006 : 0), yaw: 3, ...back } };
    trunk(); stand = stance(b, feet); stand({ r: legSpan(b, bend), l: legSpan(b, straight) });
    long += b.joint('shin_r').z - b.joint('foot_r').z;
  }
  const legs = () => stand({ r: legSpan(b, bend), l: legSpan(b, straight) });
  legs();
  log(`шаг ${cm(long)} см, таз ${say(b.hips())}`);
  return Object.assign(legs, { long });
}

/**
 * Скрутка вправо с ладонями у груди: левый локоть упёрт снаружи в правое колено. legs() ставит ноги, hips — где таз.
 * nominal — привычные углы корпуса, к которым тянется подбор; high — плечо выше колена хотя бы на столько, body — рёбра от оси бедра, м.
 */
function twisted(b, H, { legs, nominal, out = 0.1, up = 0.045, high = 0.15, neck = {}, hands = [0.02, 0.222], laps = 6, body = 0.17 }, log) {
  const N = { pitch: 45, roll: -8, rot: -10, side: -2, flex: 2, ...nominal }, x = { ...N, cy: hands[0], cz: hands[1] };
  const put = (e) => { b.pelvis = { rotation: N.pelvis ?? -14 }; b.spine = { rotation: e.rot, side_bend: e.side, flexion: e.flex }; };
  b.neck = { rotation: -9, flexion: 0, ...neck };
  Object.assign(b.arm.l, { protraction: 16, elevation: 0 }); Object.assign(b.arm.r, { protraction: -8, elevation: 0 });
  let E, C, wrist, tilt = 30;
  for (let i = 0; i < laps; i++) {
    const at = b.hips(), K = b.joint('shin_r'), H0 = b.joint('thigh_r'), T = H0.clone().sub(K).normalize();
    E = K.clone().add(V(-out, up, 0)).addScaledVector(T, 0.03);
    const r = fit(b, { pitch: x.pitch, roll: x.roll, rot: x.rot, side: x.side, flex: x.flex, cy: x.cy * 100, cz: x.cz * 100 }, (e) => {
      b.hipsAt(at);
      const w = b.world(), S = b.joint('upper_arm_l', w), R = b.joint('upper_arm_r', w); C = chest(b, w); wrist = C.point(V(0, e.cy / 100, e.cz / 100));
      const Wl = wrist.clone().addScaledVector(C.dir(X), 0.03), Wr = wrist.clone().addScaledVector(C.dir(X), -0.03), ribs = (k) => between(b.joint(k, w), b.joint(k, w).add(C.dir(V(0, 0, 0.04))), part(H0, K, 0.25), K);
      return [(S.distanceTo(E) - UPPER) * 1000, (Wl.distanceTo(E) - FORE) * 1000, (R.distanceTo(Wr) - 0.33) * 60, apart(S.y, K.y + high, 0.6), apart(ribs('spine_03'), body, 0.6), apart(ribs('spine_04'), body, 0.6), apart(ribs('spine_05'), body, 0.6),
        (e.cy / 100 - hands[0]) * 220, (e.cz / 100 - hands[1]) * 220, ...[[b.pitch, N.pitch, 1], [b.roll, N.roll, 0.5], [e.rot, N.rot, 2], [e.side, N.side, 1.5], [e.flex, N.flex, 2]].map(([a, c, k]) => (a - c) * k)];
    }, { put, lim: { rot: [-13, 0], side: [-9, 9], flex: [-3, 10] } });
    Object.assign(x, { pitch: b.pitch, roll: b.roll, rot: r.rot, side: r.side, flex: r.flex, cy: r.cy / 100, cz: r.cz / 100, error: r.error });
    legs();
    C = chest(b); wrist = C.point(V(0, x.cy, x.cz));
    const pray = (t, say) => { prayer(b, H, { c: wrist, ax: C.dir(X), dir: C.dir(V(0, Math.cos(rad(t)), Math.sin(rad(t)))) }, { l: (S) => E.clone().sub(S), r: C.dir(V(-1, -0.4, -0.1)) }, say); return strain(b, 'r') + strain(b, 'l'); };
    // куда смотрят пальцы, выбирают запястья
    let best = Infinity;
    for (let t = -40; t <= 130; t += 10) { const v = pray(t); if (v < best) { best = v; tilt = t; } }
    pray(tilt, i === laps - 1 ? log : null);
  }
  log(`скрутка: ${Object.entries(x).map(([k, v]) => `${k} ${v.toFixed(Math.abs(v) < 1 ? 2 : 1)}`).join(', ')}; пальцы ${tilt}°; локоть мимо на ${(b.joint('forearm_l').distanceTo(E) * 1000).toFixed(0)} мм`);
}

/** Обе руки вытянуты вверх вдоль ушей. */
function armsUp(b, { lift = 174, wide = 0.02, back = 1 } = {}) {
  const C = chest(b), f = rad(lift);
  for (const s of SIDES) { Object.assign(b.arm[s], { protraction: 0, elevation: 5 }); b.aim(s, { u: C.dir(own(s, V(-wide, -Math.cos(f), Math.sin(f)))).normalize(), m: C.dir(V(0, Math.sin(f), Math.cos(f)).multiplyScalar(back)), bend: 4, twist: 0 }); }
}

/** Голова между руками, ладони и макушка у пола: тело вниз головой, прямые ноги вверх. lean — наклон ног от отвеса к спине, °. */
const legsUp = (b, { lean = 0, point = 38, close = 0.028 }) => { for (const s of SIDES) air(b, s, { dir: V(own(s, V(close, 0, 0)).x, Math.cos(rad(lean)), Math.sin(rad(lean))), front: V(0, 0, -1), knee: 3, point }); };

export const moves = {
  // Высокий выпад: задняя пятка поднята, обе стопы смотрят вперёд, корпус отвесно, руки вверх
  's100014': (fig, log) => {
    const { b } = yogi(fig); dress(b, longHand);
    lunge(b, { bend: 86, back: { heel: 62 }, trunk: () => { b.pitch = 9; b.spine = { flexion: [-4, -3, -2, -1, -1] }; b.neck = { flexion: 0 }; } }, log);
    armsUp(b);
    return still(b, log, { levels: { ...quads('r', 1), 'gluteus_maximus@r': 0.7, 'gluteus_maximus@l': 0.4, 'iliacus@l': 0.6, 'psoas_major@l': 0.6, 'calves@l': 0.4, ...HANDS_UP }, gear: [yogaMat(0)] });
  },

  // Лук стоя: стоит на левой, правая кисть держит правую стопу за спиной, левая рука вытянута вперёд
  's100013': (fig, log) => {
    const { b, H } = yogi(fig); dress(b, longHand);
    const foot = { x: 0.03, z: 0, y: F, yaw: 4 }, knee = 74, thigh = 82;
    b.pitch = 48; b.pelvis = { side_bend: 0, rotation: 0 }; b.spine = { flexion: [-7, -8, -8, -8, -7] }; b.neck = { flexion: [-3, -4, -5] };
    Object.assign(b.arm.r, { protraction: -14, elevation: 2 });
    const over = V(foot.x, 0, b.arch(foot));
    b.hipsAt(V(0, 0.85, 0));
    /** Бедро назад и вверх: angle — от отвеса, °; голень согнута. */
    const back = (angle, k) => { const a = rad(angle), h = b.joint('thigh_r'), kn = h.clone().add(V(-0.06, -Math.cos(a), -Math.sin(a)).normalize().multiplyScalar(THIGH)), g = rad(angle + k), p = kn.clone().add(V(0.02, -Math.cos(g), -Math.sin(g)).normalize().multiplyScalar(0.3995)), d = p.clone().sub(kn).normalize(), front = V(0, Math.sin(g), -Math.cos(g)).negate(); return b.legTo('r', { p, q: footTurn(b, 'r', d.clone().multiplyScalar(-Math.cos(rad(35))).addScaledVector(front, Math.sin(rad(35))), front.clone().multiplyScalar(Math.cos(rad(35))).addScaledVector(d, Math.sin(rad(35)))), pole: kn.clone().sub(h) }); };
    let k = knee;
    for (let i = 0; i < 10; i++) {
      b.step('l', foot); back(thigh, k);
      const c = b.com(); b.shift.x += over.x - c.x; b.shift.z += over.z - c.z;
      const hip = b.joint('thigh_l'), an = b.joint('foot_l'), L = legSpan(b, 5, 'l');
      b.shift.y += an.y + Math.sqrt(L * L - (hip.x - an.x) ** 2 - (hip.z - an.z) ** 2) - hip.y;
      b.step('l', foot); back(thigh, k);
      const S = b.joint('upper_arm_r'), top = b.joint('foot_r').lerp(b.joint('toes_r'), 0.35), d = S.distanceTo(top) - 0.565;
      k = Math.min(125, Math.max(20, k + d * 160));
      b.aim('r', { u: top.sub(S), m: V(0, -1, 0), bend: 6, twist: 0 });
      inLine(b, 'l', V(0.05, 0.42, 1), V(-0.2, 0.9, -0.4), { bend: 3, twist: 0 });
    }
    log(`колено согнуто на ${k.toFixed(0)}°`);
    // кисть берёт стопу сверху-изнутри
    const A = b.joint('foot_r'), T = b.joint('toes_r'), mid = A.clone().lerp(T, 0.42), axis = T.clone().sub(A).normalize(), n = X.clone().addScaledVector(axis, -X.dot(axis)).normalize();
    const shin = A.clone().sub(b.joint('shin_r')).normalize(), out = shin.clone().negate().addScaledVector(n, 0.9).normalize();
    lay(b, 'r', { host: /^(foot|toes|shin)(_ease\d)?_r/, to: mid.clone().addScaledVector(out, 0.03), n: out, dir: X.clone().negate().addScaledVector(shin, 0.6), hold: 'foot_r', pole: V(-0.4, -1, 0), flex: [30, 34], thumb: [0, 26, 14], tries: [0, -20, 20], near: [0.1, 0.05, 0.05] }, log);
    
    return still(b, log, { levels: { ...quads('r', 0.5), 'iliacus@r': 0.6, 'gluteus_medius@l': 0.7, 'gluteus_maximus@r': 0.8, 'hamstring@l': 0.6, lower_back: 0.8, 'calves@l': 0.5 }, gear: [yogaMat(0)] });
  },

  // Мостик, правая нога отвесно вверх
  's100034': (fig, log) => {
    const res = posterior['glute-bridge'](fig, () => {}), i = frameAt(res, 'top');
    const one = relimb(fig, res.frames[i], (g) => air(g, 'r', { dir: V(0.02, 1, 0.03), front: V(0, -0.05, -1), knee: 4, point: 12 }));
    return freeze({ ...res, frames: res.frames.map(() => one) }, i, { levels: { 'gluteal@l': 1, 'hamstring@l': 0.7, lower_back: 0.45, abs: 0.35, 'rectus_femoris@r': 0.35 } });
  },

  // Поза ворот: левое колено на коврике, правая нога вытянута вбок, корпус наклонён к ней, левая рука над головой
  's100062': (fig, log) => {
    const { b } = yogi(fig); dress(b, longHand);
    const on = shinSpot(fig, 'l', { x: 0.09, z: 0 });
    b.roll = -20; b.pitch = 6; b.pelvis = {}; b.spine = { side_bend: [-6, -8, -9, -9, -8], flexion: -1 }; b.neck = { side_bend: -4, rotation: 5 };
    const foot = { x: 0.8, z: 0.02, y: F, yaw: 62 };
    const place = () => {
      b.hipsAt(V(0.01, 0.5, 0.0));
      const h = b.joint('thigh_l'); b.shift.add(V(on.K.x - h.x - 0.0, on.K.y + Math.sqrt(THIGH ** 2 - 0.03 ** 2) - h.y, on.K.z + 0.03 - h.z)); // таз над коленом, чуть впереди
      const hr = b.joint('thigh_r'); b.step('r', foot);
      for (let i = 0; i < 8; i++) { const a = b.joint('foot_r'); foot.x += Math.sqrt(legSpan(b, 4) ** 2 - (hr.y - a.y) ** 2 - (hr.z - a.z) ** 2) - Math.abs(a.x - hr.x); b.step('r', foot); }
      kneelOn(b, 'l', on);
    };
    place();
    Object.assign(b.arm.r, { protraction: 4, elevation: -2 }); Object.assign(b.arm.l, { protraction: 0, elevation: 8 });
    const down = b.joint('foot_r').sub(b.joint('shin_r')).normalize(), L = armSpan(b, 14);
    const shin = b.joint('foot_r').addScaledVector(down, -0.2), n = V(0, 1, 0.25).addScaledVector(down, -down.y - down.z * 0.25).normalize();
    const S = b.joint('upper_arm_r'), v = shin.clone().sub(S), k = v.dot(down), far = Math.sqrt(Math.max(0, (L + 0.05) ** 2 - v.lengthSq() + k * k)) - k; // куда достаёт почти прямая рука
    const spot = shin.addScaledVector(down, Math.min(0.1, Math.max(-0.12, far)));
    bestLay(b, 'r', [-60, -25, 10, 45, 80].map((a) => ({ host: /^(shin|foot)(_ease\d)?_r/, to: spot.clone().addScaledVector(n, 0.04), n, dir: down.clone().applyAxisAngle(n, rad(a)), hold: 'shin_r', pole: V(0.1, 0.2, -1), wrist: -20, near: [0.08, 0.05, 0.06], flex: [16, 22], thumb: [0, 30, 10] })), log);
    const C = chest(b);
    b.aim('l', { u: C.dir(V(-0.02, 1, 0.3)), m: V(-0.8, -0.6, 0), bend: 16, twist: 0 });
    b.shift.x += 0.42; // середина позы — на середину коврика
    return still(b, log, { levels: { 'external_oblique@l': 1, 'internal_oblique@l': 0.8, 'lats@l': 0.7, 'quadratus_lumborum@l': 0.8, 'adductor_magnus@r': 0.6, 'adductor_longus@r': 0.6, 'hamstring@r': 0.5 }, gear: [yogaMat(-0.12, 'x')] });
  },

  // Обратная планка: ладони под плечами пальцами к стопам, тело — прямая линия, лицо вверх
  's100057': (fig, log) => {
    const { b, H } = yogi(fig, null, { spread: 5 }), p = (s) => onFloor(H, s, { x: 0.2, z: 0, yaw: 8 });
    b.spine = { flexion: [-2, -2, -2, -3, -3] }; b.neck = { flexion: [2, 3, 3] };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: -14, elevation: -6 });
    b.pitch = -70; b.hipsAt(V(0, 0.4, 0.5));
    let heel = b.heelOn('r', { x: 0.075, z: 1.35, y: F, yaw: 6, up: 26 });
    const line = (w) => { const S = b.joint('upper_arm_r', w), T = b.joint('thigh_r', w); return deg(Math.atan2(S.y - T.y, T.z - S.z)); };
    for (let i = 0; i < 6; i++) {
      for (const s of SIDES) b.aimAt(s, p(s).p, V(0, 0.1, -1), -60);
      fit(b, { pitch: b.pitch, y: null, z: null }, () => { const w = b.world(), S = b.joint('upper_arm_r', w), T = b.joint('thigh_r', w), a = rad(line(w) + 4); return [(S.distanceTo(p('r').p) - armSpan(b, 1)) * 1000, (S.z - 0.015) * 1000, (T.y - legSpan(b, 3) * Math.sin(a) - heel.p.y) * 1000]; });
      const T = b.joint('thigh_r'), z = T.z + Math.sqrt(legSpan(b, 3) ** 2 - (T.y - heel.p.y) ** 2 - (T.x - heel.p.x) ** 2);
      heel = b.heelOn('r', { x: 0.075, z: 1.35 + (heel.dz = (heel.dz ?? 0) + z - heel.p.z), y: F, yaw: 6, up: 26, dz: 0 });
      heel.dz = z - b.heelOn('r', { x: 0.075, z: 1.35, y: F, yaw: 6, up: 26 }).p.z;
      b.legTo('r', { ...heel, pole: V(0, 1, 0.2) }); b.mirror('r', ['leg']);
      for (const s of SIDES) arm(b, s, p(s), V(0, 0.1, -1), i === 5 && s === 'r' ? log : null);
    }
    log(`наклон ${b.pitch.toFixed(1)}°, линия ${line().toFixed(1)}°`);
    return still(b, log, { levels: { gluteal: 1, hamstring: 0.7, lower_back: 0.6, triceps: 0.6, back_deltoids: 0.6 }, gear: [yogaMat(0.6, 'z', 1.95)] });
  },

  // Обратный воин: ноги как в воине II, корпус вытянут назад, правая ладонь на заднем бедре, левая рука вверх и назад
  's100000': (fig, log) => {
    const { b } = yogi(fig); dress(b, longHand);
    const bend = 80;
    b.yaw = 14; b.pitch = 5; b.roll = -10; b.spine = { flexion: -1, side_bend: [-5, -6, -7, -7, -6], rotation: -1 }; b.neck = { side_bend: -3, rotation: 6, flexion: -2 };
    let long = 1.28, stand;
    const place = () => { let z = b.hips().z; for (let i = 0; i < 5; i++) { stand({ r: legSpan(b, 4), l: legSpan(b, bend) }, z); z += 0.025 - b.com().z; } };
    for (let i = 0; i < 12; i++) { stand = stance(b, { l: { x: long / 2 - 0.04, z: 0.03, y: F, yaw: 90 }, r: { x: long / 2 + 0.04, z: -0.03, y: F, yaw: -8 } }, X); place(); long += b.joint('shin_l').x - b.joint('foot_l').x; }
    Object.assign(b.arm.l, { protraction: 0, elevation: 8 });
    b.setArm('r', { flexion: -5, abduction: 20, elbow: 12, supination: -60 });
    for (let i = 0; i < 3; i++) { const C = chest(b); inLine(b, 'l', C.dir(V(0.02, 1, 0.26)), V(0, 0, 1), { bend: 5 }); place(); }
    // ладонь лежит на бедре задней ноги
    const T = b.joint('thigh_r'), K = b.joint('shin_r'), d = K.clone().sub(T).normalize(), up = Z.clone().multiplyScalar(0.75).add(V(-0.5, 0.7, 0)), n = up.addScaledVector(d, -up.dot(d)).normalize();
    Object.assign(b.arm.r, { protraction: 2, elevation: -4 });
    lay(b, 'r', { host: /^(thigh|shin)(_ease\d)?_r/, to: T.clone().addScaledVector(d, 0.35).addScaledVector(n, 0.07), n, dir: d, hold: 'thigh_r', pole: V(-0.5, 0.4, -1), near: [0.02, 0.06, 0.06] }, log);
    return still(b, log, { levels: { ...quads('l', 1), 'gluteus_maximus@l': 0.6, 'external_oblique@l': 1, 'internal_oblique@l': 0.8, 'lats@l': 0.6, 'quadratus_lumborum@l': 0.6, 'front_deltoids@l': 0.5, 'adductor_longus@r': 0.4 }, gear: [yogaMat(0, 'x')] });
  },

  // Перевёрнутый боковой угол: задняя нога прямая, колено на весу, корпус скручен к переднему бедру
  's100002': (fig, log) => {
    const { b, H } = yogi(fig, null, { spread: -9 });
    const legs = lunge(b, { bend: 88, back: { heel: 62 }, trunk: () => { b.pitch = 50; b.pelvis = { rotation: -8 }; } }, log);
    twisted(b, H, { legs, nominal: { pitch: 64, rot: -11, flex: 1 } }, log);
    return still(b, log, { levels: { ...quads('r', 1), 'gluteus_maximus@r': 0.7, 'gluteus_medius@r': 0.5, obliques: 1, lower_back: 0.5, 'calves@l': 0.4 }, gear: [yogaMat(0)] });
  },

  // Перевёрнутый треугольник: ноги прямые, левая ладонь на полу у правой стопы, правая рука отвесно вверх
  's100001': (fig, log) => {
    const { b, H } = yogi(fig, null, { spread: 2 }); dress(b, longHand, ['r']);
    const long = 0.86, feet = { r: { x: 0.085, z: long / 2, y: F, yaw: 2 }, l: { x: 0.11, z: -long / 2, y: F, yaw: 38 } };
    b.pitch = 84; b.pelvis = { rotation: -14 }; b.spine = { rotation: -11, flexion: 1 };
    const stand = stance(b, feet), legs = () => stand({ r: legSpan(b, 4), l: legSpan(b, 4) }), palm = onFloor(H, 'l', { x: -0.225, z: long / 2 + 0.07, yaw: 0 });
    legs();
    let r;
    for (let i = 0; i < 6; i++) {
      const at = b.hips();
      b.aimAt('l', palm.p, V(1, 0, -0.4), -80);
      r = fit(b, { pitch: b.pitch, roll: b.roll, rot: r?.rot ?? -11, flex: r?.flex ?? 1, side: r?.side ?? 0 }, (e) => { b.hipsAt(at); const S = b.joint('upper_arm_l'), v = S.clone().sub(palm.p); return [(v.length() - armSpan(b, 5, 'l')) * 1000, v.x * 200, v.z * 200, (b.pitch - 88) * 1, b.roll * 1.2, (e.rot + 12) * 3, (e.flex - 1) * 4, e.side * 4]; }, { put: (e) => { b.spine = { rotation: e.rot, flexion: e.flex, side_bend: e.side }; }, lim: { rot: [-14, 0], flex: [-3, 8] } });
      legs();
      arm(b, 'l', palm, V(1, 0, -0.4), i === 5 ? log : null);
      inLine(b, 'r', V(-0.03, 1, 0), chest(b).dir(V(0, 0.6, 0.8)), { bend: 4, twist: 0 });
    }
    b.neck = { rotation: -12 };
    log(`корпус ${JSON.stringify(r.all)}, ошибка ${r.error.toFixed(1)}`);
    return still(b, log, { levels: { 'hamstring@r': 1, 'gluteus_maximus@r': 0.6, 'gluteus_medius@r': 0.6, obliques: 1, lower_back: 0.6 }, gear: [yogaMat(0.02)] });
  },

  // Поза богини: широкий присед, носки наружу, руки «рогаткой»
  's100006': (fig, log) => {
    const { b, H } = yogi(fig, null, SOFT), foot = { x: 0.52, z: 0, y: F, yaw: 50 };
    b.pitch = 6; b.spine = { flexion: [-2, -2, -1, -1, 0] }; b.neck = { flexion: 0 };
    const low = 82;
    let hip = V(0, 0.5, -0.05);
    for (let i = 0; i < 14; i++) {
      b.hipsAt(hip); b.steps(foot);
      const a = b.joint('foot_r'), h = b.joint('thigh_r'), k = b.joint('shin_r');
      foot.x += (a.x - k.x) * 0.8; // колено над голеностопом
      hip = V(0, hip.y + a.y + Math.sqrt(Math.max(0.05, legSpan(b, low) ** 2 - (h.x - a.x) ** 2 - (h.z - a.z) ** 2)) - h.y, hip.z + b.arch(foot) - 0.03 - b.com().z);
    }
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: -8, elevation: -6 });
    b.setArms({ abduction: 80, elbow: 90 });
    for (let i = 0; i < 4; i++) for (const s of SIDES) { const S = b.joint('upper_arm_' + s), u = own(s, V(-1, -0.03, -0.04)).normalize(), E = S.clone().addScaledVector(u, UPPER), W = E.clone().addScaledVector(own(s, V(-0.05, 1, 0.05)).normalize(), FORE); arm(b, s, { p: W, q: palmOn(H, s, own(s, V(0.12, 0.06, -1)).normalize(), own(s, V(-0.02, 1, 0.08))) }, E.clone().sub(S.clone().lerp(W, 0.5)), i === 3 && s === 'r' ? log : null); }
    return still(b, log, { levels: { quadriceps: 1, gluteal: 0.8, abductors: 0.7, back_deltoids: 0.4, trapezius: 0.4 }, gear: [yogaMat(0, 'x')] });
  },

  // Поза дельфина: предплечья на полу, таз высоко, ноги почти прямые
  's100023': (fig, log) => {
    const { b, H } = yogi(fig, null, { spread: 4 }), foot = { x: 0.09, z: -0.4, y: F, yaw: 2, heel: 16 };
    b.spine = { flexion: [0, -1, -2, -3, -3] }; b.neck = { flexion: [2, 3, 3] };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 2, elevation: 10 });
    const floor = forearms(b, H, { x: 0.17, z: 0.1 }), armTilt = 57, trunk = 52;
    b.pitch = 130;
    for (let i = 0; i < 7; i++) {
      const E = floor.E();
      fit(b, { pitch: b.pitch, y: null, z: null }, () => { const w = b.world(), S = b.joint('upper_arm_r', w), h = b.hips(w), a = rad(armTilt), d = h.clone().sub(S.clone().setX(0)); return [(S.y - E.y - Math.sqrt(UPPER ** 2 - (S.x - E.x) ** 2) * Math.sin(a)) * 1000, (S.z - E.z + Math.sqrt(UPPER ** 2 - (S.x - E.x) ** 2) * Math.cos(a)) * 1000, deg(Math.atan2(d.y, -d.z)) - trunk]; });
      const h = b.joint('thigh_r');
      foot.z = h.z - 0.3; b.step('r', foot);
      for (let j = 0; j < 10; j++) { const a = b.joint('foot_r'); foot.z -= Math.sqrt(legSpan(b, 7) ** 2 - (h.y - a.y) ** 2 - (h.x - a.x) ** 2) - (h.z - a.z); b.step('r', foot); }
      b.mirror('r', ['leg']);
      floor.put(i === 6 ? log : null);
    }
    log(`наклон ${b.pitch.toFixed(0)}°`);
    return still(b, log, { levels: { hamstring: 1, calves: 0.7, front_deltoids: 0.8, trapezius: 0.6, upper_back: 0.5, abs: 0.35 }, gear: [yogaMat(-0.2)] });
  },

  // Скручивание в низком выпаде: заднее колено на коврике
  's100015': (fig, log) => {
    const { b, H } = yogi(fig, null, { spread: -9 }), foot = { x: 0.095, z: 0.42, y: F, yaw: 3 };
    b.pitch = 52; b.pelvis = { rotation: -8 };
    const hipY = 0.4, on = shinSpot(fig, 'l', { x: 0.1, z: -0.25 });
    const legs = () => {
      for (let i = 0; i < 6; i++) {
        const h = b.hips(); b.shift.y += hipY - h.y; b.step('r', foot);
        b.shift.z += b.joint('foot_r').z + 0.005 - b.joint('shin_r').z; b.step('r', foot);
      }
      const h = b.joint('thigh_l'), z = h.z - Math.sqrt(THIGH ** 2 - (h.y - on.K.y) ** 2 - (h.x - on.K.x) ** 2), d = z - on.K.z; on.K.z += d; on.A.z += d;
      return kneelOn(b, 'l', on);
    };
    b.hipsAt(V(0, hipY, 0)); legs();
    twisted(b, H, { legs, nominal: { pitch: 48, rot: -11, flex: 2 } }, log);
    return still(b, log, { levels: { ...quads('r', 0.7), 'gluteus_maximus@r': 0.6, obliques: 1, lower_back: 0.5, 'iliacus@l': 0.7, 'psoas_major@l': 0.7, 'rectus_femoris@l': 0.5 }, gear: [yogaMat(-0.12)] });
  },

  // Скручивание в позе стула: колени вместе, таз низко
  's100016': (fig, log) => {
    const { b, H } = yogi(fig, null, { spread: -9 }), foot = { x: 0.062, z: 0, y: F, yaw: 0 };
    b.pitch = 50; b.pelvis = { rotation: -4 };
    const legs = () => { for (let i = 0; i < 8; i++) { b.steps(foot); const h = b.hips(), a = b.joint('foot_r'), hr = b.joint('thigh_r'); b.shift.z += b.arch(foot) - 0.01 - b.com().z; b.shift.y += a.y + Math.sqrt(Math.max(0.02, legSpan(b, 94) ** 2 - (hr.z - a.z) ** 2 - (hr.x - a.x) ** 2)) - hr.y; b.shift.x -= h.x; } return b.steps(foot); };
    b.hipsAt(V(0, 0.55, -0.3)); legs();
    twisted(b, H, { legs, nominal: { pitch: 45, rot: -11, flex: 2, pelvis: -4 }, laps: 8 }, log);
    return still(b, log, { levels: { quadriceps: 1, gluteal: 0.8, obliques: 0.9, lower_back: 0.6, trapezius: 0.3 }, gear: [yogaMat(0.05)] });
  },

  // Смиренный воин: ноги как в воине I, корпус наклонён внутрь от переднего колена, руки в замке подняты над спиной
  's100020': (fig, log) => {
    const { b } = yogi(fig);
    const legs = lunge(b, { bend: 82, straight: 4, front: { x: 0.12, yaw: 6, pole: V(-0.38, 0, 1) }, back: { yaw: 42 }, trunk: () => { b.pitch = 107; b.yaw = 13; b.roll = 0; b.pelvis = {}; } }, log);
    b.spine = { flexion: [4, 5, 5, 4, 3], side_bend: 2 }; b.neck = { flexion: 5 };
    legs();
    clasped(b, fig, { lift: 62, far: 0.475 }, log);
    legs();
    clasped(b, fig, { lift: 62, far: 0.475 }, log);
    return still(b, log, { levels: { ...quads('r', 1), 'gluteus_maximus@r': 0.8, 'hamstring@r': 0.5, front_deltoids: 0.6, chest: 0.5, lower_back: 0.4 }, gear: [yogaMat(0)] });
  },

  // Собака с поднятой правой ногой: нога продолжает линию рук и спины
  's100022': (fig, log) => {
    const res = yoga['downward-dog'](fig, () => {}), f = res.frames[0], h = fig.joint(f.world, 'thigh_r'), S = fig.joint(f.world, 'upper_arm_r'), line = h.clone().sub(S).setX(0).normalize();
    const one = relimb(fig, f, (g) => air(g, 'r', { dir: line.clone().add(V(0.02, 0.04, 0)), front: V(0, -1, -0.6), knee: 3, point: 28 }));
    log(`линия ${say(line)}`);
    return freeze({ ...res, frames: res.frames.map(() => one) }, 0, { levels: { 'hamstring@l': 1, 'calves@l': 0.8, 'gluteus_maximus@r': 0.9, front_deltoids: 0.6, upper_back: 0.5, lower_back: 0.4 } });
  },

  // Стойка на голове: предплечья и макушка на полу, кисти в замке за затылком, ноги вместе вверх
  's100072': (fig, log) => {
    const { b } = yogi(fig), crown = b.patch('crown', /^head/, (p, n) => n[1] > 0.5);
    b.pitch = 180; b.spine = { flexion: [2, 2, 3, 3, 3] }; b.neck = { flexion: 0 };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 6, elevation: -6 });
    b.shift.set(0, 0, 0); b.rest(crown, Y, F, 0.004);
    b.shift.z -= b.joint('head').z;
    legsUp(b, { lean: 0 });
    b.shift.z -= b.com().z; // над серединой треугольника опоры; уточняется ниже
    const L = clasp(fig, { yaw: 40, apart: 0.004 }), hands = b.patch('обе кисти', /^(hand|index|middle|ring|little|thumb)/), under = { r: b.patch('локоть r', /^(forearm|upper_arm|radius)(_ease\d)?_r/), l: b.patch('локоть l', /^(forearm|upper_arm|radius)(_ease\d)?_l/) }, dist = skin(fig, b.world(), b.patch('голова целиком', /^(head|neck)/));
    const c = V(0, F + 0.045, 0.16);
    const Ey = { r: F + 0.045, l: F + 0.045 };
    for (const s of SIDES) b.fingers[s] = L[s].fingers;
    for (let i = 0; i < 14; i++) {
      for (const s of SIDES) {
        const p = L[s].p.clone().add(c), S = b.joint('upper_arm_' + s), E = elbowOn(S, p, Ey[s], own(s, V(0, 0, -1)));
        arm(b, s, { p, q: L[s].q }, E.clone().sub(S.clone().lerp(p, 0.5)), i === 13 ? log : null);
      }
      const w = b.world();
      c.y -= b.gap(hands, Y, F, w) + 0.002; for (const s of SIDES) Ey[s] -= b.gap(under[s], Y, F, w) + 0.004;
      if (i < 13) c.z -= nearest(fig, w, hands, dist, 0.06) === Infinity ? 0.02 : (nearest(fig, w, hands, dist, 0.06) + 0.002) * 0.8; // ладони касаются затылка
    }
    log(`замок ${say(c)}, до головы ${(nearest(fig, b.world(), hands, dist, 0.06) * 1000).toFixed(1)} мм`);
    log(`макушка ${cm(b.gap(crown, Y, F))}, локти ${say(b.joint('forearm_r'))}, предплечья над полом ${SIDES.map((s) => cm(b.gap(under[s], Y, F))).join(' и ')}`);
    return still(b, log, { levels: { trapezius: 0.8, front_deltoids: 0.8, triceps: 0.5, abs: 0.9, lower_back: 0.6, obliques: 0.5, gluteal: 0.3 }, gear: [yogaMat(0)] });
  },

  // Стойка на предплечьях: плечи над локтями, голова не касается пола
  's100073': (fig, log) => {
    const { b, H } = yogi(fig, null, { spread: 5 }), floor = forearms(b, H, { x: 0.165, z: 0 });
    b.pitch = 176; b.spine = { flexion: [-2, -2, -2, -2, -1] }; b.neck = { flexion: [-9, -11, -12] };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 2, elevation: 14 });
    for (let i = 0; i < 7; i++) {
      const E = floor.E(), S = b.joint('upper_arm_r');
      b.shift.y += E.y + Math.sqrt(UPPER ** 2 - (S.x - E.x) ** 2 - 0.02 ** 2) - S.y; b.shift.z += E.z + 0.02 - S.z;
      legsUp(b, { lean: -4 });
      floor.put(i === 6 ? log : null);
    }
    log(`макушка над полом ${cm(b.gap(b.patch('вся голова', /^head/), Y, F))}, центр тяжести от локтя ${cm(b.com().z - floor.E().z)}`);
    return still(b, log, { levels: { front_deltoids: 1, trapezius: 0.8, triceps: 0.6, abs: 0.8, lower_back: 0.6, upper_back: 0.5 }, gear: [yogaMat(0.05)] });
  },

  // Стоит на левой, правая прямая нога поднята вперёд, правая кисть держит носок, левая — на поясе
  's100010': (fig, log) => {
    const { b } = yogi(fig, null, SOFT), foot = { x: 0.035, z: 0, y: F, yaw: 3 }, up = 24;
    b.pitch = 3; b.pelvis = { flexion: -6 }; b.spine = { flexion: [1, 1, 1, 1, 1] }; b.neck = { flexion: 1 };
    Object.assign(b.arm.r, { protraction: 14, elevation: 0 });
    const over = V(foot.x, 0, b.arch(foot));
    b.hipsAt(V(0, 0.87, 0));
    let a = up;
    const lift = () => air(b, 'r', { dir: V(0.03, Math.sin(rad(a)), Math.cos(rad(a))), front: V(0, 1, -0.4), knee: 5, point: -8 });
    for (let i = 0; i < 10; i++) {
      b.step('l', foot); lift();
      const c = b.com(); b.shift.x += over.x - c.x; b.shift.z += over.z - c.z;
      const hip = b.joint('thigh_l'), an = b.joint('foot_l'), L = legSpan(b, 4, 'l');
      b.shift.y += an.y + Math.sqrt(L * L - (hip.x - an.x) ** 2 - (hip.z - an.z) ** 2) - hip.y;
      b.step('l', foot); lift();
      const T = b.joint('toes_r'), S = b.joint('upper_arm_r'); a = Math.min(40, Math.max(0, a + (S.distanceTo(T) - 0.6) * 60));
      b.aimAt('r', T.clone().lerp(S, 0.15), V(-0.3, -1, 0), -90);
      b.setArm('l', { abduction: 30, flexion: -10, elbow: 80, supination: -60 });
    }
    log(`нога выше горизонтали на ${a.toFixed(0)}°`);
    const T = b.joint('toes_r'), A = b.joint('foot_r'), leg = A.clone().sub(b.joint('shin_r')).normalize(), toe = T.clone().sub(A); toe.addScaledVector(leg, -toe.dot(leg)).normalize();
    // пальцы кисти заходят за пальцы стопы со стороны подошвы
    lay(b, 'r', { host: /^(foot|toes)_r/, to: T.clone().addScaledVector(toe, 0.035), n: toe.clone().addScaledVector(leg, -0.35), dir: leg.clone().addScaledVector(toe, 0.2).add(V(0.15, 0, 0)), hold: 'toes_r', pole: V(-0.35, -1, 0), flex: [42, 40], thumb: [6, 24, 14], near: [0.06, 0.06, 0.06], tries: [0, -20, 20] }, log);
    onHip(b, 'l', log);
    return still(b, log, { levels: { 'hamstring@r': 0.8, 'rectus_femoris@r': 0.8, 'iliacus@r': 0.8, 'psoas_major@r': 0.8, 'gluteus_medius@l': 1, ...quads('l', 0.4), 'calves@l': 0.5, abs: 0.4 }, gear: [yogaMat(0.1)] });
  },

  // Стоячий шпагат: наклон к левой ноге, ладони у стопы, правая нога прямо вверх
  's100017': (fig, log) => {
    const { b, H } = yogi(fig, null, { spread: 5 }), foot = { x: 0.04, z: 0, y: F, yaw: 2 };
    b.pitch = 124; b.roll = 0; b.pelvis = {}; b.neck = { flexion: 5 };
    const palm = (s) => onFloor(H, s, { x: s === 'l' ? 0.23 : 0.15, z: 0.13, yaw: 6 }), spine = [7, 9, 10, 9, 7];
    b.spine = { flexion: spine }; b.hipsAt(V(0, 0.86, 0));
    for (let i = 0; i < 6; i++) {
      b.step('l', foot); const an = b.joint('foot_l'), h = b.joint('thigh_l'), L = legSpan(b, 5, 'l'), z = an.z - 0.05;
      b.shift.x += an.x - 0.02 - h.x; b.shift.z += z - h.z; b.shift.y += an.y + Math.sqrt(L * L - 0.05 ** 2 - 0.02 ** 2) - h.y;
      b.step('l', foot);
      air(b, 'r', { dir: V(0.03, Math.cos(rad(20)), -Math.sin(rad(20))), front: V(-0.25, -0.3, -1), knee: 3, point: 38 });
      for (const s of SIDES) arm(b, s, palm(s), own(s, V(-0.5, 0.2, -1)), i === 5 ? log : null);
    }
    return still(b, log, { levels: { 'hamstring@l': 1, 'calves@l': 0.7, 'gluteus_maximus@r': 0.8, 'iliacus@r': 0.5, lower_back: 0.4 }, gear: [yogaMat(0)] });
  },

  // Широкий наклон: ноги широко, стопы параллельны, ладони на полу между ними, макушка смотрит вниз
  's100003': (fig, log) => {
    const { b, H } = yogi(fig, null, { spread: 5 }), foot = { x: 0.48, z: 0, y: F, yaw: 0 };
    b.pitch = 128; b.spine = { flexion: [5, 6, 7, 6, 5] }; b.neck = { flexion: [2, 2, 2] };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 6, elevation: 2 });
    b.hipsAt(V(0, 0.72, -0.05)); b.steps(foot);
    const palm = (s) => onFloor(H, s, { x: 0.2, z: 0.02, yaw: 0 });
    for (let i = 0; i < 8; i++) {
      b.steps(foot); const a = b.joint('foot_r'), h = b.joint('thigh_r');
      b.shift.z += b.arch(foot) - 0.035 - b.com().z;
      b.shift.y += a.y + Math.sqrt(legSpan(b, 3) ** 2 - (h.x - a.x) ** 2 - (h.z - a.z) ** 2) - h.y;
      b.steps(foot);
      for (const s of SIDES) arm(b, s, palm(s), own(s, V(-0.05, 0.25, -1)), i === 7 && s === 'r' ? log : null);
    }
    log(`макушка над полом ${cm(b.gap(b.patch('вся голова', /^head/), Y, F))}`);
    return still(b, log, { levels: { hamstring: 1, abductors: 0.8, lower_back: 0.5, calves: 0.5 }, gear: [yogaMat(0, 'x')] });
  },

  // Колесо: ладони и стопы на полу, тело — дуга животом вверх
  's90016': (fig, log) => {
    const { b, H } = yogi(fig, null, { spread: 6 }), foot = { x: 0.125, z: 0.42, y: F, yaw: 4 }, palm = (s) => onFloor(H, s, { x: 0.2, z: -0.42, yaw: 4 });
    b.pitch = -98; b.spine = { flexion: -13 }; b.neck = { flexion: [-8, -9, -9] };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 0, elevation: 10 });
    b.hipsAt(V(0, 0.62, 0.02));
    let r;
    for (let i = 0; i < 7; i++) {
      for (const s of SIDES) b.aimAt(s, palm(s).p, V(0, 0.4, -1), -90);
      r = fit(b, { pitch: b.pitch, y: null, z: null, bow: r?.bow ?? -13 }, (e) => { const w = b.world(), S = b.joint('upper_arm_r', w), T = b.joint('thigh_r', w), p = palm('r').p, a = b.joint('foot_r', w); void a; return [(S.distanceTo(p) - armSpan(b, 8)) * 1000, (S.z - p.z - 0.05) * 700, (T.distanceTo(V(-0.115, 0.09, 0.42)) - legSpan(b, 68)) * 1000, (e.bow + 13) * 6, (T.z - 0.08) * 300]; }, { put: (e) => { b.spine = { flexion: [e.bow, e.bow, e.bow, e.bow * 0.95, e.bow * 0.8] }; }, lim: { bow: [-17, -5] } });
      b.steps(foot);
      for (const s of SIDES) arm(b, s, palm(s), own(s, V(-0.15, 0.4, -1)), i === 6 && s === 'r' ? log : null);
    }
    log(`прогиб ${r.bow.toFixed(1)}° на сустав, наклон ${b.pitch.toFixed(0)}°, ошибка ${r.error.toFixed(1)}, колено над голеностопом ${cm(b.joint('shin_r').z - b.joint('foot_r').z)}`);
    return still(b, log, { levels: { lower_back: 1, gluteal: 0.8, quadriceps: 0.6, front_deltoids: 0.6, triceps: 0.6, back_deltoids: 0.4 }, gear: [yogaMat(0)] });
  },

  // Поза орла: правая нога обвивает левую, правая рука под левой, ладони вместе
  's90038': (fig, log) => {
    const { b, H } = yogi(fig, null, { spread: -9 }), foot = { x: 0.03, z: 0, y: F, yaw: 0, pole: V(-0.4, 0, 1) }, over = V(foot.x, 0, b.arch(foot));
    b.pitch = 16; b.pelvis = { rotation: 18 }; b.spine = { flexion: [0, 0, 1, 3, 4], rotation: -3.4 }; b.neck = { flexion: [-3, -4, -4] };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 27, elevation: 0 });
    b.hipsAt(V(0.03, 0.78, -0.1));
    const cross = (say) => {
      // правое бедро лежит поверх левого, голень уходит наружу и назад, стопа — за икрой
      const Hl = b.joint('thigh_l'), Hr = b.joint('thigh_r'), K = b.joint('shin_l'), A = b.joint('foot_l'), want = { K: K.clone().add(V(0.05, 0.09, 0.04)), A: part(K, A, 0.52).add(V(0.045, 0, -0.125)) }, toe = V(-0.8, -0.55, 0.05).normalize();
      const shinZ = (y) => A.z + ((K.z - A.z) * (y - A.y)) / (K.y - A.y);
      const r = minimize([want.K, want.A].flatMap((p) => p.toArray().map((v) => v * 100)), (v) => {
        const k = V(v[0], v[1], v[2]).divideScalar(100), a = V(v[3], v[4], v[5]).divideScalar(100), tip = a.clone().addScaledVector(toe, 0.13);
        return [(k.distanceTo(Hr) - THIGH) * 1000, (k.distanceTo(a) - 0.3995) * 1000, apart(between(part(Hr, k, 0.45), k, part(Hl, K, 0.5), K), 0.15), apart(between(k, a, K, A), 0.098), apart(between(k, part(k, a, 0.5), part(Hl, K, 0.45), K), 0.14), apart(between(part(Hr, k, 0.5), k, K, A), 0.1), apart(between(a, tip, K, A), 0.084), apart(shinZ(a.y) - a.z, 0.075), apart(shinZ(tip.y) - tip.z, 0.08),
          ...near(k, want.K, 50), ...near(a, want.A, 80)];
      }, [], { iters: 60, h: 1e-2 });
      const [k, a] = [V(...r.x.slice(0, 3)), V(...r.x.slice(3))].map((p) => p.divideScalar(100));
      if (say) log(`ноги: колено ${say3(k)}, голеностоп ${say3(a)}, ошибка ${Math.sqrt(r.cost).toFixed(1)}`);
      return b.legTo('r', { p: a, q: footTurn(b, 'r', V(0.1, 0.5, 0.8), toe), pole: k.clone().sub(part(Hr, a, 0.5)) });
    };
    let hug = null;
    const arms = (say) => {
      const C = chest(b), inv = C.q.clone().invert(), at = (p) => p.clone().sub(C.c).applyQuaternion(inv), S = { r: at(b.joint('upper_arm_r')), l: at(b.joint('upper_arm_l')) }, z = S.r.z, y = S.r.y;
      const nominal = [0.02, y - 0.05, z + 0.21, -0.02, y + 0.045, z + 0.2, 0, y + 0.2, z + 0.2, 0, 0.03].map((v) => v * 100);
      const read = (v) => { const p = v.map((k) => k / 100), f = p[9], c = V(p[6], p[7], p[8]), ax = V(Math.cos(f), 0, -Math.sin(f)); return { Er: V(p[0], p[1], p[2]), El: V(p[3], p[4], p[5]), Wr: c.clone().addScaledVector(ax, -0.028).add(V(0, -p[10] / 2, 0)), Wl: c.clone().addScaledVector(ax, 0.028).add(V(0, p[10] / 2, 0)), c, ax, rise: p[10] }; };
      const r = minimize(hug ?? nominal, (v) => {
        const { Er, El, Wr, Wl } = read(v);
        return [(Er.distanceTo(S.r) - UPPER) * 1000, (El.distanceTo(S.l) - UPPER) * 1000, (Er.distanceTo(Wr) - FORE) * 1000, (El.distanceTo(Wl) - FORE) * 1000,
          apart(between(S.r, Er, S.l, El), 0.088), apart(between(S.l, El, Er, Wr), 0.078), apart(between(S.r, Er, El, Wl), 0.078), apart(between(Er, part(Er, Wr, 0.75), El, part(El, Wl, 0.75)), 0.08), ...v.map((x, i) => (x - nominal[i]) * [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.3, 0.5, 0.15, 0.6][i])];
      }, v0(), { iters: 80, h: 1e-2 });
      hug = r.x;
      const g = read(r.x), E = { r: C.point(g.Er), l: C.point(g.El) };
      prayer(b, H, { c: C.point(g.c), ax: C.dir(g.ax), dir: C.dir(V(0, 1, 0.08)), up: g.rise }, { r: (s) => E.r.clone().sub(s), l: (s) => E.l.clone().sub(s) }, say ? log : null);
      if (say) log(`руки: ошибка ${Math.sqrt(r.cost).toFixed(1)}, ладони повёрнуты на ${(r.x[9] * 0.573).toFixed(0)}°, подъём ${cm(g.rise)}, локти ${say3(b.joint('forearm_r'))} и ${say3(b.joint('forearm_l'))}, хотели ${say3(E.r)} и ${say3(E.l)}`);
    };
    const v0 = () => [], say3 = say;
    for (let i = 0; i < 12; i++) {
      b.step('l', foot); cross();
      const c = b.com(); b.shift.x += over.x - c.x; b.shift.z += over.z - c.z;
      const hip = b.joint('thigh_l'), an = b.joint('foot_l'), L = legSpan(b, 60, 'l');
      b.shift.y += an.y + Math.sqrt(L * L - (hip.x - an.x) ** 2 - (hip.z - an.z) ** 2) - hip.y;
      b.step('l', foot); cross(i === 11); arms(i === 11);
    }
    return still(b, log, { levels: { ...quads('l', 1), 'gluteus_medius@l': 0.9, 'gluteus_maximus@l': 0.6, 'abductors@r': 0.7, back_deltoids: 0.6, rhomboids: 0.6, trapezius: 0.5, 'calves@l': 0.4 }, gear: [yogaMat(0)] });
  },

  // Стойка на руках спиной к стене: ладони недалеко от стены, пятки касаются её
  's90039': (fig, log) => {
    const { b, H } = yogi(fig, null, { spread: 7 }), W = 0.31, palm = (s) => onFloor(H, s, { x: 0.2, z: 0, yaw: 4, y: 0 });
    b.pitch = 183; b.spine = { flexion: [-1, -1, -1, 0, 0] }; b.neck = { flexion: [-5, -6, -6] };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 2, elevation: 15 });
    b.hipsAt(V(0, 1.1, 0.02));
    const heels = b.patch('пятки', /^foot/), arms = 3;
    let lean = 3;
    for (let i = 0; i < 9; i++) {
      const p = palm('r').p, S = b.joint('upper_arm_r'), dz = 0.03;
      b.shift.y += p.y + Math.sqrt(armSpan(b, arms) ** 2 - (S.x - p.x) ** 2 - dz ** 2) - S.y; b.shift.z += p.z + dz - S.z;
      for (const s of SIDES) arm(b, s, palm(s), own(s, V(-0.6, 0, -1)), i === 8 && s === 'r' ? log : null);
      legsUp(b, { lean, point: 20 });
      lean += deg((W - 0.002 + b.gap(heels, Z.clone().negate(), 0)) / 0.88); // пятки касаются стены
    }
    log(`ноги к стене на ${lean.toFixed(1)}°, пятки от стены ${cm(W + b.gap(heels, Z.clone().negate(), 0))}`);
    return still(b, log, { levels: { front_deltoids: 1, triceps: 0.7, trapezius: 0.8, abs: 0.7, lower_back: 0.4, forearm: 0.4 }, gear: [{ kind: 'wall', z: W, width: 1.05, height: 2.05 }] });
  },

  // Ящерица: правая стопа снаружи от ладоней, оба предплечья на полу, левое колено на коврике
  's100125': (fig, log) => {
    const { b, H } = yogi(fig, null, { spread: 5 }), foot = { x: 0.34, z: 0.36, y: F, yaw: 18, pole: V(-0.55, 0, 1) }, floor = forearms(b, H, { x: 0.15, z: 0.34, shift: 0.07 });
    const on = shinSpot(fig, 'l', { x: 0.1, z: -0.4 });
    b.pitch = 78; b.spine = { flexion: [2, 3, 3, 2, 1] }; b.neck = { flexion: [-3, -4, -4] };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 4, elevation: 0 });
    b.hipsAt(V(0.02, 0.34, -0.1));
    for (let i = 0; i < 7; i++) {
      const E = floor.E();
      fit(b, { pitch: b.pitch, y: null, z: null }, () => { const w = b.world(), S = b.joint('upper_arm_r', w); return [(S.distanceTo(E) - UPPER) * 1000, (S.z - E.z + 0.03) * 1000, (b.hips(w).y - 0.285) * 1000]; });
      b.yaw = 3; b.shift.x += 0.035 - b.hips().x;
      b.step('r', foot); foot.z += b.joint('shin_r').z - b.joint('foot_r').z; b.step('r', foot);
      const h = b.joint('thigh_l'), z = h.z - Math.sqrt(THIGH ** 2 - (h.y - on.K.y) ** 2 - (h.x - on.K.x) ** 2), d = z - on.K.z; on.K.z += d; on.A.z += d;
      kneelOn(b, 'l', on);
      floor.put(i === 6 ? log : null);
    }
    log(`наклон ${b.pitch.toFixed(0)}°, стопа ${JSON.stringify(foot.z.toFixed(2))}`);
    return still(b, log, { levels: { 'gluteus_maximus@r': 0.8, 'adductor_magnus@r': 0.8, 'hamstring@r': 0.6, 'iliacus@l': 1, 'psoas_major@l': 1, 'rectus_femoris@l': 0.8, front_deltoids: 0.3 }, gear: [{ ...yogaMat(0, 'z', 1.85), width: 0.8 }] });
  },
};

/** Где локоть на высоте y, если плечо в S, запястье в W: ближе к стороне out. */
function elbowOn(S, W, y, out) {
  // точка на полу, до которой от плеча UPPER, от запястья FORE
  const a = Math.sqrt(Math.max(0, UPPER ** 2 - (S.y - y) ** 2)), c = Math.sqrt(Math.max(0, FORE ** 2 - (W.y - y) ** 2)), d = V(W.x - S.x, 0, W.z - S.z), L = d.length(), k = (a * a - c * c + L * L) / (2 * L), h = Math.sqrt(Math.max(0, a * a - k * k));
  d.divideScalar(L); const side = V(-d.z, 0, d.x); if (side.dot(out) < 0) side.negate();
  return V(S.x, y, S.z).addScaledVector(d, k).addScaledVector(side, h);
}

/** Предплечья лежат на коврике параллельно, ладони вниз: x — локоть от середины, z — где локти. E() — локоть правой руки, put() — поставить руки. */
function forearms(b, H, { x, z, shift = 0 }) {
  let y = F + 0.045;
  const part = b.patch('низ предплечья', /^(forearm|radius|upper_arm)(_ease\d)?_r/), E = (s = 'r') => own(s, V(-x, y, z)).add(V(shift, 0, 0)), w = F + H.lift, W = (s) => E(s).add(V(0, w - y, Math.sqrt(FORE ** 2 - (w - y) ** 2)));
  return { E, W, put(log) {
    for (const s of SIDES) { const e = E(s); arm(b, s, { p: W(s), q: palmOn(H, s, Y, Z) }, (S) => e.clone().sub(S), log); }
    y -= b.gap(part, Y, F) + 0.004;
    log?.(`локоть мимо на ${(b.joint('forearm_r').distanceTo(E()) * 1000).toFixed(0)} мм, предплечье над ковриком ${cm(b.gap(part, Y, F))}`);
  } };
}

/** Прямые руки за спиной, кисти в замке: lift — на сколько отведены от спины, °; far — от плеч до замка, м. */
function clasped(b, fig, { lift, far }, log) {
  const L = clasp(fig), C = chest(b), a = rad(lift), z = C.dir(V(0, -Math.cos(a), -Math.sin(a))), x = C.dir(X), y = z.clone().cross(x), Q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  for (const s of SIDES) { b.fingers[s] = L[s].fingers; Object.assign(b.arm[s], { protraction: -16, elevation: 2 }); }
  b.setArms({ flexion: -lift, abduction: 5, elbow: 8 });
  const S = b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5), c = S.addScaledVector(z, far + 0.08);
  for (const s of SIDES) arm(b, s, { p: L[s].p.clone().applyQuaternion(Q).add(c), q: Q.clone().multiply(L[s].q) }, C.dir(own(s, V(-1, 0, 0.1))), log, 'замок');
}

/** Кисть на поясе: ладонь на боку таза, пальцы вперёд и вниз. */
function onHip(b, s, log) {
  const at = b.joint('spine_01').lerp(b.hips(), 0.25), n = own(s, V(-1, 0.1, 0.05));
  return lay(b, s, { host: /^(pelvis|spine_0[12]|thigh)/, to: at.add(own(s, V(-0.14, 0, 0.0))), n, dir: own(s, V(0.1, -0.4, 1)), hold: 'pelvis', pole: own(s, V(-1, 0, -0.5)), wrist: -10, flex: [16, 20], thumb: [0, 40, 8], near: [0.06, 0.06, 0.06] }, log);
}


/** Положить кисть несколькими способами и оставить тот, где она лежит ровнее, а запястье прямее. */
function bestLay(b, s, list, log) {
  const was = { ...b.arm[s] };
  let best = null;
  list.forEach((o, i) => {
    b.arm[s] = { ...was };
    lay(b, s, o);
    const a = b.arm[s], w = b.world(), v = Math.abs(a.hand + 10) * 0.5 + Math.abs(a.deviation) + Math.max(0, a.elbow - 25) + looseness(b, s, o.host, w) * 2;
    log(`  способ ${i}: ${v.toFixed(0)} — ${b.text(s)}`);
    if (!best || v < best.v) best = { v, i, arm: { ...a }, fingers: b.fingers[s] };
  });
  b.arm[s] = best.arm; b.fingers[s] = best.fingers;
}
/** Насколько подушечки и основания пальцев не достают до кожи, в среднем, мм. */
function looseness(b, s, host, w) {
  const dist = skin(b.fig, w, b.fig.select(host)), F4 = ['index', 'middle', 'ring', 'little'];
  return F4.flatMap((f) => [1, 2, 3].map((k) => Math.min(30, Math.max(0, nearest(b.fig, w, b.patch(`${f}${k}${s}`, new RegExp(`^${f}_0${k}_${s}$`)), dist, 0.04) * 1000)))).reduce((a, c) => a + c, 0) / 12;
}
