// Позы стоя, в которых стороны работают по-разному: пальма, низкий выпад, воин III, боковой угол и полумесяц с опорой ладонью на блок.
import { tempo } from './kit.mjs';
import { Body, cm } from './body.mjs';
import { cycle } from './cycle.mjs';
import { dress } from './hands.mjs';
import { armTo, wristOf } from './flow-limbs.mjs';
import { shinDown, kneel, THIGH } from './yoga-floor.mjs';
import { MAT, SIDES, V, X, Y, Z, arc, armSpan, armState, between, chest, flip, flipQ, footTurn, holding, inLine, leaving, legSpan, lerp, longHand, openHand, part, planted, rad, stance, yogaMat } from './asana-pose.mjs';

const F = MAT.thick, say = (v) => v.toArray().map(cm).join(' '), mm = (v) => (v * 1000).toFixed(1);
/** Передняя поверхность одного бедра: по отдельным мышцам, иначе загорается и связка другой ноги. */
const thigh = (s, k) => Object.fromEntries(['rectus_femoris', 'vastus_lateralis', 'vastus_medialis', 'vastus_intermedius'].map((m) => [`${m}@${s}`, k]));

/**
 * Прямые руки поднимаются вместе с грудью: f — угол от опущенной руки, ° (180 — вверх). way — через стороны или вперёд; wide — насколько руки разведены.
 * Ладони внизу смотрят на бёдра, наверху — друг на друга.
 */
function raise(b, f, { way = 'front', wide = 0.03, bend = 5, straight = 1 } = {}) {
  const C = chest(b), c = Math.cos(rad(f)), k = Math.sin(rad(f));
  for (const s of SIDES) {
    const x = s === 'r' ? -1 : 1;
    inLine(b, s, C.dir(way === 'side' ? V(x * (k + wide), -c, 0.05 * k) : V(x * wide, -c, k)), C.dir(V(0, k, c)), { bend, straight });
  }
}
/** Где голеностоп у стопы, которая так стоит: считается один раз, с низко опущенным тазом — тогда нога наверняка достаёт. */
function ankle(b, s, place) {
  if (!place.ankle) { const was = b.shift.clone(); b.hipsAt(V(s === 'r' ? -place.x : place.x, 0.5, place.z)); b.step(s, place); place.ankle = b.joint('foot_' + s); b.shift.copy(was); }
  return place.ankle;
}
/** Поставить таз так, чтобы центр тяжести был в x, z (null — не важно), а нога s стояла на стопе place при таком сгибе колена. */
function balance(b, s, place, knee, { x = null, z = null }, more = () => {}, times = 6) {
  const long = legSpan(b, knee, s), a = ankle(b, s, place);
  let leg;
  for (let i = 0; i < times; i++) {
    leg = b.step(s, place); more();
    const c = b.com();
    if (x !== null) b.shift.x += x - c.x;
    if (z !== null) b.shift.z += z - c.z;
    const h = b.joint('thigh_' + s);
    b.shift.y += a.y + Math.sqrt(Math.max(0.3, long * long - (h.x - a.x) ** 2 - (h.z - a.z) ** 2)) - h.y;
  }
  leg = b.step(s, place); more();
  return leg;
}

// Из стойки прямые руки через стороны поднимаются вверх
export const palm = (fig, log) => {
  const b = new Body(fig), rhythm = tempo(holding({ out: 2.2, back: 2.2 })), state = leaving(rhythm), feet = { x: 0.075, z: 0, y: F, yaw: 3 };
  dress(b, longHand);
  const pose = (t) => {
    const { out, breath } = state(t), k = part(out, 0, 1);
    b.pitch = 0;
    b.spine = { flexion: [-1, -1, -1.5, -2, -2].map((v, i) => lerp(v, i > 1 ? -0.7 : 0, k) - (i > 1 ? 0.35 * breath : 0)) };
    b.neck = { flexion: lerp(-1, 0, k) };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(0, -3, k), elevation: lerp(4, -3, k) + 0.8 * breath });
    const leg = balance(b, 'r', feet, 3, { z: b.arch(feet) }, () => { b.step('l', feet); raise(b, lerp(177, 5, k), { way: 'side', wide: lerp(0.01, 0.08, k), bend: lerp(4, 9, k) }); });
    return { leg };
  };
  b.hipsAt(V(0, 0.87, 0.03));
  const res = cycle(b, log, { rhythm, pose: (_, t) => { pose(t); return {}; }, levels: { deltoid_lateral: 1, deltoid_anterior: 0.8, trapezius: 0.5, abs: 0.4, latissimus_dorsi: 0.3 }, gear: () => [yogaMat(0.05)] });
  for (const t of [0, 5.3]) { const { leg } = pose(t); log(`${t}: колено ${leg.knee.toFixed(0)}°, центр тяжести ${say(b.com())}, над ${cm(b.arch(feet))}, кисть ${say(b.hand('r').wrist)}`); }
  return res;
};

<<<<<<< HEAD
// Правое колено на коврике, таз опущен вперёд и вниз, руки вверх. Выход — таз над коленом, руки вниз; колено и стопы стоят на месте
export const lowLunge = (fig, log) => {
  const b = new Body(fig), rhythm = tempo(holding({ out: 2.6, back: 2.6 })), state = leaving(rhythm), back = shinDown(fig, { x: 0.09, z: -0.3 }), front = { x: 0.1, z: 0.31, y: F, yaw: 3 };
=======
// Живот к бёдрам, голова свободно висит, ладони на полу у стоп. Выход — подъём в стойку, руки свободно висят и приходят к бёдрам
export const forwardBend = (fig, log) => {
  const b = new Body(fig), H = openHand(fig, { spread: 0 }, log), rhythm = tempo(holding({ out: 2.7, back: 2.7 })), state = leaving(rhythm), feet = { x: 0.085, z: 0, y: F, yaw: 4 };
  const on = { p: V(-0.2, F + H.lift, 0.12), q: H.turn(Y, V(-0.07, 0, 1)), pole: V(-0.75, 0, -0.65) }, mix = (a, c, k) => a.map((v, i) => lerp(v, c[i], k));
  let rest, legs, r;
  const pose = (t) => {
    const { out, breath } = state(t), k = part(out, 0, 1), arm = part(out, 0.02, 1);
    b.pitch = lerp(110, 0, k);
    b.spine = { flexion: mix([11, 12, 12, 10, 8], [0, 0, -0.5, -1, -1], k).map((v, i) => v - (i > 2 ? 0.4 * breath : 0)) };
    b.neck = { flexion: mix([4, 3, 3], [0, 0, 0], part(out, 0.1, 1)) }; // голова поднимается последней
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(4, -3, k), elevation: lerp(0, -3, k) });
    const leg = balance(b, 'r', feet, lerp(11, 3, k), { z: b.arch(feet) + lerp(0.03, 0, k) }, () => { b.step('l', feet); }, 10);
    if (k > 0) { dress(b, longHand); raise(b, 4, { wide: 0.11, bend: 9 }); const to = armState(b, 'r'); between(b, 'r', rest, to, arm); b.arm.r.fixed = rest.fixed.clone().slerp(to.fixed, part(out, 0.12, 0.62)); } else { dress(b, H); r = armTo(b, 'r', on); }
    b.mirror('r', ['arm']); b.fingers.l = b.fingers.r;
    legs = leg;
  };
  b.pitch = 110; b.hipsAt(V(0, 0.88, -0.08));
  for (let i = 0; i < 4; i++) pose(0);
  rest = armState(b, 'r');
  log(`локоть ${r.bend.toFixed(0)}°, предплечье ${r.supination.toFixed(0)}°, запястье ${wristOf(b, 'r').map((v) => v.toFixed(0)).join(' ')}°, не достаёт ${r.miss.toFixed(1)} мм`);
  const res = cycle(b, log, { rhythm, pose: (_, t) => { pose(t); return {}; }, levels: { hamstring: 1, lower_back: 0.6, calves: 0.5, gluteal: 0.4 }, gear: () => [yogaMat(0.1)] });
  for (const t of [0, 3.3, 3.5, 3.7, 3.9, 4.2, 4.8, 5.8]) { pose(t); log(`${t}: колено ${legs.knee.toFixed(0)}°, таз ${say(b.hips())}, центр тяжести ${say(b.com())} над ${cm(b.arch(feet))}, кисть ${say(b.hand('r').wrist)}, низ кисти над ковриком ${mm(b.gap(b.patch('кисть', /^(hand|index|middle|ring|little|thumb)\w*_r$/), Y, F))} мм`); }
  return res;
};

// Правое колено на коврике, таз опущен вперёд и вниз, руки вверх. Выход — таз над коленом, руки вниз; колено и стопы стоят на месте
export const lowLunge = (fig, log) => {
  const b = new Body(fig), rhythm = tempo(holding({ out: 2.6, back: 2.6 })), state = leaving(rhythm), back = shinDown(fig, { x: 0.09, z: -0.3, knee: 0.0455 }), front = { x: 0.1, z: 0.31, y: F, yaw: 3 };
>>>>>>> worktree-agent-a7ce5bcf267f519bd
  dress(b, longHand);
  const pose = (t) => {
    const { out, breath } = state(t), k = part(out, 0, 1), a = rad(lerp(29, 0, k));
    b.pitch = lerp(4, 2, k); b.pelvis = { flexion: lerp(-5, 0, k) };
    b.spine = { flexion: [-3, -4, -4.5, -4.5, -4].map((v, i) => lerp(v, -0.5, k) - (i > 1 ? 0.35 * breath : 0)) };
    b.neck = { flexion: lerp(-2, 0, k) };
    b.shift.add(back.K.clone().add(V(0.003, THIGH * Math.cos(a), THIGH * Math.sin(a))).sub(b.joint('thigh_r')));
    const r = kneel(b, 'r', back), l = b.step('l', front);
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(0, -2, k), elevation: lerp(4, -3, k) + 0.8 * breath });
    raise(b, lerp(174, 4, part(out, 0, 0.97)), { wide: lerp(0.03, 0.14, k), bend: lerp(5, 11, k) });
    return { r, l };
  };
  const res = cycle(b, log, { rhythm, pose: (_, t) => { pose(t); return {}; }, levels: { ...thigh('r', 0.8), 'iliacus@r': 1, 'psoas_major@r': 1, 'tensor_fasciae_latae@r': 0.5, ...thigh('l', 0.6), 'gluteus_maximus@l': 0.5, front_deltoids: 0.4 }, gear: () => [yogaMat(-0.12)] });
  for (const t of [0, 5.3]) { const { r, l } = pose(t); log(`${t}: колени ${r.knee.toFixed(0)} и ${l.knee.toFixed(0)}°, не достаёт ${r.miss.toFixed(1)} и ${l.miss.toFixed(1)} мм, заднее колено мимо ${r.off.toFixed(1)} мм, таз ${say(b.hips())}, переднее колено над голеностопом ${cm(b.joint('shin_l').z - b.joint('foot_l').z)} см, центр тяжести ${say(b.com())}`); }
  return res;
};

// Стоит на правой ноге; корпус, руки и левая нога — одна линия, параллельная полу. Выход — всё вместе поворачивается, как качели, пока левый носок не встанет на пол позади
export const warriorThree = (fig, log) => {
  const b = new Body(fig), rhythm = tempo(holding({ out: 2.3, rest: 0.4, back: 2.3 })), state = leaving(rhythm), foot = { x: 0.03, z: 0, y: F, yaw: 3 }, over = V(-foot.x - 0.004, 0, b.arch(foot));
  dress(b, longHand);
<<<<<<< HEAD
  const T = { pitch: [89, 8], thigh: [-5, -14], shin: [3, 8], ankle: [4, 0], knee: [6, 5] };
=======
  const T = { pitch: [89, 8], thigh: [-5, -14], shin: [3, 8], ankle: [4, 0], knee: [6, 15] };
>>>>>>> worktree-agent-a7ce5bcf267f519bd
  const free = b.patch('носок', /^(foot|toes)_l/);
  let leg;
  const lay = (k, breath) => {
    const m = Object.fromEntries(Object.entries(T).map(([n, [a, z]]) => [n, lerp(a, z, k)]));
    b.pitch = m.pitch;
    b.spine = { flexion: [-1.5, -2, -2, -2, -2].map((v, i) => lerp(v, -1, k) - (i > 1 ? 0.35 * breath : 0)) };
    b.neck = { flexion: lerp(-4, -1, k) };
<<<<<<< HEAD
    b.leg.l = { thigh: { flexion: m.thigh, abduction: -1, rotation: -2 }, shin: { flexion: m.shin }, foot: { dorsiflexion: m.ankle }, toes: { extension: lerp(4, 24, k) } };
=======
    b.leg.l = { thigh: { flexion: m.thigh, abduction: lerp(-1, 4, k), rotation: -2 }, shin: { flexion: m.shin + 32 * k * (1 - k) }, foot: { dorsiflexion: m.ankle }, toes: { extension: lerp(4, 24, k) } };
>>>>>>> worktree-agent-a7ce5bcf267f519bd
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 0, elevation: 4 + 0.8 * breath });
    leg = balance(b, 'r', foot, m.knee, over, () => raise(b, 175, { wide: 0.03, bend: 5 }), 8);
  };
  b.hipsAt(V(-foot.x, 0.87, 0)); lay(0, 0); lay(0.5, 0);
  // у вставшего на носок бедро отведено назад ровно настолько, чтобы носок касался коврика
<<<<<<< HEAD
  for (let i = 0, lo = -32, hi = -6; i < 14; i++) { T.thigh[1] = (lo + hi) / 2; lay(1, 0); if (b.gap(free, Y, F) > -0.0015) lo = T.thigh[1]; else hi = T.thigh[1]; }
=======
  for (let i = 0, lo = -32, hi = 2; i < 14; i++) { T.thigh[1] = (lo + hi) / 2; lay(1, 0); if (b.gap(free, Y, F) > -0.0015) lo = T.thigh[1]; else hi = T.thigh[1]; }
>>>>>>> worktree-agent-a7ce5bcf267f519bd
  const pose = (t) => { const { out, breath } = state(t); lay(part(out, 0, 1), breath); };
  const res = cycle(b, log, { rhythm, pose: (_, t) => { pose(t); return {}; }, levels: { 'hamstring@r': 1, 'gluteal@r': 1, 'gluteus_maximus@l': 0.7, lower_back: 0.7, abs: 0.3, back_deltoids: 0.3, 'calves@r': 0.5, 'soleus@r': 0.5 }, gear: () => [yogaMat(0.02)] });
  for (const t of [0, 1.5, 4, 5.5]) { pose(t); const c = b.com(); log(`${t}: колено ${leg.knee.toFixed(0)}°, не достаёт ${leg.miss.toFixed(1)} мм, бедро ${T.thigh[1].toFixed(1)}, таз ${say(b.hips())}, плечи ${say(b.joint('upper_arm_r'))}, пятка ${say(b.joint('foot_l'))}, кисть ${say(b.hand('r').wrist)}, стопа над ковриком ${mm(b.gap(free, Y, F))} мм, равновесие ${mm(c.x - over.x)} и ${mm(c.z - over.z)} мм`); }
  return res;
};

/** Левая ладонь лежит на блоке: x, z — запястье, top — верх блока, пальцы вперёд. */
const onBlock = (H, { x, z, top }, dir = Z) => ({ p: V(x, top + H.lift - 0.001, z), q: flipQ(H.turn(Y, flip(dir))) });
const hold = (b, on, pole = V(0.45, 0, -0.9)) => armTo(b, 'l', { ...on, pole });

// Ноги как в воине II: левая впереди согнута, правая прямая. Корпус вытянут вбок над бедром, левая ладонь на блоке у стопы, правая рука над ухом продолжает линию ноги
export const sideAngle = (fig, log) => {
<<<<<<< HEAD
  const b = new Body(fig), H = openHand(fig, { spread: 1, curl: [4, 6, 6] }, log), rhythm = tempo(holding({ out: 2.2, back: 2.2 })), state = leaving(rhythm), bend = 84, SIZE = [0.1, 0.15, 0.23], top = F + SIZE[1];
  dress(b, longHand);
  let tilt = 48, long = 1.28, feet, stand, legs;
  const trunk = (k, breath) => {
    b.yaw = 0; b.roll = lerp(tilt, 0, k); b.pitch = lerp(13, 5, k); b.pelvis = { rotation: lerp(13, 10, k) };
=======
  const b = new Body(fig), H = openHand(fig, { spread: 1 }, log), rhythm = tempo(holding({ out: 2.2, back: 2.2 })), state = leaving(rhythm), bend = 84, SIZE = [0.1, 0.15, 0.23], top = F + SIZE[1];
  dress(b, longHand);
  let tilt = 48, long = 1.28, feet, stand, legs;
  const trunk = (k, breath) => {
    b.yaw = 0; b.roll = lerp(tilt, 0, k); b.pitch = lerp(17, 5, k); b.pelvis = { rotation: lerp(13, 10, k) };
>>>>>>> worktree-agent-a7ce5bcf267f519bd
    b.spine = { side_bend: lerp(3, 0, k), rotation: [-2.5, -3.5, -4.5, -5, -5].map((v) => lerp(v, -2, k)), flexion: [0, 0, 1, 1, 1].map((v) => lerp(0, -0.8, k) - v * 0.35 * breath) };
    b.neck = { rotation: lerp(-8, 0, part(k, 0, 0.9)), side_bend: lerp(-2, 0, k) };
  };
  const place = (knee) => { let z = b.hips().z; for (let i = 0; i < 5; i++) { legs = stand({ r: legSpan(b, 4), l: legSpan(b, knee) }, z); z += 0.03 - b.com().z; } };
  const scapulas = (k, breath) => { Object.assign(b.arm.r, { protraction: lerp(0, -2, k), elevation: lerp(5, -4, k) + 0.6 * breath }); Object.assign(b.arm.l, { protraction: lerp(2, -2, k), elevation: lerp(0, -4, k) }); };
  const reach = () => b.joint('shin_l').x - b.joint('foot_l').x;
  const setup = () => {
    feet = { l: { x: long / 2 - 0.04, z: 0.03, y: F, yaw: 90 }, r: { x: long / 2 + 0.04, z: -0.03, y: F, yaw: -8 } };
    trunk(0, 0); stand = stance(b, feet, X); place(bend); scapulas(0, 0);
  };
<<<<<<< HEAD
  const high = (k) => { const C = chest(b); inLine(b, 'r', C.dir(arc(V(0.06, 1, 0.02), V(-1, 0, 0), k)), C.dir(arc(V(0, 0, 1), Z, k)), { bend: 5, twist: lerp(-35, 0, k) }); b.arm.r.deviation = lerp(20, 4, k); };
=======
  const high = (k) => { const C = chest(b); inLine(b, 'r', C.dir(arc(V(-0.2, 1, 0.06), V(-1, 0, 0), k)), C.dir(arc(V(0, 0, 1), Z, k)), { bend: 5, twist: lerp(-35, 0, k) }); b.arm.r.deviation = lerp(20, 4, k); };
>>>>>>> worktree-agent-a7ce5bcf267f519bd
  // ширина стойки — колено над голеностопом; наклон корпуса — такой, чтобы почти прямая рука доставала до блока под плечом
  let on;
  for (let i = 0; i < 14; i++) {
    setup(); high(0);
    long += reach();
    if (on) inLine(b, 'l', on.p.clone().sub(b.joint('upper_arm_l')), Z, { bend: 9, straight: 0 });
    const S = b.joint('upper_arm_l');
<<<<<<< HEAD
    on = onBlock(H, { x: S.x - 0.03, z: Math.max(S.z, 0.145), top });
=======
    on = onBlock(H, { x: S.x - 0.03, z: Math.max(S.z, 0.18), top });
>>>>>>> worktree-agent-a7ce5bcf267f519bd
    const L = armSpan(b, 9), d = on.p.distanceTo(S);
    tilt += (d - L) * 70;
  }
  b.fingers.l = H.fingers;
  const r = hold(b, on);
  log(`стойка ${cm(long)} см, наклон корпуса ${tilt.toFixed(1)}°, плечо ${say(b.joint('upper_arm_l'))}, запястье ${say(on.p)}, локоть ${r.bend.toFixed(0)}°, предплечье ${r.supination.toFixed(0)}°, запястье ${wristOf(b, 'l').map((v) => v.toFixed(0)).join(' ')}°, колено ${say(b.joint('shin_l'))}`);
  let rest;
  const pose = (t) => {
    const { out, breath } = state(t), k = part(out, 0, 1);
    trunk(k, breath); place(lerp(bend, 30, k)); scapulas(k, breath); high(k);
    if (k > 0) { const C = chest(b); b.fingers.l = longHand.fingers; inLine(b, 'l', C.dir(X), C.dir(Z)); between(b, 'l', rest, armState(b, 'l'), part(k, 0, 0.85)); } else { b.fingers.l = H.fingers; hold(b, on); }
  };
  for (let i = 0; i < 4; i++) pose(0);
  rest = armState(b, 'l');
  const block = { kind: 'yogablock', at: [on.p.x, F, on.p.z + 0.07], size: SIZE };
<<<<<<< HEAD
  const res = cycle(b, log, { rhythm, pose: (_, t) => { pose(t); return { at: {} }; }, levels: { ...thigh('l', 1), 'gluteus_maximus@l': 0.6, obliques: 0.8, abductors: 0.5, front_deltoids: 0.3 }, gear: () => [yogaMat(0.05, 'x'), block] });
=======
  const res = cycle(b, log, { rhythm, pose: (_, t) => { pose(t); return { at: {} }; }, levels: { ...thigh('l', 1), 'gluteus_maximus@l': 0.6, obliques: 0.8, abductors: 0.5, front_deltoids: 0.3 }, gear: () => [yogaMat(0.09, 'x'), block] });
>>>>>>> worktree-agent-a7ce5bcf267f519bd
  for (const t of [0, 4, 5.3]) { pose(t); const C = chest(b); log(`${t}: колени ${legs[1].knee.toFixed(0)} и ${legs[0].knee.toFixed(0)}°, не достаёт ${legs[1].miss.toFixed(1)} и ${legs[0].miss.toFixed(1)} мм, таз ${say(b.hips())}, колено над голеностопом ${cm(reach())} см, центр тяжести ${say(b.com())}, грудь вдоль ${say(C.dir(Y))}, смотрит ${say(C.dir(Z))}, запястье мимо ${mm(b.hand('l').wrist.distanceTo(on.p))} мм`); }
  return res;
};

// Стоит на левой ноге, ладонь на блоке впереди стопы, корпус и правая нога параллельны полу, грудь и таз раскрыты, правая рука вверх.
// Выход — корпус поднимается, правая стопа уходит назад на пол, руки остаются в одну линию; в конце — широкая стойка, как перед входом
export const halfMoon = (fig, log) => {
  const b = new Body(fig), H = openHand(fig, { spread: 1, curl: [5, 16, 18] }, log), rhythm = tempo(holding({ out: 2.7, rest: 0.4, back: 2.7 })), state = leaving(rhythm), SIZE = [0.1, 0.23, 0.15], top = F + SIZE[1];
  dress(b, longHand);
  const foot = { x: 0, z: 0, y: F, yaw: 90 }, mid = b.arch({ z: 0, yaw: 0 }), long = legSpan(b, 4), WIDE = 0.66;
  const end = V(-WIDE, ankle(b, 'l', foot).y, -0.03);
  let roll = 92, on, leg, off, rest;
  const trunk = (k, breath) => {
    b.yaw = 0; b.roll = lerp(roll, 0, k); b.pitch = lerp(4, 4, k); b.pelvis = { rotation: lerp(12, 8, k) };
    b.spine = { side_bend: 0, rotation: [-1.5, -2.5, -3, -3, -3].map((v) => lerp(v, -1.6, k)), flexion: [0, 0, 1, 1, 1].map((v) => lerp(0, -0.8, k) - v * 0.35 * breath) };
    b.neck = { rotation: lerp(-5, 0, k), side_bend: lerp(-2, 0, k) };
    Object.assign(b.arm.r, { protraction: -2, elevation: lerp(0, -3, k) + 0.6 * breath }); Object.assign(b.arm.l, { protraction: lerp(2, -2, k), elevation: lerp(-2, -3, k) });
  };
  // прямая правая нога опускается по дуге на своё место на полу и дальше стоит
  const other = (x) => {
    const k = part(x, 0, 0.86), h = b.joint('thigh_r'), low = end.clone().sub(h), d = arc(V(-1, 0.02, 0), low, k);
    off = b.legTo('r', { p: h.clone().addScaledVector(d, lerp(long, Math.min(legSpan(b, 0.5), low.length()), k)), q: footTurn(b, 'r', arc(d.clone().negate(), Y, k), V(-0.12 * k, 0, 1)), pole: V(0, 0, 1) });
  };
  const arms = (k) => { const C = chest(b); inLine(b, 'r', C.dir(arc(V(0, 1, 0).applyQuaternion(b.up), V(-1, 0, 0), k)), C.dir(Z), { bend: 5 }); };
  const lay = (x, breath = 0) => {
    const k = part(x, 0, 1);
    trunk(k, breath);
    if (!b.up || x === 0) b.up = chest(b).q.clone().invert();
    const bump = Math.sin(Math.PI * Math.min(1, x / 1)) ** 2;
    leg = balance(b, 'l', foot, lerp(4, 6, k) + 30 * bump, { x: lerp(mid + 0.03, -WIDE / 2, part(x, 0.12, 1)), z: lerp(0.012, 0.02, k) }, () => { other(x); arms(k); }, 10);
  };
  b.hipsAt(V(-0.02, 0.88, 0));
  for (let i = 0; i < 12; i++) {
    lay(0);
    if (on) inLine(b, 'l', on.p.clone().sub(b.joint('upper_arm_l')), Z, { bend: 7, straight: 0 });
    const S = b.joint('upper_arm_l');
    on = onBlock(H, { x: S.x + 0.01, z: S.z + 0.02, top });
    roll += (on.p.distanceTo(S) - armSpan(b, 7)) * 60;
  }
  const r = hold(b, on);
  log(`крен таза ${roll.toFixed(1)}°, плечо ${say(b.joint('upper_arm_l'))}, запястье ${say(on.p)}, локоть ${r.bend.toFixed(0)}°, предплечье ${r.supination.toFixed(0)}°, запястье ${wristOf(b, 'l').map((v) => v.toFixed(0)).join(' ')}°`);
  const pose = (t) => {
    const { out, breath } = state(t);
    lay(out, breath);
    if (out > 0) { const C = chest(b); b.fingers.l = longHand.fingers; inLine(b, 'l', C.dir(X), C.dir(Z)); between(b, 'l', rest, armState(b, 'l'), part(out, 0, 0.85)); } else { b.fingers.l = H.fingers; hold(b, on); }
  };
  for (let i = 0; i < 4; i++) pose(0);
  rest = armState(b, 'l');
  const block = { kind: 'yogablock', at: [on.p.x, F, on.p.z + 0.055], size: SIZE };
  const res = cycle(b, log, { rhythm, pose: (_, t) => { pose(t); return {}; }, levels: { 'gluteal@l': 1, 'gluteus_medius@r': 1, 'gluteus_minimus@r': 1, 'hamstring@l': 0.6, obliques: 0.7, abs: 0.4, 'calves@l': 0.4 }, gear: () => [yogaMat(0, 'x'), block] });
  for (const t of [0, 3.8, 4.4, 5, 5.4, 5.8]) { pose(t); log(`${t}: колени ${leg.knee.toFixed(0)} и ${off.knee.toFixed(0)}°, не достаёт ${leg.miss.toFixed(1)} и ${off.miss.toFixed(1)} мм, таз ${say(b.hips())}, центр тяжести ${say(b.com())}, правый голеностоп ${say(b.joint('foot_r'))}, запястье мимо ${mm(b.hand('l').wrist.distanceTo(on.p))} мм`); }
  return res;
};