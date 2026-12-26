// Йога: прогибы, в которых руки держат ноги, — лук и верблюд. Кисть один раз ложится на кожу и дальше ходит вместе с ногой.
import * as THREE from 'three';
import { V, lerp, rad, round, tempo } from './kit.mjs';
import { Body, SIDES, along, at, elbowTo, facing } from './body.mjs';
import { cycle } from './cycle.mjs';
import { clasp, nearest, skinOf } from './pilates2-mat.mjs';
import { keep } from './stretch2-skin.mjs';
import { tiptoe } from './prone.mjs';
import { armTo, wristOf } from './flow-limbs.mjs';
import { LOOSE } from './posterior-arms.mjs';
import { F, HOLD, MAT, SHIN, THIGH, Y, Z, armSpan, between, breath, cm, dress, openHand, root, shape, spot3, touches } from './yoga-floor.mjs';

/** Середина ладони и направление пальцев в осях правой кисти. */
const PALM = V(-0.018, -0.075, 0.012), POINT = V(-0.31, -0.89, 0.33).normalize();
const SWELL = [0.2, 0.4, 0.5, 0.5, 0.4];
const swell = (spine, k) => spine.map((v, i) => v + SWELL[i] * k);
/** Пальцы и кисть между двумя положениями. */
const mixFingers = (a, c, k) => Object.fromEntries(Object.keys({ ...a, ...c }).map((n) => [n, Object.fromEntries(['flexion', 'spread', 'abduction', 'rotation'].filter((d) => a[n]?.[d] !== undefined || c[n]?.[d] !== undefined).map((d) => [d, lerp(a[n]?.[d] ?? 0, c[n]?.[d] ?? 0, k)]))]));
/** Середина ладони — в точке c + n·up, пальцы — вдоль point, ладонь смотрит против n. */
const onSkin = ({ c, n, point, pole }) => (k) => (h, up = 0) => [at(PALM.clone().applyMatrix4(h.m), c.clone().addScaledVector(n, up), 600 * k), along(POINT.clone().transformDirection(h.m), point, 20 * k), along(h.palm, n.clone().negate(), 20 * k), elbowTo(h, pole, 20 * k)];
/** Соседние пальцы согнуты похоже: k — насколько каждый приближен к среднему, 0…1. */
const even = (f, k) => {
  const out = structuredClone(f), names = ['index', 'middle', 'ring', 'little'];
  for (const j of [1, 2, 3]) { const mid = names.reduce((s, n) => s + f[`${n}_0${j}`].flexion / 4, 0); for (const n of names) out[`${n}_0${j}`].flexion = lerp(f[`${n}_0${j}`].flexion, mid, k); }
  return out;
};
const say = (r) => Object.entries(r).map(([k, v]) => `${k} ${typeof v === 'number' ? v.toFixed(1) : v}`).join(', ');
const LEG = /^(thigh|shin|foot|toes)(_ease\d)?_r/, HANDS = /^(hand|index|middle|ring|little|thumb)(_0\d)?_r$/;

/** Лук: живот на коврике, ладони держат голени над лодыжками; ноги тянут руки, грудь и бёдра поднимаются вместе. */
export function bow(fig, log) {
  const b = new Body(fig), front = (y0, y1) => (p, n) => n[2] > 0.3 && p[1] > y0 && p[1] < y1;
  const part = { all: b.patch('лук всё', /^(pelvis|spine|thigh)/, front(0.45, 1.3)), chest: b.patch('лук грудь', /^(spine|clavicle|scapula)/, front(1.05, 1.3)), thigh: b.patch('лук бедро', /^thigh/, front(0.45, 0.7)), knee: b.patch('лук колено', /^(thigh|shin)/, front(0.3, 0.47)) };
  const UP = { pitch: 88, spine: [-14, -15, -15, -13, -11], neck: [-3, -5, -6], thigh: -17, apart: 7, turn: 4, foot: -30, protraction: -22, elevation: -4 }, LOW = { pitch: 87, spine: [-9, -10, -10, -9, -8], neck: [0, -2, -3], thigh: -6, apart: 8, turn: 4, foot: -30, protraction: -22, elevation: 0 };
  const body = (c, knee) => {
    shape(b, c); b.pitch = c.pitch;
    for (const s of SIDES) b.leg[s] = { thigh: { flexion: c.thigh, abduction: c.apart, rotation: c.turn }, shin: { flexion: knee }, foot: { dorsiflexion: c.foot }, toes: { extension: -4 } };
    b.shift.set(0, 0, 0); b.rest(part.all, Y, F, 0.0075); b.shift.z -= b.hips().z;
  };
  const pole = V(-1, 0.25, 0).normalize();
  let hold, knee = 108;
  const SPAN = armSpan(fig, 4);
  {
    body(UP, knee); b.setArms({ flexion: -50, abduction: 12, elbow: 8, supination: -80 });
    const put = () => {
      const K = b.joint('shin_r'), d = b.joint('foot_r').sub(K), long = d.length(), front = K.clone().sub(b.joint('thigh_r'));
      d.normalize(); front.addScaledVector(d, -front.dot(d)).normalize();
      const out = d.clone().cross(front).normalize(); if (out.x > 0) out.negate();
      const n = out.clone().multiplyScalar(Math.cos(rad(8))).addScaledVector(front, Math.sin(rad(8))), point = front.clone().addScaledVector(d, -Math.tan(rad(20))); point.addScaledVector(n, -point.dot(n)).normalize(); // пальцы чуть наискось к колену: так запястье прямое и вверху, и внизу
      return { c: K.clone().addScaledVector(d, long * 0.83).addScaledVector(front, -0.012).addScaledVector(n, 0.036), n, point, pole };
    };
    // сначала — где кисть по отношению к голени, потом сгиб колена, при котором рука до неё достаёт почти прямая
    const wristAt = (h) => h.c.clone().addScaledVector(h.point, -0.07).addScaledVector(h.n, 0.012);
    knee = root((k) => { body(UP, k); return (b.joint('upper_arm_r').distanceTo(wristAt(put())) - SPAN) * 100; }, 108, 110, 1e-4);
    body(UP, knee);
    const h = put(), on = onSkin(h);
    let best = null;
    for (const twist of [90, 50, 10, -30]) { // несколько начал: подбор не должен перевернуть ладонь наружу
      b.aimAt('r', wristAt(h), pole, twist);
      let e; for (let i = 0; i < 3; i++) e = b.reach('r', on(1), { lim: { hand: [-60, 70] } }).error;
      if (!best || e < best.e) best = { e, twist, arm: b.arm.r };
    }
    b.arm.r = best.arm;
    const r = clasp(b, skinOf(b, b.patch('лук нога', LEG)), on(0.5));
    log(`лук: колено ${knee.toFixed(0)}°, плечо ${spot3(b.joint('upper_arm_r'))}, голеностоп ${spot3(b.joint('foot_r'))}; ладонь на голени, мм: ${say(r)} | ${b.text()}`);
    { const e = b.hand('r'), f = b.joint('middle_02_r').sub(e.wrist).normalize(), v = (x) => x.toArray().map((k) => k.toFixed(2)).join(' '); log(`   начало ${best.twist}°, ошибка ${best.e.toFixed(1)}; пальцы ${v(f)} (надо ${v(h.point)}), ладонь ${v(e.palm)} (надо ${v(h.n.clone().negate())}), от большого пальца к мизинцу ${v(e.dir)}, запястье ${spot3(e.wrist)}, середина ладони ${spot3(PALM.clone().applyMatrix4(e.m))} (надо ${spot3(h.c)})`); }
    const w = b.world(), m = w[b.id('hand_r')], p = V(0, 0, 0), q = new THREE.Quaternion(); m.decompose(p, q, V(0, 0, 0));
    hold = keep(b, 'shin_r', { p, q }, w);
    b.fingers.l = b.fingers.r;
  }
  const far = armSpan(fig, 5); // руки почти прямые, как тетива
  const pose = (u, k = 0) => {
    const c = between(LOW, UP, u);
    c.spine = swell(c.spine, -k);
    for (let lap = 0; lap < 2; lap++) { // лопатка идёт за рукой, поэтому дважды; сгиб колена — делением пополам: у подбора есть второе, лишнее решение с пяткой у ягодицы
      let lo = 70, hi = 140;
      if (lap) { const { p, q } = hold(); armTo(b, 'r', { p, q, pole }); }
      for (let i = 0; i < 24; i++) { knee = (lo + hi) / 2; body(c, knee); if (b.joint('upper_arm_r').distanceTo(hold().p) > far) lo = knee; else hi = knee; }
    }
    let r;
    const { p, q } = hold();
    r = armTo(b, 'r', { p, q, pole });
    b.mirror('r', ['arm', 'leg']);
    return r;
  };
  for (const u of [1, 0.75, 0.5, 0.25, 0]) { const r = pose(u), w = b.world(); log(`u ${u}: колено ${knee.toFixed(0)}° ${spot3(b.joint('shin_r', w))}, голеностоп ${spot3(b.joint('foot_r', w))}, плечи ${spot3(b.joint('upper_arm_r', w))}, над ковриком, мм: ${['chest', 'thigh', 'knee'].map((k) => `${k} ${(b.gap(part[k], Y, F, w) * 1000).toFixed(0)}`).join(', ')}, не достаёт ${r.miss.toFixed(2)}, локоть ${r.bend.toFixed(0)}°, предплечье ${r.supination.toFixed(0)}°, запястье ${wristOf(b, 'r').map((v) => v.toFixed(0)).join('/')}°`); }
  return cycle(b, log, { rhythm: tempo(HOLD), pose: (u, t) => { pose(u, breath(t)); }, levels: { lower_back: 1, gluteal: 0.6, hamstring: 0.4, quadriceps: 0.45, back_deltoids: 0.3 }, gear: () => [{ kind: 'mat', ...MAT, z: -0.02 }] });
}

/** Верблюд: бёдра отвесны, пальцы ног подвёрнуты, грудь раскрыта вверх, ладони лежат на пятках; выход — вверх, руки опускаются вдоль тела. */
export function camel(fig, log) {
  const b = new Body(fig), HALF = 0.1, K = V(-HALF, F + 0.0425, 0), LIFT = 78, toe = tiptoe(fig, { x: HALF, z: -0.45, floor: F, yaw: 0 });
  { const a = toe.on(LIFT).p; toe.ball.z += -Math.sqrt(SHIN ** 2 - (a.y - K.y) ** 2) - a.z; }
  const ankle = toe.on(LIFT), kneePart = b.patch('верблюд колено', /^(shin|thigh)(_ease\d)?_r$/, (p, n) => n[2] > 0 && p[1] < 0.47 && p[1] > 0.3);
  const UP = { pitch: -14, spine: [-13, -14, -14, -12, -9], neck: [2, 3, 4], lean: 5, protraction: -22, elevation: -8 }, LOW = { pitch: 1, spine: [0, 0, 0, 0, 0], neck: [0, 0, 0], lean: 0, protraction: 0, elevation: 0 };
  const loose = openHand(fig, LOOSE);
  const body = (c) => {
    shape(b, c); b.pitch = c.pitch;
    const a = rad(c.lean), dx = HALF - 0.0869, l = Math.sqrt(THIGH ** 2 - dx * dx), hip = V(0, K.y + l * Math.cos(a), K.z + l * Math.sin(a));
    b.hipsAt(hip);
    b.legTo('r', { ...ankle, pole: K.clone().sub(b.joint('thigh_r')) });
    b.mirror('r', ['leg']);
  };
  body(LOW); K.y -= b.gap(kneePart, Y, F) + 0.004; body(LOW);
  // верх пятки
  let top = V(0, -1, 0);
  { const P = b.surface(b.patch('верблюд пятка', /^foot_r/, (p) => p[2] < 0.13)); for (let i = 0; i < P.length; i += 3) if (P[i + 1] > top.y) top = V(P[i], P[i + 1], P[i + 2]); }
  const H = openHand(fig, { spread: 0 }), pole = V(-0.75, 0, -0.65).normalize(), n = V(-0.12, 1, -0.45).normalize(), point = V(-0.05, -0.5, -1); point.addScaledVector(n, -point.dot(n)).normalize();
  const c = top.clone().add(V(-0.004, 0.008, -0.012)), spot = { c, n, point, pole }, wrist = c.clone().addScaledVector(point, -0.07).addScaledVector(n, 0.02);
  log(`верблюд: верх пятки ${spot3(top)}, запястье ${spot3(wrist)}, таз ${spot3(b.hips())}`);
  // наклон таза и прогиб — такие, чтобы почти прямые руки достали до пяток
  let bend = 1;
  const SP = UP.spine, tune = (k) => { UP.spine = SP.map((v) => v * k); body(UP); return (b.joint('upper_arm_r').distanceTo(wrist) - armSpan(fig, 5)) * 100; };
  bend = root(tune, 1, 1.03, 1e-4); tune(bend);
  b.setArms({ flexion: -20, abduction: 10, elbow: 8, supination: -20 });
  b.aimAt('r', wrist, pole, 80);
  const on = onSkin(spot), lim = { hand: [-90, 60], deviation: [-25, 30], elbow: [-4, 60] };
  for (let i = 0; i < 3; i++) b.reach('r', on(1), { lim, wrist: -60, stiff: 0.4 });
  const r = clasp(b, skinOf(b, b.patch('верблюд нога', LEG)), on(0.5), { lim });
  const w = b.world(), p1 = V(0, 0, 0), q1 = new THREE.Quaternion(); w[b.id('hand_r')].decompose(p1, q1, V(0, 0, 0));
  const held = even(b.fingers.r, 0.7), off1 = p1.clone().sub(b.joint('upper_arm_r', w));
  log(`прогиб x${bend.toFixed(2)}: ${UP.spine.map((v) => v.toFixed(0)).join(' ')}, плечи ${spot3(b.joint('upper_arm_r', w))}; ладонь на пятке, мм: ${say(r)} | ${b.text()}`);
  // внизу руки свободно висят вдоль тела, ладони к бёдрам; между крайними позами запястье и предплечье поворачиваются ровно, сами по себе
  const WRIST = ['supination', 'hand', 'deviation'], pick = () => WRIST.map((k) => b.arm.r[k]), end1 = pick(), q0 = H.turn(V(-1, 0.12, 0), V(0, -1, 0.12)), off0 = V(-0.055, -Math.sqrt(armSpan(fig, 12) ** 2 - 0.055 ** 2 - 0.02 ** 2), 0.02);
  let end0;
  { const was = structuredClone({ ...b.arm.r, quat: null }), quat = b.arm.r.quat.clone(); body(LOW); b.setArms({ flexion: 2, abduction: 8, elbow: 10, supination: -60 }); const p = b.joint('upper_arm_r').add(off0); b.reach('r', (x) => [at(x.wrist, p), facing(x.m, q0, 12), elbowTo(x, pole, 50)], { lim }); end0 = pick(); b.arm.r = { ...was, quat }; }
  log(`предплечье и запястье: у пяток ${end1.map((v) => v.toFixed(0)).join('/')}, внизу ${end0.map((v) => v.toFixed(0)).join('/')}`);
  const pose = (u, k = 0, iters) => {
    const c = between(LOW, UP, u);
    c.spine = swell(c.spine, -k);
    body(c);
    const S = b.joint('upper_arm_r'), e = Math.sin(Math.PI * u), o = off0.clone().lerp(off1, u), l = lerp(off0.length(), off1.length(), u);
    o.x -= 0.06 * e; o.setLength(l);
    const p = u === 1 ? p1.clone() : S.add(o), want = end0.map((v, i) => lerp(v, end1[i], u));
    b.fingers.r = b.fingers.l = mixFingers(loose.fingers, held, u ** 4);
    const r = b.reach('r', (x) => [at(x.wrist, p), elbowTo(x, pole, 50), u === 1 ? facing(x.m, q1, 12) : WRIST.map((n, i) => (x.a[n] - want[i]) * 1.5)], { iters, stiff: 0, lim });
    r.tilt = u === 1 ? b.plant('r', q1) : 0; r.miss = b.joint('hand_r').distanceTo(p) * 1000;
    b.mirror('r', ['arm']);
    return r;
  };
  for (const u of [1, 0.8, 0.6, 0.4, 0.2, 0]) { const r = pose(u), w = b.world(), g = nearest(b, b.patch('верблюд кисть', HANDS), skinOf(b, b.patch('верблюд тело', /^((thigh|shin|foot|toes)(_ease\d)?_r|pelvis|spine_0\d)$/), w), w); log(`u ${u}: плечи ${spot3(b.joint('upper_arm_r', w))}, кисть ${spot3(b.joint('hand_r', w))}, до тела ${(g.gap * 1000).toFixed(0)} мм (${spot3(g.where)}), не достаёт ${r.miss.toFixed(2)}, довёрнута ${r.tilt.toFixed(0)}°, ${b.text()}`); touches(b, log, '   '); }
  return cycle(b, log, { rhythm: tempo([{ id: 'hold', dur: 3 }, { id: 'down', dur: 2.2 }, { id: 'touch', dur: 0.5 }, { id: 'up', dur: 2.2 }]), pose: (u, t) => { pose(u, breath(t), 30); }, levels: { lower_back: 1, gluteal: 0.5, quadriceps: 0.6, chest: 0.4, abs: 0.35 }, gear: () => [{ kind: 'mat', ...MAT, length: 1.2, z: round(-0.2) }] });
}
export { THREE, Z, cm };
