// Неподвижные картинки: растяжка и мобилизация ног, икры, стойки на одной ноге.
import { Body, F, SIDES, THREE, V, X, Y, Z, at, bisect, cm, deg, done, dress, flip, flipQ, floorPalm, halfKneel, lay, layLeg, legLong, lerp, lieDown, mat, oneLeg, onLeg, rearLeg, openHand, rad, round, sitDown, spin, touch, trunk, waist } from './lib/still-legstretch.mjs';
import { sit } from './lib/base.mjs';
import { along, elbowTo } from './lib/body.mjs';
import { FIST, SOFT } from './lib/gait.mjs';
import { longHand, inLine } from './lib/asana-pose.mjs';
import { flatLeg, kneel, shinDown } from './lib/yoga-floor.mjs';
import { kneeling } from './lib/base.mjs';
import { lowest } from './lib/stretch-pose.mjs';
import { legShell } from './lib/stretch2-skin.mjs';
import { ring, strap } from './lib/bands-ring.mjs';
import { gripFor } from './lib/grip.mjs';
import { clasp } from './lib/bands-clasp.mjs';
import { forearm, tiptoe } from './lib/prone.mjs';
import { onBall } from './lib/calves-raise.mjs';

const QUADS = (s, k = 1) => Object.fromEntries(['rectus_femoris', 'vastus_lateralis', 'vastus_medialis', 'vastus_intermedius'].map((m) => [`${m}@${s}`, k]));
const HIPFLEX = (s, k = 1) => ({ [`iliacus@${s}`]: k, [`psoas_major@${s}`]: k });
const CALF = (s, k = 1) => ({ [`gastrocnemius_medial@${s}`]: k, [`gastrocnemius_lateral@${s}`]: k, [`soleus@${s}`]: k });
/** Мягкая раскрытая кисть, которая ничего не держит. */
const loose = (fig, more = {}) => openHand(fig, { spread: 1, curl: [10, 14, 10], ...more });
/** Наклон корпуса, при котором до запястья на полу столько, сколько у почти прямой руки. */
const pitchFor = (b, s, p, far, set, a, c) => bisect((k) => { set(k); return b.joint('upper_arm_' + s).distanceTo(p) - far; }, a, c);

export const moves = {
  // Кауч-стретч: правая голень стоит вдоль скамьи, стопа подъёмом на её краю, корпус прямой
  's1621': (fig, log) => {
    const b = new Body(fig), lean = 20, a = 11, K = V(-0.095, F + 0.05, -0.1), q = kneeling(fig, 14), A = K.clone().add(V(0, 0.3995 * Math.cos(rad(lean)), -0.3995 * Math.sin(rad(lean)))), top = round(A.y + lowest(fig, q) + 0.012);
    trunk(b, { pitch: 3, pelvis: { flexion: -7 }, spine: [2, 2, 1, 0, 0], neck: 0 });
    let l;
    for (let i = 0; i < 4; i++) {
      const h = b.joint('thigh_r'), L = 0.4222;
      b.shift.y += K.y + L * Math.cos(rad(a)) - h.y; b.shift.z += K.z + L * Math.sin(rad(a)) - h.z;
      b.legTo('r', { p: A, q, pole: K.clone().sub(b.joint('thigh_r')) });
      l = b.step('l', { x: 0.12, z: 0.42, y: F, yaw: 4 });
    }
    log(`скамья ${top}, колено ${b.joint('shin_r').toArray().map(cm).join(' ')}, переднее ${l.knee.toFixed(0)}`);
    waist(b, log);
    return done(b, log, { levels: { ...QUADS('r'), ...HIPFLEX('r', 0.7), 'gluteus_maximus@r': 0.3 }, gear: [mat(b, { length: 1.05, z: 0.23 }), { kind: 'bench', top, width: 0.29, length: 1.1, thick: 0.075, from: -0.55, alone: true, at: [-0.05, round(A.z - 0.03 - 0.145), 90] }] });
  },

  // Приводящие на ролике: лёжа на предплечьях, правое бедро отведено в сторону и лежит внутренней стороной на валике
  's1531': (fig, log) => {
    const b = new Body(fig), hip = 0.235;
    dress(b, { fingers: FIST });
    const toe = tiptoe(fig, { x: 0.1, z: -0.8, floor: F });
    trunk(b, { pitch: 83, spine: [-1, -2, -2, -1, 0], neck: [-6, -8, -8], roll: 0 });
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 6, elevation: 2 });
    b.hipsAt(V(0, hip, 0));
    // левая нога прямая, на носке
    const h = b.joint('thigh_l'), t = toe.on(55), d = Math.sqrt(legLong(3) ** 2 - (h.y - t.p.y) ** 2 - (h.x + t.p.x) ** 2), z = h.z - d;
    b.legTo('l', { p: flip(t.p).setZ(z), q: flipQ(t.q), toes: flipQ(t.toes), pole: V(0, -1, 0) });
    // правая: бедро вбок, колено согнуто под прямым углом, голень назад
    const H = b.joint('thigh_r'), out = V(-1, -0.02, 0.3).normalize(), knee = H.clone().addScaledVector(out, 0.4223), back = V(-0.12, -0.22, -1).normalize(), ankle = knee.clone().addScaledVector(back, 0.3995);
    b.legTo('r', { p: ankle, q: new THREE.Quaternion(), pole: out });
    b.leg.r.foot = { dorsiflexion: -8 }; b.leg.r.toes = {};
    const sh = b.joint('upper_arm_r'), E = V(-0.185, F + 0.04, sh.z + 0.02), up = b.joint('upper_arm_r').y - E.y;
    const W = V(-0.12, F + 0.036, E.z + 0.236);
    log(`плечи над локтем ${cm(up)} (нужно 26-27), колено ${knee.toArray().map(cm).join(' ')}`);
    b.aimAt('r', W, V(-0.2, -1, -0.6), -10);
    const r = forearm(b, 'r', { elbow: E, wrist: W, turn: -100 }, { iters: 120 });
    b.mirror('r', ['arm']);
    const thigh = b.patch('внутри бедра', /^thigh(_ease\d)?_r/), P = b.surface(thigh), mid = H.clone().lerp(knee, 0.62);
    // радиус, при котором валик на полу как раз касается бедра: точка в стороне u от оси и на высоте h лежит на круге радиуса (u²+h²)/2h
    const turn = -73, c = Math.cos(rad(turn)), n = Math.sin(rad(turn)), ax = mid.x, az = mid.z + 0.02;
    let touch = Infinity, at = 0;
    for (let i = 0; i < P.length; i += 3) {
      const x = P[i] - ax, z = P[i + 2] - az, along = x * c - z * n, u = x * n + z * c, h = P[i + 1] - F;
      if (Math.abs(along) < 0.17 && h > 0 && (u * u + h * h) / (2 * h) < touch) { touch = (u * u + h * h) / (2 * h); at = along; }
    }
    log(`локоть: ошибка ${r.error.toFixed(1)}, ${b.text()}; валик касается бедра при радиусе ${cm(touch)}, место вдоль ${cm(at)}`);
    return done(b, log, { levels: { 'adductor_longus@r': 1, 'adductor_magnus@r': 1, 'adductor_brevis@r': 1, 'gracilis@r': 1 }, gear: [mat(b, { width: 1.15, length: 1.9, z: -0.15 }), { kind: 'legroller', x: round(ax), z: round(az), y: F, r: round(touch + 0.005), length: 0.36, turn }] });
  },

  // Сгибатели бедра: колено на полу, таз подан вперёд, корпус отвесно, руки на поясе
  's1537': (fig, log) => {
    const b = new Body(fig);
    trunk(b, { pitch: -2, pelvis: { flexion: -10 }, spine: [4, 3, 2, 0, 0], neck: -1 });
    halfKneel(b, { knee: { x: 0.09, z: -0.32 }, a: 27, foot: { z: 0.33, x: 0.115 } }, log);
    waist(b, log);
    return done(b, log, { levels: { ...HIPFLEX('r'), ...QUADS('r', 0.6), 'rectus_femoris@r': 1, 'tensor_fasciae_latae@r': 0.5, 'gluteus_maximus@r': 0.35 }, gear: [mat(b, { z: -0.12 })] });
  },

  // Лёжа на спине: правая нога прямая вверх, лента через подошву, концы в кулаках
  's1540': (fig, log) => {
    const r0 = 0.009, b = new Body(fig, { ...gripFor(fig, r0, 6, log), slant: 6 });
    b.spine = { flexion: [1, 1, 0, -2, -2] };
    b.leg.r = { thigh: { flexion: 84, abduction: 1 }, shin: { flexion: 3 }, foot: { dorsiflexion: 4 }, toes: {} };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 8, elevation: 0 });
    lieDown(b); layLeg(b, 'l', { x: 0.11, bend: 4 });
    // подошва под подушечкой стопы
    const w = b.world(), ankle = b.joint('foot_r', w), toes = b.joint('toes_r', w), sh = b.joint('shin_r', w), leg = ankle.clone().sub(sh).normalize(), sole = b.surface(b.patch('подошва', /^(foot|toes)_r/, (p, n) => n[1] < -0.3), w), mid = ankle.clone().lerp(toes, 0.72);
    let far = -Infinity;
    const fwd = toes.clone().sub(ankle).normalize(), n = X.clone().cross(fwd).normalize();
    if (n.dot(leg) < 0) n.negate();
    for (let i = 0; i < sole.length; i += 3) { const v = V(sole[i], sole[i + 1], sole[i + 2]).sub(mid); if (Math.abs(v.dot(fwd)) < 0.02) far = Math.max(far, v.dot(n)); }
    const S = mid.clone().addScaledVector(n, far + 0.001), across = X.clone().addScaledVector(n, -n.x).normalize(), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(across, fwd, across.clone().cross(fwd)));
    const shoulder = b.joint('upper_arm_r', w), hold = V(-0.155, shoulder.y + 0.27, shoulder.z + 0.2), pull = hold.clone().sub(S.clone().add(V(-0.05, 0, 0))).normalize(), pole = V(-0.5, -1, -0.1);
    // рукой к себе: большой палец — к стопе
    b.aimAt('r', hold.clone().add(V(-0.03, -0.05, -0.05)), pole, -10);
    let r;
    for (let i = 0; i < 3; i++) r = b.reach('r', (h) => [at(h.hold, hold), along(h.dir, pull, 50), elbowTo(h, pole, 60)], { iters: 150, stiff: 1.5 });
    b.mirror('r', ['arm']);
    log(`лента: подошва ${S.toArray().map(cm).join(' ')}, рука ошибка ${r.error.toFixed(1)}, ${b.text()}, ${b.hand('r').hold.toArray().map(cm).join(' ')}`);
    const stop = [...S.toArray(), ...q.toArray()].map((v) => round(v, 1e5));
    const over = [{ fist: 'r' }, { at: stop, half: 0.052 }, { fist: 'l' }];
    return done(b, log, { grips: 'rl', at: { r: b.hand('r').hold }, levels: { 'hamstring@r': 1, 'gastrocnemius_medial@r': 0.5, 'gastrocnemius_lateral@r': 0.5 }, gear: (_, tracks) => [mat(b, { length: 1.95 }), strap('band', over, { width: 0.05, loop: false, tight: 1.25 }).gear(tracks, log)] });
  },

  // Выпад бегуна: левая стопа между ладонями, правая нога сзади почти прямая, на подушечке
  's1542': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 5 }), foot = { x: 0.085, z: 0.1, y: F, yaw: 4 }, hip = V(0, 0.28, -0.36);
    const set = (pitch) => { trunk(b, { pitch, spine: [2, 2, 2, 1, 0], neck: [-9, -9, -8] }); for (const s of SIDES) Object.assign(b.arm[s], { protraction: 10, elevation: 2 }); b.hipsAt(hip); };
    const palm = V(-0.2, F + H.lift, 0), p = pitchFor(b, 'r', palm, 0.5, set, 80, 25);
    set(p);
    const l = b.step('l', foot);
    log(`наклон ${p.toFixed(1)}, переднее колено ${l.knee.toFixed(0)}`);
    rearLeg(b, 'r', { x: 0.09, knee: 7 }, log);
    for (const s of SIDES) floorPalm(b, H, s, { x: 0.2, z: 0, yaw: 6 }, log);
    return done(b, log, { levels: { ...HIPFLEX('r'), ...QUADS('r', 0.6), 'rectus_femoris@r': 1, 'gluteus_maximus@l': 0.5, 'hamstring@l': 0.4 }, gear: [mat(b)] });
  },

  // Грушевидная сидя: правая лодыжка на левом колене, корпус с прямой спиной наклонён
  's1594': (fig, log) => {
    const b = new Body(fig), top = 0.45, lean = 32;
    sit(b, { top, z: 0, lean, spine: [0, 0, 1, 1, 1], neck: -5, feet: { x: 0.1, z: 0.43, yaw: 4 }, seat: [-0.2, 0.09] }, log);
    const w = b.world(), hip = b.joint('thigh_l', w), knee = b.joint('shin_l', w), th = knee.clone().sub(hip), L = th.length();
    th.normalize();
    const up = Y.clone().addScaledVector(th, -th.y).normalize(), shell = legShell(b, 'l', { face: up, world: w }), lower = b.patch('lower shin r', /^(shin_r|foot_r)$/, (p) => p[1] < 0.12), v = V(0, 0, 0);
    const put = (h) => { const r = b.legTo('r', { p: hip.clone().addScaledVector(th, 0.86 * L).addScaledVector(up, h).add(V(0.02, 0, 0)), q: new THREE.Quaternion(), pole: V(-1, 0.02, 0.1) }); b.leg.r.foot = { dorsiflexion: 8 }; b.leg.r.toes = {}; return r; };
    const h = bisect((k) => { put(k); const P = b.surface(lower); let g = Infinity; for (let i = 0; i < P.length; i += 3) g = Math.min(g, shell.gap(v.set(P[i], P[i + 1], P[i + 2]))); return g + 0.003; }, 0.05, 0.17), r = put(h);
    log(`лодыжка ${cm(h)} над осью бедра, колено ${r.knee.toFixed(0)}°, правое колено ${b.joint('shin_r').toArray().map(cm).join(' ')}`);
    // правая ладонь на колене, левая — на щиколотке
    onLeg(b, 'r', 'r', { k: 0.86, n: V(0, 1, 0.1), dir: V(-0.35, 0, 1), pole: V(-1, 0.1, -0.6) }, log);
    onLeg(b, 'l', 'r', { bone: 'shin', k: 0.72, n: V(0.1, 1, 0.25), dir: V(-0.5, 0, 1), pole: V(1, -0.1, -0.5), off: 0.05 }, log);
    return done(b, log, { levels: { 'gluteus_maximus@r': 1, 'piriformis@r': 1, 'deep_hip_rotators@r': 1, 'gluteus_medius@r': 0.5 }, gear: [{ kind: 'bench', top, width: 0.32, length: 1.1, thick: 0.075, from: -0.55, alone: true, at: [0, -0.055, 90] }] });
  },

  // Выпад с поворотом: левая нога впереди, правая ладонь на полу, корпус раскрыт влево, левая рука вверх
  's1538': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 5 }), foot = { x: 0.1, z: 0, y: F, yaw: 4 }, hip = V(0, 0.4, -0.37);
    const set = (pitch) => { trunk(b, { pitch, pelvis: { rotation: 6 }, spine: [0, 0, -1, -1, -1], turn: [7, 9, 11, 11, 10], neck: [-3, -3, -3], look: [14, 14, 12] }); Object.assign(b.arm.r, { protraction: 8, elevation: 0 }); Object.assign(b.arm.l, { protraction: -8, elevation: 0 }); b.hipsAt(hip); };
    const palm = V(-0.12, F + H.lift, 0.05), p = pitchFor(b, 'r', palm, 0.505, set, 85, 45);
    set(p);
    const l = b.step('l', foot);
    log(`наклон ${p.toFixed(1)}, переднее колено ${l.knee.toFixed(0)}`);
    rearLeg(b, 'r', { x: 0.1, knee: 5 }, log);
    floorPalm(b, H, 'r', { x: 0.12, z: 0.05, yaw: 0 }, log);
    b.fingers.l = longHand.fingers;
    inLine(b, 'l', V(0.16, 1, -0.06), V(0, 0.2, 1), { bend: 3 });
    return done(b, log, { levels: { obliques: 1, 'latissimus_dorsi@l': 0.4, ...HIPFLEX('r', 0.9), 'rectus_femoris@r': 0.8, 'gluteus_maximus@l': 0.5, 'chest@l': 0.4 }, gear: [mat(b)] });
  },

  // Стойка на левой ноге, правое колено поднято до уровня таза, руки на поясе
  's1150': (fig, log) => {
    const b = new Body(fig);
    trunk(b, { pitch: -1, spine: [1, 0, 0, 0, 0], neck: 0 });
    b.leg.r = { thigh: { flexion: 88, abduction: 2 }, shin: { flexion: 88 }, foot: { dorsiflexion: -6 }, toes: {} };
    oneLeg(b, 'l', { foot: { x: 0.045, z: 0, yaw: 6 }, knee: 6 }, log);
    waist(b, log);
    oneLeg(b, 'l', { foot: { x: 0.045, z: 0, yaw: 6 }, knee: 6 }, log);
    return done(b, log, { levels: { ...HIPFLEX('r'), 'rectus_femoris@r': 0.9, 'gluteus_medius@l': 0.8, 'gluteus_minimus@l': 0.6, ...QUADS('l', 0.4), 'soleus@l': 0.35 }, gear: [] });
  },

  // Ходьба с высоким подниманием колен: правое колено у груди, навстречу идёт левая рука
  's1599': (fig, log) => {
    const b = new Body(fig);
    for (const s of SIDES) b.fingers[s] = FIST;
    trunk(b, { pitch: 2, pelvis: { rotation: 6, flexion: -5 }, spine: [1, 1, 1, 0, 0], turn: -3, neck: 0, look: 3 });
    b.leg.r = { thigh: { flexion: 112, abduction: 4 }, shin: { flexion: 108 }, foot: { dorsiflexion: 2 }, toes: {} };
    b.setArm('l', { flexion: 52, abduction: 6, rotation: -12, elbow: 86, supination: -82 });
    b.setArm('r', { flexion: -38, abduction: 12, rotation: -10, elbow: 72, supination: -82 });
    const foot = { x: 0.05, z: 0, yaw: 5, heel: 9 };
    oneLeg(b, 'l', { foot, knee: 5, over: V(0, 0, 0.045) }, log);
    return done(b, log, { levels: { ...HIPFLEX('r'), ...QUADS('r', 0.8), 'gluteus_maximus@l': 0.7, ...CALF('l', 0.7), abs: 0.5 }, gear: [] });
  },

  // Арабеск: корпус и левая нога — одна линия, руки в стороны
  's1175': (fig, log) => {
    const b = new Body(fig);
    dress(b, longHand);
    trunk(b, { pitch: 78, spine: [-2, -2, -2, -2, -1], neck: [-7, -7, -7] });
    b.leg.l = { thigh: { flexion: -10, abduction: 1 }, shin: { flexion: 4 }, foot: { dorsiflexion: -34 }, toes: {} };
    const arms = () => { for (const s of SIDES) { const k = s === 'r' ? -1 : 1; Object.assign(b.arm[s], { protraction: -3, elevation: 0 }); inLine(b, s, V(k, 0.03, 0.12), V(0, -0.3, 1), { bend: 6, straight: 0.6 }); } };
    oneLeg(b, 'r', { foot: { x: 0.03, z: 0, yaw: 6 }, knee: 10, again: arms }, log);
    return done(b, log, { levels: { 'hamstring@r': 1, 'gluteus_maximus@r': 1, 'gluteus_medius@r': 0.6, 'gluteus_maximus@l': 0.6, 'hamstring@l': 0.4, lower_back: 0.4 }, gear: [] });
  },

  // Мах прямой ногой вперёд: правая нога на уровне таза, к её носку тянется левая рука
  's1264': (fig, log) => {
    const b = new Body(fig);
    dress(b, loose(fig));
    trunk(b, { pitch: 1, pelvis: { flexion: -8, rotation: 5 }, spine: [3, 3, 3, 2, 1], turn: -3.5, neck: [2, 2, 1], look: 4 });
    b.leg.r = { thigh: { flexion: 90, abduction: -2 }, shin: { flexion: 4 }, foot: { dorsiflexion: 8 }, toes: { extension: 6 } };
    const arms = () => {
      Object.assign(b.arm.l, { protraction: 14, elevation: 2 });
      b.aim('l', { u: V(-0.14, -0.13, 1), m: V(-0.3, 1, 0), bend: 7, twist: -70 });
      b.arm.l.hand = 0;
      b.aim('r', { u: V(-0.5, -1, -0.28), m: V(-0.1, 0, 1), bend: 14, twist: -10 });
    };
    oneLeg(b, 'l', { foot: { x: 0.04, z: 0, yaw: 6 }, knee: 5, again: arms }, log);
    return done(b, log, { levels: { 'hamstring@r': 1, ...HIPFLEX('r', 0.7), 'rectus_femoris@r': 0.6, 'gluteus_maximus@r': 0.5, 'gastrocnemius_medial@r': 0.4, 'gastrocnemius_lateral@r': 0.4 }, gear: [] });
  },

  // Наклон к носкам: ноги прямые, пальцы рук касаются носков
  's1266': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 0, curl: [8, 10, 6] }), foot = { x: 0.065, z: 0, yaw: 3 };
    dress(b, H);
    const over = b.arch(foot), P = b.surface(b.patch('toe', /^toes_r/), (b.step('r', foot), b.world())); let tip = -Infinity;
    for (let i = 2; i < P.length; i += 3) tip = Math.max(tip, P[i]);
    const wrist = V(-0.085, 0.185, tip - 0.0), q = H.turn(V(0, 0.05, 1), V(0.02, -1, -0.06)), pole = V(-1, 0.1, 0.3);
    const set = (pitch) => {
      trunk(b, { pitch, spine: [9, 10, 10, 8, 6], neck: [4, 4, 3] });
      for (const s of SIDES) Object.assign(b.arm[s], { protraction: 14, elevation: 4 });
      for (let i = 0; i < 8; i++) {
        b.shift.z += over + 0.01 - b.com().z;
        const h = b.joint('thigh_r'), A = b.joint('foot_r');
        b.shift.y += A.y + Math.sqrt(legLong(5) ** 2 - (h.x - A.x) ** 2 - (h.z - A.z) ** 2) - h.y;
        b.steps(foot);
      }
    };
    b.hipsAt(V(0, 0.85, -0.1)); b.steps(foot);
    const p = pitchFor(b, 'r', wrist, 0.5, set, 70, 112);
    set(p);
    b.aimAt('r', wrist, pole, -90);
    let r;
    for (let i = 0; i < 3; i++) r = b.reach('r', (h) => [at(h.wrist, wrist), along(V(0, 1, 0).applyQuaternion(new THREE.Quaternion().setFromRotationMatrix(h.m)), V(0, 1, 0).applyQuaternion(q), 20), along(X.clone().applyQuaternion(new THREE.Quaternion().setFromRotationMatrix(h.m)), X.clone().applyQuaternion(q), 20)], { iters: 120, stiff: 0.3, lim: { elbow: [-6, 150] } });
    b.plant('r', q); b.mirror('r', ['arm']);
    log(`наклон ${p.toFixed(1)}, ошибка ${r.error.toFixed(1)}, ${b.text()}, носок z ${cm(tip)}`);
    return done(b, log, { levels: { hamstring: 1, calves: 0.5, gluteus_maximus: 0.4, lower_back: 0.4 }, gear: [] });
  },

  // Наклон сидя: обе ноги прямые, кисти держат стопы
  's1269': (fig, log) => {
    const b = new Body(fig);
    trunk(b, { pitch: 42, spine: [6, 7, 7, 5, 4], neck: [2, 2, 2] });
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 14, elevation: 2 });
    sitDown(b, () => { for (const s of SIDES) layLeg(b, s, { x: 0.075, bend: 4, point: 2, roll: 5 }); });
    onLeg(b, 'r', 'r', { bone: 'foot', k: 0.92, n: V(-1, 0, -0.35), dir: V(0.1, 0.35, 1), pole: V(-1, -0.2, -0.2), off: 0.05, wrist: 0, flex: [36, 40], hold: 'foot_r' }, log);
    b.fingers.l = b.fingers.r; b.mirror('r', ['arm']);
    return done(b, log, { levels: { hamstring: 1, calves: 0.5, lower_back: 0.5 }, gear: [mat(b)] });
  },

  // «Блинчик» стоя: стопы широко, спина прямая, ладони на полу под плечами
  's1271': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 5 }), foot = { x: 0.52, z: 0, yaw: 8 }, over = b.arch(foot);
    const set = (pitch) => {
      trunk(b, { pitch, spine: [1, 1, 1, 0, 0], neck: [-6, -6, -5] });
      for (const s of SIDES) Object.assign(b.arm[s], { protraction: 8, elevation: 2 });
      for (let i = 0; i < 8; i++) {
        b.shift.z += over - 0.01 - b.com().z;
        const h = b.joint('thigh_r'), A = b.joint('foot_r');
        b.shift.y += A.y + Math.sqrt(legLong(4) ** 2 - (h.x - A.x) ** 2 - (h.z - A.z) ** 2) - h.y;
        b.steps(foot);
      }
    };
    b.hipsAt(V(0, 0.55, -0.1)); b.steps(foot);
    let z = 0.4, p;
    for (let i = 0; i < 4; i++) { p = pitchFor(b, 'r', V(-0.17, H.lift, z), 0.51, set, 80, 125); set(p); z = b.joint('upper_arm_r').z + 0.02; }
    log(`наклон ${p.toFixed(1)}, таз ${b.hips().toArray().map(cm).join(' ')}`);
    for (const s of SIDES) floorPalm(b, H, s, { x: 0.17, z, floor: 0 }, log);
    return done(b, log, { levels: { hamstring: 1, 'adductor_magnus': 0.9, 'adductor_longus': 0.7, gracilis: 0.8, lower_back: 0.4 }, gear: [] });
  },

  // Продольный шпагат: правая нога впереди, левая сзади, ладони на коврике по бокам
  's1623': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 5 });
    const set = (pitch) => trunk(b, { pitch, spine: [-6, -6, -5, -4, -2], neck: [-1, -1, 0] });
    set(30);
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 0, elevation: 0 });
    let last;
    const legs = () => { layLeg(b, 'r', { x: 0.07, bend: 3, point: 25, roll: 4 }); last = flatLeg(b, 'l', { x: 0.08, last }); };
    const low = b.patch('низ таза', /^(pelvis|thigh(_ease\d)?_[rl])$/, (p) => p[1] > 0.55);
    let y = 0.13;
    const seat = () => { for (let i = 0; i < 5; i++) { b.hipsAt(V(0, y, 0)); legs(); y += F - 0.006 - b.gap(low, Y, 0); } b.hipsAt(V(0, y, 0)); legs(); };
    // корпус наклонён ровно настолько, чтобы почти прямые руки достали до коврика
    const p = bisect((k) => { set(k); seat(); const h = b.joint('upper_arm_r'); return h.distanceTo(V(-0.22, F + H.lift, h.z + 0.04)) - 0.505; }, 20, 60, 9);
    set(p); seat();
    log(`наклон ${p.toFixed(1)}`);
    const sh = b.joint('upper_arm_r');
    log(`таз ${cm(y)}, плечо ${sh.toArray().map(cm).join(' ')}, колено сзади ${last.knee.toFixed(1)}`);
    for (const s of SIDES) floorPalm(b, H, s, { x: 0.22, z: sh.z + 0.04, yaw: 12 }, log);
    return done(b, log, { levels: { 'hamstring@r': 1, 'gastrocnemius_medial@r': 0.4, 'gastrocnemius_lateral@r': 0.4, ...HIPFLEX('l'), ...QUADS('l', 0.5), 'rectus_femoris@l': 1, adductor_magnus: 0.6 }, gear: [mat(b, { length: 1.95, width: 0.72 })] });
  },

  // Пятка левой ноги на высокой опоре, нога прямая, корпус с ровной спиной наклонён к ней
  's1644': (fig, log) => {
    const b = new Body(fig), top = 0.55, foot = { x: 0.09, z: 0, yaw: 6 };
    trunk(b, { pitch: 48, spine: [2, 2, 2, 1, 1], neck: [-3, -3, -3] });
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 12, elevation: 0 });
    b.hipsAt(V(0, 0.84, -0.09));
    let r, l, z = 0.7;
    for (let i = 0; i < 5; i++) {
      const h = b.joint('thigh_r');
      b.step('r', foot); const A = b.joint('foot_r'); b.shift.y += A.y + Math.sqrt(legLong(4) ** 2 - (h.x - A.x) ** 2 - (h.z - A.z) ** 2) - h.y;
      r = b.step('r', foot);
      z = bisect((k) => { const e = b.heelOn('l', { x: 0.08, z: k, y: top, up: 80 }); return e.p.distanceTo(b.joint('thigh_l')) - legLong(4); }, 0.3, 1);
      const e = b.heelOn('l', { x: 0.08, z, y: top, up: 80 });
      l = b.legTo('l', { ...e, pole: V(0, 1, 0.2) });
    }
    log(`колени ${r.knee.toFixed(0)} и ${l.knee.toFixed(0)}, пятка z ${cm(z)}`);
    onLeg(b, 'l', 'l', { bone: 'shin', k: 0.34, n: V(0.35, 1, 0), dir: V(-0.3, 0, 1), pole: V(1, -0.4, -0.2), flex: [10, 14], firm: 2.5 }, log);
    onLeg(b, 'r', 'l', { k: 0.72, n: V(-0.35, 1, 0), dir: V(0.3, 0, 1), pole: V(-1, -0.4, -0.2), flex: [10, 14], firm: 2.5 }, log);
    return done(b, log, { levels: { 'hamstring@l': 1, 'gastrocnemius_medial@l': 0.5, 'gastrocnemius_lateral@l': 0.5, 'gluteus_maximus@l': 0.4 }, gear: [{ kind: 'squatbox', top, width: 0.5, depth: 0.42, z: round(z + 0.3) }] });
  },

  // Шаг в сторону с петлёй на щиколотках: левая стопа в воздухе, лента натянута
  's1647': (fig, log) => {
    const b = new Body(fig), foot = { x: 0.12, z: 0, yaw: 6 };
    trunk(b, { pitch: 20, spine: [0, 0, -1, -1, -1], neck: [-4, -4, -4] });
    b.hipsAt(V(0.04, 0.8, -0.1));
    const air = () => { const f = onBall(fig, { x: 0.37, z: 0.0, y: 0.045, yaw: 6 }, 2); return b.legTo('l', { p: flip(f.p), q: flipQ(f.q), toes: flipQ(f.toes), pole: V(0.45, 0, 1) }); };
    const chest = () => b.hips().setY(b.joint('upper_arm_r').y).setZ(b.joint('upper_arm_r').z).add(V(0, -0.1, 0.27));
    const place = () => { let r, l; for (let i = 0; i < 8; i++) { r = b.step('r', foot); l = air(); const c = b.com(); b.shift.x += -0.055 - c.x; b.shift.z += b.arch(foot) - c.z; b.shift.y += 0.785 - b.hips().y; } r = b.step('r', foot); l = air(); return [r, l]; };
    place(); clasp(b, { p: chest() }, log);
    const L = place();
    log(`колени ${L.map((l) => l.knee.toFixed(0)).join(' и ')}, не достаёт ${L.map((l) => l.miss.toFixed(0)).join(' ')}`);
    const band = strap('ankle', SIDES.map((s) => ring(b, s, 'shin', { above: 0.07, reach: 0.036 })), { width: 0.046, tight: 1.35 }), T = band.tracks(b.world());
    return done(b, log, { tracks: T, levels: { gluteus_medius: 1, gluteus_minimus: 1, tensor_fasciae_latae: 0.6, adductor_longus: 0.5, adductor_magnus: 0.5, quadriceps: 0.4, gluteus_maximus: 0.5 }, gear: (_, tracks) => [band.gear(tracks, log)] });
  },

  // «Конькобежец»: приземление на правую ногу, левая заведена назад накрест
  's1246': (fig, log) => {
    const b = new Body(fig), foot = { x: 0.06, z: 0, yaw: 4 };
    dress(b, { fingers: SOFT });
    trunk(b, { pitch: 38, yaw: 0, roll: -4, pelvis: { rotation: -8 }, spine: [2, 2, 2, 1, 1], turn: -2.5, neck: [-7, -7, -6], look: 4 });
    b.leg.l = { thigh: { flexion: 4, abduction: -24, rotation: 6 }, shin: { flexion: 62 }, foot: { dorsiflexion: -22 }, toes: {} };
    const arms = () => {
      Object.assign(b.arm.l, { protraction: 14 });
      b.aim('l', { u: V(-0.34, -0.8, 0.62), m: V(-0.5, 0.2, 0.8), bend: 28, twist: -30 });
      b.aim('r', { u: V(-0.62, -0.3, -0.75), m: V(-0.3, -0.9, 0.2), bend: 24, twist: 0 });
    };
    oneLeg(b, 'r', { foot, knee: 62, over: V(0.03, 0, 0.01), again: arms }, log);
    return done(b, log, { levels: { ...QUADS('r'), 'gluteus_maximus@r': 1, 'gluteus_medius@r': 0.9, 'hamstring@r': 0.7, ...CALF('r', 0.9) }, gear: [] });
  },

  // Голеностоп: стоя на правом колене, левое колено выведено за носок, пятка на полу, ладони на колене
  's1495': (fig, log) => {
    const b = new Body(fig);
    trunk(b, { pitch: 20, pelvis: { flexion: 4 }, spine: [2, 2, 2, 1, 1], neck: [-1, -1, -1] });
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 6 });
    halfKneel(b, { knee: { x: 0.095, z: -0.28 }, a: 14, foot: { x: 0.095, z: 0.0, yaw: 2 } }, log);
    log(`колено впереди голеностопа на ${cm(b.joint('shin_l').z - b.joint('foot_l').z)} см`);
    onLeg(b, 'l', 'l', { k: 0.93, n: V(0.5, 1, 0), dir: V(-0.3, 0, 1), pole: V(1, -0.3, -0.4) }, log);
    onLeg(b, 'r', 'l', { k: 0.58, n: V(-0.5, 1, 0), dir: V(0.5, 0, 1), pole: V(-1, -0.3, -0.4) }, log);
    return done(b, log, { levels: { 'soleus@l': 1, 'gastrocnemius_medial@l': 0.6, 'gastrocnemius_lateral@l': 0.6, 'tibialis_anterior@l': 0.4 }, gear: [mat(b, { length: 1.5 })] });
  },

  // На носках на рукояти разборной гантели, руки на поручне
  's137': (fig, log) => {
    const bell = { kind: 'legbell', plate: 0.1, half: 0.13, r: 0.016, z: 0 }, rail = { kind: 'legbarre', y: 1.1, z: 0.36, half: 0.5, r: 0.018 }, slant = 8;
    const b = new Body(fig, { ...gripFor(fig, rail.r, slant, log), slant }), y = bell.plate + bell.r, tilt = 38;
    trunk(b, { pitch: 1, neck: -1 });
    const foot = onBall(fig, { x: 0.062, z: 0, y, yaw: 3 }, tilt), L = legLong(4), hx = Math.abs(b.joint('thigh_r').x);
    let r;
    const at2 = (z) => { b.hipsAt(V(0, foot.p.y + Math.sqrt(L * L - (hx + foot.p.x) ** 2 - (z - foot.p.z) ** 2), z)); r = b.legTo('r', { p: foot.p, q: foot.q, toes: foot.toes, pole: foot.dir }); b.mirror('r', ['leg']); };
    let z = -0.05;
    for (let i = 0; i < 8; i++) { at2(z); z += 0.005 - b.com().z; }
    at2(z);
    const H = V(-0.24, rail.y, rail.z), pole = V(-0.35, -1, -0.3);
    b.aimAt('r', H.clone().add(V(0, 0.03, -0.08)), pole, -80);
    let e;
    for (let i = 0; i < 3; i++) e = b.reach('r', (h) => [at(h.hold, H), along(h.dir, V(-1, 0, 0)), elbowTo(h, pole, 60)], { iters: 150 });
    b.mirror('r', ['arm']);
    log(`колено ${r.knee.toFixed(0)}, таз ${b.hips().toArray().map(cm).join(' ')}, руки: ${e.error.toFixed(1)}, ${b.text()}`);
    return done(b, log, { at: { r: H }, levels: { ...CALF('r'), ...CALF('l') }, gear: [bell, rail] });
  },
};
