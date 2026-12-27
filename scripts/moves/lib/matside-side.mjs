// На левом боку, голова — к +z, лицом к −x, правая сторона сверху: боковая планка на прямой руке и на предплечье, складка с вытянутой нижней рукой.
import * as THREE from 'three';
import { V, lerp, rad } from './kit.mjs';
import { Body, SIDES, Y, cm, flip, flipQ, spin, xyz } from './body.mjs';
import { handNow, reachTo, rides, turnOf } from './crunches.mjs';
import { armTo, wristOf } from './flow-limbs.mjs';
import { dress, openHand, planted } from './hands.mjs';
import { mixHands, sideDip } from './plankwork.mjs';
import { legAlong, legDown, lieOnArm, ray, stacked } from './sidelying.mjs';
import { minimize, root } from './solve.mjs';
import { lay, touch } from './stretch-touch.mjs';
import { behindEars } from './supine.mjs';
import { F, arc, armSpan, elbowBack, legSpan, palmDown } from './yoga-floor.mjs';

const mix = (a, c, k) => a.map((v, i) => lerp(v, c[i], k));
/** Ноги боковой планки: прямые, одна на другой; нижняя стопа стоит на наружном крае, верхняя — вдоль неё. */
const STACK = { r: { abduction: -2.4, turn: 16.5 }, l: { abduction: -2.2, turn: 35 } };
const together = (b, knee = 2) => { for (const s of SIDES) b.leg[s] = { thigh: { flexion: 0, abduction: STACK[s].abduction }, shin: { flexion: knee }, foot: { quat: s === 'r' ? spin(Y, STACK.r.turn) : flipQ(spin(Y, STACK.l.turn)) }, toes: {} }; };

/**
 * Тело стоит на левой руке и на левой стопе. pivot — опора руки (сустав кисти или локоть), far — от неё до плеча, spot — левый голеностоп { p, q }, arm() ставит руку.
 * settle({ roll, head, x, high }): roll — куда смотрит грудь вокруг оси тела (90 — точно вперёд, 180 — вверх), head — разворот таза вокруг отвеса, ° (0 — вдоль коврика, минус — таз ушёл назад, а грудь смотрит на стопы),
 * x — на сколько плечо сдвинуто от опоры вбок, м, high — высота левого тазобедренного сустава. Наклон таза и сдвиг плеча вдоль тела находятся сами: длина ноги и руки не меняется, ладонь и стопа стоят на месте.
 */
function onLeft(b, { pivot, far, spot, knee = 2, arm }) {
  const long = legSpan(b.fig, knee);
  let Q = b.turn(), at = [20, 0]; // наклон таза, °, и сдвиг плеча вдоль тела, см
  const turn = (tilt, head, roll) => {
    const a = V(Math.sin(rad(head)) * Math.cos(rad(tilt)), Math.sin(rad(tilt)), Math.cos(rad(head)) * Math.cos(rad(tilt))), c0 = V(0, -1, 0).addScaledVector(a, a.y).normalize(), left = a.clone().cross(c0), c = c0.clone().multiplyScalar(Math.cos(rad(roll))).addScaledVector(left, -Math.sin(rad(roll)));
    Q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(a.clone().cross(c), a, c));
  };
  b.turn = () => Q.clone();
  const put = ([tilt, head], roll, S) => { turn(tilt, head, roll); const was = b.joint('upper_arm_l'); b.shift.add(S).sub(was); };
  const over = (x, z) => pivot.clone().add(V(x, Math.sqrt(far * far - x * x - z * z), z));
  const settle = ({ roll, head, x = 0, high }, times = 3) => {
    let r, m;
    for (let i = 0; i < times; i++) {
      m = minimize(at, ([tilt, z]) => { put([tilt, head], roll, over(x, z / 100)); const H = b.joint('thigh_l'); return [(H.distanceTo(spot().p) - long) * 1000, (H.y - high) * 1000]; }, [[-15, 85], [-24, 8]], { h: 0.01, iters: 18 });
      at = m.x; put([at[0], head], roll, over(x, at[1] / 100));
      r = arm();
    }
    const l = b.legTo('l', { ...spot(), pole: V(-1, 0.05, 0) });
    return { off: Math.sqrt(m.cost), arm: r, leg: l, tilt: at[0], along: at[1] };
  };
  return { settle, put, over, first: (x) => { at = x; } };
}

/**
 * Боковая планка на прямой левой руке: ладонь под плечом, пальцы к голове, ноги одна на другой. sit — поза сидя на бедре, из которой поднимаются:
 * { roll, head, x, spine: { flexion, side_bend, rotation }, neck }; ahead — на сколько ладонь и стопы ближе к груди, чем середина коврика: таз садится за ними. Возвращает { b, place(u) }: 1 — тело прямое, 0 — бедро на коврике; ладонь и левая стопа не двигаются.
 */
export function tallSide(fig, log, { yaw = 5, bend = 2, ahead = 0.06, sit = {} } = {}) {
  const b = new Body(fig), H = openHand(fig, { spread: 5 }), palm = palmDown(H, { x: -ahead, z: 0, yaw }), W = flip(palm.p), pole = elbowBack(90, 25), far = armSpan(fig, bend);
  dress(b, H);
  b.yaw = -90; b.roll = 70;
  const LINE = { flexion: [0.5, 0.5, 0, 0, 0], side_bend: [0, 0, 0, 0, 0], rotation: [0, 0, 0, 0, 0] }, S1 = { roll: 130, head: -25, x: -0.02, spine: { flexion: [2, 2, 2, 1, 1], side_bend: [-4, -5, -5, -4, -2], rotation: [3, 6, 7, 7, 5] }, neck: { flexion: 0, side_bend: -2, rotation: -2 }, ...sit };
  Object.assign(b.arm.l, { protraction: 3, elevation: -5 }); Object.assign(b.arm.r, { protraction: 0, elevation: -2 });
  let spots = null;
  const arm = () => armTo(b, 'l', { p: W, q: flipQ(palm.q), pole: flip(pole) }, { straight: -8 }), L = onLeft(b, { pivot: W, far, spot: () => spots.l, arm });
  const shape = (k) => { // k = 1 — сидя
    b.spine = Object.fromEntries(Object.keys(LINE).map((n) => [n, mix(LINE[n], S1.spine[n], k)]));
    b.neck = { flexion: lerp(-1, S1.neck.flexion, k), side_bend: lerp(0, S1.neck.side_bend, k), rotation: lerp(0, S1.neck.rotation, k) };
  };
  // прямое тело: плечо ровно над ладонью, наружный край нижней стопы на коврике
  const sole = b.patch('левая стопа', /^(foot|toes)_l/);
  shape(0); together(b);
  b.setArm('l', { flexion: 0, abduction: 80, rotation: 0, elbow: 2, supination: -90 });
  let tilt = 22;
  for (let i = 0; i < 6; i++) { tilt = root((t) => { L.put([t, 0], 90, L.over(0, 0)); return (b.gap(sole, Y, F) + 0.003) * 1000; }, tilt, tilt + 1, 1e-3); L.put([tilt, 0], 90, L.over(0, 0)); arm(); }
  const now = (s) => ({ p: b.joint('foot_' + s), q: turnOf(b.world()[b.id('foot_' + s)]) });
  spots = { r: now('r'), l: now('l') };
  L.first([tilt, 0]);
  const top = b.joint('thigh_l').y, long = legSpan(fig, 2), hip = b.patch('бедро сбоку', /^(pelvis|thigh)(_ease\d)?(_l)?$/, (p) => p[1] > 0.5 && p[1] < 1);
  let low = 0.1;
  const place = (u, times = 3) => {
    const k = 1 - u;
    shape(k);
    const r = L.settle({ roll: lerp(90, S1.roll, k), head: S1.head * k, x: S1.x * k, high: lerp(top, low, k) }, times), h = b.joint('thigh_r');
    b.legTo('r', { p: h.addScaledVector(spots.r.p.clone().sub(h).normalize(), long), q: spots.r.q, pole: V(-1, 0.05, 0) });
    return r;
  };
  for (const u of [0.8, 0.6, 0.4, 0.2]) place(u);
  low = root((y) => { low = y; place(0); return (b.gap(hip, Y, F) + 0.018) * 1000; }, 0.1, 0.105, 1e-2); // мягкая сторона бедра чуть вдавлена
  const leg = (s) => { const w = b.world(), d = b.joint('shin_' + s, w).sub(b.joint('thigh_' + s, w)).normalize().applyQuaternion(b.turn().invert()); return `${((Math.atan2(d.z, -d.y) * 180) / Math.PI).toFixed(0)}/${((Math.asin(d.x) * (s === 'r' ? -1 : 1) * 180) / Math.PI).toFixed(0)}`; };
  for (const u of [0, 0.25, 0.5, 0.75, 1]) { const r = place(u, 5); log?.(`${u}: таз наклонён на ${r.tilt.toFixed(1)}°, плечо сдвинуто на ${r.along.toFixed(1)} см, ошибка ${r.off.toFixed(2)}; локоть ${r.arm.bend.toFixed(1)}° мимо ${r.arm.miss.toFixed(1)}, запястье ${wristOf(b, 'l').map((v) => v.toFixed(0)).join('/')}; колено ${r.leg.knee.toFixed(1)}° мимо ${r.leg.miss.toFixed(1)}, бёдра сгиб/отведение ${leg('r')} и ${leg('l')}; таз ${xyz(b.hips())}, над ковриком ${cm(b.gap(hip, Y, F))} см, плечи ${xyz(b.joint('upper_arm_l'))} | ${xyz(b.joint('upper_arm_r'))}, стопы ${xyz(b.joint('foot_l'))} | ${xyz(b.joint('foot_r'))}`); }
  return { b, H, place, spots };
}

/** Ладонь верхней руки на поясе, как palmOnHip из sidelying.mjs, но локоть поворачивается вместе с тазом: для поз, в которых тело поворачивается. Возвращает (iters) → поставить руку. */
export function waistHand(b, { up = 0.1, pole = V(-0.5, 0.2, -1), wrist = -30 } = {}, log) {
  const stand = b.fig.pose({}).world, id = b.id('pelvis'), inv = stand[id].clone().invert(), h = b.fig.joint(stand, 'thigh_r'), own = (x, y, z) => V(x, y, z).transformDirection(inv);
  const now = (v) => v.clone().transformDirection(b.world()[id]), m = b.world()[id], side = own(pole.x, pole.y, pole.z);
  b.setArm('r', { flexion: 0, abduction: 40, rotation: 0, elbow: 80, supination: -80 });
  const held = lay(b, 'r', { host: /^(pelvis|spine|thigh(_ease\d)?_r)/, hold: 'pelvis', to: V(h.x - 0.065, h.y + up, h.z).applyMatrix4(inv).applyMatrix4(m), n: now(own(-1, 0.25, 0)), dir: now(own(0.1, -0.6, 0.8)), thumb: [-5, 35, 5], flex: [12, 18], pole: now(side), wrist }, log);
  return (iters = 30) => touch(b, 'r', held, { pole: now(side), iters, wrist });
}

/** Верхняя рука: внизу (0) вытянута вдоль тела, ладонь лежит на бедре; по дуге уходит вверх (1), ладонь смотрит вперёд. Тело при этом стоит на месте. */
export function upperArm(b, H, { up = V(-0.03, 1, 0.03), blade = [0, 5] } = {}, log) {
  const { fig } = b, soft = openHand(fig, { spread: 1, curl: [16, 14, 10] }), blades = (k) => Object.assign(b.arm.r, { protraction: 0, elevation: lerp(blade[0], blade[1], k) });
  dress(b, soft, ['r']); blades(0);
  b.setArm('r', { flexion: 0, abduction: 8, rotation: 0, elbow: 14, supination: -90 });
  const m = b.world()[b.id('thigh_r')], turn = turnOf(m), out = V(-0.99, 0.08, 0.1).normalize(), down = V(0.03, -1, 0.12).normalize(), hip = fig.joint(fig.pose({}).world, 'thigh_r');
  const p0 = V(-0.18, 0.735, 0.1).addScaledVector(out, soft.lift - 0.004).addScaledVector(down, -0.075).sub(hip).applyMatrix4(m), q0 = turn.clone().multiply(soft.turn(out, down)), pole0 = V(-0.7, 0.2, -1).applyQuaternion(turn), q1 = H.turn(V(1, 0, 0.1).normalize(), up);
  const r = planted(b, 'r', { p: p0, q: q0, pole: pole0, wrist: 0 }, { iters: 80 }), S0 = b.joint('upper_arm_r'), rest = p0.clone().sub(S0), long = [rest.length(), armSpan(fig, 3)];
  log?.(`ладонь на бедре: ошибка ${r.error.toFixed(1)}, довёрнута на ${r.tilt.toFixed(0)}°, ${b.text('r')}`);
  return (k) => {
    blades(k);
    b.fingers.r = mixHands(soft.fingers, H.fingers, k);
    const d = arc(rest, up, k);
    return armTo(b, 'r', { p: (S) => (k <= 0 ? p0 : S.clone().addScaledVector(d, lerp(long[0], long[1], Math.sqrt(k)))), q: q0.clone().slerp(q1, k), pole: arc(pole0, V(0.35, -0.2, -0.9), k) }, { straight: -8 });
  };
}

/**
 * Верхняя рука — пальцами за голову; elbow — куда смотрит локоть [в начале, в конце], в осях грудной клетки. Локоть уходит вперёд или вниз, и ладонь поворачивается вслед за ним.
 * behindEars ставит за голову обе руки вместе с лопатками, поэтому нижняя запоминается и возвращается. Возвращает (k) → что даёт armTo.
 */
function topHand(b, elbow, log) {
  const head = elbow.map((e) => {
    const arm = { ...b.arm.l }, fingers = b.fingers.l, near = behindEars(b, { elbow: e }, log);
    b.arm.l = arm; b.fingers.l = fingers;
    near.put(['r'], { iters: 80 });
    return rides(b, 'r', 'head', handNow(b, 'r'));
  });
  return (k) => { const w = b.world(), [h0, h1] = head.map((h) => h(w)); return reachTo(b, 'r', { p: h0.p.lerp(h1.p, k), q: h0.q.slerp(h1.q, k), fingers: mixHands(h0.fingers, h1.fingers, k) }, arc(elbow[0], elbow[1], k), 'spine_05'); };
}

/**
 * Боковая планка на левом предплечье, в которой верхние колено и локоть сходятся перед животом. form — корпус в этой позе: { flexion, side_bend, rotation, neck }, head — разворот таза (больше — таз меньше
 * уходит назад), thigh — { abduction, knee } верхней ноги. Возвращает { b, place(k) }: 0 — тело прямое, 1 — локоть касается колена.
 */
export function kneeToElbow(fig, log, { form, head = 9, roll = 92, thigh = { abduction: 14, knee: 108, rotation: 0 }, elbow = [V(-1, 0.2, -0.1), V(-0.2, -0.3, 1)], open = 1, most = 124 } = {}) {
  const D = sideDip(fig, log), { b } = D;
  D.place(1, 60);
  const w0 = b.world(), E = b.joint('forearm_l', w0), W = b.joint('hand_l', w0), Qh = turnOf(w0[b.id('hand_l')]), far = b.joint('upper_arm_l', w0).distanceTo(E), spot = { p: b.joint('foot_l', w0), q: turnOf(w0[b.id('foot_l')]) };
  const S0 = b.joint('upper_arm_l', w0).sub(E), high = b.joint('thigh_l', w0).y, LINE = { flexion: [...b.spine.flexion], side_bend: [0, 0, 0, 0, 0], rotation: [0, 0, 0, 0, 0] }, hipQ = (a) => b.rig.compose(b.id('thigh_r'), a).normalize(), straight = b.leg.r;
  const Q0 = hipQ(straight.thigh), foot0 = b.rig.compose(b.id('foot_r'), straight.foot).normalize(), foot1 = b.rig.compose(b.id('foot_r'), { dorsiflexion: -14 }).normalize();
  const arm = () => armTo(b, 'l', { p: W, q: Qh, pole: (S) => E.clone().sub(S) }, { straight: -4 }), L = onLeft(b, { pivot: E, far, spot: () => spot, knee: 1, arm });
  L.first([90 - b.roll, 0]);
  const free = topHand(b, elbow, log);
  let fold = 100;
  const place = (k, times = 3) => {
    b.spine = Object.fromEntries(Object.keys(LINE).map((n) => [n, mix(LINE[n], form[n], k)]));
    b.neck = { flexion: lerp(0, form.neck, k) };
    const r = L.settle({ roll: lerp(90, roll, k), head: head * k, x: S0.x * (1 - k), high }, times);
    b.leg.r = { thigh: { quat: Q0.clone().slerp(hipQ({ flexion: fold, abduction: thigh.abduction, rotation: thigh.rotation }), k) }, shin: { flexion: lerp(1, thigh.knee, k) }, foot: { quat: foot0.clone().slerp(foot1, k) }, toes: {} };
    r.free = free(k);
    return r;
  };
  const cap = b.patch('колено r', /^(shin(_ease\d)?|thigh_ease\d|thigh)_r$/, (p) => p[1] > 0.4 && p[1] < 0.62), tip = b.patch('локоть r', /^(forearm|upper_arm)(_ease\d)?_r$/, (p) => p[1] > 1.02 && p[1] < 1.2);
  const gap = () => { const w = b.world(), A = b.surface(cap, w).slice(), P = b.surface(tip, w); let m = Infinity; for (let i = 0; i < A.length; i += 3) for (let j = 0; j < P.length; j += 3) { const x = A[i] - P[j], y = A[i + 1] - P[j + 1], z = A[i + 2] - P[j + 2], d = x * x + y * y + z * z; if (d < m) m = d; } return Math.sqrt(m) * 1000; };
  const bent = () => { const w = b.world(), d = b.joint('shin_l', w).sub(b.joint('thigh_l', w)).normalize().applyQuaternion(b.turn().invert()); return (Math.atan2(d.z, -d.y) * 180) / Math.PI; };
  for (const k of [0.25, 0.5, 0.75]) place(k);
  { let lo = 70, hi = most; for (let i = 0; i < 14; i++) { fold = (lo + hi) / 2; place(1); if (gap() > open) lo = fold; else hi = fold; } fold = lo; }
  for (const k of [0, 0.25, 0.5, 0.75, 1]) { const r = place(k, 5); log?.(`${k}: таз наклонён на ${r.tilt.toFixed(1)}°, плечо сдвинуто на ${r.along.toFixed(1)} см, ошибка ${r.off.toFixed(2)}, бедро ${fold.toFixed(0)}°, опорный таз: сгиб ${bent().toFixed(0)}°, локоть — колено ${gap().toFixed(0)} мм; таз ${xyz(b.hips())}, плечи ${xyz(b.joint('upper_arm_l'))} | ${xyz(b.joint('upper_arm_r'))}, локоть ${xyz(b.joint('forearm_r'))}, колено ${xyz(b.joint('shin_r'))}, рука: сгиб ${r.free.bend.toFixed(0)}, супинация ${r.free.supination.toFixed(0)}, запястье ${wristOf(b, 'r').map((v) => v.toFixed(0)).join('/')}`); }
  return { b, place };
}

/**
 * Складка на боку: нижняя рука вытянута за голову, её кисть остаётся на коврике, верхняя — за головой. Корпус и прямые ноги поднимаются навстречу друг другу, лежит только бок таза.
 * top — { side, twist — сгибы позвоночника вбок и поворот (по сегментам), neck — шея вбок, roll — наклон таза: больше 90 — ноги выше головы }, lift — на сколько ° поднимаются ноги, ahead — на сколько они впереди тела [внизу, наверху].
 */
export function jackknife(b, { top, lift = 32, ahead = [6, 14], reach = 16, bend = [24, 8], elbow = [V(-1, 0.1, 0.1), V(-1, -0.7, 0.4)] }, log) {
  const leg0 = { bend: 3, foot: -18 }, shin = (s) => b.patch('голень и стопа ' + s, new RegExp(`^(shin(_ease\\d)?|foot|toes)_${s}$`), (p) => p[1] < 0.42), hip = b.patch('side hip', /^(pelvis|thigh)(_ease\d)?(_l)?$/, (p) => p[0] > 0.08 && p[1] > 0.5);
  let low = null, flat = null, over = null;
  const legs = (u) => {
    if (low === null) { const r = legDown(b, { ahead: ahead[0], ...leg0 }); b.leg.r = { thigh: { flexion: ahead[0], abduction: -6 }, shin: { flexion: 3 }, foot: { dorsiflexion: -18 }, toes: {} }; return r; }
    const up = low + lift * u, a = lerp(ahead[0], ahead[1], u), r = legAlong(b, 'l', { dir: ray(a, up), ...leg0 });
    b.leg.l.foot = { quat: flat.clone().slerp(b.leg.l.foot.quat, Math.min(1, 2 * u)) }; // стопа сначала отходит от коврика
    legAlong(b, 'r', { dir: ray(a, up - over(u)), ...leg0 });
    return r;
  };
  lieOnArm(b, { legs: () => legs(0), reach, bend: bend[0] }, log);
  { const d = b.joint('foot_l').sub(b.joint('thigh_l')).normalize(); low = (Math.asin(d.y) * 180) / Math.PI; flat = b.leg.l.foot.quat.clone(); }
  // верхняя нога лежит на нижней на всём пути
  const list = [0, 0.25, 0.5, 0.75, 1].map((u) => { let a = -16, z = 14; for (let k = 0; k < 10; k++) { const m = (a + z) / 2; over = () => m; legs(u); if (stacked(b, shin('r'), shin('l')) > 0.004) a = m; else z = m; } return (a + z) / 2; });
  over = (u) => { const x = Math.min(3.999, u * 4), i = Math.floor(x); return lerp(list[i], list[i + 1], x - i); };
  legs(0);
  const free = topHand(b, elbow, log), w0 = b.world(), S0 = b.joint('upper_arm_l', w0), E0 = b.joint('forearm_l', w0), W0 = b.joint('hand_l', w0), Q0 = turnOf(w0[b.id('hand_l')]), along = W0.clone().sub(S0).setY(0).normalize(), pole = E0.clone().sub(S0.clone().lerp(W0, 0.5)).normalize();
  const rest = { roll: b.roll, side: [...b.spine.side_bend], flexion: [2, 2, 2, 2, 2], neck: b.neck.side_bend, at: b.hips(), blades: { ...b.arm.l } };
  const place = (u) => {
    b.roll = lerp(rest.roll, top.roll ?? 90, u);
    b.spine = { flexion: mix(rest.flexion, top.flexion ?? [3, 3, 3, 3, 3], u), side_bend: mix(rest.side, top.side.map((v) => -v), u), rotation: top.twist.map((v) => v * u) };
    b.neck = { flexion: lerp(2, 3, u), side_bend: lerp(rest.neck, -top.neck, u) };
    Object.assign(b.arm.l, { protraction: lerp(10, 5, u), elevation: lerp(14, 9, u) }); Object.assign(b.arm.r, { protraction: 4, elevation: 4 });
    for (let i = 0; i < 3; i++) { b.hipsAt(V(rest.at.x, b.hips().y, rest.at.z)); legs(u); b.shift.y -= b.gap(hip, Y, F) + lerp(0.02, 0.016, Math.min(1, 3 * u)); }
    legs(u);
    // кисть лежит на коврике и подтягивается вслед за плечом, рука при этом почти выпрямляется
    const far = armSpan(b.fig, lerp(bend[0], bend[1], u));
    const l = armTo(b, 'l', { p: (S) => { const y = W0.y - S.y; return S.clone().addScaledVector(along, Math.sqrt(far * far - y * y)).setY(W0.y); }, q: Q0, pole }, { straight: -4 });
    return { l, r: free(u) };
  };
  for (const u of [0, 0.5, 1]) { const { l, r } = place(u); log?.(`${u}: плечи ${xyz(b.joint('upper_arm_l'))} | ${xyz(b.joint('upper_arm_r'))}, нижняя кисть ${xyz(b.joint('hand_l'))}, сгиб ${l.bend.toFixed(0)}°, запястье ${wristOf(b, 'l').map((v) => v.toFixed(0)).join('/')}, верхний локоть ${xyz(b.joint('forearm_r'))} сгиб ${r.bend.toFixed(0)}°, колени ${xyz(b.joint('shin_r'))} | ${xyz(b.joint('shin_l'))}, стопы ${xyz(b.joint('foot_r'))} | ${xyz(b.joint('foot_l'))}, голени ${(stacked(b, shin('r'), shin('l')) * 1000).toFixed(0)} мм`); }
  return place;
}
