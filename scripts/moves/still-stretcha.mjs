// Неподвижные картинки: растяжка и разминка. Каждая поза — одно узнаваемое мгновение.
import { Body, SIDES, THREE, V, X, Y, Z, ankles, at, bisect, cm, elbowTo, facing, fist, flip, flipQ, footTurn, hang, inLine, into, lay, legSpan, limb, lockHands, lows, minimize, onLeg, onWaist, openHand, palmOn, person, piece, planted, rad, still, supine, touch, touches, xyz } from './lib/still-stretcha.mjs';
import { gripFor } from './lib/grip.mjs';
import { Girdle } from './lib/traps-shrug.mjs';
import { stand } from './lib/base.mjs';
import { clasp } from './lib/absfloor-clasp.mjs';
import { strap } from './lib/bands-ring.mjs';
import { footRing } from './lib/calves2-mat.mjs';

const FEET = { x: 0.11, z: 0, yaw: 9 };
const upright = (fig, log, more = {}) => stand(person(fig), { feet: FEET, hip: 0.879, ...more }, log);
/** Мышцы одной стороны. */
const on = (s, m) => Object.fromEntries(Object.entries(m).map(([k, v]) => [`${k}@${s}`, v]));
const HAMS = { hamstring: 1 }, THIGH = { rectus_femoris: 1, vastus_lateralis: 0.9, vastus_medialis: 0.9, vastus_intermedius: 0.9 };
const ADD = { adductor_longus: 1, adductor_brevis: 1, adductor_magnus: 1, gracilis: 1 };
/** Обе руки в стороны: up — выше горизонтали, back — назад, °. */
function wide(b, { up = 0, back = 0, m = Z, twist = 0, bend = 5, hand }) {
  const u = V(-Math.cos(rad(up)) * Math.cos(rad(back)), Math.sin(rad(up)), -Math.cos(rad(up)) * Math.sin(rad(back)));
  inLine(b, 'r', u, m, { bend, twist });
  if (hand !== undefined) b.arm.r.hand = hand;
  b.mirror('r', ['arm']);
}

/** Замок с ладонями, вывернутыми наружу: кисти почти в одной плоскости, пальцы проходят между чужими. */
const SLIM = [[4, 16, 9, 11], [4, 17, 9, 4], [5, 18, 9, -4], [7, 18, 9, -11], [-8, 12, 14, 12]];
const OPEN = { yaw: 79, apart: 0.021, shift: 0.011, r: SLIM, l: SLIM };

export const moves = {
  // Лицом к стене, ладони на ней; правая прямая нога отведена махом в сторону
  's100198': (fig, log) => {
    const b = person(fig), H = openHand(fig, { spread: 4 }), W = 0.56;
    b.pitch = 5;
    onLeg(b, 'l', { x: 0.03, z: 0, yaw: 5 }, 5, () => { b.roll = 7; b.spine = { flexion: 0, side_bend: [-1, -1, -1, -1, 0] }; b.leg.r = { thigh: { flexion: 3, abduction: 47, rotation: 6 }, shin: { flexion: 4 }, foot: { dorsiflexion: -12 }, toes: {} }; }, { z: 0.09 });
    for (const s of SIDES) palmOn(b, s, H, { p: V((s === 'r' ? -0.2 : 0.2) + b.joint('spine_05').x, 1.33, W), n: V(0, 0, -1), dir: V(s === 'r' ? 0.18 : -0.18, 1, 0), pole: V(s === 'r' ? -0.25 : 0.25, -1, -0.2) }, log);
    return still(b, log, { levels: { ...on('r', ADD), 'gluteus_medius@r': 0.8, 'gluteus_minimus@r': 0.8, 'gluteus_medius@l': 0.5 }, gear: [{ kind: 'wall', z: W, x: -0.1, width: 1.5, height: 1.8 }] });
  },

  // Большие круги: прямые руки идут вверх и назад
  's100195': (fig, log) => {
    const b = upright(fig, log, { spine: [0, 0, -1, -2, -2] });
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: -8, elevation: 14 });
    wide(b, { up: 50, back: 14, m: V(0.65, 0.6, 0.45) });
    return still(b, log, { levels: { deltoid_anterior: 1, deltoid_lateral: 1, deltoid_posterior: 0.6, pectoralis_major_clavicular: 0.7, pectoralis_major_sternocostal: 0.7, trapezius: 0.4 } });
  },

  // Стоит на левой ноге, левая рука держится за стойку; правое бедро на высоте таза уходит в сторону
  's770': (fig, log) => {
    const POST = { kind: 'post', x: 0.42, z: 0.28, r: 0.024, height: 1.45 }, b = person(fig), g = gripFor(fig, POST.r, 0);
    onLeg(b, 'l', { x: 0.035, z: 0, yaw: 6 }, 4, () => { b.roll = 3; b.spine = { flexion: 0, side_bend: -0.5 }; limb(b, 'r', V(-0.78, 0.02, 0.6), V(-0.05, -1, -0.06), V(-0.72, -0.5, 0.6), Y); });
    b.grasp(g, ['l']);
    fist(b, 'l', { hold: V(POST.x, 1.12, POST.z), axis: V(0, -1, 0), pole: V(0.5, -1, -0.5), start: V(POST.x - 0.03, 1.12, POST.z - 0.08) }, log);
    onWaist(b, 'r', { wrist: -45 }, log)();
    log(touches(b, ['кисть r/бедро r', 'предплечье r/бедро r', 'кисть r/корпус']));
    return still(b, log, { levels: { ...on('r', ADD), 'gluteus_medius@r': 0.8, 'gluteus_minimus@r': 0.8, 'deep_hip_rotators@r': 0.6, 'iliacus@r': 0.5, 'psoas_major@r': 0.5 }, gear: [POST] });
  },

  // Прямые руки широким хватом держат палку над головой и чуть позади неё
  's100175': (fig, log) => {
    const R = 0.0125, b = upright(fig, log, { spine: [0, 0, -1, -2, -2] }), HALF = 0.52, back = rad(20);
    b.grasp(gripFor(fig, R, 8), ['r', 'l']);
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: -4, elevation: 14 });
    const sh = b.joint('upper_arm_r'), dir = V(0, Math.cos(back), -Math.sin(back)), across = V(0, Math.sin(back), Math.cos(back));
    b.aimAt('r', sh.clone().add(V(-0.28, 0.4, -0.13)), V(-1, 0, -0.4), -80);
    const r = b.reach('r', (h) => [(h.hold.x + HALF) * 1000, h.hold.clone().sub(h.shoulder).dot(across) * 800, (h.dir.x + 1) * 60, h.dir.y * 60, h.dir.z * 60, (h.a.elbow - 7) * 3, elbowTo(h, V(-0.6, 0, -1), 30)], { iters: 250 });
    b.mirror('r', ['arm']);
    const h = b.hand('r').hold;
    log(`палка: ошибка ${r.error.toFixed(1)}, хват ${xyz(h)}, ${b.text()}`);
    return still(b, log, { levels: { deltoid_anterior: 1, pectoralis_major_clavicular: 0.9, pectoralis_major_sternocostal: 0.9, latissimus_dorsi: 0.5, trapezius: 0.4 }, gear: [{ kind: 'gymstick', half: 0.72, r: R }], tracks: { stick: [0, h.y, h.z, 0, 0, 0, 1] } });
  },

  // Прямые ноги стоят на месте, руки «идут» вперёд по полу: правая ладонь впереди, левая ещё сзади
  's336': (fig, log) => {
    const b = person(fig), H = openHand(fig, { spread: 5 }), F = { x: 0.075, z: 0, yaw: 3 }, A = ankles(b, { r: F, l: F }), P = { r: 0.8, l: 0.6 }, span = 0.507;
    b.spine = { flexion: [5, 5, 5, 4, 3] }; b.neck = { flexion: [3, 3, 3] };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 6, elevation: 6 });
    const wrist = (s) => V(s === 'r' ? -0.17 : 0.17, H.lift, P[s]), L = legSpan(b, 5);
    const pose = ([lean, pitch, tw]) => {
      b.pitch = pitch; b.spine.rotation = tw;
      b.hipsAt(V(0, A.r.y + L * Math.cos(rad(lean)), A.r.z - L * Math.sin(rad(lean))));
      return b.steps(F);
    };
    // плечо — от запястья на длину почти прямой руки, у обеих рук
    const r = minimize([8, 110, 2], (x) => { const l = pose(x), w = b.world(); return [...SIDES.map((s) => (b.joint('upper_arm_' + s, w).distanceTo(wrist(s)) - span) * 1000), (x[0] - 9) * 0.5, x[2] * 0.6]; }, [[-5, 25], [70, 150], [-6, 6]], { iters: 60, h: 0.05 }), legs = pose(r.x);
    log(`ошибка ${Math.sqrt(r.cost).toFixed(1)}, наклон ${r.x.map((v) => v.toFixed(1))}, колени ${legs.map((l) => l.knee.toFixed(0))}, плечо ${xyz(b.joint('upper_arm_r'))}`);
    for (const s of SIDES) palmOn(b, s, H, { p: wrist(s).setY(-0.001), n: Y, dir: V(0, 0, 1), pole: V(s === 'r' ? -0.4 : 0.4, 0.2, -1), wrist: -50 }, log);
    log(lows(b, ['голова', 'кисть r', 'кисть l', 'стопа r']));
    return still(b, log, { levels: { hamstring: 1, calves: 0.6, lower_back: 0.5, front_deltoids: 0.5, abs: 0.5, gluteal: 0.4 } });
  },

  // «Мельница»: ноги широко, левая рука у правого носка, правая — вверх, на одной линии
  's100196': (fig, log) => {
    const b = person(fig), F = { x: 0.4, z: 0, yaw: 22 }, H = openHand(fig, { spread: 0, curl: [6, 8, 6] });
    for (const s of SIDES) b.fingers[s] = H.fingers;
    const toe = V(-0.47, 0.055, 0.13);
    const pose = ([pitch, tw, y]) => { b.pitch = pitch; b.spine = { flexion: [3, 4, 4, 3, 2], rotation: tw }; b.hipsAt(V(0.0, y, -0.13)); return b.steps(F); };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: s === 'l' ? 14 : -10, elevation: 0 });
    const r = minimize([82, -11, 0.77], (x) => { const l = pose(x), w = b.world(), sh = b.joint('upper_arm_l', w); return [(sh.distanceTo(toe) - 0.665) * 1000, (l[0].knee - 9) * 3, (x[1] + 11) * 5, (sh.y - 0.62) * 50]; }, [[60, 115], [-14, -6], [0.6, 0.85]], { iters: 60, h: 0.02 });
    const legs = pose(r.x), S = b.joint('upper_arm_l'), d = toe.clone().sub(S).normalize();
    inLine(b, 'l', d, V(0, 0, 1), { bend: 5, straight: 1 });
    inLine(b, 'r', V(0.28, 1, 0.05), V(0, 0.2, 1), { bend: 6, twist: 0 });
    b.neck = { flexion: 0, rotation: [-6, -8, -8] };
    log(`ошибка ${Math.sqrt(r.cost).toFixed(1)}, ${r.x.map((v) => v.toFixed(2))}, колени ${legs.map((l) => l.knee.toFixed(0))}, плечо ${xyz(S)}, цт ${xyz(b.com())}; ${touches(b, ['кисть l/стопа r', 'кисть l/голень r', 'предплечье l/голень r'])}; ${lows(b, ['кисть l'])}`);
    return still(b, log, { levels: { hamstring: 1, lower_back: 0.8, obliques: 0.6, gluteal: 0.4, back_deltoids: 0.4 } });
  },

  // Выпад правой ногой, корпус повёрнут вправо, прямые руки вытянуты перед грудью
  's100203': (fig, log) => {
    const b = person(fig), H = openHand(fig, { spread: -4, curl: [8, 10, 8] });
    for (const s of SIDES) b.fingers[s] = H.fingers;
    b.pitch = 2; b.pelvis = { rotation: -6 }; b.spine = { flexion: 0, rotation: [-8, -10, -11, -11, -10] }; b.neck = { flexion: 0, rotation: [-2, -2, -2] };
    b.hipsAt(V(0, 0.545, 0.04));
    const legs = [b.step('r', { x: 0.11, z: 0.44, yaw: 4 }), b.step('l', { x: 0.11, z: -0.47, yaw: 2, heel: 52 })];
    const q = new THREE.Quaternion().setFromRotationMatrix(b.world()[b.id('spine_05')]), T = (v) => v.applyQuaternion(q);
    for (const s of SIDES) { b.arm[s].protraction = 10; const k = s === 'r' ? -1 : 1; inLine(b, s, T(V(k * 0.02, 0.0, 1)), T(V(-k * 0.6, 0.8, 0)), { bend: 5, twist: 0 }); }
    log(`колени ${legs.map((l) => l.knee.toFixed(0))}, заднее колено ${xyz(b.joint('shin_l'))}, цт ${xyz(b.com())}`);
    return still(b, log, { levels: { ...on('r', { quadriceps: 1, gluteus_maximus: 0.9 }), ...on('l', { rectus_femoris: 0.8, iliacus: 0.7, psoas_major: 0.7 }), obliques: 0.9, abs: 0.5, front_deltoids: 0.4 } });
  },

  // Руки в стороны буквой «Т», кисти согнуты вниз — нижняя точка круга
  's873': (fig, log) => {
    const b = upright(fig, log);
    wide(b, { up: 0, hand: 58 });
    return still(b, log, { levels: { forearm: 1, deltoid_lateral: 0.45, trapezius_upper: 0.3 } });
  },

  // Стопы вместе, колени согнуты и ушли по кругу вправо-вперёд, руки на поясе
  's394': (fig, log) => {
    const b = person(fig), F = { x: 0.056, z: 0, yaw: 1 }, pole = { r: V(-0.5, 0, 1), l: V(-0.3, 0, 1) };
    const hands = SIDES.map((s) => onWaist(b, s, {}, log));
    b.pitch = 17; b.spine = { flexion: [3, 3, 2, 0, 0] }; b.neck = { flexion: [-3, -3, -3] };
    b.hipsAt(V(0, 0.78, -0.08));
    const legs = () => SIDES.map((s) => b.step(s, { ...F, pole: pole[s] }));
    let l;
    for (let i = 0; i < 8; i++) { l = legs(); const c = b.com(); b.shift.x += -0.005 - c.x; b.shift.z += b.arch(F) - c.z; b.shift.y += (l[0].knee - 50) * 0.002; }
    l = legs();
    hands.forEach((f) => f());
    log(`колени ${l.map((k) => k.knee.toFixed(0))} ${xyz(b.joint('shin_r'))} ${xyz(b.joint('shin_l'))}; ${touches(b, ['голень r/голень l', 'бедро r/бедро l', 'стопа r/стопа l'])}`);
    return still(b, log, { levels: { calves: 1, soleus: 0.9, tibialis_anterior: 0.6, quadriceps: 0.5 } });
  },

  // Плечи подняты к ушам и отведены назад, руки свободно висят
  's663': (fig, log) => {
    const b = stand(person(fig, Girdle), { feet: FEET, hip: 0.879, spine: [0, 0, 0, -1, -1] }, log);
    for (const s of SIDES) { Object.assign(b.arm[s], { protraction: -14, elevation: 24, upward: 22 }); hang(b, s, { flexion: -4, abduction: 10, elbow: 14 }); }
    return still(b, log, { levels: { trapezius_upper: 1, trapezius_middle: 0.8, levator_scapulae: 0.8, rhomboids: 0.8, deltoid_lateral: 0.4, deltoid_posterior: 0.5 } });
  },

  // Малые круги: руки в стороны на высоте плеч
  's24': (fig, log) => {
    const b = upright(fig, log);
    wide(b, { up: 6, back: -10 });
    return still(b, log, { levels: { deltoid_lateral: 1, deltoid_anterior: 0.7, deltoid_posterior: 0.7, trapezius: 0.5, rotator_cuff: 0.4 } });
  },

  // Правая стопа приподнята и повёрнута, левая рука держится за стойку
  's20': (fig, log) => {
    const POST = { kind: 'post', x: 0.34, z: 0.3, r: 0.024, height: 1.45 }, b = person(fig);
    onLeg(b, 'l', { x: 0.05, z: 0, yaw: 6 }, 4, () => { b.spine = { flexion: 0 }; limb(b, 'r', V(-0.14, -0.8, 0.6), V(-0.02, -0.97, 0.22), V(0.42, -0.62, 0.85), V(-0.25, 0.9, 0.3)); });
    b.neck = { flexion: [6, 6, 5], rotation: -3 };
    b.grasp(gripFor(fig, POST.r, 0), ['l']);
    fist(b, 'l', { hold: V(POST.x, 1.12, POST.z), axis: V(0, -1, 0), pole: V(0.5, -1, -0.5), start: V(POST.x - 0.03, 1.12, POST.z - 0.08) }, log);
    hang(b, 'r');
    log(lows(b, ['стопа r']));
    return still(b, log, { levels: on('r', { calves: 1, soleus: 0.8, tibialis_anterior: 1, peroneus_longus: 0.8, extensor_digitorum_longus: 0.7 }), gear: [POST] });
  },

  // Боком к стене, левая ладонь на ней; прямая правая нога на махе вперёд
  's100197': (fig, log) => {
    const b = person(fig), H = openHand(fig, { spread: 4 }), W = 0.68;
    onLeg(b, 'l', { x: 0.03, z: 0, yaw: 5 }, 5, () => { b.pitch = -5; b.spine = { flexion: [2, 2, 1, 0, 0] }; limb(b, 'r', V(-0.03, -0.32, 0.95), V(-0.02, -0.25, 0.97), V(-0.05, 0.75, 0.6), V(0, 0.4, -1)); }, { z: 0.06 });
    palmOn(b, 'l', H, { p: V(W, 1.3, 0.12), n: V(-1, 0, 0), dir: V(0, 1, 0), pole: V(0, -0.5, -1), wrist: -70, twist: 0 }, log);
    hang(b, 'r', { flexion: -14, abduction: 14, elbow: 18 });
    return still(b, log, { levels: { ...on('r', { hamstring: 1, gluteus_maximus: 0.7, rectus_femoris: 0.6, iliacus: 0.6, psoas_major: 0.6 }), 'gluteus_medius@l': 0.4 }, gear: [{ kind: 'wall', x: W, z: 0.3, turn: -90, width: 1.5, height: 1.8 }] });
  },

  // Правая стопа в ладони от стены, пятка на полу, колено касается стены
  's100233': (fig, log) => {
    const b = person(fig), H = openHand(fig, { spread: 4 }), F = { x: 0.09, z: 0, yaw: 2 }, B = { x: 0.1, z: -0.5, yaw: 4, heel: 22 };
    const tip = V(0, 0, b.arch(F)).z; // только чтобы посчитать стопу
    b.pitch = 9; b.pelvis = { flexion: 0 }; b.spine = { flexion: [1, 1, 0, 0, 0] }; b.neck = { flexion: 0 };
    const toes = b.surface(piece(b, 'стопа r')); void toes; void tip;
    const place = (y, z) => { b.hipsAt(V(0, y, z)); return [b.step('r', F), b.step('l', B)]; };
    let legs = place(0.72, -0.1);
    const P = b.surface(piece(b, 'стопа r')); let far = -1; for (let i = 2; i < P.length; i += 3) far = Math.max(far, P[i]);
    const W = far + 0.1, knee = b.patch('knee r', /^(shin(_ease\d)?|thigh(_ease2)?)_r$/, (p) => p[1] > 0.38 && p[1] < 0.6);
    const r = minimize([0.7, -0.1], ([y, z]) => { place(y, z); return [(b.gap(knee, V(0, 0, -1), -W) + 0.001) * 1000, (y - 0.7) * 30]; }, [[0.6, 0.8], [-0.25, 0.1]], { iters: 40, h: 0.002 });
    legs = place(...r.x);
    log(`носок ${cm(far)}, стена ${cm(W)}, колено до стены ${(b.gap(knee, V(0, 0, -1), -W) * 1000).toFixed(1)} мм, таз ${r.x.map(cm)}, колени ${legs.map((l) => l.knee.toFixed(0) + '/' + l.miss.toFixed(0))}, заднее ${xyz(b.joint('shin_l'))}`);
    const y = b.joint('upper_arm_r').y;
    for (const s of SIDES) palmOn(b, s, H, { p: V(s === 'r' ? -0.2 : 0.2, y - 0.02, W), n: V(0, 0, -1), dir: V(s === 'r' ? 0.18 : -0.18, 1, 0), pole: V(s === 'r' ? -0.3 : 0.3, -1, -0.2) }, log);
    return still(b, log, { levels: on('r', { soleus: 1, gastrocnemius_medial: 0.8, gastrocnemius_lateral: 0.8, tibialis_anterior: 0.5 }), gear: [{ kind: 'wall', z: W, width: 0.85, height: 1.7 }] });
  },

  // Стопы на месте, руки на поясе, корпус повёрнут вправо
  's470': (fig, log) => {
    const b = upright(fig, log), F = SIDES.map((s) => onWaist(b, s, {}, log));
    b.pelvis = { rotation: -20 }; b.spine = { flexion: 0, rotation: [-8, -9, -9, -9, -8] }; b.neck = { flexion: 0, rotation: [-6, -6, -5] };
    b.steps(FEET);
    F.forEach((f) => f());
    log(touches(b, ['кисть r/корпус', 'кисть l/корпус', 'предплечье l/корпус', 'предплечье r/корпус']));
    return still(b, log, { levels: { obliques: 1, latissimus_dorsi: 0.8, lower_back: 0.6 } });
  },

  // Ладони в замке над головой вывернуты к потолку, руки тянутся вверх
  's529': (fig, log) => {
    const b = upright(fig, log, { spine: [0, 0, -1, -1.5, -1.5] }), G = clasp(fig, OPEN);
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 2, elevation: 16 });
    const S = b.joint('upper_arm_r');
    lockHands(b, G, { c: V(0, S.y + 0.515, S.z + 0.03), z: V(0, -1, 0.1), y: V(0, 0.1, 1), pole: V(-1, 0, 0.3), wrist: -60 }, log);
    log(touches(b, ['кисть r/кисть l', 'кисть r/голова']));
    return still(b, log, { levels: { abs: 1, obliques: 0.8, latissimus_dorsi: 0.8, erector_spinae: 0.5, deltoid_anterior: 0.4 } });
  },

  // Свободный наклон: верх тела висит, руки держатся за противоположные локти
  's100167': (fig, log) => {
    const b = person(fig), F = { x: 0.1, z: 0, yaw: 5 };
    b.pitch = 98; b.spine = { flexion: [9, 11, 12, 12, 9] }; b.neck = { flexion: [15, 13, 9] };
    b.hipsAt(V(0, 0.8, -0.06));
    const span = legSpan(b, 16), A = ankles(b, { r: F, l: F });
    let legs;
    for (let i = 0; i < 8; i++) { legs = b.steps(F); b.shift.z += b.arch(F) - 0.005 - b.com().z; const h = b.joint('thigh_r'); b.shift.y += A.r.y + Math.sqrt(span ** 2 - (h.x - A.r.x) ** 2 - (h.z - A.r.z) ** 2) - h.y; }
    legs = b.steps(F);
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 12, elevation: 8 });
    // плечи висят отвесно, предплечья — поперёк: правое чуть ниже и впереди левого
    const E = {};
    for (const s of SIDES) { const k = s === 'r' ? -1 : 1, d = s === 'r' ? 1 : -1, S = b.joint('upper_arm_' + s), w = V(k * -0.055, S.y - 0.27 - 0.034 * d, S.z + 0.12 + 0.012 * d); b.aimAt(s, w, V(k, -0.55, 0), s === 'r' ? -80 : -80); E[s] = b.joint('forearm_' + s); }
    const grab = (s) => {
      const o = s === 'r' ? 'l' : 'r', k = s === 'r' ? 1 : -1, h = b.hand(o), n = V(0, s === 'r' ? -1 : 0.25, s === 'r' ? 0.35 : 1).normalize(); // правая ладонь ложится на левый локоть снизу, левая — на правый спереди
      const to = h.elbow.clone().lerp(h.wrist, 0.05).addScaledVector(n, 0.04), pole = V(-k, -0.5, 0);
      const held = lay(b, s, { host: new RegExp(`^(upper_arm|forearm|radius)(_ease\\d)?_${o}`), hold: 'forearm_' + o, to, n, dir: V(k, 0.25, 0), pole, flex: [30, 35], thumb: [0, 25, 10], near: [0.25, 0.1, 0.2] }, log);
      return () => touch(b, s, held, { pole });
    };
    const start = Object.fromEntries(SIDES.map((s) => [s, { ...b.arm[s] }]));
    for (let i = 0; i < 3; i++) for (const s of ['l', 'r']) { b.arm[s] = { ...start[s] }; grab(s); }
    log(`колени ${legs.map((l) => l.knee.toFixed(0))}, плечо ${xyz(b.joint('upper_arm_r'))}, локти ${xyz(b.joint('forearm_r'))} ${xyz(b.joint('forearm_l'))}; ${touches(b, ['предплечье r/предплечье l', 'кисть r/предплечье l', 'кисть l/предплечье r', 'кисть r/плечо l', 'кисть l/плечо r', 'предплечье l/голова', 'предплечье r/голень r', 'предплечье l/голень l', 'голова /голень r'])}; ${lows(b, ['голова', 'предплечье r'])}`);
    return still(b, log, { levels: { hamstring: 1, lower_back: 1, calves: 0.4, gluteal: 0.4, upper_back: 0.4 } });
  },

  // Правая нога впереди прямая на пятке, левая согнута; ремень от правой стопы к обеим рукам
  's769': (fig, log) => {
    const slant = 8, b = new Body(fig, { ...gripFor(fig, 0.0125, slant, log), slant }), L = { x: 0.1, z: -0.13, yaw: 8 }, heel = b.heelOn('r', { x: 0.09, z: 0.33, up: 30 });
    b.pitch = 50; b.pelvis = {}; b.spine = { flexion: [3, 4, 4, 3, 2] }; b.neck = { flexion: [-3, -3, -3] };
    const legs = () => [b.legTo('r', { ...heel, pole: V(0, 1, 0.8) }), b.step('l', L)];
    b.hipsAt(V(0, 0.76, -0.1));
    const span = legSpan(b, 5);
    let l;
    for (let i = 0; i < 6; i++) { l = legs(); const h = b.joint('thigh_r'); b.shift.y += heel.p.y + Math.sqrt(span ** 2 - (h.x - heel.p.x) ** 2 - (h.z - heel.p.z) ** 2) - h.y; }
    l = legs();
    const ring = footRing(b, 'r', { above: 0.012 }), toe = b.joint('toes_r'), S = b.joint('upper_arm_r'), to = V(-0.09, toe.y, toe.z), line = S.clone().setX(-0.09).sub(to);
    const hold = to.clone().addScaledVector(line, 0.42).add(V(-0.055, 0, -0.03)), pole = V(-0.6, -0.2, -1), axis = V(-1, -0.15, 0.2);
    for (const s of ['r', 'l']) { Object.assign(b.arm[s], { protraction: 6, elevation: 0 }); fist(b, s, { hold: s === 'r' ? hold : flip(hold).add(V(-0.12, 0, 0)), axis: s === 'r' ? axis : flip(axis), pole: s === 'r' ? pole : flip(pole) }, log); }
    const band = strap('band', [{ fist: 'r' }, ring, { fist: 'l' }], { width: 0.04, loop: false, tight: 1.05 }), T = band.tracks(b.world());
    log(`колени ${l.map((k) => k.knee.toFixed(0) + '/' + k.miss.toFixed(0))}, цт ${xyz(b.com())}, стопа ${xyz(toe)}, плечо ${xyz(S)}`);
    return still(b, log, { levels: on('r', { hamstring: 1, gastrocnemius_medial: 1, gastrocnemius_lateral: 1, soleus: 0.6 }), tracks: T, grips: 'rl', gear: (tracks) => [band.gear(tracks, log)] });
  },

  // Руки в замке за спиной, прямые и подняты назад
  's753': (fig, log) => {
    const b = upright(fig, log, { spine: [0, -1, -3, -4, -3], neck: [1, 1, 1], lean: 6 }), G = clasp(fig, {}), a = rad(44);
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: -16, elevation: 2 });
    const S = b.joint('upper_arm_r'), z = V(0, -Math.cos(a), -Math.sin(a)), y = V(0, -Math.sin(a), Math.cos(a));
    lockHands(b, G, { c: S.clone().setX(0).addScaledVector(z, 0.572), z, y, pole: V(-1, 0.25, -0.35) }, log);
    log(touches(b, ['кисть r/кисть l', 'кисть r/корпус', 'предплечье r/корпус']));
    return still(b, log, { levels: { biceps: 1, brachialis: 0.6, deltoid_anterior: 0.8, pectoralis_major_clavicular: 0.6, pectoralis_major_sternocostal: 0.6 } });
  },

  // Локти один над другим на высоте плеч, предплечья обвиты, ладони вместе
  's100156': (fig, log) => {
    const b = upright(fig, log, { spine: [0, 0, 1, 1, 1] }), H = openHand(fig, { spread: -2, curl: [2, 4, 4] });
    for (const s of SIDES) { b.fingers[s] = H.fingers; Object.assign(b.arm[s], { protraction: 26, elevation: 4 }); }
    const S = b.joint('upper_arm_r'), P = {
      r: { e: V(0, S.y - 0.085, S.z + 0.2), w: V(-H.lift - 0.002, S.y + 0.16, S.z + 0.285), pole: V(0.4, -1, 0), dir: V(0, 1, -0.2) },
      l: { e: V(-0.055, S.y + 0.02, S.z + 0.16), w: V(H.lift + 0.002, S.y + 0.2, S.z + 0.215), pole: V(-0.4, -1, 0), dir: V(0, 1, 0.2) },
    };
    for (const s of ['l', 'r']) {
      const { e, w, pole, dir } = P[s], q = H.turn(V(-1, 0, 0), dir), Q = s === 'r' ? q : flipQ(q);
      b.aimAt(s, w, pole, -60);
      const r = b.reach(s, (h) => [at(h.wrist, w, 500), at(h.elbow, e, 300), facing(h.m, Q, 6)], { iters: 300, stiff: 0.3, lim: { hand: [-70, 60], deviation: [-30, 34] } }), tilt = b.plant(s, Q);
      log(`${s}: ошибка ${r.error.toFixed(1)}, доворот ${tilt.toFixed(0)}, локоть ${xyz(b.joint('forearm_' + s))} надо ${xyz(e)}, запястье ${xyz(b.joint('hand_' + s))} надо ${xyz(w)}, ${b.text(s)}`);
    }
    log(touches(b, ['кисть r/кисть l', 'предплечье r/предплечье l', 'плечо r/плечо l', 'предплечье r/плечо l', 'предплечье l/плечо r', 'плечо r/корпус', 'плечо l/корпус', 'кисть r/предплечье l', 'кисть l/предплечье r']));
    return still(b, log, { levels: { trapezius_middle: 1, trapezius_upper: 0.6, rhomboids: 1, deltoid_posterior: 0.9, infraspinatus: 0.5, teres_minor: 0.5 } });
  },

  // Лёжа на спине у дверного проёма: правая прямая нога стоит вдоль косяка, левая проходит через проём
  's100169': (fig, log) => {
    const b = person(fig), M = { kind: 'mat', width: 0.7, length: 1.1, thick: 0.012 }, T = 0.012;
    supine(b, T, -0.5);
    const h = b.joint('thigh_r'), u = V(-0.02, 1, 0.055), foot = V(-0.04, 0.1, -1);
    limb(b, 'r', u, V(-0.02, 1, 0.1), foot, V(0, -1, 0));
    limb(b, 'l', V(0.09, -0.05, 1), V(0.05, -0.075, 1), V(0.25, 1, 0.3), V(0, 0.2, -1));
    const low = b.gap(b.patch('heel l', /^(foot|toes)_l$/), Y, 0.002); // пятка левой ноги на полу
    limb(b, 'l', V(0.09, -0.05 - low / 0.82, 1), V(0.05, -0.075 - low / 0.82, 1), V(0.25, 1, 0.3), V(0, 0.2, -1));
    const P = b.surface(b.patch('leg r', /^(thigh|shin|foot|toes|pelvis).*(_r|s)$/)); let far = -1; for (let i = 0; i < P.length; i += 3) if (P[i] < -0.0) far = Math.max(far, P[i + 2]);
    for (const s of SIDES) b.setArm(s, { flexion: -6, abduction: 26, elbow: 16, supination: -150 });
    for (const s of SIDES) for (let i = 0; i < 12; i++) { const g = b.gap(b.patch('arm ' + s, new RegExp(`^(upper_arm|forearm|radius|hand|index|middle|ring|little|thumb).*_${s}$`)), Y, 0.001); if (Math.abs(g) < 0.001) break; b.setArm(s, { flexion: (b.flex ??= {})[s] = (b.flex[s] ?? -6) - g * 60, abduction: 26, elbow: 16, supination: -150 }); }
    log(`нога до z ${cm(far)}, пятка левой ${(low * 1000).toFixed(0)} мм; ${lows(b, ['кисть r', 'кисть l', 'стопа l', 'голень l', 'корпус', 'голова'])}`);
    const z = far + 0.0125, w = b.joint('foot_r');
    return still(b, log, { levels: on('r', { hamstring: 1, gastrocnemius_medial: 0.7, gastrocnemius_lateral: 0.7 }), gear: [{ ...M, z: -0.57 }, { kind: 'doorway', z, x: [-0.62, w.x + 0.105, 0.78, 0.98], height: 2.02, top: 1.9, thick: 0.1 }] });
  },

  // Предплечье отвесно прижато к косяку на высоте плеча, корпус отворачивается от руки
  's100150': (fig, log) => {
    const b = person(fig), H = openHand(fig, { spread: 4 }, log), W = 0.2, n = V(0, 0, -1);
    b.yaw = 26; b.pitch = 3; b.spine = { flexion: 0, rotation: 2 }; b.neck = { flexion: 0, rotation: 4 };
    b.hipsAt(V(0.06, 0.857, 0.05));
    const legs = [b.step('l', { x: 0.17, z: 0.2, yaw: -20 }), b.step('r', { x: 0.06, z: -0.2, yaw: -2, heel: 14 })];
    Object.assign(b.arm.r, { protraction: -12, elevation: 0 });
    const S = b.joint('upper_arm_r'), E = V(S.x - 0.25, S.y - 0.005, W - 0.045), p = V(E.x, E.y + 0.247, W - H.lift), q = H.turn(n, Y), flesh = b.patch('flesh', /^(forearm|radius|ulna)(_ease\d)?_r/);
    log(`плечо ${xyz(S)} до локтя ${cm(S.distanceTo(E))}`);
    b.fingers.r = H.fingers;
    b.aimAt('r', p, V(-0.6, -1, -0.5), -60);
    let r;
    for (let i = 0; i < 4; i++) { r = planted(b, 'r', { p, q, pole: null, wrist: 0, rest: (h) => [(h.elbow.z - E.z) * 1000, (h.elbow.y - E.y) * 200, (h.elbow.x - p.x) * 300] }, { iters: 150 }); const g = b.gap(flesh, n, -W); E.z += g + 0.002; log(`предплечье до косяка ${(g * 1000).toFixed(1)}`); }
    hang(b, 'l');
    log(`ошибка ${r.error.toFixed(1)}, доворот ${r.tilt.toFixed(0)}, локоть ${xyz(b.joint('forearm_r'))}, запястье ${xyz(b.joint('hand_r'))}/${xyz(p)}, ${b.text()}, ноги ${legs.map((l) => l.knee.toFixed(0) + '/' + l.miss.toFixed(0))}`);
    return still(b, log, { levels: on('r', { subscapularis: 1, pectoralis_major_clavicular: 0.8, pectoralis_major_sternocostal: 0.8, pectoralis_major_abdominal: 0.6, deltoid_anterior: 0.8 }), gear: [{ kind: 'doorway', z: W + 0.012, x: [p.x - 0.42, p.x + 0.075, p.x + 0.95, p.x + 1.2], height: 2.2, top: 2.0, thick: 0.1, trim: 0.15 }] });
  },

  // Правая рука тянется поперёк груди, левая держит её за запястье
  's678': (fig, log) => {
    const b = upright(fig, log), a = rad(38), d = V(Math.cos(a), -0.12, Math.sin(a)).normalize(), back = V(Math.sin(a), 0, -Math.cos(a));
    Object.assign(b.arm.r, { protraction: 20, elevation: -4 });
    for (let i = 0; i < 2; i++) b.aim('r', { u: d, m: V(0, Math.SQRT1_2, 0).addScaledVector(back, Math.SQRT1_2), bend: 6, twist: 0 });
    const h = b.hand('r'), ax = h.wrist.clone().sub(h.elbow).normalize(), pole = V(1, -0.8, -0.1), n = V(-ax.z, 0, ax.x).multiplyScalar(0.8).addScaledVector(Y, 0.55);
    n.addScaledVector(ax, -n.dot(ax)).normalize();
    b.setArm('l', { flexion: 40, abduction: 30, elbow: 120, supination: -60 });
    Object.assign(b.arm.l, { protraction: 2, elevation: 0 });
    const to = h.elbow.clone().lerp(h.wrist, 0.84).addScaledVector(n, 0.03);
    lay(b, 'l', { host: /^(forearm|radius|hand)(_ease\d)?_r/, hold: 'forearm_r', to, n, dir: V(-0.75, 0.3, 0.35), pole, flex: [40, 42], thumb: [5, 30, 15], near: [0.2, 0.1, 0.12] }, log);
    log(`запястье ${xyz(h.wrist)}; ${touches(b, ['кисть l/предплечье r', 'предплечье l/корпус', 'плечо r/корпус', 'кисть r/плечо l', 'кисть r/кисть l', 'предплечье l/кисть r'])}`);
    return still(b, log, { levels: on('r', { deltoid_posterior: 1, rhomboids: 0.8, trapezius_middle: 0.8, infraspinatus: 0.6, teres_minor: 0.6 }) });
  },

  // Стоит на левой ноге и обеими руками подтягивает правое колено к груди
  's100200': (fig, log) => {
    const b = person(fig);
    onLeg(b, 'l', { x: 0.03, z: 0, yaw: 5 }, 4, () => { b.pitch = 3; b.pelvis = { flexion: -6 }; b.spine = { flexion: [3, 3, 2, 1, 0] }; limb(b, 'r', V(0.02, 0.5, 0.86), V(0.02, -1, -0.12), V(0, -0.35, 1), Y); });
    const K = b.joint('shin_r'), A = b.joint('foot_r'), v = A.clone().sub(K).normalize();
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 14, elevation: -4 });
    const grab = (s) => {
      const k = s === 'r' ? -1 : 1, n = V(k * 0.75, 0.05, 0.75).normalize(), pole = V(k, -1, -0.4), low = s === 'r' ? 0.055 : 0.095;
      b.setArm(s, { flexion: 50, abduction: 15, elbow: 40, supination: -60 });
      lay(b, s, { host: s === 'r' ? /^(shin|thigh)(_ease\d)?_r/ : /^((shin|thigh)(_ease\d)?|hand|(index|middle|ring|little|thumb)_0\d)_r/, hold: 'shin_r', to: K.clone().addScaledVector(v, low).addScaledVector(n, 0.055), n, dir: V(-k, -0.1, 0.55), pole, flex: [30, 30], thumb: [0, 20, 10], near: [0.15, 0.08, 0.1] }, log);
    };
    grab('r'); grab('l');
    log(`колено ${xyz(K)}, плечо ${xyz(b.joint('upper_arm_r'))}; ${touches(b, ['кисть r/голень r', 'кисть l/голень r', 'кисть l/кисть r', 'бедро r/корпус', 'предплечье r/бедро r', 'предплечье l/бедро r'])}`);
    return still(b, log, { levels: { ...on('r', { gluteus_maximus: 1, hamstring: 0.8 }), ...on('l', { quadriceps: 0.4, gluteus_medius: 0.4 }) } });
  },

  // Стоит на левой ноге, правая рука притягивает правую стопу к ягодице
  's100201': (fig, log) => {
    const b = person(fig);
    onLeg(b, 'l', { x: 0.03, z: 0, yaw: 5 }, 4, () => { b.pitch = 1; b.pelvis = { flexion: -3 }; b.spine = { flexion: [1, 1, 0, 0, 0] }; limb(b, 'r', V(-0.05, -1, -0.06), V(-0.04, 0.8, -0.5), V(-0.02, 0.8, -0.6), V(0, -0.6, -0.8)); });
    Object.assign(b.arm.r, { protraction: -8, elevation: 0 });
    b.setArm('r', { flexion: -30, abduction: 12, elbow: 40, supination: -60 });
    const A = b.joint('foot_r'), T = b.joint('toes_r'), along = T.clone().sub(A).normalize(), up = V(0, along.z, -along.y).normalize(); // up — наружу от тыла стопы
    log(`голеностоп ${xyz(A)}, носок ${xyz(T)}, таз ${xyz(b.hips())}`);
    const pole = V(-0.6, 0.1, -1);
    lay(b, 'r', { host: /^(foot|toes|shin(_ease\d)?)_r/, hold: 'foot_r', to: A.clone().lerp(T, 0.65).addScaledVector(up, 0.04), n: up, dir: along.clone().multiplyScalar(-1).add(V(0.45, 0, 0)), pole, twist: 0, flex: [12, 18], firm: 1.5, thumb: [0, 25, 10], near: [0.15, 0.08, 0.1] }, log);
    { const h = b.hand('r'); log(`ладонь смотрит ${xyz(h.palm)}, надо ${xyz(up.clone().negate())}; запястье ${xyz(h.wrist)}, локоть ${xyz(h.elbow)}, плечо ${xyz(h.shoulder)}`); }
    hang(b, 'l', { flexion: 16, abduction: 16, elbow: 22 });
    log(`${touches(b, ['кисть r/стопа r', 'стопа r/корпус', 'голень r/бедро r', 'стопа r/бедро r', 'кисть r/корпус', 'предплечье r/корпус'])}`);
    return still(b, log, { levels: on('r', { ...THIGH, iliacus: 0.6, psoas_major: 0.6, sartorius: 0.5 }) });
  },

  // Лёжа на животе, руки в стороны; согнутая правая нога переброшена через тело влево
  's100227': (fig, log) => {
    const T = 0.012, b = person(fig), H = openHand(fig, { spread: 3 });
    b.pitch = 90; b.pelvis = { rotation: -62 }; b.spine = { flexion: [-3, -3, -3, -2, 0], rotation: [13, 13, 13, 12, 9] }; b.neck = { flexion: [-4, -5, -6], rotation: [20, 20, 20] };
    const chest = b.patch('chest front', /^(spine_0[345]|clavicle|scapula)/, (p, n) => n[2] > 0.3 && p[1] > 1.1), lowHip = b.patch('low hip', /^(pelvis|thigh(_ease1)?_l|spine_01)$/), skull = b.patch('skull', /^head/);
    // грудь и нижнее бедро лежат на коврике
    let r = minimize([90, 0], ([p, roll]) => { b.pitch = p; b.pelvis.side_bend = roll; const c = b.gap(chest, Y, 0), h = b.gap(lowHip, Y, 0); return [(c - h) * 1000, roll * 2]; }, [[70, 112], [-10, 10]], { iters: 40, h: 0.05 });
    b.pitch = r.x[0]; b.pelvis.side_bend = r.x[1];
    b.hipsAt(V(0, 0, -0.25)); b.shift.y += T - 0.008 - b.gap(chest, Y, 0);
    const h = b.joint('thigh_l'), k = V(0.05, 0, -1);
    limb(b, 'l', V(0.05, -0.07, -1), V(0.05, -0.03, -1), V(0.3, -0.35, -1), V(-0.8, 0.5, 0.2)); void k;
    // голова лежит щекой на коврике
    { const f = bisect((v) => { b.neck.flexion = v; return b.gap(skull, Y, T) + 0.003; }, -10, 16); log(`шея ${f.toFixed(1)}, голова ${(b.gap(skull, Y, T) * 1000).toFixed(0)}`); }
    // правая: бедро отведено назад, стопа касается пола слева от таза
    const R = b.joint('thigh_r'), leg = b.legTo('r', { p: V(0.58, 0.085, -0.22), q: footTurn(b, 'r', V(-0.7, 0.55, -0.25), V(0.5, -0.45, 0.75)), pole: V(0.35, 0.5, -1) });
    b.shift.y += 0;
    log(`наклон ${r.x.map((v) => v.toFixed(1))} ошибка ${Math.sqrt(r.cost).toFixed(1)}, бёдра ${xyz(R)} ${xyz(h)}, колено ${leg.knee.toFixed(0)}/${leg.miss.toFixed(0)} ${xyz(b.joint('shin_r'))}`);
    for (const s of SIDES) {
      const k = s === 'r' ? -1 : 1, S = b.joint('upper_arm_' + s);
      palmOn(b, s, H, { p: V(S.x + k * 0.478, 0.004, S.z + 0.03), n: Y, dir: V(k, 0, 0.12), pole: V(0, 0.4, -1), wrist: -10 }, log);
    }
    log(lows(b, ['голова', 'корпус', 'бедро l', 'голень l', 'стопа l', 'стопа r', 'голень r', 'кисть r', 'кисть l', 'предплечье r', 'предплечье l', 'плечо l'], T));
    return still(b, log, { levels: { ...on('r', { ...THIGH, iliacus: 0.9, psoas_major: 0.9, gluteus_maximus: 0.7 }), lower_back: 0.8, obliques: 0.6, pectoralis_major_sternocostal: 0.4 }, gear: [{ kind: 'mat', width: 0.66, length: 1.83, thick: T, z: -0.17 }] });
  },
};
