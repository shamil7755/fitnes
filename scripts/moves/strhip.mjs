// Шпагаты, пах и сгибатели бедра. t = 0 — самая узнаваемая поза; у односторонних растягивается правая сторона.
import { Body, along, at, elbowTo } from './lib/body.mjs';
import { onBall } from './lib/calves-raise.mjs';
import { cycle } from './lib/cycle.mjs';
import { armTo, wristOf } from './lib/flow-limbs.mjs';
import { gripFor } from './lib/grip.mjs';
import { deg, tempo } from './lib/kit.mjs';
import { floorText } from './stretch2.mjs';
import { openHand } from './lib/hands.mjs';
import { kneeRise } from './lib/hamstretch-floor.mjs';
import { LONG, SIDES, V, Y, Z, bisect, cm, fingers, flip, footLow, lerp, onTips, part, round, say, stay, table, trunk } from './lib/hamstretch.mjs';
import { armsText, onOwnLeg } from './lib/hipmob-seat.mjs';
import { early, kneeAbove, kneelLunge, late, onHips, onToes } from './lib/quadstretch.mjs';
import { minimize } from './lib/solve.mjs';
import { mat } from './lib/still-legstretch.mjs';
import { ankles, hipHeight } from './lib/stretch-pose.mjs';
import { lay, touch } from './lib/stretch-touch.mjs';
import { catchFoot, footAxes, onKnee, overKnee, perch, rearTilt, rearToes, shinOnWall } from './lib/strhip-kneel.mjs';
import { pnf } from './lib/strhip-pnf.mjs';
import { armsOut, onFingertips, palmsOn, straddle, upTheWall, wideStand } from './lib/strhip-side.mjs';
import { frogOnHands, sideButterfly } from './lib/strhip-sit.mjs';
import { blockUnder, onBlocks, onHeel, rearKnee, toesUp } from './lib/strhip-split.mjs';
import { proneStrap, sideStrap } from './lib/strhip-strap.mjs';
import { F, kneel, legSpan } from './lib/yoga-floor.mjs';
import { inside } from './lib/yoga4.mjs';

/** Сгибатели бедра и прямая мышца растягиваются, остальные головки — слабее. */
const FRONT = (s, k = 1) => ({ [`iliacus@${s}`]: k, [`psoas_major@${s}`]: k, [`rectus_femoris@${s}`]: k, [`vastus_lateralis@${s}`]: 0.5, [`vastus_medialis@${s}`]: 0.5, [`vastus_intermedius@${s}`]: 0.5, [`tensor_fasciae_latae@${s}`]: 0.5 });

/** Правая ладонь лежит сзади на ягодице, пальцы вниз: она подсказывает, куда вести таз. Возвращает функцию кадра. */
function onSeat(b, log) {
  const h = b.joint('thigh_r'), pole = V(-0.55, 0.1, -1);
  b.setArm('r', { flexion: -20, abduction: 14, elbow: 70, supination: -30 });
  const seat = lay(b, 'r', { host: /^(pelvis|spine|thigh)/, hold: 'pelvis', to: h.clone().add(V(-0.005, 0.085, -0.1)), n: V(-0.45, 0.25, -1), dir: V(0.35, -1, 0), pole, wrist: -40, twist: -30, thumb: [0, 40, 5], flex: [10, 16] }, log);
  return (iters) => touch(b, 'r', seat, { pole, iters, wrist: -40 });
}

export const moves = {
  // ---------- сгибатели бедра ----------
  // Правое колено на коврике, правая ладонь на ягодице, левая — на переднем бедре. Таз под себя и вперёд — колено давит в пол — ещё глубже
  'n100184': (fig, log) => {
    const b = new Body(fig), rhythm = pnf({ first: 0.68 });
    const T = { pitch: [3, -1], pelvis: [6, -11], spine: [[-3, -2, -1, 0, 0], [4, 3, 2, 0, 0]], neck: [[0, 0, 0], [-1, -1, -1]] };
    trunk(b, T, 1);
    const lunge = kneelLunge(b, { knee: { x: 0.09, z: -0.32 }, foot: { x: 0.115, z: 0.36 }, a: [4, 33] });
    const body = (u, air = 0, push = 0) => { trunk(b, T, early(u, 0.55), air); for (const s of SIDES) b.arm[s].elevation += 1.2 * push; return lunge(late(u, 0.08)); };
    body(1);
    const left = onOwnLeg(b, [{ s: 'l', bone: 'thigh', leg: 'l', k: 0.62, face: V(0.12, 1, 0), dir: V(-0.5, 0, 0.9), pole: V(1, 0, -0.6) }], log);
    const push = onSeat(b, log), arms = (iters = 25) => [push(iters), ...left()];
    const res = cycle(b, log, { rhythm, pose: (u, t) => { body(u, rhythm.breath(t), rhythm.push(t)); arms(); }, levels: { ...FRONT('r'), 'gluteus_maximus@r': 0.5 }, gear: () => [mat(b, { z: -0.1 })] });
    for (const u of [1, 0.68, 0.5, 0.3, 0]) { const l = body(u), [r, a] = arms(60); log(`u ${u}: таз ${say(b.hips())}, колени ${l.r.knee.toFixed(0)} и ${l.l.knee.toFixed(0)}°, мимо ${l.r.off.toFixed(1)} ${l.l.miss.toFixed(1)}, над ковриком ${cm(kneeAbove(b))}, правая ${r.error.toFixed(1)}/${r.tilt.toFixed(0)}° ${b.text('r')}; ${armsText(b, [a])}; ${inside(b, ['кисть r/корпус', 'кисть r/бедро r', 'предплечье r/корпус', 'кисть l/бедро l', 'предплечье l/бедро l'])}`); }
    return res;
  },

  // Правая голень стоит вдоль стены за спиной, обе ладони на переднем бедре. Корпус выпрямляется — голень давит в стену — таз опускается глубже
  'n100193': (fig, log) => {
    const b = new Body(fig), WALL = -0.4, S = shinOnWall(fig, { x: 0.095, wall: WALL }), foot = { x: 0.115, z: 0.34, y: F, yaw: 4 }, rhythm = pnf({ first: 0.68 });
    const T = { pitch: [24, 3], pelvis: [9, -9], spine: [[2, 2, 1, 1, 0], [3, 2, 1, 0, 0]], neck: [[-5, -5, -5], [-1, -1, -1]], protraction: [10, 8] };
    const body = (u, air = 0, push = 0) => { trunk(b, T, early(u, 0.75), air); for (const s of SIDES) b.arm[s].elevation += 1.2 * push; overKnee(b, S.K, lerp(24, 35, late(u, 0.25))); return { r: kneel(b, 'r', S), l: b.step('l', foot) }; };
    body(1);
    const on = (s, k, face, dir, x) => ({ s, bone: 'thigh', leg: 'l', k, face, dir, pole: V(x, 0.1, -0.6) });
    const arms = onOwnLeg(b, [on('l', 0.8, V(0.5, 1, 0), V(-0.45, 0, 1), 1), on('r', 0.46, V(-0.25, 1, 0), V(1, 0, 0.35), -1)], log);
    const res = cycle(b, log, { rhythm, pose: (u, t) => { body(u, rhythm.breath(t), rhythm.push(t)); arms(u); }, levels: { 'rectus_femoris@r': 1, 'vastus_lateralis@r': 1, 'vastus_medialis@r': 1, 'vastus_intermedius@r': 1, 'iliacus@r': 0.8, 'psoas_major@r': 0.8, 'gluteus_maximus@r': 0.5 }, gear: () => [mat(b, { length: 1.25, z: round(WALL + 0.02 + 0.625) }), { kind: 'wall', z: WALL, turn: 180, width: 1.05, height: 1.3 }] });
    const shin = b.patch('голень у стены', /^(shin(_ease\d)?|foot|toes)_r$/);
    for (const u of [1, 0.68, 0.5, 0.3, 0]) { const l = body(u), a = arms(u); log(`u ${u}: наклон ${b.pitch.toFixed(0)}°, таз ${say(b.hips())}, колени ${l.r.knee.toFixed(0)} и ${l.l.knee.toFixed(0)}°, мимо ${l.r.off.toFixed(1)} ${l.l.miss.toFixed(1)}, над ковриком ${cm(kneeAbove(b))}, до стены ${cm(b.gap(shin, Z, WALL))}, левое колено ${say(b.joint('shin_l'))}; ${armsText(b, a)}; ${inside(b, ['голень r/бедро r', 'стопа r/корпус', 'стопа r/бедро r', 'кисть r/кисть l', 'кисть r/бедро l', 'кисть l/бедро l'])}`); }
    return res;
  },

  // Правое колено на коврике, правая кисть держит правую стопу и тянет её к ягодице, левая лежит на переднем бедре; потом вперёд идёт таз
  'n100220': (fig, log) => {
    const b = new Body(fig), rhythm = stay({ hold: 3, out: 2.6, rest: 0.4, back: 3, more: 1.8 }), foot = { x: 0.115, z: 0.34, y: F, yaw: 4 };
    const T = { pitch: [4, -1], pelvis: [6, -11], spine: [[-3, -2, -1, 0, 0], [4, 3, 2, 0, 0]], turn: [[1, 2, 3, 3, 2], [0, 0.5, 1, 1, 1]].map((l) => l.map((v) => -v)), side: [[-1, -1.5, -2, -1.5, -1], [0, 0, 0, 0, 0]], neck: [[0, 0, 0], [-1, -1, -1]] };
    trunk(b, T, 1);
    const knee = onKnee(b, { x: 0.09, z: -0.3, a: (u) => lerp(8, 27, late(u, 0.1)), s: (u) => lerp(71, 80, early(u, 0.8)) });
    const body = (u, air = 0) => { trunk(b, T, early(u, 0.8), air); Object.assign(b.arm.r, { protraction: lerp(-16, -12, u), elevation: lerp(-6, 0, u) }); return { r: knee(u), l: b.step('l', foot) }; };
    body(1);
    const left = onOwnLeg(b, [{ s: 'l', bone: 'thigh', leg: 'l', k: 0.66, face: V(0.12, 1, 0), dir: V(-0.5, 0, 0.9), pole: V(1, 0, -0.6) }], log), pole = V(-0.8, 0.15, -0.8);
    b.setArm('r', { flexion: -35, abduction: 10, elbow: 30, supination: -60 });
    const held = catchFoot(b, { spots: [[78, 0.2, 0], [60, 0.2, 0], [45, 0.3, -25], [60, 0.35, -30], [30, 0.4, -40], [78, 0.3, -30]], pole, thumb: [30, 10, 40] }, log);
    const arms = (iters = 30) => [touch(b, 'r', held, { pole, iters }), ...left()];
    const res = cycle(b, log, { rhythm, pose: (u, t) => { body(u, rhythm.breath(t)); arms(); }, levels: { 'rectus_femoris@r': 1, 'vastus_lateralis@r': 1, 'vastus_medialis@r': 1, 'vastus_intermedius@r': 1, 'iliacus@r': 0.8, 'psoas_major@r': 0.8, 'gluteus_maximus@r': 0.5 }, gear: () => [mat(b, { z: -0.1 })] });
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { const l = body(u), [r, a] = arms(80), f = footAxes(b); log(`u ${u}: таз ${say(b.hips())}, колени ${l.r.knee.toFixed(0)} и ${l.l.knee.toFixed(0)}°, мимо ${l.r.off.toFixed(1)} ${l.l.miss.toFixed(1)}, над ковриком ${cm(kneeAbove(b))}, стопа ${say(f.a)}, плечо ${say(b.joint('upper_arm_r'))}, правая ${r.error.toFixed(1)}/${r.tilt.toFixed(0)}° мимо ${(b.joint('hand_r').distanceTo(held.follow().p) * 1000).toFixed(1)} ${b.text('r')}; ${armsText(b, [a])}; ${inside(b, ['кисть r/стопа r', 'кисть r/голень r', 'стопа r/корпус', 'голень r/бедро r', 'предплечье r/корпус', 'кисть l/бедро l'])}`); }
    return res;
  },

  // Стойка в шаге, руки на поясе: оба колена сгибаются, правая пятка отрывается, правое бедро идёт вперёд, корпус отвесно
  'n771': (fig, log) => {
    const b = new Body(fig), rhythm = stay({ hold: 3, out: 2, rest: 0.5, back: 2.4, more: 1.6 }), front = { x: 0.1, z: 0.17, yaw: 5 }, rear = { x: 0.1, z: -0.1, y: 0, yaw: 5 };
    const T = { pitch: [1, -1], pelvis: [3, -12], spine: [[-1, -1, -1, 0, 0], [4, 4, 3, 1, 0]], neck: [[0, 0, 0], [-1, -1, 0]] };
    const body = (u, air = 0) => {
      trunk(b, T, early(u, 0.8), air);
      let l;
      for (let i = 0; i < 3; i++) { b.hipsAt(V(0, b.hips().y, lerp(-0.032, 0.075, late(u, 0.1)))); hipHeight(b, 'l', A.l, lerp(9, 42, u)); l = { l: b.step('l', front), r: onToes(b, rear, lerp(0, 44, late(u, 0.12)), V(0, 0, 1)) }; }
      return l;
    };
    b.hipsAt(V(0, 0.8, 0.05)); b.step('l', front);
    const A = { l: b.joint('foot_l') };
    body(1);
    const arms = onHips(b, {}, log);
    const res = cycle(b, log, { rhythm, pose: (u, t) => { body(u, rhythm.breath(t)); arms(); }, levels: { ...FRONT('r'), 'gluteus_maximus@r': 0.4 }, gear: () => [] });
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { const l = body(u), r = arms(60), c = b.com(); log(`u ${u}: таз ${say(b.hips())}, колени ${l.r.knee.toFixed(0)} и ${l.l.knee.toFixed(0)}°, не достаёт ${l.r.miss.toFixed(1)} ${l.l.miss.toFixed(1)}, стопа r над полом ${cm(footLow(b, 'r'))}, рука ${r.error.toFixed(1)}/${r.tilt.toFixed(0)}°, тяжесть ${say(c)}`); }
    return res;
  },

  // Боком на краю стула: левая ягодица на сиденье, левая рука на спинке; правая нога уходит назад на носок. Таз подкручивается и едет вперёд
  'n100211': (fig, log) => {
    const slant = 8, TOP = 0.42, CHAIR = { kind: 'hipchair', top: TOP, height: 0.82, half: 0.225, r: 0.016, x: 0.495, z: 0, turn: -90 }, edge = CHAIR.x - 0.0675 - 0.42, b = new Body(fig), rhythm = stay({ hold: 3, out: 2.2, rest: 0.4, back: 2.6, more: 1.8 });
    b.grasp({ ...gripFor(fig, CHAIR.r, slant, log), slant }, ['l']);
    const T = { pitch: [6, -2], pelvis: [7, -12], spine: [[-2, -1, -1, 0, 0], [5, 4, 2, 0, 0]], neck: [[-1, -1, -1], [-1, -1, -1]] }, front = { x: 0.115, z: 0.4, yaw: 6 }, rear = { x: 0.1, z: -0.7, y: 0, yaw: 3 }, X0 = -0.015;
    let l;
    const legs = (u) => { l = { l: b.step('l', front), r: rearToes(b, 'r', rear, lerp(60, 70, u), V(0, -1, 0.4)) }; }, zOf = (u) => lerp(-0.035, 0.045, late(u, 0.1));
    trunk(b, T, 1); b.hipsAt(V(X0, TOP + 0.08, zOf(1)));
    for (let i = 0; i < 2; i++) { rear.z = bisect((z) => { rear.z = z; legs(1); return l.r.knee - 50; }, -1.0, -0.45, 20); perch(b, { x: X0, z: zOf(1), top: TOP, edge }, () => legs(1)); }
    const seat = table(5, (u) => { trunk(b, T, early(u, 0.7)); return [perch(b, { x: X0, z: zOf(u), top: TOP, edge }, () => legs(u))]; });
    const body = (u, air = 0) => { trunk(b, T, early(u, 0.7), air); b.hipsAt(V(X0, seat(u)[0], zOf(u))); legs(u); };
    body(1);
    const rail = V(CHAIR.x, CHAIR.height, -0.02), pole = V(0.4, -0.7, -0.8), hold = (iters) => b.reach('l', (h) => [at(h.hold, rail), along(h.dir, Z.clone().negate()), elbowTo(h, pole, 60)], { iters, lim: { hand: [-45, 45] } });
    b.aimAt('l', rail.clone().add(V(-0.03, 0.08, -0.02)), pole, 0); hold(200);
    const push = onSeat(b, log);
    const res = cycle(b, log, { rhythm, pose: (u, t) => { body(u, rhythm.breath(t)); push(25); hold(25); return { at: { l: rail } }; }, levels: { ...FRONT('r'), 'gluteus_maximus@r': 0.5 }, gear: () => [CHAIR] });
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { body(u); const w = push(60), h = hold(60); log(`u ${u}: таз ${say(b.hips())}, колени ${l.r.knee.toFixed(0)} и ${l.l.knee.toFixed(0)}°, не достаёт ${l.r.miss.toFixed(1)} ${l.l.miss.toFixed(1)}, правое колено ${say(b.joint('shin_r'))}, над полом ${cm(kneeAbove(b, 0))}, левое ${say(b.joint('shin_l'))}, рука на спинке ${h.error.toFixed(1)} ${b.text('l')}, правая ${w.error.toFixed(1)}/${w.tilt.toFixed(0)}° ${b.text('r')}, тяжесть ${say(b.com())}; ${inside(b, ['бедро r/бедро l', 'кисть r/бедро r', 'кисть r/корпус'])}`); }
    return res;
  },

  // Правая стопа впереди, кисти по сторонам от неё: таз поднимается, передняя нога почти выпрямляется, потом таз опускается в низкий выпад
  'n617': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 5 }), foot = { x: 0.066, z: 0, yaw: 2 }, tip = V(-0.225, 0, 0.21), rhythm = stay({ hold: 3, out: 2.8, rest: 1.4, back: 2.8, more: 1.5, near: 0.94, give: 0.03 });
    const T = { pitch: [62, 92], pelvis: [-5, -2], spine: [[3, 3, 2, 1, 0], [2, 2, 2, 1, 0]], neck: [[-9, -9, -8], [-5, -5, -4]], protraction: [9, 10], elevation: [0, 2] }, HIP = [V(0, 0.3, -0.335), V(0, 0.7, -0.5)], rear = { x: 0.09, z: -1.1, y: 0, yaw: 4 }, low = b.patch('кисть r низ', /^(hand|index|middle|ring|little|thumb)\w*_r$/);
    let l, r, tilt = () => [58], lean = (u) => [lerp(...T.pitch, u)], drop = () => [0];
    const raw = (u, air = 0) => { trunk(b, T, u, air); b.pitch = lean(u)[0]; b.hipsAt(HIP[0].clone().lerp(HIP[1], u)); }, tent = (u) => 50 * part(u, 0.1, 0.95);
    const arm = (u, d = drop(u)[0]) => { const a = tent(u), t = onTips(H, tip, 4, a); b.fingers.r = fingers(H.fingers, LONG, a / 50); t.p.y -= d; return armTo(b, 'r', { ...t, pole: V(-0.35, 0, -1) }, { straight: 3 }); };
    // задняя нога: в выпаде почти прямая, а когда таз поднят, пятка опускается ровно настолько, чтобы нога осталась прямой
    raw(0); rear.z = bisect((z) => onBall(fig, { ...rear, z }, 58).p.distanceTo(flip(b.joint('thigh_l'))) - legSpan(fig, 6), -1.4, -0.9);
    { const A = (b.step('r', foot), b.joint('foot_r')), s = minimize([0.7, -0.5], ([y, z]) => { HIP[1].set(0, y, z); raw(1); return [(b.joint('thigh_r').distanceTo(A) - legSpan(fig, 14)) * 1000, (flip(b.joint('thigh_l')).distanceTo(onBall(fig, rear, 55).p) - legSpan(fig, 6)) * 1000]; }, [], { h: 1e-3 }); HIP[1].set(0, ...s.x); log(`таз наверху ${say(HIP[1])}, основание пальцев задней стопы ${cm(rear.z)}`); }
    // наклон корпуса — такой, чтобы руки остались почти прямыми, а кисти не сходили с места
    for (let i = 0; i < 2; i++) {
      drop = table(8, (u) => { raw(u); arm(u, 0); return [b.gap(low, Y, 0) + 0.001]; });
      const best = table(8, (u) => [bisect((p) => { raw(u); b.pitch = p; b.hipsAt(HIP[0].clone().lerp(HIP[1], u)); const e = arm(u); return e.miss > 0.05 ? -e.miss : e.bend - 4; }, 45, 120, 20)]);
      lean = best;
    }
    tilt = table(8, (u) => { raw(u); return [rearTilt(b, 'l', rear, 6)]; });
    const body = (u, air = 0) => { raw(u, air); l = { r: b.step('r', foot), l: rearToes(b, 'l', rear, tilt(u)[0]) }; r = arm(u); b.fingers.l = b.fingers.r; b.mirror('r', ['arm']); };
    const res = cycle(b, log, { rhythm, pose: (u, t) => { body(u, rhythm.breath(t)); }, levels: { 'hamstring@r': 1, 'gluteus_maximus@r': 0.6, 'gastrocnemius_medial@r': 0.5, 'gastrocnemius_lateral@r': 0.5, 'iliacus@l': 0.6, 'psoas_major@l': 0.6, 'rectus_femoris@l': 0.5 }, gear: () => [] });
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { body(u); log(`u ${u}: наклон ${b.pitch.toFixed(0)}°, таз ${say(b.hips())}, колени ${l.r.knee.toFixed(0)} и ${l.l.knee.toFixed(0)}°, не достаёт ${l.r.miss.toFixed(1)} ${l.l.miss.toFixed(1)}, пятка поднята ${tilt(u)[0].toFixed(0)}°, плечо ${say(b.joint('upper_arm_r'))}, ладонь ${tent(u).toFixed(0)}°, над полом ${cm(b.gap(low, Y, 0))}, локоть ${r.bend.toFixed(0)}, мимо ${r.miss.toFixed(1)}, запястье ${wristOf(b, 'r').map((v) => v.toFixed(0)).join('/')}, тяжесть ${say(b.com())}; ${inside(b, ['предплечье r/голень r', 'кисть r/стопа r', 'корпус/бедро r', 'плечо r/бедро r', 'голова/голень r'])}`); }
    return res;
  },

  // Лёжа на животе: ремень на подъёме правой стопы идёт над спиной к кистям у головы. Руки тянут его вперёд — колено сгибается, бедро отрывается от коврика
  'n355': (fig, log) => {
    const M = proneStrap(fig, { lie: { hip: 0.113, pitch: 88, spine: [0, 0, -1, -1, 0], neck: [2, 2, 2], protraction: 4, elevation: 10 }, thigh: [-8, 13], knee: [101, 114], fist: { x: 0.15, y: 0.32, y0: 0.27, z: [0, 0.32] }, elbow: V(-0.7, -0.9, 0.5) }, log), rhythm = stay({ hold: 3, out: 2.4, rest: 0.5, back: 2.8, more: 1.6 });
    M.show();
    return cycle(M.b, log, { rhythm, grips: 'rl', pose: (u, t) => M.pose(u, rhythm.breath(t)), levels: { ...FRONT('r'), 'vastus_lateralis@r': 0.8, 'vastus_medialis@r': 0.8, 'vastus_intermedius@r': 0.8 }, gear: M.gear });
  },

  // Лёжа на спине: прямая правая нога в стороне, ремень на подушечке стопы, оба конца в правой руке; рука тянет — нога уходит дальше
  'n354': (fig, log) => {
    const M = sideStrap(fig, { open: [36, 58], lift: [-2, 1], knee: [5, 4], hand: [0.41, 0.35, 0.06], near: [-0.12, 0.24, 0.1], elbow: V(-1, -0.8, 0) }, log), rhythm = stay({ hold: 3, out: 2.4, rest: 0.5, back: 2.8, more: 1.6 });
    M.show();
    return cycle(M.b, log, { rhythm, grips: 'r', pose: (u) => M.pose(u), levels: { 'adductor_longus@r': 1, 'adductor_magnus@r': 1, 'gracilis@r': 1, 'hamstring@r': 0.8 }, gear: M.gear });
  },

  // ---------- шпагаты ----------
  // Правая нога впереди: из низкого выпада её пятка медленно скользит вперёд, таз опускается; ладони всё время на блоках, корпус поднимается
  'n100178': (fig, log) => {
    const b = new Body(fig), Zk = -0.42, BLOCK = { x: 0.26, z: Zk + 0.65, top: F + 0.15 }, rhythm = stay({ hold: 3, out: 3, rest: 0.6, back: 3.4, more: 1.8, near: 0.94, give: 0.03 });
    const T = { pitch: [50, 32], spine: [[2, 2, 1, 0, 0], [-4, -5, -4, -2, 0]], neck: [[-7, -7, -6], [0, 0, 0]], protraction: [6, 2], elevation: [0, 0] }, A = (u) => lerp(34, 62, u);
    let rise = () => 0.044, up = (u) => 72 * u, lean = null, l;
    const legs = (u, r = rise(u), v = up(u)) => { const rear = rearKnee(b, { a: A(u), z: Zk, rise: r }); l = { rear, front: onHeel(b, 'r', { x: 0.085, yaw: 3, up: v, bend: lerp(80, 6, u) }) }; return l.front; };
    const body = (u, p = lean?.(u), air = 0) => { trunk(b, T, u, air); if (p !== undefined) b.pitch = p; return legs(u); };
    b.hipsAt(V(0, 0.45, -0.2)); body(1);
    { const t = table(6, (u) => { trunk(b, T, u); return [kneeRise(b, (v) => legs(u, v), A(u))]; }); rise = (u) => t(u)[0]; }
    up = toesUp((u, v) => { trunk(b, T, u); return legs(u, rise(u), v); }, 72);
    const on = onBlocks(b, body, { ...BLOCK, range: [2, 85] });
    lean = on.lean;
    const res = cycle(b, log, { rhythm, pose: (u, t) => { body(u, undefined, rhythm.breath(t)); on.arms(); }, levels: { 'hamstring@r': 1, 'gluteus_maximus@r': 0.5, 'gastrocnemius_medial@r': 0.4, 'gastrocnemius_lateral@r': 0.4, 'iliacus@l': 1, 'psoas_major@l': 1, 'rectus_femoris@l': 0.9, 'vastus_lateralis@l': 0.4, 'vastus_medialis@l': 0.4 }, gear: () => [{ kind: 'mat', width: 0.72, length: 1.95, thick: F, z: 0.1 }, blockUnder('r', BLOCK), blockUnder('l', BLOCK)] });
    for (const u of [1, 0.8, 0.6, 0.4, 0.2, 0]) { body(u); const r = on.arms(); log(`u ${u}: наклон ${b.pitch.toFixed(0)}°, таз ${say(b.hips())}, пятка z ${cm(l.front.heel)}, носок ${up(u).toFixed(0)}°, колени ${l.front.knee.toFixed(0)} и ${l.rear.knee.toFixed(0)}° (мимо ${l.rear.off.toFixed(1)}), сустав колена ${cm(rise(u))}, плечо ${say(b.joint('upper_arm_r'))}, локоть ${r.bend.toFixed(0)}, мимо ${r.miss.toFixed(1)}, запястье ${wristOf(b, 'r').map((v) => v.toFixed(0)).join('/')}; ${inside(b, ['предплечье r/бедро r', 'кисть r/бедро r', 'предплечье r/корпус', 'бедро r/корпус'])}`); }
    return res;
  },

  // Правая нога впереди: из низкого выпада таз уходит назад над левое колено, передняя нога выпрямляется на пятке, корпус с прямой спиной наклоняется; ладони на блоках
  'n100177': (fig, log) => {
    const b = new Body(fig), Zk = -0.34, HEEL = Zk + 0.76, BLOCK = { x: 0.25, z: Zk + 0.61, top: F + 0.15 }, rhythm = stay({ hold: 3, out: 2.6, rest: 0.6, back: 3, more: 1.8, near: 0.94, give: 0.03 });
    const T = { pitch: [50, 62], spine: [[2, 1, 0, 0, 0], [0, -1, -1, -1, -1]], neck: [[-7, -7, -6], [-3, -3, -3]], protraction: [6, 6], elevation: [0, 0] };
    let rise = () => 0.044, up = (u) => 72 * u, lean = null, l, a;
    // таз отходит назад ровно настолько, чтобы переднее колено было согнуто на 80 … 6°: у почти прямой ноги это видно до миллиметра, поэтому считается в каждом кадре
    const legs = (u, r = rise(u), v = up(u)) => {
      const put = (d) => { a = d; const rear = rearKnee(b, { a, z: Zk, rise: r }); l = { rear, front: onHeel(b, 'r', { x: 0.085, yaw: 3, up: v, z: HEEL }) }; return l.front; };
      put(bisect((d) => put(d).knee - lerp(80, 6, u), 0, 45, 22));
      return l.front;
    };
    const body = (u, p = lean?.(u), air = 0) => { trunk(b, T, u, air); if (p !== undefined) b.pitch = p; return legs(u); };
    b.hipsAt(V(0, 0.45, -0.2)); body(1);
    for (let i = 0; i < 2; i++) {
      up = toesUp((u, v) => { trunk(b, T, u); return legs(u, rise(u), v); }, 72);
      const t = table(5, (u) => { trunk(b, T, u); legs(u); const d = a; return [kneeRise(b, (v) => legs(u, v), d)]; });
      rise = (u) => t(u)[0];
    }
    const on = onBlocks(b, body, { ...BLOCK, range: [30, 88] });
    lean = on.lean;
    const res = cycle(b, log, { rhythm, pose: (u, t) => { body(u, undefined, rhythm.breath(t)); on.arms(); }, levels: { 'hamstring@r': 1, 'gastrocnemius_medial@r': 0.8, 'gastrocnemius_lateral@r': 0.8, 'soleus@r': 0.4, 'gluteus_maximus@r': 0.5 }, gear: () => [{ kind: 'mat', width: 0.72, length: 1.85, thick: F, z: 0 }, blockUnder('r', BLOCK), blockUnder('l', BLOCK)] });
    for (const u of [1, 0.8, 0.6, 0.4, 0.2, 0]) { body(u); const r = on.arms(); log(`u ${u}: наклон ${b.pitch.toFixed(0)}°, таз ${say(b.hips())}, заднее бедро ${a.toFixed(1)}°, носок ${up(u).toFixed(0)}°, колени ${l.front.knee.toFixed(0)} и ${l.rear.knee.toFixed(0)}° (мимо ${l.rear.off.toFixed(1)}), сустав колена ${cm(rise(u))}, плечо ${say(b.joint('upper_arm_r'))}, локоть ${r.bend.toFixed(0)}, мимо ${r.miss.toFixed(1)}, запястье ${wristOf(b, 'r').map((v) => v.toFixed(0)).join('/')}; ${inside(b, ['предплечье r/бедро r', 'предплечье r/голень r', 'кисть r/голень r', 'бедро r/корпус'])}`); }
    return res;
  },

  // Правая пятка на низкой опоре, нога прямая; левая рука на спинке стула сбоку, правая на бедре поднятой ноги. Корпус с прямой спиной наклоняется от таза
  'n100179': (fig, log) => {
    const slant = 8, b = new Body(fig), foot = { x: 0.1, z: 0, yaw: 6 }, STEP = 0.3, CHAIR = { kind: 'stretchchair', x: 0.44, z: 0.14, height: 0.94, half: 0.225, r: 0.016, turn: 90 }, rhythm = stay({ hold: 3, out: 2.2, rest: 0.4, back: 2.6, more: 1.8 });
    b.grasp({ ...gripFor(fig, CHAIR.r, slant, log), slant }, ['l']);
    const A = ankles(b, { l: foot }), T = { pitch: [13, 47], spine: [[0, 0, 0, 0, 0], [1, 0, -1, -1, -1]], neck: [[-2, -2, -1], [-5, -5, -5]], protraction: [3, 6], elevation: [-3, 1] };
    let heel, l;
    const body = (u, air = 0) => { trunk(b, T, u, air); b.hipsAt(V(0.02, 0.85, -0.04)); hipHeight(b, 'l', A.l, 6); l = { l: b.step('l', foot), r: onHeel(b, 'r', { x: 0.085, y: STEP, yaw: 3, up: 76, bend: 5 }) }; heel = l.r.heel; };
    body(1);
    const own = onOwnLeg(b, [{ s: 'r', bone: 'thigh', leg: 'r', k: 0.52, face: V(-0.25, 1, 0), dir: V(0.85, 0, 0.55), pole: V(-1, 0.1, -0.7) }], log);
    const rail = V(CHAIR.x, CHAIR.height, 0.17), pole = V(0.5, -0.5, -0.8), hold = (iters) => b.reach('l', (h) => [at(h.hold, rail), along(h.dir, Z.clone().negate()), elbowTo(h, pole, 60)], { iters, lim: { hand: [-45, 45] } });
    b.aimAt('l', rail.clone().add(V(-0.03, 0.08, -0.02)), pole, 0); hold(200);
    const res = cycle(b, log, { rhythm, pose: (u, t) => { body(u, rhythm.breath(t)); own(); hold(25); return { at: { l: rail } }; }, levels: { 'hamstring@r': 1, 'gluteus_maximus@r': 0.6, 'gastrocnemius_medial@r': 0.5, 'gastrocnemius_lateral@r': 0.5 }, gear: () => [{ kind: 'stepbox', top: STEP, width: 0.42, depth: 0.34, at: [-0.085, round(heel + 0.07)] }, CHAIR] });
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { body(u); const a = own(), h = hold(60); log(`u ${u}: наклон ${b.pitch.toFixed(0)}°, таз ${say(b.hips())}, пятка z ${cm(heel)}, колени ${l.r.knee.toFixed(0)} и ${l.l.knee.toFixed(0)}°, не достаёт ${l.r.miss.toFixed(1)} ${l.l.miss.toFixed(1)}, тяжесть ${say(b.com())}, плечо ${say(b.joint('upper_arm_r'))}, рука на спинке ${h.error.toFixed(1)} ${b.text('l')}; ${armsText(b, a)}; ${inside(b, ['кисть r/бедро r', 'предплечье l/корпус', 'предплечье r/корпус', 'бедро r/корпус'])}`); }
    return res;
  },

  // ---------- пах и поперечный шпагат ----------
  // Широкая стойка, ладони на коврике под плечами: стопы медленно скользят в стороны, таз опускается, спина остаётся прямой
  'n100180': (fig, log) => {
    const b = new Body(fig), rhythm = stay({ hold: 3, out: 2.8, rest: 0.6, back: 3.2, more: 1.8, near: 0.94, give: 0.03 });
    const T = { pitch: [112, 100], spine: [[0, 0, 0, -1, -1], [0, 0, 0, -1, -1]], neck: [[-4, -4, -4], [-5, -5, -5]], protraction: [6, 6], elevation: [2, 2] }, TIP = { x: 0.21, z: 0.53 };
    let lean = null, l;
    const body = (u, p = lean?.(u), air = 0) => { trunk(b, T, u, air); if (p !== undefined) b.pitch = p; l = wideStand(b, { x: lerp(0.44, 0.6, u), z: -0.11, bend: 4 }); };
    b.hipsAt(V(0, 0.7, -0.11)); body(1);
    const ramp = (k, w = 0.07) => (k <= -w ? 0 : k >= w ? k : (k + w) ** 2 / (4 * w)), rise = (u) => deg(Math.asin(0.82 * ramp(1 - u / 0.87))), palms = onFingertips(b, (u) => body(u, 105), { tip: TIP, rise }), t = table(8, (u) => [bisect((p) => { body(u, p); const e = palms(u); return e.miss > 0.05 ? -e.miss : e.bend - 7; }, 80, 128, 20)]);
    lean = (u) => t(u)[0];
    const res = cycle(b, log, { rhythm, pose: (u, t) => { body(u, undefined, rhythm.breath(t)); palms(u); }, levels: { adductor_longus: 1, adductor_brevis: 1, adductor_magnus: 1, gracilis: 1, hamstring: 0.8 }, gear: () => [{ kind: 'mat', width: 1.85, length: 0.85, thick: F, z: 0.17 }] });
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { body(u); const r = palms(u); log(`u ${u}: наклон ${b.pitch.toFixed(0)}°, таз ${say(b.hips())}, колени ${l.map((k) => k.knee.toFixed(0)).join(' ')}, не достаёт ${l.map((k) => k.miss.toFixed(1)).join(' ')}, тяжесть ${say(b.com())}, плечо ${say(b.joint('upper_arm_r'))}, локоть ${r.bend.toFixed(0)}, мимо ${r.miss.toFixed(1)}, запястье ${wristOf(b, 'r').map((v) => v.toFixed(0)).join('/')}; ${floorText(b)}`); }
    return res;
  },

  // Сидя, ладони на двух блоках перед собой: прямые ноги медленно расходятся пятками по коврику, носки вверх, корпус немного подаётся вперёд
  'n100181': (fig, log) => {
    const b = new Body(fig), h = F + 0.1, BLOCK = { x: 0.17, z: 0.4, top: h }, rhythm = stay({ hold: 3, out: 2.8, rest: 0.6, back: 3.2, more: 1.8, near: 0.94, give: 0.03 });
    const T = { pitch: [15, 24], spine: [[2, 2, 1, 0, 0], [1, 1, 0, -1, -1]], neck: [[-1, -1, -1], [-2, -2, -2]], protraction: [8, 8], elevation: [2, 0] };
    const body = straddle(b, { T, open: (u) => lerp(44, 66, u), toe: 4 }, log);
    body(1);
    const palms = palmsOn(b, BLOCK);
    let l;
    const res = cycle(b, log, { rhythm, pose: (u, t) => { body(u, rhythm.breath(t)); palms(); }, levels: { adductor_longus: 1, adductor_brevis: 1, adductor_magnus: 1, gracilis: 1, hamstring: 0.8, gluteus_maximus: 0.4 }, gear: () => [{ kind: 'mat', width: 1.75, length: 1.25, thick: F, z: 0.25 }, blockUnder('r', BLOCK), blockUnder('l', BLOCK)] });
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { l = body(u); const r = palms(); log(`u ${u}: таз ${say(b.hips())}, колено ${l.knee.toFixed(0)}, пятка ${say(b.joint('foot_r'))}, плечо ${say(b.joint('upper_arm_r'))}, локоть ${r.bend.toFixed(0)}, мимо ${r.miss.toFixed(1)}, запястье ${wristOf(b, 'r').map((v) => v.toFixed(0)).join('/')}; ${floorText(b)}`); }
    return res;
  },

  // Сидя, пальцы рук упираются в коврик за спиной, корпус прямой: ноги врозь — пятки тянутся друг к другу и остаются на месте — ноги расходятся дальше
  'n100191': (fig, log) => {
    const b = new Body(fig), rhythm = pnf({ first: 0.66 });
    const T = { pitch: [-2, 3], spine: [[0, -1, -1, -1, 0], [0, -1, -1, -1, 0]], neck: [[1, 1, 1], [0, 0, 0]], protraction: [-8, -8], elevation: [-2, -2] };
    const body = straddle(b, { T, open: (u) => lerp(42, 64, u), toe: 4 }, log);
    body(1);
    const palms = onFingertips(b, (u) => body(u), { tip: { x: 0.26, z: -0.3 }, yaw: 165, rise: () => 60, pole: V(-0.4, 0.1, -1), n: 4 });
    let l;
    const res = cycle(b, log, { rhythm, pose: (u, t) => { const k = rhythm.push(t); body(u, rhythm.breath(t), -4 * k); for (const s of SIDES) b.arm[s].elevation += 1.2 * k; palms(u); }, levels: { adductor_longus: 1, adductor_brevis: 1, adductor_magnus: 1, gracilis: 1, hamstring: 0.8 }, gear: () => [{ kind: 'mat', width: 1.75, length: 1.25, thick: F, z: 0.12 }] });
    for (const u of [1, 0.66, 0.33, 0]) { l = body(u); const r = palms(u); log(`u ${u}: таз ${say(b.hips())}, колено ${l.knee.toFixed(0)}, пятка ${say(b.joint('foot_r'))}, плечо ${say(b.joint('upper_arm_r'))}, локоть ${r.bend.toFixed(0)}, мимо ${r.miss.toFixed(1)}, запястье ${wristOf(b, 'r').map((v) => v.toFixed(0)).join('/')}; ${floorText(b)}`); }
    return res;
  },

  // Лёжа, ягодицы у стены, руки в стороны: прямые ноги скользят пятками по стене и раскрываются под своим весом
  'n100165': (fig, log) => {
    const b = new Body(fig), rhythm = stay({ hold: 3, out: 3.4, rest: 0.6, back: 4, more: 2, near: 0.94, give: 0.04 }), W = upTheWall(b, { out: (u) => lerp(7, 46, u) }, log);
    armsOut(b, 40, log);
    const res = cycle(b, log, { rhythm, pose: (u) => { W.legs(u); }, levels: { adductor_longus: 1, adductor_brevis: 1, adductor_magnus: 1, gracilis: 1, hamstring: 0.8 }, gear: () => [{ kind: 'mat', width: 0.8, length: 1.8, thick: F, z: round(W.wall - 0.92) }, { kind: 'wall', z: round(W.wall + 0.001), width: 1.7, height: 1.25 }] });
    const foot = b.patch('пятка r', /^(foot|shin)(_ease\d)?_r$/);
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { const l = W.legs(u); log(`u ${u}: стена ${cm(W.wall)}, таз ${say(b.hips())}, колено ${l.knee.toFixed(0)}, не достаёт ${l.miss.toFixed(1)}, стопа ${say(b.joint('foot_r'))}, от стены ${cm(-b.gap(foot, Z.clone().negate(), -W.wall))}; ${floorText(b)}`); }
    return res;
  },

  // На ладонях и широко разведённых коленях: таз плавно уходит назад, к стопам, и вперёд, руки и спина прямые
  'n100235': (fig, log) => {
    const M = frogOnHands(fig, { knee: 0.4, foot: { out: 0.02, toe: 0.1 }, swing: [-12, 55], hand: { x: 0.2, z: 0.46, yaw: 6 }, spine: [0, -1, 0, 0, 0], neck: [-4, -5, -5], girdle: { protraction: 6, elevation: -2 } }, log), { b } = M;
    M.show();
    const rhythm = tempo([{ id: 'hold', dur: 1 }, { id: 'down', dur: 2.1 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 2.3 }]);
    return cycle(b, log, { rhythm, pose: (u) => { M.body(u); }, levels: { adductor_longus: 1, adductor_brevis: 1, adductor_magnus: 1, gracilis: 1, gluteus_maximus: 0.5 }, gear: () => [{ kind: 'mat', width: 1.4, length: 1.6, thick: F, z: 0.1 }] });
  },

  // Сидя в «бабочке»: левая ладонь на коврике сбоку, правая за головой; корпус наклоняется влево, правый локоть поднимается к потолку
  'n654': (fig, log) => {
    const M = sideButterfly(fig, { z: 0.3, T: { pitch: [1, 0], spine: [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0]], side: [[0, 0, 0, 0, 0], [6, 8, 8, 7, 4]], neck: [[0, 0, 0], [0, 0, 0]], protraction: [0, 0], elevation: [0, 2] }, nape: { s: 0.045, side: 70, tilt: 5 }, pole: [V(-1, 0, 0.1), V(-1, 0.3, 0)], tip: { x: 0.53, z: -0.1 } }, log), { b } = M, rhythm = stay({ hold: 3, out: 2.4, rest: 0.4, back: 2.8, more: 1.8 });
    M.show();
    return cycle(b, log, { rhythm, pose: (u, t) => { M.body(u, rhythm.breath(t)); M.arms(u); }, levels: { 'obliques@r': 1, 'quadratus_lumborum@r': 0.6, 'latissimus_dorsi@r': 0.5, 'intercostals@r': 0.5, adductor_longus: 0.35, adductor_magnus: 0.35 }, gear: () => [{ kind: 'mat', width: 1.3, length: 1.1, thick: F, z: 0.1 }] });
  },
};
