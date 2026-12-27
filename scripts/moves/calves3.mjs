// Икры и голеностоп: подъёмы на носки в разных стойках, баланс на одной ноге и на доске, прыжки, растяжка и упражнения раздела.
import { V, lerp, round, tempo } from './lib/kit.mjs';
import { Body, SIDES, along, at, cm, elbowTo, facing } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { KNURL } from './lib/elbow.mjs';
import { dress } from './lib/hands.mjs';
import { hook } from './lib/squats2.mjs';
import { RAISE, STANDING, onBall } from './lib/calves-raise.mjs';
import { settle, settleOne as settle1, topOf } from './lib/calves2-stand.mjs';
import { F, MAT } from './lib/yoga-floor.mjs';
import { curve, foot as footAt, loop } from './lib/jumps-air.mjs';
import { hullOf, under } from './lib/plyo-body.mjs';
import { skater, turned } from './lib/calves3-skater.mjs';
import { atBend, evenly, onSide } from './lib/calves3-press.mjs';
import { ankles, breath, hipHeight, hold } from './lib/stretch-pose.mjs';
import { kneel, shinDown } from './lib/yoga-floor.mjs';
import { onLeg } from './lib/still-legstretch.mjs';
import { touch } from './lib/stretch-touch.mjs';
import { eyemask, headTrack, onDeck, onWaist, rocking, standOn, turnOf } from './lib/calves3-hold.mjs';
import { gripFor } from './lib/grip.mjs';
import { ring, strap } from './lib/bands-ring.mjs';
import { legOf, lowest, swing } from './lib/kick-foot.mjs';
import { above, balance, clearance, mixLeg, onFours, thigh } from './lib/quadruped.mjs';
import { BELL, byHorns } from './lib/squats2.mjs';
import { lunges } from './lib/lunges2-step.mjs';
import { FLAT, LOOSE, TOES, crouch, heelsMeet, innerOf, onRod, railGrip, railHands, report, toRod } from './lib/calves3-raise.mjs';

/** Подъём с задержкой на носках. */
const STAY = tempo([{ id: 'top', dur: 1 }, { id: 'down', dur: 1.8 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.2 }]);
const soften = (k) => Math.min(1, k * 1.6);

export const moves = {
  // Обе стопы стоят на рукояти разборной гантели, руки — на поручне: вверх — гантель чуть катится назад, вниз — вперёд
  'n137': (fig, log) => {
    const BELL = { kind: 'rollbell', plates: [5], inner: 0.135, r: 0.016 }, R = 0.115, RAIL = { kind: 'handrail', z: 0.31, height: 1.18, half: 0.42, r: 0.02 }, WAY = [0.024, -0.024];
    const b = new Body(fig, railGrip(fig, RAIL.r, log)), place = { x: 0.063, yaw: 3 }, hold = V(-0.22, RAIL.height, RAIL.z);
    b.pitch = 1; b.neck = { flexion: 1 };
    const rod = (k) => ({ y: R, z: lerp(...WAY, k), r: BELL.r });
    let top = 40, low = -28;
    const stand = (k, tilt = lerp(low, top, k)) => {
      const { foot, fit } = onRod(b, place, rod(k), tilt, { toes: 14 * Math.max(0, tilt / 40) }), over = rod(k).z * 0.6 + 0.004;
      let r;
      for (let i = 0; i < 3; i++) { r = settle(b, foot, { knee: 4, over }); fit(); }
      return { ...settle(b, foot, { knee: 4, over }), tilt };
    };
    top = topOf(b, -42, (t) => stand(1, t)); low = topOf(b, 30, (t) => stand(0, t));
    stand(0.5);
    const hands = railHands(b, { hold }, log);
    report(b, log, (k) => { const r = stand(k); hands(120); return r; });
    for (const k of [0, 0.5, 1]) { stand(k); const h = hands(80); log(`${k}: до рукояти ${(toRod(b.surface(b.patch('sole r', /^(foot|toes)_r/)), rod(k)) * 1000).toFixed(1)} мм, руки: ошибка ${h.error.toFixed(1)}, ${b.text()}`); }
    return cycle(b, log, { rhythm: STAY, levels: STANDING, gear: () => [BELL, RAIL], pose: (k) => { stand(k); hands(); const { y, z } = rod(k); return { at: { r: hold }, tracks: { bar: [y, round(z), round(z / R)] } }; } });
  },

  // Пятки вместе, носки врозь: пятки прижаты друг к другу и наверху, поэтому стопы чуть доворачиваются на носках
  'n100273': (fig, log) => {
    const b = new Body(fig), X0 = 0.077;
    for (const s of ['r', 'l']) b.fingers[s] = LOOSE;
    b.pitch = 1; b.spine = { flexion: [-1, 0, 0, 0, 0] }; b.neck = { flexion: 1 };
    b.setArms({ flexion: 1, abduction: 10, elbow: 7, supination: -78 });
    let top = 40;
    const stand = (k, tilt = top * k) => { const foot = heelsMeet(b, { x: X0, y: F, gap: 0.001 }, tilt); return { ...settle(b, foot, { knee: 2, over: lerp(FLAT * 0.86, TOES, soften(k)) }), tilt, foot }; };
    top = topOf(b, -43, (t) => stand(1, t));
    for (const k of [0, 0.5, 1]) { const r = stand(k); log(`${k}: носки наружу на ${r.foot.yaw.toFixed(1)}°, пятка до середины ${(innerOf(b, r.foot) * 1000).toFixed(1)} мм`); }
    report(b, log, stand);
    return cycle(b, log, { rhythm: RAISE, levels: { ...STANDING, abductors: 0.3, gluteus_maximus: 0.25 }, pose: (k) => { stand(k); for (const s of ['r', 'l']) b.arm[s].elevation = lerp(0, -3, k); }, gear: () => [{ kind: 'mat', ...MAT, z: 0 }] });
  },

  // Стопы шире плеч, носки наружу, колени чуть согнуты; гантель висит в опущенных руках
  'n100530': (fig, log) => {
    const b = new Body(fig), H = hook(fig, { kg: 16 }, log), place = { x: 0.395, z: 0, y: 0, yaw: 38 }, pole = V(-0.6, 0, -1), out = V(-Math.sin(47 * Math.PI / 180), 0, Math.cos(47 * Math.PI / 180));
    dress(b, H);
    b.pitch = 3; b.spine = { flexion: [0, 0, -1, -1, -1] }; b.neck = { flexion: -2 };
    b.hipsAt(V(0, 0.8, 0));
    const spot = () => { const S = b.joint('upper_arm_r'); return V(0, S.y - 0.672, S.z + 0.132); }, load = () => [[0.22, spot()]];
    let top = 40;
    const stand = (k, tilt = top * k) => ({ ...settle(b, { ...onBall(fig, place, tilt), pole: out }, { knee: 24, over: lerp(FLAT * 0.8, TOES, soften(k)), load }), tilt });
    const hands = (iters = 40) => { const p = H.place(spot()), r = b.reach('r', (h) => [at(h.wrist, p, 2000), facing(h.m, H.q, 14), elbowTo(h, pole, 40)], { iters, stiff: 0.2, lim: { hand: [-40, 40] } }); const tilt = b.plant('r', H.q); b.mirror('r', ['arm']); return { ...r, tilt }; };
    stand(0); b.aimAt('r', H.place(spot()), pole, 0); hands(200);
    top = topOf(b, -42, (t) => stand(1, t));
    report(b, log, stand);
    for (const k of [0, 1]) { stand(k); const r = hands(80); log(`${k}: гантель ${spot().toArray().map(cm).join(' ')}, руки: ошибка ${r.error.toFixed(1)}, доворот ${r.tilt.toFixed(0)}°, ${b.text()}`); }
    return cycle(b, log, { rhythm: RAISE, levels: { ...STANDING, soleus: 0.9 }, gear: () => [{ kind: 'dumbbell', kg: 16, r: KNURL }], pose: (k) => { stand(k); hands(); return { tracks: { bell: H.track(spot()) } }; } });
  },

  // Носки на краю степ-платформы, пятки свисают; руки на поручне за платформой
  'n100521': (fig, log) => {
    const STEP = { kind: 'aerostep', top: 0.15, width: 1.06, depth: 0.4, z: 0.184 }, RAIL = { kind: 'handrail', z: 0.33, height: 1.21, half: 0.62, r: 0.02 };
    const b = new Body(fig, railGrip(fig, RAIL.r, log)), place = { x: 0.1, z: 0.004, y: STEP.top, yaw: 5 }, hold = V(-0.23, RAIL.height, RAIL.z);
    b.pitch = 1; b.neck = { flexion: 1 };
    const at0 = (tilt, k = 1) => ({ ...settle(b, onBall(fig, place, tilt), { knee: 4, over: place.z + 0.006 }), tilt });
    const top = topOf(b, -43, at0), low = topOf(b, 31, at0), stand = (k) => at0(lerp(low, top, k));
    stand(0.5);
    const hands = railHands(b, { hold }, log);
    report(b, log, stand);
    for (const k of [0, 1]) { stand(k); const h = hands(80); log(`${k}: руки: ошибка ${h.error.toFixed(1)}, ${b.text()}`); }
    return cycle(b, log, { rhythm: STAY, levels: STANDING, gear: () => [STEP, RAIL], pose: (k) => { stand(k); hands(); return { at: { r: hold } }; } });
  },

  // Широкое плие у станка: таз остаётся внизу, вверх и вниз ходят только пятки
  'n90084': (fig, log) => {
    const BAR = { kind: 'barre', x: 0, z: 0.45, turn: 0, high: 1, low: 0.76, r: 0.021, half: 0.86 }, b = new Body(fig, railGrip(fig, BAR.r, log)), place = { x: 0.47, z: 0, y: 0, yaw: 46 }, hold = V(-0.2, BAR.high, BAR.z), out = V(-Math.sin(1), 0, Math.cos(1));
    b.pitch = 3; b.spine = { flexion: [-1, 0, 0, 0, 0] }; b.neck = { flexion: 0 };
    b.hipsAt(V(0, 0.6, 0));
    let top = 34;
    const stand = (k, tilt = top * k) => ({ ...crouch(b, { ...onBall(fig, place, tilt), pole: out }, { y: lerp(0.585, 0.602, k), over: lerp(FLAT * 0.72, TOES, soften(k)) }), tilt });
    stand(0.5);
    const hands = railHands(b, { hold }, log);
    report(b, log, stand);
    for (const k of [0, 1]) { stand(k); const h = hands(80); log(`${k}: руки: ошибка ${h.error.toFixed(1)}, ${b.text()}`); }
    return cycle(b, log, { rhythm: tempo([{ id: 'top', dur: 0.35 }, { id: 'down', dur: 0.85 }, { id: 'touch', dur: 0.2 }, { id: 'up', dur: 0.8 }]), levels: { soleus: 1, gastrocnemius_medial: 0.9, gastrocnemius_lateral: 0.9, abductors: 0.5 }, gear: () => [BAR], pose: (k) => { stand(k); hands(); return { at: { r: hold } }; } });
  },

  // Стойка на правой ноге с закрытыми глазами: тело всё время чуть покачивается, левая рука — над спинкой стула
  'n1668': (fig, log) => {
    const CHAIR = { kind: 'stretchchair', x: 0.49, z: 0.02, height: 0.94, half: 0.225, r: 0.016, turn: 90 }, STAND = 5, T = tempo([{ id: 'hold', dur: STAND }, { id: 'down', dur: 1.8 }, { id: 'touch', dur: 0.5 }, { id: 'up', dur: 1.9 }]);
    const b = new Body(fig), stood = { x: 0.085, z: 0, y: 0, yaw: 5 }, flat = onBall(fig, stood, 0), W = (2 * Math.PI) / STAND;
    for (const s of ['r', 'l']) b.fingers[s] = LOOSE;
    /** Покачивание: в начале и в конце удержания его нет. */
    const sway = (t) => { const k = t < STAND ? Math.sin((Math.PI * t) / STAND) ** 2 * 1.15 : 0; return { x: k * (Math.sin(3 * W * t) + 0.5 * Math.sin(5 * W * t + 1)), z: k * (Math.sin(2 * W * t + 0.6) + 0.4 * Math.sin(6 * W * t)) }; };
    const stand = (u, t) => {
      const { x, z } = sway(t), lift = Math.max(0, (u - 0.3) / 0.7) ** 1.5, shift = Math.sin((Math.PI / 2) * Math.min(1, u / 0.8));
      b.pitch = 2 + 1.4 * z * u; b.roll = lerp(0, -1.5, shift) + 2.6 * x;
      b.spine = { flexion: [0, 0, -1, -1, -1], side_bend: [-0.5 * x, -0.7 * x, -0.7 * x, -0.5 * x, -0.3 * x] }; b.neck = { flexion: 0.5, side_bend: -0.7 * x };
      b.setArm('r', { flexion: 6 + 2 * z, abduction: lerp(12, 44, shift) - 9 * x, elbow: lerp(12, 20, shift), supination: -70 });
      b.setArm('l', { flexion: lerp(4, 10, shift) + 2 * z, abduction: lerp(14, 42, shift) + 7 * x, elbow: lerp(12, 18, shift), supination: -66, hand: 6 });
      const free = () => footAt(b, 'l', { x: 0.09, z: lerp(-0.128, -0.085, lift), yaw: 6, heel: lerp(0, 24, lift) + 2 * z * lift, knee: lerp(7, 84, lift) + 2 * x * lift });
      const r = settle1(b, flat, { knee: lerp(6, 14, shift) + 1.2 * z * u, x: lerp(0, -stood.x * 0.97, shift) + 0.006 * x, over: -0.045 + 0.007 * z, free });
      return { ...r, tilt: 0, l: free() };
    };
    for (const u of [0, 0.35, 0.6, 1]) { const r = stand(u, 9); log(`${u}: опорное колено ${r.knee.toFixed(0)}°, не достаёт ${r.miss.toFixed(1)}; левая: колено ${r.l.knee.toFixed(0)}°, стопа над полом ${cm(r.l.up)}, голеностоп ${b.joint('foot_l').toArray().map(cm).join(' ')}, колено ${b.joint('shin_l').toArray().map(cm).join(' ')}; центр тяжести ${b.com().toArray().map(cm).join(' ')}; кисть л ${b.joint('hand_l').toArray().map(cm).join(' ')}`); }
    const own = Object.fromEntries(Object.entries({ soleus: 0.8, gastrocnemius_medial: 0.8, gastrocnemius_lateral: 0.8, tibialis_anterior: 0.8, fibularis_longus: 0.8, gluteus_medius: 0.6, gluteus_minimus: 0.6, quadriceps: 0.4 }).map(([m, v]) => [m + '@r', v]));
    return cycle(b, log, { rhythm: T, levels: own, pose: (u, t) => { stand(u, t); return { tracks: { head: headTrack(b) } }; }, gear: () => [CHAIR, eyemask(fig)] });
  },

  // Доска на валике: он катится по полу, доска наклоняется то вправо, то влево, ноги и руки её выравнивают
  'n33': (fig, log) => {
    const DECK = { r: 0.055, thick: 0.02 }, T = 6, W = (2 * Math.PI) / T, b = new Body(fig), foot = { x: 0.235, z: 0.055, yaw: 12 };
    for (const s of ['r', 'l']) b.fingers[s] = LOOSE;
    const board = (t) => ({ x: 0.017 * Math.sin(W * t + 0.5) + 0.009 * Math.sin(2 * W * t + 2.1) + 0.004 * Math.sin(4 * W * t), tilt: 3.4 * Math.sin(W * t + 1.7) + 2.6 * Math.sin(2 * W * t + 3.4) + 1.1 * Math.sin(3 * W * t + 0.4) });
    b.hipsAt(V(0, 0.92, 0));
    const pose = (_, t) => {
      const w = board(t), deck = rocking(DECK, w), a = w.tilt / 5, c = w.x / 0.02;
      b.pitch = 13 + 1.5 * Math.sin(2 * W * t); b.roll = 1.6 * a - 0.8 * c;
      b.spine = { flexion: [1, 1, 0, -1, -1], side_bend: [-0.5 * a, -0.6 * a, -0.6 * a, -0.4 * a, -0.2 * a] }; b.neck = { flexion: -3, side_bend: -0.5 * a };
      b.setArm('r', { flexion: 16, abduction: 62 + 11 * a - 4 * c, elbow: 26, supination: -66, elevation: 2 });
      b.setArm('l', { flexion: 16, abduction: 62 - 11 * a + 4 * c, elbow: 26, supination: -66, elevation: 2 });
      let l;
      for (let i = 0; i < 10; i++) {
        l = ['r', 'l'].map((s) => onDeck(b, s, deck, foot));
        const m = b.com(), d = V(w.x * 0.35 - m.x, HIP - b.hips().y, foot.z - 0.05 - m.z);
        b.shift.add(d);
        if (d.length() < 2e-5) break;
      }
      l = ['r', 'l'].map((s) => onDeck(b, s, deck, foot));
      return { l, w, tracks: { board: deck.track } };
    };
    const HIP = 0.95;
    for (const t of [0, 1, 2, 3, 4, 5]) { const { l, w } = pose(0, t); log(`${t} с: валик ${cm(w.x)}, наклон ${w.tilt.toFixed(1)}°, колени ${l.map((e) => e.knee.toFixed(0)).join(' и ')}°, не достаёт ${l.map((e) => e.miss.toFixed(0)).join(' ')}, центр тяжести ${b.com().toArray().map(cm).join(' ')}`); }
    return cycle(b, log, { rhythm: tempo([{ id: 'hold', dur: T }]), pose: (u, t) => ({ tracks: pose(u, t).tracks }), levels: { tibialis_anterior: 0.8, gastrocnemius_medial: 0.8, gastrocnemius_lateral: 0.8, soleus: 0.8, fibularis_longus: 0.8, quadriceps: 0.5, gluteus_medius: 0.5, abs: 0.4 }, gear: () => [{ kind: 'rollerboard', long: 0.8, wide: 0.32, thick: DECK.thick, r: DECK.r, roll: 0.36 }] });
  },

  // Левое колено на коврике, правая стопа впереди: колено уходит вперёд за носок, пятка остаётся на полу
  'n1495': (fig, log) => {
    const b = new Body(fig), foot = { x: 0.1, y: F, z: 0.02, yaw: 2, pole: V(-0.05, 0, 1) }, K = shinDown(fig, { x: 0.095, z: -0.29, drop: 27 }), L = 0.4223;
    const body = (u) => {
      b.pitch = lerp(6, 17, u); b.pelvis = { flexion: lerp(0, 4, u) }; b.spine = { flexion: [2, 2, 2, 1, 1] }; b.neck = { flexion: lerp(1, -1, u) };
      const a = lerp(-3, 17, u) * Math.PI / 180, k = { x: 0.095, y: K.K.y, z: K.K.z };
      for (let i = 0; i < 4; i++) { const h = b.joint('thigh_l'), dx = h.x - k.x, l = Math.sqrt(L * L - dx * dx); b.shift.y += k.y + l * Math.cos(a) - h.y; b.shift.z += k.z + l * Math.sin(a) - h.z; b.shift.x += lerp(0.004, -0.012, u) - b.hips().x; }
      const back = kneel(b, 'l', K), r = b.step('r', foot);
      return { ...r, off: back.off };
    };
    for (const s of ['r', 'l']) { Object.assign(b.arm[s], { protraction: 6 }); }
    body(0.75);
    const poleR = V(-1, -0.3, -0.4), poleL = V(1, -0.3, -0.4), hr = onLeg(b, 'r', 'r', { k: 0.93, n: V(-0.5, 1, 0), dir: V(0.3, 0, 1), pole: poleR }, log), hl = onLeg(b, 'l', 'r', { k: 0.58, n: V(0.5, 1, 0), dir: V(-0.5, 0, 1), pole: poleL }, log);
    const hands = (iters = 40) => [touch(b, 'r', hr, { pole: poleR, iters, wrist: -20 }), touch(b, 'l', hl, { pole: poleL, iters, wrist: -20 })];
    for (const u of [0, 0.5, 1]) { const r = body(u), h = hands(120), k = b.joint('shin_r'), a = b.joint('foot_r'), t = b.joint('toes_r'); log(`${u}: переднее колено ${r.knee.toFixed(0)}°, не достаёт ${r.miss.toFixed(1)}, заднее мимо ${r.off.toFixed(1)} мм; колено впереди голеностопа на ${cm(k.z - a.z)}, впереди сустава пальцев на ${cm(k.z - t.z)} см, голень наклонена на ${(Math.atan2(k.z - a.z, k.y - a.y) * 57.3).toFixed(0)}°; кисти: ${h.map((e) => `${e.error.toFixed(1)}/${e.tilt.toFixed(0)}°`).join(' ')}, ${b.text('r')}; ${b.text('l')}`); }
    return cycle(b, log, { rhythm: tempo([{ id: 'hold', dur: 2.2 }, { id: 'down', dur: 1.5 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.6 }]), pose: (u, t) => { body(u + (t < 2.2 ? 0.025 * Math.sin((Math.PI * t) / 2.2) ** 2 : 0)); hands(); }, levels: { 'soleus@r': 1, 'gastrocnemius_medial@r': 0.6, 'gastrocnemius_lateral@r': 0.6, 'tibialis_anterior@r': 0.4 }, gear: () => [{ kind: 'mat', ...MAT, length: 1.5, z: -0.23 }] });
  },

  // Стоя: правая рука вытянута над головой, корпус плавно наклоняется влево, левая ладонь на поясе
  'n1721': (fig, log) => {
    const b = new Body(fig), feet = { x: 0.12, z: 0, yaw: 6 }, A = ankles(b, { r: feet, l: feet });
    b.fingers.r = LOOSE;
    let air = 0;
    const body = (u) => {
      const k = u + 0.035 * air;
      b.roll = lerp(0, 7, k); b.pitch = 1;
      b.spine = { flexion: [0, 0, -air * 0.5, -air * 0.5, 0], side_bend: [6, 7, 7, 6, 4].map((v) => v * k) }; b.neck = { flexion: 1, side_bend: 3 * k };
      Object.assign(b.arm.r, { protraction: 4, elevation: lerp(10, 18, k) }); Object.assign(b.arm.l, { elevation: lerp(0, -4, k) });
      const q = turnOf(b, 'spine_05'), dir = (x, y, z) => V(x, y, z).applyQuaternion(q);
      let l;
      for (let i = 0; i < 7; i++) { const c = b.com(); b.shift.x += 0.04 * k - c.x; b.shift.z += b.arch(feet) - c.z; hipHeight(b, 'r', A.r, 3); l = b.steps(feet); }
      b.aim('r', { u: dir(lerp(-0.2, 0.02, k), 1, 0.12), m: dir(0.9, 0.25, 0.35), bend: lerp(26, 22, k), twist: 30 });
      Object.assign(b.arm.r, { hand: 4, deviation: 0, fixed: undefined });
      return l;
    };
    body(0);
    b.setArm('l', { flexion: 0, abduction: 8, elbow: 12, supination: -80 });
    const waist = onWaist(b, 'l', { wrist: -25, up: 0.125, back: 1, pivot: -40, flex: [27, 28] }, log);
    for (const u of [0, 0.5, 1]) { const l = body(u), w = waist(120, u); log(`${u}: колени ${l.map((e) => e.knee.toFixed(0)).join(' и ')}°, не достаёт ${l.map((e) => e.miss.toFixed(1)).join(' ')}, таз ${b.hips().toArray().map(cm).join(' ')}, голова ${b.joint('head').toArray().map(cm).join(' ')}, кисть ${b.joint('hand_r').toArray().map(cm).join(' ')}; на поясе: ошибка ${w.error.toFixed(1)}, доворот ${w.tilt.toFixed(0)}°, ${b.text('l')}`); }
    return cycle(b, log, { rhythm: hold(2), pose: (u, t) => { air = breath(t); body(u); waist(40, u); }, levels: { 'quadratus_lumborum@r': 1, 'external_oblique@r': 0.6, 'internal_oblique@r': 0.6, 'latissimus_dorsi@r': 0.6 }, gear: () => [] });
  },

  // На четвереньках, петля из резины чуть выше коленей: согнутая правая нога уходит в сторону, спина и таз стоят на месте
  'n1567': (fig, log) => {
    const Q = onFours(fig, log), { b } = Q, END = { turn: thigh({ side: 60 }), knee: 90, ankle: 64 }, MID = { knee: 6, ankle: -9, toes: -9 };
    const place = (u) => {
      const stood = Q.stand({ x: 0.022 * u, roll: 1.2 * u, knees: ['l'], iters: 30 }), p = mixLeg(Q.rest('r'), END, u);
      for (const [n, v] of Object.entries(MID)) p[n] += v * 4 * u * (1 - u);
      return { ...stood, ...Q.leg('r', p) };
    };
    place(0.4);
    const band = strap('knee', SIDES.map((s) => ring(b, s, 'thigh', { above: 0.095 })), { width: 0.055, thick: 0.004, tight: 1.12 });
    for (const u of [0, 0.15, 0.3, 0.5, 0.75, 1]) { const r = place(u); log(`u ${u}: колено ${r.knee.toFixed(0)}° ${b.joint('shin_r').toArray().map(cm).join(' ')}, голеностоп ${b.joint('foot_r').toArray().map(cm).join(' ')}, над ковриком ${above(b, 'r').toFixed(0)} мм, ошибка руки ${r.error.toFixed(1)}, опорное колено мимо ${r.off.toFixed(1)} мм, центр тяжести внутри опоры на ${balance(b, Q, ['l']).toFixed(1)} см`); }
    const res = cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: 0.6 }, { id: 'down', dur: 1.8 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.3 }]), pose: (u) => { place(u); return { tracks: band.tracks(b.world()) }; },
      levels: { 'gluteus_medius@r': 1, 'gluteus_minimus@r': 1, 'gluteus_maximus@r': 0.6, 'tensor_fasciae_latae@r': 0.4, abs: 0.35 }, gear: (_, tracks) => [{ kind: 'mat', ...MAT, z: -0.12 }, band.gear(tracks, log)],
    });
    band.drift(res.frames, log);
    log(`лента до кожи: ${clearance(b, res, band.gear(res.extra.tracks), 'r', 0.1).join(' ')} мм`);
    return res;
  },

  // Гиря у груди в двух руках: шаг вперёд в выпад и толчком назад, ноги чередуются, корпус почти отвесный
  'n1468': (fig, log) => {
    const slant = 12, b = new Body(fig, { ...gripFor(fig, BELL.r, slant, log), slant });
    b.spine = { flexion: [0, 0, -1, -1, -1] }; b.neck = { flexion: -1 };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 12, elevation: -4 });
    b.hipsAt(V(0, 0.87, 0));
    const K = byHorns(b, { at: [0, 0.195], tilt: 28, pole: V(-0.1, -1, 0.15) }, log);
    const hands = { set() {}, load: (w) => [[0.22, V(...K.mass(w))]], gear: () => [{ kind: 'kettlebell', kg: 16 }], at: () => ({ r: V(...K.hold().slice(0, 3)) }) };
    const res = lunges(fig, log, {
      b, hands, dir: 1, rhythm: [{ id: 'touch', dur: 0.25 }, { id: 'up', dur: 2.25 }, { id: 'top', dur: 0.25 }, { id: 'down', dur: 2.5, next: true }], levels: { quads: 1, glute: 0.9, medius: 0.4, hams: 0.45, inner: 0.35 },
      T: { hip: 0.5, heel: 60, shin: 0.085, lean: [1, 4], spine: [-1, -1], neck: [-1, -1.5] },
      go: {
        air: [0.1, 0.63], tilt: [[0, 0], [0.11, 19], [0.36, 8], [0.61, -13], [0.76, 0]], heel: [[0.2, 0], [0.6, 36], [1, 60]], lift: 0.075, peak: 0.36,
        y: (low) => [[0, 0.872], [0.3, 0.842], [0.575, 0.76], [1, low]],
        push: (c0, c1) => ({ x: [[0.07, 0.09], [0.505, 0.09], [0.74, 0]], z: [[0.02, c0], [0.3, 0.16], [0.495, 0.17], [0.575, 0.78], [0.68, 0.78], [0.78, c1]] }),
      },
    });
    res.extra.tracks = { ...res.extra.tracks, bell: res.frames.map((f) => K.track(f.world)) };
    return res;
  },

  // Стоя на левой ноге: резина проходит под её стопой, серединой обхватывает правую щиколотку, концы — в кулаках; правая пятка идёт к ягодице
  'n1392': (fig, log) => {
    const slant = 8, THICK = 0.004, WIDE = 0.034, b = new Body(fig, { ...gripFor(fig, 0.0125, slant, log), slant });
    const stood = { x: 0.075, z: 0.15, y: THICK, yaw: 4 }, flat = onBall(fig, stood, 0), arch = 0.105, pole = V(-0.25, -1, -0.5);
    b.pitch = 4; b.spine = { flexion: [0, 0, -1, -1, -1] }; b.neck = { flexion: -1 };
    const LOW = { thigh: 2, knee: 36, ankle: 16 }, HIGH = { thigh: 4, knee: 110, ankle: 4 };
    const leg = (k) => {
      const mix = (n) => lerp(LOW[n], HIGH[n], k), th = mix('thigh'), knee = mix('knee'), H = b.hips();
      return swing(b, 'r', { H, p: legOf(fig, { thigh: th, knee }).add(H).setX(H.x - lerp(0.108, 0.098, k)), pitch: th + knee - mix('ankle'), yaw: 4 });
    };
    b.hipsAt(V(0.06, 0.87, 0.08));
    const stand = (k) => { const l = standOn(b, 'l', flat, { knee: 9, x: stood.x - 0.004, over: arch, free: () => leg(k) }); return { l, r: leg(k) }; };
    stand(0.5);
    // кулаки перед собой, ладони друг к другу, локти у боков
    const sh = b.joint('upper_arm_r'), mid = b.hips().x, hold = V(mid - 0.14, sh.y - 0.3, sh.z + 0.235), axis = V(0.12, -0.93, -0.3).normalize();
    b.aimAt('r', hold.clone().add(V(-0.02, 0, -0.08)), pole, -60);
    const r = b.reach('r', (h) => [at(h.hold, hold), along(h.dir, axis), elbowTo(h, pole, 120)], { iters: 200, wrist: -6 });
    b.mirror('r', ['arm']);
    log(`руки: ошибка ${r.error.toFixed(1)}, ${b.text()}`);
    // под стопой лента идёт от внутреннего края к наружному: где эти края, видно по коже
    const sole = b.patch('sole l', /^(foot|toes)_l/), edge = (z, e) => { const P = b.surface(sole); let m = -Infinity; for (let i = 0; i < P.length; i += 3) if (P[i + 1] < 0.03 && Math.abs(P[i + 2] - z) < WIDE / 2) m = Math.max(m, e * P[i]); return { at: [round(e * (m - 0.009)), 0.0005, round(z)], half: 0.013 }; };
    const [near, back] = [arch + 0.021, arch - 0.021];
    const band = strap('band', [{ fist: 'r' }, edge(near, 1), edge(near, -1), ring(b, 'r', 'shin', { above: 0.07, reach: 0.036 }), edge(back, -1), edge(back, 1), { fist: 'l' }], { width: WIDE, thick: THICK, loop: false, tight: 1.12 });
    for (const k of [0, 0.25, 0.5, 0.75, 1]) { const p = stand(k); log(`ход ${k}: опорное колено ${p.l.knee.toFixed(0)}°, не достаёт ${p.l.miss.toFixed(1)}; рабочее ${p.r.knee.toFixed(0)}° ${b.joint('shin_r').toArray().map(cm).join(' ')}, голеностоп ${b.joint('foot_r').toArray().map(cm).join(' ')}, до пола ${cm(lowest(b, 'r'))} см, таз ${b.hips().toArray().map(cm).join(' ')}, центр тяжести ${b.com().toArray().map(cm).join(' ')}`); }
    const res = cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: 0.5 }, { id: 'down', dur: 2 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.3 }]), grips: 'rl', pose: (k) => { stand(k); return { tracks: band.tracks(b.world()) }; },
      levels: { 'hamstring@r': 1, 'gastrocnemius_medial@r': 0.4, 'gastrocnemius_lateral@r': 0.4 }, gear: (_, tracks) => [band.gear(tracks, log)],
    });
    band.drift(res.frames, log);
    return res;
  },

  // «Конькобежец»: толчок одной ногой вбок, мягкое приземление на другую, свободная нога заходит назад накрест; равновесие — и прыжок обратно
  'n1246': (fig, log) => {
    const b = new Body(fig, { grip: LOOSE }), H = 2.2, A = 0.28, OFF = H - A, at = { low: 0.27, keep: 0.55, go: 1.25, dip: OFF - 0.24 }, FROM = 0.62;
    const pitch = curve([[0, 27], [0.34, 39, 0], [0.7, 37, 0], [at.go, 37, 0], [at.dip, 42, 0], [H - A, 30], [H - A / 2, 25, 0]], H), roll = curve(turned([[-A, -5], [0, 1, 0], [0.36, -3.4], [0.7, -4, 0], [at.go, -4, 0]], H), 2 * H);
    const front = { u: V(-0.34, -0.8, 0.62), m: V(-0.5, 0.2, 0.8), bend: 30, twist: -30, protraction: 14 }, rear = { u: V(0.62, -0.3, -0.75), m: V(0.3, -0.9, 0.2), bend: 24, twist: 0, protraction: -2 }; // левая рука впереди и позади
    const mirrored = (v, s) => (s === 'l' ? v : V(-v.x, v.y, v.z));
    /** k: 1 — рука впереди накрест, −1 — позади. */
    const arm = (s, k) => {
      const w = (1 + k) / 2, mid = 4 * w * (1 - w), mix = (n) => lerp(rear[n], front[n], w);
      Object.assign(b.arm[s], { protraction: mix('protraction'), elevation: 0 });
      b.aim(s, { u: mirrored(rear.u.clone().lerp(front.u, w).add(V(0.05 * mid, 0, 0)), s), m: mirrored(rear.m.clone().lerp(front.m, w).add(V(0, 0.3 * mid, 0.5 * mid)), s), bend: mix('bend') + 26 * mid, twist: mix('twist') });
      Object.assign(b.arm[s], { hand: 0, deviation: 0, fixed: undefined });
    };
    const posture = (t, k) => {
      const p = pitch(t);
      b.pitch = p; b.roll = roll(t); b.yaw = 0; b.pelvis = { rotation: -7 * k };
      b.spine = { flexion: [2, 2, 2, 1, 1], rotation: -2.6 * k }; b.neck = { flexion: -p * 0.18, rotation: 4 * k };
      arm('l', k); arm('r', -k);
    };
    const M = skater(b, {
      wide: 0.9, half: H, air: A, lead: 0.27, lag: 0.27, knee: { land: 30, low: 70, keep: 58, dip: 74, off: 27 }, at, posture,
      arms: [[0, 0.5], [0.3, 1, 0], [at.go, 1, 0], [at.dip - 0.04, 1.14, 0]],
      free: [[-0.12, 0.08, -0.68, -0.18], [0.03, -0.01, -0.55, -0.36], [0.2, -0.14, -0.45, -0.5], [0.5, -0.2, -0.4, -0.55], [1.2, -0.2, -0.4, -0.54], [OFF - 0.36, -0.1, -0.42, -0.42], [OFF - 0.17, 0.03, -0.49, -0.27], [OFF - 0.01, 0.16, -0.62, -0.12], [OFF + 0.14, 0.235, -0.715, 0.03]],
      toe: [[-0.13, 70], [0.03, 87], [0.2, 97], [0.5, 102], [1.2, 101], [OFF - 0.36, 88], [OFF - 0.17, 68], [OFF - 0.01, 46], [OFF + 0.14, 28]],
    }, log);
    const one = [{ id: 'hold', dur: at.go - FROM }, { id: 'up', dur: H - at.go }, { id: 'down', dur: FROM }], rows = [];
    const res = loop(b, log, {
      rhythm: tempo([...one, ...one]), levels: { quadriceps: 1, gluteus_maximus: 1, gluteus_medius: 0.9, gastrocnemius_medial: 0.8, gastrocnemius_lateral: 0.8, soleus: 0.8 }, gear: () => [],
      pose: (time) => { const r = M.solve(time + FROM); rows.push(`${time.toFixed(2)} ${M.text(r)} | пол ${under(b).toFixed(0)} мм`); return {}; },
    });
    rows.slice(-res.frames.length).forEach((r, i) => { if (i % 3 === 0 || /НЕ ДОСТ/.test(r)) log(r); });
    res.extra.hull = hullOf(b, res.frames);
    return res;
  },

  // Тренажёр для жима ногами: корпус повёрнут на левое бедро, правая стопа стоит высоко и под углом, левая нога свисает с сиденья
  'n1469': (fig, log) => {
    const t = onSide(fig, log), { b, bar, gear, hands } = t, SOLE = { x: 0.1, up: 0.1, yaw: -32 };
    t.free({ out: 14, shin: -3, toe: 32 });
    const put = (r) => t.press(r, SOLE).knee, low = atBend(put, 94, 0.3, 0.95), high = atBend(put, 14, 0.3, 0.95), way = evenly(put, low, high);
    for (const [r, name] of [[low, 'внизу'], [high, 'наверху']]) { put(r); log(`${name}: колено ${b.leg.r.shin.flexion.toFixed(0)}° ${b.joint('shin_r').toArray().map(cm).join(' ')}, голеностоп ${b.joint('foot_r').toArray().map(cm).join(' ')}, таз справа ${b.joint('thigh_r').toArray().map(cm).join(' ')}`); }
    log(`ход каретки ${cm(high - low)} см`);
    return cycle(b, log, {
      rhythm: tempo([{ id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.4 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.2 }]), gear: () => gear(low, high + 0.08),
      levels: { 'gluteus_maximus@r': 1, 'gluteus_medius@r': 1, 'gluteus_minimus@r': 0.9, 'quadriceps@r': 0.5, 'hamstring@r': 0.5 },
      pose: (w) => { const r = way(w), c = bar(r); put(r); return { at: hands, tracks: { bar: [round(c.y), round(c.z)] } }; },
    });
  },
};
