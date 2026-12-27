// Повороты грудного отдела: таз стоит на месте, грудь и взгляд идут за рукой.
import { V, lerp, rad } from './kit.mjs';
import { SIDES, X, Y, Z, cm, flip } from './body.mjs';
import { armTo, wristOf } from './flow-limbs.mjs';
import { limb } from './mobback-lean.mjs';
import { into } from './stretch2-skin.mjs';
import { lay, slide, touch } from './stretch-touch.mjs';
import { behindEars } from './supine.mjs';
import { THIGH, armSpan, elbowBack, kneel, legSpan } from './yoga-floor.mjs';

/** Как поворот делится между позвонками (снизу вверх): грудной отдел поворачивается больше поясницы. */
const SHARE = [0.08, 0.16, 0.25, 0.28, 0.23];
/** Поворот груди на turn ° (плюс — налево) и головы ещё на look °. */
export function twist(b, turn, look) { b.spine = { ...b.spine, rotation: SHARE.map((k) => k * turn) }; b.neck = { ...b.neck, rotation: look / 3 }; }

/**
 * На четвереньках с опорой на правую ладонь, левая кисть у затылка. form(u) — { turn, look, spine, neck, prop — [protraction, elevation] опорной лопатки, blade — левой, pole — куда смотрит левый локоть в осях груди (как для правой руки) }.
 * Таз не двигается; грудь поднимается ровно настолько, чтобы опорная рука оставалась прямой. Возвращает { put(u), report(u) }.
 */
export function elbowTurn(b, { palm, spot, bend = 3, form }, log) {
  const E = behindEars(b, {}, log), far = armSpan(b.fig, bend), high = Math.sqrt(THIGH ** 2 - (b.joint('thigh_r').x - b.hips().x + Math.abs(spot.K.x)) ** 2), ears = b.fingers.l;
  let up = 0, r, legs, ear;
  const put = (u, times = 4, iters = 30) => {
    const f = form(u);
    const lift = (p) => { up = p; b.pitch = 90 - 0.45 * p; b.spine = { flexion: f.spine.map((v, i) => v - [0.05, 0.1, 0.14, 0.14, 0.12][i] * p) }; b.neck = { flexion: f.neck }; twist(b, f.turn, f.look); b.hipsAt(V(0, spot.K.y + high, spot.K.z)); };
    Object.assign(b.arm.r, { protraction: f.prop[0], elevation: f.prop[1] }); Object.assign(b.arm.l, { protraction: f.blade[0], elevation: f.blade[1] });
    for (let i = 0; i < times; i++) {
      let lo = -30, hi = 45; for (let j = 0; j < 22; j++) { const m = (lo + hi) / 2; lift(m); if (b.joint('upper_arm_r').distanceTo(palm.p) < far) lo = m; else hi = m; }
      lift((lo + hi) / 2);
      r = armTo(b, 'r', { p: palm.p, q: palm.q, pole: elbowBack(90) }, { straight: -8 });
    }
    legs = SIDES.map((s) => kneel(b, s, spot).off);
    [ear] = E.put(['l'], { pole: f.pole, iters });
    return { r, legs, ear };
  };
  put(0, 8, 200);
  const elbow = b.patch('локоть l', /^(forearm|upper_arm)(_ease\d)?_l$/), prop = b.patch('рука r', /^(forearm|upper_arm|radius|ulna)(_ease\d)?_r$/);
  const report = (u) => {
    put(u, 8, 80);
    const M = b.world(), S = b.joint('upper_arm_l', M), d = b.joint('forearm_l', M).sub(S).normalize();
    log(`${u}: грудь приподнята на ${up.toFixed(1)}°, опорное плечо ${b.joint('upper_arm_r', M).toArray().map(cm).join(':')}, локоть опоры ${r.bend.toFixed(0)}°, не хватило ${r.miss.toFixed(1)} мм, запястье ${wristOf(b, 'r').map((v) => v.toFixed(0)).join('/')}°; левое плечо ${S.toArray().map(cm).join(':')}, локоть ${b.joint('forearm_l', M).toArray().map(cm).join(':')} — над горизонтом ${(Math.asin(d.y) / rad(1)).toFixed(0)}°, рука у головы: ошибка ${ear.error.toFixed(1)}, мимо ${ear.off.toFixed(1)} мм, ${b.text('l')}; левый локоть до опорной руки ${into(b, elbow, prop, M, 0.06).mm.toFixed(0)} мм; колени мимо ${legs.map((v) => v.toFixed(1)).join(' ')} мм`);
  };
  return { put, report, ears };
}

/**
 * Обе прямые руки перед грудью ладонями друг к другу, левая раскрывается в сторону и назад. Нижняя часть тела уже поставлена и не двигается.
 * put(v): v = 0 — ладони рядом, 1 — рука ушла назад. turn и look — поворот груди и головы в конце, °, open — [от, до]: куда смотрит левая рука от «прямо вперёд», °, far — насколько она поднимается к концу.
 */
export function opening(b, { H, turn, look, open, rise = 0.08, near = 0.1, blade = { l: [14, -18], r: [14, 12] } }) {
  return (v) => {
    twist(b, turn * v, look * v);
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(blade[s][0], blade[s][1], v), elevation: lerp(-2, -3, v) });
    const a = rad(lerp(open[0], open[1], v)), palm = V(-Math.cos(a), 0, Math.sin(a)), down = (n) => Y.clone().negate().addScaledVector(n, -0.5);
    const l = limb(b, 'l', H, V(Math.sin(a), rise * v, Math.cos(a)), palm, lerp(10, 8, v), down(palm));
    // правая остаётся впереди: ладонь смотрит на середину
    const S = b.joint('upper_arm_r'), dir = V(-near / 2 - S.x, 0, 0.5).normalize(), r = limb(b, 'r', H, dir, X.clone().addScaledVector(dir, -dir.x).normalize(), 10, V(-0.3, -1, 0));
    return { l, r };
  };
}

/**
 * Глубокий присед, правая кисть держит левую голень у голеностопа, левая ладонь лежит на груди. foot — { x, yaw, knee } стоп (knee — куда смотрит колено от голеностопа, ° наружу),
 * bend — сгиб колен, form(u) — { lean — наклон корпуса, spine, neck, turn, look, prop — [протракция, подъём] правой лопатки, blade — левой, elbow — куда смотрит левый локоть в осях груди [влево, вверх, вперёд],
 * palm — { at, dir }: где на груди левая ладонь и куда смотрят её пальцы [влево, вверх] }.
 * Таз и ноги стоят на месте. Возвращает { put(u), report(u) }.
 */
export function squatTurn(b, { foot, bend, form, over = 0 }, log) {
  const f0 = form(0), leg = legSpan(b.fig, bend), feet = { x: foot.x, z: 0, y: 0, yaw: foot.yaw };
  const trunk = (u) => { const f = form(u); b.pitch = f.lean; b.spine = { flexion: f.spine }; b.neck = { flexion: f.neck }; twist(b, f.turn, f.look); Object.assign(b.arm.r, { protraction: f.prop[0], elevation: f.prop[1] }); Object.assign(b.arm.l, { protraction: f.blade[0], elevation: f.blade[1] }); return f; };
  for (const s of SIDES) b.setArm(s, { flexion: 70, abduction: 0, elbow: 60, supination: -80 });
  // колено над носком: плоскость ноги доворачивается, пока оно не встанет куда надо
  let roll = 20, high = 0.3, z = -0.2, legs;
  const stand = () => { const pole = V(-Math.sin(rad(roll)), 1, 0.25 * Math.cos(rad(roll))); legs = [b.step('r', { ...feet, pole }), b.step('l', { ...feet, pole: flip(pole) })]; };
  const settle = () => { for (let i = 0; i < 3; i++) { b.hipsAt(V(0, high, z)); stand(); const A = b.joint('foot_r'), H = b.joint('thigh_r'); high = A.y + Math.sqrt(Math.max(1e-4, leg ** 2 - (H.x - A.x) ** 2 - (z - A.z) ** 2)); } b.hipsAt(V(0, high, z)); stand(); };
  trunk(0.5);
  for (let i = 0; i < 30; i++) {
    settle();
    const A = b.joint('foot_r'), K = b.joint('shin_r');
    roll += (foot.knee - Math.atan2(A.x - K.x, K.z - A.z) / rad(1)) * 0.6; if (i % 2) z += (b.arch(feet) + over - b.com().z) * 0.7;
  }
  settle();
  const hips = b.hips(), A = b.joint('foot_l'), e = b.joint('shin_l').sub(A).normalize(), across = (v, n) => v.addScaledVector(n, -v.dot(n)).normalize();
  const body = (u) => { const f = trunk(u); b.hipsAt(hips.clone()); stand(); return f; };
  // правая кисть проходит перед голенью над голеностопом, пальцы огибают её снаружи: предплечье и ладонь на одной линии
  const n = across(V(0.3, -0.1, 0.95), e), poleR = V(-0.9, 0.3, 0.1);
  body(0.6);
  const ankle = lay(b, 'r', { host: /^(shin|foot)(_ease\d)?_l$/, hold: 'shin_l', to: A.clone().addScaledVector(e, 0.065).addScaledVector(n, 0.04), n, dir: across(V(0.75, -0.6, -0.3), n), flex: [34, 44], thumb: [0, 34, 10], pole: poleR, wrist: 0 }, log);
  // левая ладонь на груди: локоть поднимается, и кисть поворачивается на месте вслед за предплечьем
  const chest = () => { const M = b.world(), up = b.joint('spine_05', M).sub(b.joint('spine_03', M)).normalize(), left = across(b.joint('upper_arm_l', M).sub(b.joint('upper_arm_r', M)), up); return { M, up, left, front: left.clone().cross(up), at: (l, h, d) => left.clone().multiplyScalar(l).addScaledVector(up, h).addScaledVector(left.clone().cross(up), d) }; };
  const host = { host: /^(spine|clavicle|scapula)/, keep: (p) => p[2] > 0.05 && p[1] > 1.05 };
  const palms = [0, 1].map((u) => {
    const f = body(u), C = chest(), mid = b.joint('upper_arm_l', C.M).lerp(b.joint('upper_arm_r', C.M), 0.5);
    return lay(b, 'l', { ...host, hold: 'spine_05', to: mid.add(C.at(...f.palm.at, 0.1)), n: C.front, dir: C.at(...f.palm.dir, 0), flex: [8, 12], thumb: [0, 24, 8], pole: C.at(...f.elbow), wrist: 0 }, log);
  });
  let palm;
  const put = (u, iters = 30) => {
    const f = body(u), k = chest();
    palm = slide(b, palms, u, host);
    return { r: touch(b, 'r', ankle, { pole: poleR, iters }), l: touch(b, 'l', palm, { pole: k.at(...f.elbow), iters }) };
  };
  put(0.6, 200);
  const legsPart = b.patch('нога r', /^(thigh|shin)(_ease\d)?_r$/), legsL = b.patch('нога l', /^(thigh|shin)(_ease\d)?_l$/), arm = b.patch('рука r', /^(upper_arm|forearm|radius|ulna)(_ease\d)?_r$/), seat = b.patch('таз снизу', /^(pelvis|thigh)/, (p) => p[1] > 0.6);
  { const A1 = b.joint('foot_r'), K = b.joint('shin_r'); log(`присед: таз ${hips.toArray().map(cm).join(':')}, ягодицы над полом ${cm(b.gap(seat, Y, 0))} см, колено ${K.toArray().map(cm).join(':')} (${legs[0].knee.toFixed(0)}°, наружу ${(Math.atan2(A1.x - K.x, K.z - A1.z) / rad(1)).toFixed(0)}°), голень вперёд ${(Math.atan2(K.z - A1.z, K.y - A1.y) / rad(1)).toFixed(0)}°, центр тяжести от середины стопы ${cm(b.com().z - b.arch(feet))} см`); }
  const report = (u) => {
    const r = put(u, 100), M = b.world(), S = b.joint('upper_arm_l', M), d = b.joint('forearm_l', M).sub(S).normalize();
    log(`${u}: левый локоть ${b.joint('forearm_l', M).toArray().map(cm).join(':')} — над горизонтом ${(Math.asin(d.y) / rad(1)).toFixed(0)}°; правая: ошибка ${r.r.error.toFixed(1)}, доворот ${r.r.tilt.toFixed(0)}°, мимо ${(b.joint('hand_r', M).distanceTo(ankle.follow(M).p) * 1000).toFixed(1)} мм, ${b.text()}, до ног ${into(b, arm, legsPart, M).mm.toFixed(0)} и ${into(b, arm, legsL, M).mm.toFixed(0)} мм; левая: ошибка ${r.l.error.toFixed(1)}, доворот ${r.l.tilt.toFixed(0)}°, мимо ${(b.joint('hand_l', M).distanceTo(palm.follow(M).p) * 1000).toFixed(1)} мм, ${b.text('l')}; тяжесть ${cm(b.com().z - b.arch(feet))}`);
  };
  return { put, report };
}
export { THIGH, X, Y, Z, flip };
