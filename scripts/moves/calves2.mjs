// Подъёмы на носки и упражнения для стоп: без веса, сидя, с лентой, у стены и прыжки на носках.
import { V, lerp, round, s5, tempo } from './lib/kit.mjs';
import { Body, SIDES, Y, Z, along, at, cm, elbowTo } from './lib/body.mjs';
import { gripFor } from './lib/grip.mjs';
import { elbowOnly, onThigh, square } from './lib/base.mjs';
import { cycle } from './lib/cycle.mjs';
import { KNURL, dumbbells } from './lib/elbow.mjs';
import { dress, openHand, planted } from './lib/hands.mjs';
import { OVER } from './lib/hang.mjs';
import { lay, touch } from './lib/stretch-touch.mjs';
import { barOnBack } from './lib/calves-bar.mjs';
import { RAISE, SITTING, STANDING, ankleAt, onBall } from './lib/calves-raise.mjs';
import { holdUp, onLapBar, onThighEnd, seatBench, seated } from './lib/calves2-seat.mjs';
import { F, MAT, footRing, longLeg, sitDown } from './lib/calves2-mat.mjs';
import { FPS, curve, hopper, leap, legText, loop, rise, balance, foot as footAt } from './lib/jumps-air.mjs';
import { strap } from './lib/bands-ring.mjs';
import { heelDown, onHeel, settle, settleOne, topOf } from './lib/calves2-stand.mjs';

/** Где центр тяжести от суставов пальцев: на всей стопе — над её серединой, на носках — над пальцами. */
const FLAT = -0.05, TOES = 0.005;
/** Мышцы, которые поднимают носок. */
const SHIN = { tibialis_anterior: 1, extensor_digitorum_longus: 0.6, extensor_hallucis_longus: 0.6 };

/** Свободная кисть: пальцы мягко согнуты. */
const LOOSE = {
  index_01: { flexion: 22, spread: -2 }, index_02: { flexion: 32 }, index_03: { flexion: 16 }, middle_01: { flexion: 28, spread: -3 }, middle_02: { flexion: 36 }, middle_03: { flexion: 18 },
  ring_01: { flexion: 32, spread: -4 }, ring_02: { flexion: 38 }, ring_03: { flexion: 18 }, little_01: { flexion: 34, spread: -5 }, little_02: { flexion: 38 }, little_03: { flexion: 18 },
  thumb_01: { flexion: 4, abduction: 12, rotation: 8 }, thumb_02: { flexion: 14 }, thumb_03: { flexion: 16 },
};

/** Крайние положения для проверки. */
const report = (b, log, pose, names = { 1: 'наверху', 0: 'внизу' }) => { for (const [k, name] of Object.entries(names)) { const r = pose(+k), P = b.surface(b.patch('soles', /^(foot|toes)_r/)); let low = 1; for (let i = 1; i < P.length; i += 3) low = Math.min(low, P[i]); log(`${name}: колено ${r.knee.toFixed(1)}°, не достаёт ${r.miss.toFixed(1)} мм, голеностоп ${ankleAt(b, r.tilt).toFixed(0)}°, таз ${b.hips().toArray().map(cm).join(' ')}, пятка ${cm(b.fig.anchor(b.world(), 'heel_r').y)} см от пола, низ стопы ${cm(low)}, центр тяжести ${b.com().toArray().map(cm).join(' ')}`); } };

/** Кисть на поясе: ладонь на боку таза, пальцы вперёд и чуть вниз. Дальше она едет вместе с тазом. */
function onWaist(b, s, { wrist = -45 }, log) {
  const k = s === 'r' ? 1 : -1, h = b.joint('thigh_' + s), pole = V(-k, 0, -0.25);
  const held = lay(b, s, { host: /^(pelvis|spine|thigh)/, hold: 'pelvis', to: V(h.x - k * 0.065, h.y + 0.165, h.z), n: V(-k, 0.36, 0), dir: V(k * 0.2, -0.35, 1), thumb: [-10, 50, 5], flex: [12, 22], pole, wrist }, log);
  b.fingers[s] = held.fingers;
  return () => touch(b, s, held, { pole, iters: 40, wrist });
}

export const moves = {
  // На полу, без снаряда: пятки поднимаются, руки на поясе
  'calf-raise': (fig, log) => {
    const b = new Body(fig), place = { x: 0.105, z: 0, y: 0, yaw: 7 };
    b.pitch = 1; b.setArms({ flexion: 0, abduction: 8, elbow: 12, supination: -80 });
    let top = 40;
    const stand = (k, tilt = top * k) => ({ ...settle(b, onBall(fig, place, tilt), { knee: 5, over: lerp(FLAT, TOES, Math.min(1, k * 1.6)) }), tilt });
    top = topOf(b, -43, (t) => stand(1, t));
    stand(0);
    // кисти ложатся на пояс в спокойной стойке; таз и корпус дальше друг относительно друга не двигаются
    const calm = new Body(fig);
    calm.pitch = 1; calm.setArms({ flexion: 0, abduction: 8, elbow: 12, supination: -80 });
    onWaist(calm, 'r', { wrist: -20 }, log);
    b.fingers.r = b.fingers.l = calm.fingers.r; b.arm.r = calm.arm.r; b.mirror('r', ['arm']);
    report(b, log, stand);
    return cycle(b, log, { rhythm: RAISE, levels: STANDING, pose: (k) => { stand(k); }, gear: () => [] });
  },

  // Правая нога на краю подставки, левая согнута сзади; левая ладонь на стене держит равновесие
  'single-leg-calf-raise': (fig, log) => {
    const BLOCK = { kind: 'calfblock', y: 0.1, z: 0, width: 0.5, deep: 0.26 }, W = { kind: 'wall', z: 0.47, width: 1.05, height: 1.86 };
    const b = new Body(fig), H = openHand(fig, { spread: 4 }, log), place = { x: 0.05, z: 0.004, y: BLOCK.y, yaw: 4 };
    dress(b, H, ['l']);
    b.pitch = 2;
    b.setArms({ flexion: 0, abduction: 8, elbow: 12, supination: -80 });
    const free = () => { b.leg.l = { thigh: { flexion: 6, abduction: 1, rotation: 0 }, shin: { flexion: 72 }, foot: { dorsiflexion: -24 }, toes: {} }; };
    const at0 = (tilt) => ({ ...settleOne(b, onBall(fig, place, tilt), { knee: 5, x: -place.x, over: place.z + 0.006, free }), tilt });
    const top = topOf(b, -43, at0), low = topOf(b, 24, at0), stand = (k) => at0(lerp(low, top, k));
    stand(0.5);
    const waist = onWaist(b, 'r', {}, log);
    const sh = b.joint('upper_arm_l'), q = H.turn(Z.clone().negate(), V(0.12, 1, 0)), ql = q.clone().set(q.x, -q.y, -q.z, q.w), p = V(sh.x + 0.03, sh.y - 0.02, W.z - H.lift), pole = V(0.5, -1, -0.2);
    const wall = (iters) => planted(b, 'l', { p, q: ql, pole }, { iters });
    b.aimAt('l', p, pole, -80); wall(150);
    report(b, log, stand);
    for (const k of [0, 1]) { stand(k); const r = wall(80), w = waist(); log(`${k}: рука на стене: ошибка ${r.error.toFixed(1)}, довёрнута на ${r.tilt.toFixed(0)}°, ${b.text('l')}; на поясе ${w.error.toFixed(1)}, ${w.tilt.toFixed(0)}°`); }
    return cycle(b, log, { rhythm: RAISE, levels: { 'gastrocnemius_medial@r': 1, 'gastrocnemius_lateral@r': 1, 'soleus@r': 0.7 }, pose: (k) => { stand(k); wall(30); waist(); }, gear: () => [BLOCK, W] });
  },

  // Низкая подставка: внизу пятки касаются пола
  'dumbbell-block-calf-raise': (fig, log) => {
    const BLOCK = { kind: 'toeboard', y: 0.05, z: 0, width: 0.62, deep: 0.24 };
    const b = new Body(fig, { ...gripFor(fig, KNURL, 6, log), slant: 6 }), place = { x: 0.112, z: 0.004, y: BLOCK.y, yaw: 3 };
    b.pitch = 1;
    const u = V(-0.2, -1, -0.07).normalize(), arm = { u, m: square(u, Z), bend: 10, twist: 4 };
    b.aim('r', arm); elbowOnly(b, 'r', arm); b.mirror('r', ['arm']);
    const load = () => ['r', 'l'].map((s) => [0.16, b.hand(s).hold]), at0 = (tilt, k = 1) => ({ ...settle(b, onBall(fig, place, tilt), { knee: 5, over: lerp(FLAT + 0.01, TOES, Math.min(1, k * 1.4)), load }), tilt });
    const low = heelDown(b, place), top = topOf(b, -43, at0), stand = (k) => at0(lerp(low, top, k), k);
    log(`подошва от ${low.toFixed(0)}° до ${top.toFixed(0)}°`);
    report(b, log, stand);
    return cycle(b, log, { rhythm: RAISE, levels: STANDING, grips: 'r', pose: (k) => { stand(k); }, gear: (frames) => [...dumbbells(12)(b, frames), BLOCK] });
  },

  // Штанга на спине: вверх по очереди идут пятки и носки; повтор начинается на пятках — этим он отличается от обычного подъёма
  'barbell-calf-and-heel-raise': (fig, log) => {
    const half = 0.32, b = new Body(fig, { slant: 20 }), place = { x: 0.14, z: 0, y: 0, yaw: 9 }, UP = 17;
    b.pitch = 6; b.spine = { flexion: [0, 0, -1, -1, 0] }; b.neck = { flexion: [-2, -2, -1] };
    b.setArms({ flexion: -30, abduction: 40, rotation: -60, elbow: 125, supination: -150 });
    const own = barOnBack(b, { half }, log).sub(b.shift).applyQuaternion(b.turn().invert()), bar = () => own.clone().applyQuaternion(b.turn()).add(b.shift).setX(0), load = () => [[0.6, bar()]];
    const flat = onBall(fig, place, 0), back = onHeel(b, flat, UP).rest + 0.012, MID = -0.065;
    let top = 40;
    /** k: 1 — на носках, 0 — на всей стопе, −1 — на пятках. */
    const stand = (k) => {
      const up = Math.max(0, k), dn = Math.max(0, -k), e = dn;
      b.pitch = 6 + 5 * e;
      return { ...settle(b, dn ? onHeel(b, flat, UP * dn, 12 * dn) : onBall(fig, place, top * up), { knee: 6 + 4 * e, over: dn ? lerp(MID, back, e) : lerp(MID, TOES, up), load }), tilt: top * up - UP * dn };
    };
    top = topOf(b, -42, (t) => { top = t; stand(1); });
    log(`пятка касается пола в z ${cm(back - 0.012)}`);
    report(b, log, stand, { 1: 'на носках', 0: 'на всей стопе', '-1': 'на пятках' });
    const R = [['heels', 0.6, -1, -1], ['flat', 1.4, -1, 0], ['rest', 0.3, 0, 0], ['up', 1.2, 0, 1], ['top', 0.6, 1, 1], ['down', 1.6, 1, 0], ['touch', 0.3, 0, 0], ['toes', 1.2, 0, -1]], T = tempo(R.map(([id, dur]) => ({ id, dur })));
    const level = (t) => { let x = t % T.total; for (const [, dur, a, c] of R) { if (x < dur) return lerp(a, c, s5(x / dur)); x -= dur; } return -1; };
    return cycle(b, log, { rhythm: T, levels: { ...STANDING, tibialis_anterior: 0.8, extensor_digitorum_longus: 0.5 }, pose: (_, t) => { stand(level(t)); const p = bar(); return { at: { r: b.hand('r').hold.clone().setY(p.y).setZ(p.z) }, tracks: { bar: [round(p.y), round(p.z)] } }; }, gear: () => [{ kind: 'barbell', plates: [15] }] });
  },

  // Спина у стены, пятки стоят впереди и не двигаются, вверх идут носки
  'tibialis-raise': (fig, log) => {
    const W = { kind: 'wall', z: 0, turn: 180, width: 1.05, height: 1.86 }, b = new Body(fig), H = openHand(fig, { spread: 4, curl: [2, 3, 3] }, log), place = { x: 0.1, z: 0.52, y: 0, yaw: 5 }, UP = 27;
    dress(b, H);
    b.pitch = -1; b.spine = { flexion: [1, 0, 0, 1, 1] }; b.neck = { flexion: [2, 2, 2] };
    const rear = b.patch('rear', /^(pelvis|spine|scapula|clavicle|thigh)/), flat = onBall(fig, place, 0);
    let hips = 0.13;
    const stand = (k) => ({ ...settle(b, onHeel(b, flat, UP * k, 10 * k), { knee: 3, hips }), tilt: -UP * k });
    stand(0);
    for (let i = 0; i < 3; i++) { hips -= b.gap(rear, Z, 0) + 0.006; stand(0); }
    // ладони прижаты к стене у бёдер, пальцы вниз
    const h = b.joint('thigh_r'), p = V(h.x - 0.2, h.y + 0.05, H.lift), q = H.turn(Z, V(-0.16, -1, 0)), pole = V(-0.8, 0, -0.1), own = p.y - b.hips().y;
    b.setArm('r', { flexion: -5, abduction: 22, elbow: 14, supination: -150 });
    const arms = (iters) => { p.y = b.hips().y + own; const r = planted(b, 'r', { p, q, pole, wrist: 0 }, { iters }); b.mirror('r', ['arm']); return r; };
    const r = arms(200);
    log(`таз в ${cm(hips)} см от стены, рука: ошибка ${r.error.toFixed(1)}, довёрнута на ${r.tilt.toFixed(0)}°, ${b.text()}, ладонь до стены ${cm(b.gap(b.patch('hand', /^(hand|index|middle|ring|little|thumb).*_r$/), Z, 0))}`);
    report(b, log, stand);
    return cycle(b, log, { rhythm: tempo([{ id: 'top', dur: 0.7 }, { id: 'down', dur: 1.6 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1 }]), levels: SHIN, pose: (k) => { stand(k); arms(20); }, gear: () => [W] });
  },

  // Гантели стоят торцом на бёдрах у коленей, руки держат их за рукояти
  'seated-dumbbell-calf-raise': (fig, log) => {
    const BLOCK = { kind: 'calfblock', y: 0.1, z: 0.49, width: 0.56, deep: 0.28 }, slant = 6;
    const b = new Body(fig, { ...gripFor(fig, KNURL, slant, log), slant }), legs = seated(b, { place: { x: 0.125, z: BLOCK.z + 0.004, y: BLOCK.y, yaw: 5 } }, log), pole = V(-0.45, -1, -0.5);
    legs(0.5);
    const spot = onThighEnd(b, 'r', { share: 0.8, tall: 0.138, radius: 0.055 }, log);
    b.aimAt('r', spot().c.add(V(-0.04, 0.02, -0.07)), pole, 0);
    const pose = (k, _, iters = 40) => { const l = legs(k), r = holdUp(b, 'r', spot, { pole, iters }); b.mirror('r', ['arm']); return { ...l, r, at: { r: r.c } }; };
    pose(1, 0, 200);
    report(b, log, (k) => pose(k, 0, 120));
    for (const k of [1, 0]) { const { r } = pose(k, 0, 80); log(`${k}: руки: ошибка ${r.error.toFixed(1)}, ${b.text()}`); }
    return cycle(b, log, { rhythm: RAISE, levels: SITTING, grips: 'r', pose, gear: (frames) => [...dumbbells(12)(b, frames), seatBench(), BLOCK] });
  },

  // Работает правая нога, на её бедре — гантель; левая стопа стоит на полу
  'seated-single-calf-raise': (fig, log) => {
    const BLOCK = { kind: 'calfblock', y: 0.1, z: 0.49, width: 0.3, deep: 0.28, x: -0.115 }, slant = 6;
    const b = new Body(fig, { ...gripFor(fig, KNURL, slant, log), slant }), legs = seated(b, { place: { x: 0.115, z: BLOCK.z + 0.004, y: BLOCK.y, yaw: 4 }, sides: ['r'], rest: { x: 0.17, z: 0.35, yaw: 12 } }, log), pole = V(-0.45, -1, -0.5);
    legs(0.5);
    const spot = onThighEnd(b, 'r', { share: 0.8, tall: 0.138, radius: 0.055 }, log);
    b.aimAt('r', spot().c.add(V(-0.04, 0.02, -0.07)), pole, 0);
    onThigh(b, 'l', { k: 0.5, up: V(0.2, 1, 0), pole: V(1, -0.2, -0.6), slant: 0 }, log);
    const pose = (k, _, iters = 40) => { const l = legs(k), r = holdUp(b, 'r', spot, { pole, iters }); return { ...l, r, at: { r: r.c } }; };
    pose(1, 0, 200);
    report(b, log, (k) => pose(k, 0, 120));
    return cycle(b, log, { rhythm: RAISE, levels: Object.fromEntries(Object.entries(SITTING).map(([m, v]) => [m + '@r', v])), grips: 'r', pose, gear: (frames) => [...dumbbells(12, { only: 'r' })(b, frames), seatBench(), { ...BLOCK, kind: 'toestep' }] });
  },

  // Штанга с мягкой накладкой лежит на бёдрах у коленей, руки её придерживают
  'seated-barbell-calf-raise': (fig, log) => {
    const BLOCK = { kind: 'calfblock', y: 0.1, z: 0.49, width: 0.56, deep: 0.28 }, PAD = { kind: 'barpad', r: 0.042, length: 0.42 }, half = 0.3, slant = 8;
    const b = new Body(fig, { slant }), legs = seated(b, { place: { x: 0.125, z: BLOCK.z + 0.004, y: BLOCK.y, yaw: 5 } }, log), pole = V(-0.5, -1, -0.45);
    legs(0.5);
    // гриф лежит на одном и том же месте бедра и едет вместе с ним
    const share = 0.8, spot = () => { const h = b.joint('thigh_r'), z = h.lerp(b.joint('shin_r'), share).z; return V(-half, onLapBar(b, z, PAD.r, 0.012), z); };
    b.aimAt('r', spot().add(V(0, 0.03, -0.08)), pole, -90);
    const pose = (k, _, iters = 40) => { const l = legs(k), p = spot(), r = b.reach('r', (h) => [at(h.hold, p), along(h.dir, OVER), elbowTo(h, pole, 120)], { iters, wrist: -8 }); b.mirror('r', ['arm']); return { ...l, r, at: { r: p }, tracks: { bar: [round(p.y), round(p.z)] } }; };
    pose(1, 0, 200);
    report(b, log, (k) => pose(k, 0, 120));
    for (const k of [1, 0]) { const { r } = pose(k, 0, 80); log(`${k}: руки: ошибка ${r.error.toFixed(1)}, ${b.text()}, гриф ${r.error && spot().toArray().map(cm).join(' ')}`); }
    return cycle(b, log, { rhythm: RAISE, levels: SITTING, pose, gear: () => [{ kind: 'barbell', plates: [15] }, PAD, seatBench(), BLOCK] });
  },

  // Стопы стоят носками на ленте, её концы — в кулаках у плеч
  'band-calf-raise': (fig, log) => {
    const slant = 8, R = 0.0125, THICK = 0.004, b = new Body(fig, { ...gripFor(fig, R, slant, log), slant }), place = { x: 0.105, z: 0, y: THICK, yaw: 5 }, pole = V(-0.55, -1, 0.1);
    b.pitch = 1;
    let top = 40;
    const stand = (k, tilt = top * k) => ({ ...settle(b, onBall(fig, place, tilt), { knee: 5, over: lerp(FLAT, TOES, Math.min(1, k * 1.6)) }), tilt });
    top = topOf(b, -43, (t) => stand(1, t));
    stand(0);
    const sh = b.joint('upper_arm_r'), hold = V(sh.x - 0.085, sh.y + 0.03, sh.z + 0.1);
    b.aimAt('r', hold.clone().add(V(0, -0.08, -0.02)), pole, -90);
    const r = b.reach('r', (h) => [at(h.hold, hold), along(h.dir, OVER), elbowTo(h, pole, 120)], { iters: 200, wrist: -6 });
    b.mirror('r', ['arm']);
    log(`руки: ошибка ${r.error.toFixed(1)}, ${b.text()}`);
    report(b, log, stand);
    const band = strap('band', [{ fist: 'r' }, { at: [-place.x, 0.0005, place.z], half: 0.055 }, { at: [place.x, 0.0005, place.z], half: 0.055 }, { fist: 'l' }], { width: 0.04, thick: THICK, loop: false, tight: 1.25 });
    return cycle(b, log, { rhythm: RAISE, levels: STANDING, grips: 'r', pose: (k) => { stand(k); }, gear: (frames, tracks) => [band.gear(tracks, log)] });
  },

  // Сидя на коврике: лента за передней частью правой стопы, концы в руках; носок тянется вперёд
  'band-plantarflexion': (fig, log) => {
    const slant = 8, b = new Body(fig, { ...gripFor(fig, 0.0125, slant, log), slant }), POINT = [-10, 42], pole = V(-0.5, -1, -0.5);
    b.pitch = 4; b.spine = { flexion: [2, 2, 1, 1, 0] }; b.neck = { flexion: [2, 3, 3] };
    let heel;
    const legs = (k = 0) => { longLeg(b, { s: 'l', x: 0.17, bend: 9, point: 22, roll: 14 }); const l = longLeg(b, { x: 0.1, bend: 14, point: lerp(...POINT, k), heel, toes: 4 * k }); heel ??= l.heel; return l; };
    sitDown(b, legs);
    const sh = b.joint('upper_arm_r'), hold = V(-0.105, sh.y - 0.28, sh.z + 0.3), axis = V(-0.85, -0.5, 0.1).normalize();
    b.aimAt('r', hold.clone().add(V(-0.02, 0.01, -0.08)), pole, -60);
    const r = b.reach('r', (h) => [at(h.hold, hold), along(h.dir, axis), elbowTo(h, pole, 120)], { iters: 200 });
    b.mirror('r', ['arm']);
    log(`таз ${b.hips().toArray().map(cm).join(' ')}, плечи ${sh.toArray().map(cm).join(' ')}, руки: ошибка ${r.error.toFixed(1)}, ${b.text()}`);
    legs(0.3);
    const ring = footRing(b, 'r', { above: 0.012 }), band = strap('band', [{ fist: 'r' }, ring, { fist: 'l' }], { width: 0.05, loop: false, tight: 1.15 });
    for (const k of [0, 1]) { const l = legs(k); log(`носок ${k}: колено ${l.knee.toFixed(1)}°, не достаёт ${l.miss.toFixed(1)} мм, стопа ${b.joint('foot_r').toArray().map(cm).join(' ')}`); }
    const res = cycle(b, log, { rhythm: RAISE, levels: { 'gastrocnemius_medial@r': 1, 'gastrocnemius_lateral@r': 1, 'soleus@r': 0.8 }, grips: 'r', pose: (k) => { legs(k); return { tracks: band.tracks(b.world()) }; }, gear: (frames, tracks) => [band.gear(tracks, log), { ...MAT, z: 0.32 }] });
    band.drift(res.frames, log);
    return res;
  },

  // Сидя, ладони позади на коврике: петля идёт от низкой стойки к тылу правой стопы, носок тянется на себя
  'band-dorsiflexion': (fig, log) => {
    const POST = { kind: 'post', x: -0.1, z: 1.52, r: 0.026, height: 0.36 }, b = new Body(fig), H = openHand(fig, { spread: 5 }, log), POINT = [24, -14], pole = V(-0.25, 0.1, -1);
    dress(b, H);
    b.pitch = -35; b.spine = { flexion: [2, 2, 2, 2, 1] }; b.neck = { flexion: [6, 7, 7] };
    let heel;
    const legs = (k = 1) => { b.step('l', { x: 0.13, z: 0.4, y: F, yaw: 6, pole: V(0.12, 1, 0.6) }); const l = longLeg(b, { x: 0.1, bend: 12, point: lerp(...POINT, k), heel, toes: -8 * k }); heel ??= l.heel; return l; };
    sitDown(b, legs);
    const sh = b.joint('upper_arm_r'), p = V(sh.x - 0.03, F + H.lift, sh.z - 0.1), q = H.turn(Y, V(-0.6, 0, -1));
    b.setArm('r', { flexion: -20, abduction: 14, elbow: 10, supination: -60 });
    const r = planted(b, 'r', { p, q, pole }, { iters: 200 });
    b.mirror('r', ['arm']);
    log(`таз ${b.hips().toArray().map(cm).join(' ')}, плечи ${sh.toArray().map(cm).join(' ')}, руки: ошибка ${r.error.toFixed(1)}, довёрнута на ${r.tilt.toFixed(0)}°, ${b.text()}`);
    legs(0.6);
    const ring = footRing(b, 'r', { above: 0.034, reach: 0.06, rows: 9, front: -0.016 }), band = strap('band', [ring, { at: [POST.x, 0.15, POST.z], r: POST.r }], { width: 0.045, tight: 1.12 });
    for (const k of [0, 1]) { const l = legs(k); log(`носок ${k}: колено ${l.knee.toFixed(1)}°, не достаёт ${l.miss.toFixed(1)} мм, стопа ${b.joint('foot_r').toArray().map(cm).join(' ')}`); }
    const own = Object.fromEntries(Object.entries(SHIN).map(([m, v]) => [m + '@r', v]));
    const res = cycle(b, log, { rhythm: RAISE, levels: own, pose: (k) => { legs(k); return { tracks: band.tracks(b.world()) }; }, gear: (frames, tracks) => [band.gear(tracks, log), POST, { ...MAT, z: 0.32 }] });
    band.drift(res.frames, log);
    return res;
  },

  // Прыжки на носках: колени почти прямые, пятки не касаются пола, касание короткое
  'pogo-jumps': (fig, log) => {
    const N = 15, T = N / FPS, AIR = 0.29, JUMPS = 6, half = AIR / 2, sole = { x: 0.085, z: 0, yaw: 5 }, over = 0.105, b = new Body(fig);
    for (const s of SIDES) b.fingers[s] = LOOSE;
    b.spine = { flexion: [1, 1, 0, 0, 0] }; b.neck = { flexion: -1 };
    // руки согнуты у корпуса и чуть помогают: вверх — в прыжке
    const arms = (t) => { const k = Math.cos((2 * Math.PI * t) / T); b.setArm('r', { flexion: -14 + 8 * k, abduction: 12, rotation: 4, elbow: 88 + 6 * k, supination: -78 }); b.mirror('r', ['arm']); };
    arms(0); b.pitch = 3;
    b.hipsAt(V(0, 0.9, over - 0.05));
    let lo = 0.95, hi = 1.12;
    for (let i = 0; i < 24; i++) { const y = (lo + hi) / 2, r = balance(b, V(0, y, over), () => { const f = footAt(b, 'r', { ...sole, heel: 34 }); b.mirror('r', ['leg']); return f; }); if (r.knee > 18) lo = y; else hi = y; }
    const y0 = lo, height = curve([...leap(-half, AIR, y0), [T / 2, y0 - 0.046, 0, 9]], T);
    log(`касание: центр тяжести на ${cm(y0)} см, прыжок на ${cm(rise(AIR))} см, на полу ${(T - AIR).toFixed(2)} с`);
    const jump = hopper(b, { period: T, flights: [{ off: -half, on: half, heel: [34, 46, 34], low: 14, knee: 13, settle: { heel: 0.07, knee: 0.07 } }], com: (t) => V(0, height(t), over), place: () => sole, posture: (t) => { b.pitch = 3; arms(t); } });
    const rows = [], res = loop(b, log, { rhythm: tempo([{ id: 'hold', dur: JUMPS * T }]), levels: { gastrocnemius_medial: 1, gastrocnemius_lateral: 1, soleus: 1, quadriceps: 0.25, tibialis_anterior: 0.3 }, gear: () => [], pose: (time) => { const leg = jump(time); rows.push(`${time.toFixed(3)} ${legText(b, leg)}, низ ${cm(b.gap(b.patch('sole', /^(foot|toes)_r/), Y, 0))}`); return {}; } });
    rows.slice(-N).forEach((r) => log(r));
    return res;
  },
};
