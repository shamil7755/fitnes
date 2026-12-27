// Растяжка передней поверхности бедра и сгибателей, упражнения для колена и таза стоя. t = 0 — самая узнаваемая поза.
import * as THREE from 'three';
import { kneeling } from './lib/base.mjs';
import { Body, along, at, elbowTo } from './lib/body.mjs';
import { onWaist } from './lib/calves3-hold.mjs';
import { cycle } from './lib/cycle.mjs';
import { armTo, wristOf } from './lib/flow-limbs.mjs';
import { ring, strap } from './lib/bands-ring.mjs';
import { gripFor } from './lib/grip.mjs';
import { openHand } from './lib/hands.mjs';
import { curve } from './lib/jumps-air.mjs';
import { tempo } from './lib/kit.mjs';
import { footing, instep } from './lib/lunge-kit.mjs';
import { deep, kneeGap, limit, pose, put, under } from './lib/lunges2-step.mjs';
import { strip } from './lib/rotators-band.mjs';
import { ankles, hipHeight, lowest } from './lib/stretch-pose.mjs';
import { palmOn } from './lib/stretch2-skin.mjs';
import { mat, onLeg } from './lib/still-legstretch.mjs';
import { touch } from './lib/stretch-touch.mjs';
import { drill, wave } from './lib/walks-drill.mjs';
import { palmDown } from './lib/yoga-floor.mjs';
import { inside } from './lib/yoga4.mjs';
import { LONG, LOOSE, SIDES, V, bisect, cm, fingers, flatOn, flip, flipQ, footLow, lerp, onFeet, part, rad, round, s5, say, stay, steady, table, trunk } from './lib/hamstretch.mjs';
import { F, behind, bump, early, handLow, kneeAbove, kneelLunge, late, onHips, onToes, liftLeg, raiseArm, sideArm, unroll } from './lib/quadstretch.mjs';

/** Сгибатели бедра и прямая мышца растягиваются, остальные головки — слабее; ягодица этой ноги держит таз подкрученным. */
const FRONT = (s, k = 1) => ({ [`iliacus@${s}`]: k, [`psoas_major@${s}`]: k, [`rectus_femoris@${s}`]: k, [`vastus_lateralis@${s}`]: 0.5, [`vastus_medialis@${s}`]: 0.5, [`vastus_intermedius@${s}`]: 0.5, [`tensor_fasciae_latae@${s}`]: 0.5 });

/** Ритм из отрезков { id, dur } без своего хода: положение тела считает сама функция позы. */
const spans = (list) => { let from = 0; const phases = list.map(({ id, dur }) => ({ id, from: round(from), to: round(from += dur) })); return { total: round(from), phases, u: () => 1 }; };

export const moves = {
  // Правое колено на коврике, руки на поясе. Сначала таз подкручивается под себя, потом весь корпус едет вперёд; на выдохе — ещё чуть дальше
  'n1537': (fig, log) => {
    const b = new Body(fig), rhythm = stay({ hold: 3, out: 2.2, rest: 0.4, back: 2.6, more: 1.8 });
    const T = { pitch: [1, -2], pelvis: [6, -10], spine: [[-3, -2, -1, 0, 0], [4, 3, 2, 0, 0]], neck: [[0, 0, 0], [-1, -1, -1]] };
    trunk(b, T, 1);
    const lunge = kneelLunge(b, { knee: { x: 0.09, z: -0.32 }, foot: { x: 0.115, z: 0.33 }, a: [4, 29] });
    const body = (u, air = 0) => { trunk(b, T, early(u, 0.6), air); return lunge(late(u, 0.2)); };
    body(1);
    const arms = onHips(b, {}, log);
    const res = cycle(b, log, { rhythm, pose: (u, t) => { body(u, rhythm.breath(t)); arms(); }, levels: { ...FRONT('r'), 'gluteus_maximus@r': 0.5 }, gear: () => [mat(b, { z: -0.12 })] });
    for (const u of [1, 0.93, 0.7, 0.5, 0.3, 0]) { const l = body(u), r = arms(60); log(`u ${u}: таз ${say(b.hips())}, колени ${l.r.knee.toFixed(0)} и ${l.l.knee.toFixed(0)}°, мимо ${l.r.off.toFixed(1)} ${l.l.miss.toFixed(1)}, колено над ковриком ${cm(kneeAbove(b))}, рука ${r.error.toFixed(1)}/${r.tilt.toFixed(0)}°, тяжесть ${say(b.com())}`); }
    return res;
  },

  // Правое колено на коврике, левая ладонь на переднем бедре. Таз под себя, вперёд, и правая рука тянется вверх с лёгким наклоном влево
  'n1514': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 1, curl: [5, 7, 5] }), rhythm = stay({ hold: 3, out: 3.4, rest: 0.4, back: 3.8, more: 1.8 });
    const T = { pitch: [1, -2], pelvis: [6, -10], spine: [[-3, -2, -1, 0, 0], [4, 3, 1, -1, -1]], side: [[0, 0, 0, 0, 0], [1.5, 2, 2.5, 2.5, 2]], neck: [[0, 0, 0], [-1, -2, -2]] };
    trunk(b, T, 1);
    const lunge = kneelLunge(b, { knee: { x: 0.09, z: -0.32 }, foot: { x: 0.115, z: 0.34 }, a: [4, 29] });
    const body = (u, air = 0) => {
      trunk(b, T, early(u, 0.5), air);
      const lift = late(u, 0.4); b.spine.side_bend = T.side[1].map((v) => v * lift); b.arm.r.elevation = 9 * lift;
      return lunge(late(u, 0.15));
    };
    body(1);
    const pole = V(1, 0.05, -0.55), held = (b.setArm('l', { flexion: 30, abduction: 10, elbow: 40, supination: -80 }), onLeg(b, 'l', 'l', { k: 0.53, n: V(0.12, 1, 0), dir: V(-0.55, 0, 0.9), pole, wrist: -30 }, log));
    let r, l;
    const arms = (u, iters = 25) => {
      const k = late(u, 0.12, 0.75); b.fingers.r = fingers(LOOSE, H.fingers, part(u, 0.3, 0.8));
      r = raiseArm(b, H, 'r', lerp(5, 176, k), { out: [11, 1], tilt: 12 * late(u, 0.4), long: lerp(0.5, 0.511, k) });
      l = touch(b, 'l', held, { pole, iters, wrist: -30 });
    };
    arms(1);
    const res = cycle(b, log, { rhythm, pose: (u, t) => { body(u, rhythm.breath(t)); arms(u); }, levels: { ...FRONT('r'), 'gluteus_maximus@r': 0.5, 'obliques@r': 0.4 }, gear: () => [mat(b, { z: -0.12 })] });
    for (const u of [1, 0.93, 0.8, 0.7, 0.5, 0.3, 0]) { const g = body(u); arms(u, 60); log(`u ${u}: таз ${say(b.hips())}, колени ${g.r.knee.toFixed(0)} и ${g.l.knee.toFixed(0)}°, правая кисть ${say(b.joint('hand_r'))}, локоть ${r.bend.toFixed(0)}, мимо ${r.miss.toFixed(1)}, супинация ${r.supination.toFixed(0)}, запястье ${wristOf(b, 'r').map((v) => v.toFixed(0)).join('/')}; левая ${l.error.toFixed(1)}/${l.tilt.toFixed(0)}° ${b.text('l')}; ${inside(b, ['кисть r/бедро r', 'кисть l/бедро l'])}`); }
    return res;
  },

  // Ладони на полу по сторонам передней стопы, правая нога сзади на подушечке, колено на весу; таз уходит вперёд и вниз
  'n1542': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 5 }), foot = { x: 0.066, z: 0.1, y: F, yaw: 2 }, palm = palmDown(H, { x: 0.215, z: 0, yaw: 6 }), rhythm = stay({ hold: 3, out: 2.2, rest: 0.4, back: 2.6, more: 1.8 });
    const T = { pitch: [80, 60], pelvis: [2, -5], spine: [[1, 1, 1, 1, 0], [3, 3, 2, 1, 0]], neck: [[-13, -13, -11], [-9, -9, -8]], protraction: [12, 9], elevation: [2, 0] }, HIP = [V(0, 0.43, -0.46), V(0, 0.28, -0.35)];
    let lean = () => T.pitch[1], z = 0;
    const raw = (u, air = 0) => { trunk(b, T, u, air); b.hipsAt(HIP[0].clone().lerp(HIP[1], late(u, 0, 0.6))); };
    const S = () => b.joint('upper_arm_r'), solve = () => { const t = table(8, (u) => { raw(u); return [bisect((p) => { raw(u); b.pitch = p; b.hipsAt(HIP[0].clone().lerp(HIP[1], late(u, 0, 0.6))); return S().distanceTo(palm.p) - 0.5; }, 96, 30, 16)]; }); lean = (u) => t(u)[0]; };
    b.fingers.r = b.fingers.l = H.fingers;
    let r;
    const arms = () => { r = armTo(b, 'r', { ...palm, pole: V(-0.35, 0, -1) }, { straight: 3 }); b.mirror('r', ['arm']); };
    const body = (u, air = 0) => {
      raw(u, air); b.pitch = lean(u); b.hipsAt(HIP[0].clone().lerp(HIP[1], late(u, 0, 0.6)));
      const l = b.step('l', { ...foot, pole: V(-0.03, 0, 1) }); arms();
      return { l, r: onToes(b, { x: 0.09, z }, lerp(72, 58, u)) };
    };
    raw(1); arms(); solve(); solve();
    raw(1); b.pitch = lean(1); b.hipsAt(HIP[1]); z = behind(b, { x: 0.09 }, 58, 6);
    body(1);
    const res = cycle(b, log, { rhythm, pose: (u, t) => { body(u, rhythm.breath(t)); }, levels: { ...FRONT('r'), 'gluteus_maximus@l': 0.5, 'hamstring@l': 0.4 }, gear: () => [mat(b, { z: round((z + 0.2) / 2, 100) })] });
    for (const u of [1, 0.93, 0.7, 0.5, 0.3, 0]) { const g = body(u); log(`u ${u}: наклон ${b.pitch.toFixed(0)}°, таз ${say(b.hips())}, колени ${g.r.knee.toFixed(0)} и ${g.l.knee.toFixed(0)}°, не достаёт ${g.r.miss.toFixed(1)} ${g.l.miss.toFixed(1)}, заднее колено над ковриком ${cm(kneeAbove(b))}, плечо ${say(S())}, локоть ${r.bend.toFixed(0)}, мимо ${r.miss.toFixed(1)}, запястье ${wristOf(b, 'r').map((v) => v.toFixed(0)).join('/')}; ${inside(b, ['предплечье l/голень l', 'плечо l/бедро l'])}`); }
    return res;
  },

  // Выпад, ладони на полу по сторонам передней стопы; корпус поворачивается к передней ноге, и левая рука описывает дугу через сторону вверх
  'n1538': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 5 }), foot = { x: 0.1, z: 0, y: F, yaw: 4 }, rhythm = stay({ hold: 2.4, out: 3, rest: 0.4, back: 3.2, more: 1.6, near: 0.94, give: 0.04, ease: (k) => steady(k, 0.36) });
    const T = { pitch: [70, 70], pelvis: [0, 0], spine: [[1, 1, 1, 0, 0], [0, 0, -1, -1, -1]], turn: [[0, 0, 0, 0, 0], [7, 9, 11, 11, 10]], neck: [[-10, -10, -9], [-3, -3, -3]], look: [[0, 0, 0], [15, 15, 13]] }, HIP = V(0, 0.4, -0.37);
    const right = palmDown(H, { x: 0.12, z: 0.05, yaw: 0 }), g = palmDown(H, { x: 0.255, z: 0.04, yaw: 4 }), left = { p: flip(g.p), q: flipQ(g.q) };
    let lean = () => 70, z = -1, r, l;
    const raw = (u, p, air = 0) => { trunk(b, T, late(u, 0, 0.6), air); b.pelvis.rotation = 6 * u; b.pitch = p; Object.assign(b.arm.r, { protraction: 8 }); Object.assign(b.arm.l, { protraction: lerp(8, -8, u) }); b.hipsAt(HIP); };
    const armR = () => armTo(b, 'r', { ...right, pole: V(-0.35, 0, -1) }, { straight: 3 });
    // левая рука: кисть снимается с пола — локоть чуть сгибается, запястье распрямляется, — потом прямая рука идёт дугой через сторону вверх; предплечье поворачивается весь путь
    let floor = null, sky = null;
    const armL = (u, q = null) => {
      const k = late(u, 0.03, 0.6);
      const a = armTo(b, 'l', {
        p: (S) => {
          const d = left.p.clone().sub(S), L = d.length(); d.divideScalar(L);
          const f = lerp(Math.atan2(d.y, d.x), rad(81), k), z1 = lerp(d.z, -0.06, k), c = Math.sqrt(1 - z1 * z1);
          return S.clone().add(V(Math.cos(f) * c, Math.sin(f) * c, z1).multiplyScalar(lerp(Math.min(L, 0.51), 0.512, part(u, 0, 0.3)) - 0.085 * bump(u, 0, 0.56)));
        }, q: q ?? left.q, pole: V(0.25, 0, -1),
      }, { straight: 3 });
      if (!q) unroll(b, 'l', floor, sky, part(u, 0.04, 0.95), part(u, 0.01, 0.56));
      return a;
    };
    const ends = () => {
      const keep = (u, q) => { raw(u, lean(u)); armL(u, q); const { supination, fixed } = b.arm.l; return { supination, fixed }; }, up = V(Math.cos(rad(81)), Math.sin(rad(81)), -0.06).normalize(), n = V(0, 0, -1);
      floor = keep(0, left.q); sky = keep(1, palmOn(H, 'l', n.addScaledVector(up, -n.dot(up)).normalize(), up));
    };
    b.fingers.r = H.fingers;
    const arms = (u) => { r = armR(); l = armL(u); b.fingers.l = fingers(H.fingers, LONG, part(u, 0.02, 0.5)); };
    for (let i = 0; i < 2; i++) { const t = table(8, (u) => [bisect((p) => { raw(u, p); armR(); return b.joint('upper_arm_r').distanceTo(right.p) - 0.505; }, 90, 45, 16)]); lean = (u) => t(u)[0]; }
    const body = (u, air = 0) => { raw(u, lean(u), air); const f = b.step('l', foot), a = onToes(b, { x: 0.1, z }, 58); arms(u); return { l: f, r: a }; };
    ends(); raw(1, lean(1)); z = behind(b, { x: 0.1 }, 58, 6); body(1);
    const res = cycle(b, log, { rhythm, pose: (u, t) => { body(u, rhythm.breath(t)); }, levels: { obliques: 1, 'latissimus_dorsi@l': 0.4, ...FRONT('r', 0.9), 'gluteus_maximus@l': 0.5, 'chest@l': 0.4 }, gear: () => [mat(b, { z: round((z + 0.2) / 2, 100) })] });
    for (const u of [1, 0.94, 0.8, 0.6, 0.4, 0.3, 0.2, 0.15, 0.1, 0.05, 0]) { const f = body(u); log(`u ${u}: наклон ${b.pitch.toFixed(0)}°, таз ${say(b.hips())}, колени ${f.r.knee.toFixed(0)} и ${f.l.knee.toFixed(0)}°, не достаёт ${f.r.miss.toFixed(1)} ${f.l.miss.toFixed(1)}, плечи ${say(b.joint('upper_arm_r'))} / ${say(b.joint('upper_arm_l'))}, левая кисть ${say(b.joint('hand_l'))}, до пола ${cm(handLow(b, 'l', F))}, локти ${r.bend.toFixed(0)} ${l.bend.toFixed(0)}, мимо ${r.miss.toFixed(1)} ${l.miss.toFixed(1)}, супинация ${b.arm.l.supination.toFixed(0)}, запястья ${SIDES.map((s) => wristOf(b, s).map((v) => v.toFixed(0)).join('/')).join(' ')}; ${inside(b, ['предплечье l/голень l', 'кисть l/голень l', 'предплечье r/голень l', 'плечо l/бедро l'])}`); }
    return res;
  },

  // Подъём задней стопы лежит на скамье, руки на поясе. Опуститься в выпад, подкрутить таз и подать его вперёд — три секунды — и вернуться
  'n1595': (fig, log) => {
    const b = new Body(fig), top = 0.42, wide = 0.29, foot = { x: 0.095, z: 0.44, yaw: 5 }, rear = { x: 0.105, z: -0.42, top }, rhythm = stay({ hold: 2, out: 2.2, rest: 0.4, back: 2.6, more: 1, near: 0.92, give: 0.03 });
    const T = { pitch: [4, 0], pelvis: [5, -11], spine: [[-2, -1, -1, 0, 0], [4, 3, 2, 0, 0]], neck: [[-1, -1, -1], [-1, -1, -1]] }, HIP = { y: [0.768, 0.5], z: [0.03, 0.0], fwd: 0.055, sink: 0.025 };
    let l, r;
    const body = (u, air = 0) => {
      const d = early(u, 0.85, 0.6), f = late(u, 0.4);
      trunk(b, T, late(u, 0.3), air);
      b.hipsAt(V(0, lerp(...HIP.y, d) - HIP.sink * f, lerp(...HIP.z, d) + HIP.fwd * f));
      l = b.step('l', foot); r = instep(b, 'r', { ...rear, drop: lerp(34, 24, d), curl: lerp(9, 6, d) });
    };
    body(1);
    HIP.y[1] = bisect((y) => { HIP.y[1] = y; body(1); return kneeAbove(b, 0) - 0.035; }, 0.42, 0.62, 14); body(1);
    const arms = onHips(b, {}, log), edge = b.joint('foot_r').z - 0.042;
    const res = cycle(b, log, { rhythm, pose: (u, t) => { body(u, rhythm.breath(t)); arms(); }, levels: { ...FRONT('r'), 'gluteus_maximus@r': 0.5 }, gear: () => [{ kind: 'bench', top, width: wide, length: 1.15, thick: 0.075, from: -0.575, alone: true, at: [-0.02, round(edge - wide / 2), 90] }] });
    log(`таз внизу ${cm(HIP.y[1])}, край скамьи ${edge.toFixed(3)}`);
    for (const u of [1, 0.92, 0.7, 0.5, 0.3, 0]) { body(u); const a = arms(60), c = b.com(), f = b.arch(foot), h = b.joint('foot_r').z; log(`u ${u}: таз ${say(b.hips())}, колени ${r.knee.toFixed(0)} и ${l.knee.toFixed(0)}°, не достаёт ${r.miss.toFixed(1)} ${l.miss.toFixed(1)}, заднее колено ${say(b.joint('shin_r'))}, над полом ${cm(kneeAbove(b, 0))}, переднее ${say(b.joint('shin_l'))}, рука ${a.error.toFixed(1)}/${a.tilt.toFixed(0)}°, на передней ноге ${((c.z - h) / (f - h) * 100).toFixed(0)}%`); }
    return res;
  },

  // Кауч-стретч: колено у скамьи, голень стоит вдоль неё, стопа подъёмом на краю. Корпус с лёгким наклоном выпрямляется до вертикали, ягодица напряжена
  'n1621': (fig, log) => {
    const b = new Body(fig), lean = 20, K = V(-0.095, F + 0.05, -0.1), q = kneeling(fig, 14), A = K.clone().add(V(0, 0.3995 * Math.cos(rad(lean)), -0.3995 * Math.sin(rad(lean)))), top = round(A.y + lowest(fig, q) + 0.012), foot = { x: 0.12, z: 0.42, y: F, yaw: 4 };
    const T = { pitch: [27, 2], pelvis: [9, -8], spine: [[1, 1, 1, 1, 0], [3, 2, 1, 0, 0]], neck: [[-6, -6, -6], [0, 0, 0]] }, ANGLE = [22, 10], rhythm = stay({ hold: 2.4, out: 2.2, rest: 0.6, back: 2.6, more: 1.4, near: 0.93, give: 0.04 });
    const body = (u, air = 0) => {
      trunk(b, T, late(u, 0, 0.6), air);
      const a = rad(lerp(...ANGLE, late(u, 0, 0.6)));
      let r, l;
      for (let i = 0; i < 3; i++) { const h = b.joint('thigh_r'), L = Math.sqrt(0.4223 ** 2 - (h.x - K.x) ** 2); b.shift.y += K.y + L * Math.cos(a) - h.y; b.shift.z += K.z + L * Math.sin(a) - h.z; }
      r = b.legTo('r', { p: A, q, pole: K.clone().sub(b.joint('thigh_r')) }); l = b.step('l', foot);
      return { r, l };
    };
    body(1);
    const arms = onHips(b, {}, log);
    const res = cycle(b, log, { rhythm, pose: (u, t) => { body(u, rhythm.breath(t)); arms(); }, levels: { 'rectus_femoris@r': 1, 'vastus_lateralis@r': 1, 'vastus_medialis@r': 1, 'vastus_intermedius@r': 1, 'iliacus@r': 0.8, 'psoas_major@r': 0.8, 'gluteus_maximus@r': 0.5 }, gear: () => [mat(b, { length: 1.05, z: 0.23 }), { kind: 'bench', top, width: 0.29, length: 1.1, thick: 0.075, from: -0.55, alone: true, at: [-0.05, round(A.z - 0.03 - 0.145), 90] }] });
    log(`скамья ${top}`);
    for (const u of [1, 0.93, 0.7, 0.5, 0.3, 0]) { const { r, l } = body(u), a = arms(60); log(`u ${u}: наклон ${b.pitch.toFixed(0)}°, таз ${say(b.hips())}, колени ${r.knee.toFixed(0)} и ${l.knee.toFixed(0)}°, не достаёт ${r.miss.toFixed(1)} ${l.miss.toFixed(1)}, колено мимо ${(b.joint('shin_r').distanceTo(K) * 1000).toFixed(1)}, над ковриком ${cm(kneeAbove(b))}, рука ${a.error.toFixed(1)}/${a.tilt.toFixed(0)}°, тяжесть ${say(b.com())}; ${inside(b, ['голень r/бедро r'])}`); }
    return res;
  },

  // Стоя: правая нога скрещена сзади. Таз уходит вправо, корпус и правая рука над головой — влево, к опоре, за которую держится левая ладонь
  'n1543': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 5 }), feet = { r: { x: -0.05, z: -0.052, yaw: 3 }, l: { x: -0.05, z: 0.052, yaw: 5 } }, WALL = 0.68, rhythm = stay({ hold: 3, out: 3, rest: 0.4, back: 3.4, more: 1.8, ease: (k) => steady(k, 0.36) }), W = [0.3, 0.27, 0.2, 0.13, 0.1];
    b.hipsAt(V(0, 0.75, 0)); const A = Object.fromEntries(SIDES.map((s) => (b.step(s, feet[s]), [s, b.joint('foot_' + s)])));
    b.fingers.l = H.fingers;
    const palm = flatOn(H, 'l', V(WALL, 1.2, 0.02), V(-1, 0, 0), V(0, 1, 0.5));
    let l, a;
    const body = (u, air = 0) => {
      const k = late(u, 0.08, 0.6) - 0.02 * air, drop = lerp(9, 13, k);
      b.pitch = 1; b.yaw = lerp(-10, -6, k); b.roll = 0;
      b.pelvis = { flexion: 0, side_bend: drop }; b.neck = { flexion: 0, side_bend: 4 * k, rotation: 0 };
      b.spine = { flexion: [0, 0, -0.4 * air, -0.4 * air, 0], side_bend: W.map((w, i) => -w * drop * (1 - k) + [5, 5, 5, 4, 2][i] * k), rotation: W.map((w) => -w * b.yaw) };
      Object.assign(b.arm.l, { protraction: 4, elevation: lerp(0, 4, k) }); Object.assign(b.arm.r, { protraction: 2, elevation: lerp(0, 12, k) + 0.8 * air });
      l = onFeet(b, feet, A, { s: 'r', knee: 4, x: lerp(0.002, 0.03, k), z: 0.05, times: 6 });
      a = armTo(b, 'l', { ...palm, pole: V(0.05, -1, -0.25) }, { straight: 4 });
      const c = b.world()[b.id('spine_05')], q = new THREE.Quaternion().setFromRotationMatrix(c).multiply(new THREE.Quaternion().setFromRotationMatrix(b.fig.pose({}).world[b.id('spine_05')]).invert()), r = late(u, 0.02, 0.6);
      sideArm(b, q, r); b.fingers.r = fingers(LOOSE, LONG, part(u, 0.2, 0.8));
    };
    b.hipsAt(V(0, 0.85, 0)); body(0); body(1);
    const res = cycle(b, log, { rhythm, pose: (u, t) => { body(u, rhythm.breath(t)); }, levels: { 'tensor_fasciae_latae@r': 1, 'gluteus_medius@r': 1, 'gluteus_minimus@r': 0.8, 'vastus_lateralis@r': 0.6, 'obliques@r': 0.5 }, gear: () => [{ kind: 'wall', x: WALL, z: 0.05, turn: -90, width: 1.15, height: 1.85 }] });
    for (const u of [1, 0.93, 0.7, 0.5, 0.3, 0]) { body(u); body(u); log(`u ${u}: таз ${say(b.hips())}, колени ${l.r.knee.toFixed(0)} ${l.l.knee.toFixed(0)}°, не достаёт ${l.r.miss.toFixed(1)} ${l.l.miss.toFixed(1)}, тяжесть ${say(b.com())}, голова ${say(b.joint('head'))}, правая кисть ${say(b.joint('hand_r'))}, левый локоть ${a.bend.toFixed(0)}, мимо ${a.miss.toFixed(1)}, супинация ${a.supination.toFixed(0)}, запястье ${wristOf(b, 'l').map((v) => v.toFixed(0)).join('/')}; ${inside(b, ['бедро r/бедро l', 'голень r/голень l', 'бедро r/голень l', 'голень r/бедро l', 'плечо r/голова', 'кисть r/бедро r'])}`); }
    return res;
  },

  // Боком к стене, ладонь на ней, тело слегка наклонено к стене одной линией. Три движения подряд: «марш» обеими ногами, колено наружу, колено накрест
  'n1181': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 5 }), WALL = 0.8, feet = { r: { x: 0.235, z: 0, yaw: 4 }, l: { x: -0.075, z: 0, yaw: 4 } }, S = 1, UP = [0, 26], A = {};
    b.hipsAt(V(-0.05, 0.75, 0)); for (const s of SIDES) { b.step(s, feet[s]); A[s] = b.joint('foot_' + s); }
    b.fingers.l = H.fingers;
    const palm = flatOn(H, 'l', V(WALL, 1.31, 0.02), V(-1, 0, 0), V(0, 1, 0.35)), knee = { flexion: 88, abduction: 3, rotation: 0, knee: 94, foot: -4 }, open = { flexion: 60, abduction: 46, rotation: 20, knee: 92, foot: -6 }, cross = { flexion: 82, abduction: -25, rotation: -4, knee: 88, foot: -6 };
    // время: марш правой (конец), марш левой, наружу, накрест, марш правой (начало)
    const T0 = S, T1 = 3 * S, LONG_ = 3.5, T2 = T1 + LONG_, T3 = T2 + LONG_, TOTAL = T3 + S;
    const hill = (t, a, c, d = 0.1) => { const m = (a + c) / 2, h = (c - a) / 2; return part(t, a, m - d * h) * (1 - part(t, m + d * h, c)); };
    const wR = (t) => Math.max(1 - part(t, 0.06, T0), part(t, T3, TOTAL - 0.06), hill(t, T1, T2, 0.3), hill(t, T2, T3, 0.3)), wL = (t) => hill(t, T0, T1, 0.12);
    const out = (t) => hill(t, T1 + 0.45, T2 - 0.45, 0.16), over = (t) => hill(t, T2 + 0.45, T3 - 0.45, 0.16), blend = (p, q, k) => Object.fromEntries(Object.keys(p).map((n) => [n, lerp(p[n], q[n], k)]));
    let l, a, high;
    const raw = (t) => {
      const r = wR(t), f = wL(t), o = out(t), x = over(t), up = Math.max(r, f);
      b.roll = 6; b.pitch = 1 - 1.5 * up; b.yaw = 0;
      b.pelvis = { flexion: -5 * up, rotation: 3 * (f - r) * 0.5 - 5 * o + 7 * x, side_bend: 1.5 * (f - r) };
      b.spine = { flexion: [2, 2, 1, 0, 0].map((v) => v * up), side_bend: [2, 2, 1.5, 1, 0].map((v, i) => v - [0.5, 0.5, 0.3, 0.2, 0][i] * (f - r)), rotation: [1, 1, 1, 0.6, 0.4].map((v) => v * (5 * o - 7 * x) / 4) };
      b.neck = { flexion: 0, side_bend: -4, rotation: 0 };
      const y = (s) => { hipHeight(b, s, A[s], 6); return b.shift.y; }, stand = 1 - r;
      b.shift.x += lerp(0.028, 0.006, stand) - b.hips().x; b.shift.z += high - b.hips().z;
      b.shift.y = lerp(y('l'), y('r'), stand);
      l = { r: liftLeg(b, 'r', feet.r, blend(blend(knee, open, o), cross, x), r, 0.9, UP), l: liftLeg(b, 'l', feet.l, knee, f, 0.9, UP) };
      Object.assign(b.arm.l, { protraction: 2, elevation: 2 });
      a = armTo(b, 'l', { ...palm, pole: V(0.05, -1, -0.3) }, { straight: 4 });
    };
    high = -0.05; raw(0.0); high += b.arch(feet.l) - b.com().z; raw(0);
    b.setArm('r', { flexion: 0, abduction: 8, elbow: 12, supination: -80 }); raw(T1);
    const waist = onWaist(b, 'r', { wrist: -40, up: 0.2, fore: -0.01, back: 0.4 }, log), body = (t, n = 30) => { raw(t); return waist(n); };
    const rhythm = spans([{ id: 'hold', dur: T1 }, { id: 'down', dur: LONG_ }, { id: 'up', dur: LONG_ }, { id: 'hold', dur: S }]);
    const res = cycle(b, log, { rhythm, pose: (_, t) => { body(t); }, levels: { 'iliacus@r': 1, 'psoas_major@r': 1, 'rectus_femoris@r': 0.8, 'vastus_lateralis@l': 0.6, 'vastus_medialis@l': 0.6, 'rectus_femoris@l': 0.6, 'gluteus_medius@l': 0.8, 'gluteus_minimus@l': 0.6, 'gluteus_medius@r': 0.5, 'adductor_longus@r': 0.5, 'gluteus_maximus@l': 0.4 }, gear: () => [{ kind: 'wall', x: WALL, z: 0.05, turn: -90, width: 1.15, height: 1.85 }] });
    for (let t = 0; t < TOTAL; t += 0.425) { const w = body(t, 60); log(`${t.toFixed(2)}: таз ${say(b.hips())}, колени ${l.r.knee.toFixed(0)} ${l.l.knee.toFixed(0)}°, не достаёт ${l.r.miss.toFixed(1)} ${l.l.miss.toFixed(1)}, стопы над полом ${cm(footLow(b, 'r'))} ${cm(footLow(b, 'l'))}, правое колено ${say(b.joint('shin_r'))}, стопа ${say(b.joint('foot_r'))}, локоть ${a.bend.toFixed(0)}, мимо ${a.miss.toFixed(1)}, запястье ${wristOf(b, 'l').map((v) => v.toFixed(0)).join('/')}, пояс ${w.error.toFixed(1)}/${w.tilt.toFixed(0)}°; ${inside(b, ['бедро r/бедро l', 'голень r/голень l', 'стопа r/голень l', 'голень r/бедро l', 'кисть r/бедро r', 'предплечье r/бедро r'])}`); }
    return res;
  },

  // Выпад на месте, резина широко над головой на прямых руках. Внизу — четыре медленных пружинящих движения на 2,5 см, потом вверх и снова вниз
  'n1622': (fig, log) => {
    const slant = 24, b = new Body(fig, { ...gripFor(fig, 0.008, slant, log), slant }), front0 = { x: 0.1, z: 0, yaw: 6 }, T = { hip: 0.5, heel: 60, shin: 0.085, lean: [2, 4], gap: 0.02 }, HEEL = 50, half = 0.4, BEAT = 1.4;
    const torso = (u) => { b.pitch = lerp(T.lean[1], T.lean[0], u); b.pelvis = { flexion: -3 }; b.spine = { flexion: [2, 1, -1, -1, -1] }; b.neck = { flexion: -1 }; };
    // руки попадают наверх от плеч, как в жиме, чтобы кисти взялись за резину правильно, и дальше не меняются
    let high = 1.9;
    const girdle = (k) => { for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(4, -4, k), elevation: lerp(-4, 12, k) }); };
    const arms = (p, w, iters, free = false) => { const e = b.reach('r', (h, x) => [at(h.hold, free ? p.clone().setY(high = x[0]) : p), along(h.dir, V(-1, 0, 0)), elbowTo(h, w, 160), free ? (h.a.elbow - 5) * 3 : 0], { iters, wrist: -14, lim: { hand: [-45, 32] }, ...(free ? { extra: [[high, 1, 2.4]] } : {}) }); b.mirror('r', ['arm']); return e.error; };
    torso(1); b.hipsAt(V(0, 0.872, 0)); b.steps(front0);
    const S = b.joint('upper_arm_r'); girdle(0);
    b.aimAt('r', V(-0.28, S.y, S.z + 0.1), V(-0.55, -1, 0.35), -90);
    for (let i = 0; i <= 20; i++) { const v = i / 20; girdle(v); arms(V(-lerp(0.28, half, v), S.y + lerp(0.06, 0.45, v), S.z + lerp(0.12, 0.01, v)), V(-0.55, -1, 0.35).lerp(V(-1, 0, 0), Math.min(1, v * 2)), 80); }
    girdle(1); const err = arms(V(-half, 0, S.z + 0.01), V(-1, 0, -0.15), 200, true);
    log(`руки над головой: ошибка ${err.toFixed(1)}, кулак ${say(b.hand('r').hold)}, плечо ${say(b.joint('upper_arm_r'))}, ${b.text()}`);
    // ноги — как в приседаниях в разножке: таз поднимается по сгибу передней ноги, центр тяжести остаётся между стопами
    torso(0);
    const { place, low, long } = deep(b, { stay: front0, over: front0, T }); place();
    const front = pose(fig, front0), rear = (u) => pose(fig, { ...front0, z: -long }, lerp(T.heel, HEEL, u)), c0 = b.com().z, h = V(0, low, T.hip - long), knee = [b.leg.l.shin.flexion, 26];
    let l, r, miss = 0;
    const body = (u) => {
      torso(u);
      for (let i = 0; i < 5; i++) {
        b.hipsAt(h); h.y = under([limit(b, 'l', flip(front.p), lerp(...knee, u), h), limit(b, 'r', rear(u).p, 9, h)]); b.hipsAt(h);
        l = put(b, 'l', front); r = put(b, 'r', rear(u));
        const m = b.com(); if (i < 4) { h.z += lerp(c0, c0 - 0.045, u) - m.z; h.x -= m.x; }
      }
      miss = Math.max(miss, l.miss, r.miss);
    };
    body(0); const y0 = b.hips().y, dip = bisect((u) => { body(u); return b.hips().y - y0 - 0.026; }, 0, 0.3, 14), N = 4 * BEAT;
    const rhythm = spans([{ id: 'hold', dur: N }, { id: 'down', dur: 1.5 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.9 }]);
    rhythm.u = (t) => (t < N ? dip * (0.5 - 0.5 * Math.cos((2 * Math.PI * t) / BEAT)) : t < N + 1.5 ? s5((t - N) / 1.5) : t < N + 1.9 ? 1 : 1 - s5((t - N - 1.9) / 1.9));
    const res = cycle(b, log, { rhythm, grips: 'rl', pose: (u) => { body(u); return {}; }, levels: { ...FRONT('r', 0.9), 'rectus_femoris@l': 0.9, 'vastus_lateralis@l': 0.9, 'vastus_medialis@l': 0.9, 'vastus_intermedius@l': 0.9, 'gluteus_maximus@l': 0.6, latissimus_dorsi: 0.5 }, gear: (frames, tracks) => [strip(frames, tracks, { over: [{ fist: 'r' }, { fist: 'l' }], width: 0.045, thick: 0.004, tight: 1.12 }, log)] });
    log(`пружина: доля пути ${dip.toFixed(3)}, нога не достаёт до ${miss.toFixed(1)} мм`);
    for (const u of [0, dip, 0.5, 1]) { body(u); log(`u ${u.toFixed(2)}: таз ${say(b.hips())}, колени ${r.knee.toFixed(0)} и ${l.knee.toFixed(0)}°, заднее до пола ${cm(kneeGap(b, 'r'))}, тяжесть ${say(b.com())}, кулак ${say(b.hand('r').hold)}`); }
    footing(b, res.frames, 0, log); return res;
  },

  // Лицом к стойке: петля резины проходит за правым коленом и тянет его вперёд. Колено выпрямляется до конца, пятка стоит, напряжение держится
  'n1619': (fig, log) => {
    const b = new Body(fig), fr = { x: 0.085, z: 0, yaw: 4 }, bk = { x: 0.1, z: -0.25, yaw: 12 }, POST = { kind: 'post', x: -0.09, z: 0.86, r: 0.026, height: 1.15 }, A = ankles(b, { r: fr, l: bk }), KNEE = [46, 2.5];
    const rhythm = tempo([{ id: 'hold', dur: 2.6 }, { id: 'down', dur: 1.7 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.3 }]), air = (t) => (t < 2.6 ? Math.sin((Math.PI * t) / 2.6) ** 2 : 0);
    let r, l;
    const body = (u, k = 0) => {
      const v = u - 0.02 * k;
      b.pitch = lerp(5, 1, u); b.pelvis = { flexion: lerp(1, -3, u) }; b.spine = { flexion: [1, 1, 0, -0.5 * k, -0.5 * k] }; b.neck = { flexion: -1 };
      for (const s of SIDES) Object.assign(b.arm[s], { elevation: 0.8 * k });
      const h = b.hips(); b.shift.x += -0.012 - h.x; b.shift.z += lerp(-0.035, -0.125, v) - h.z;
      hipHeight(b, 'r', A.r, lerp(...KNEE, v)); r = b.step('r', fr); l = b.step('l', bk);
    };
    b.hipsAt(V(0, 0.86, -0.08)); body(1);
    const arms = onHips(b, {}, log);
    body(0.6); arms(60);
    const R = ring(b, 'r', 'thigh', { above: 0.03, reach: 0.045 }), c = R.pose(b.world()), band = strap('knee', [R, { at: [POST.x, round(c[1] + 0.01), POST.z], r: POST.r }], { width: 0.045, tight: 1.15 });
    const res = cycle(b, log, { rhythm, pose: (u, t) => { body(u, air(t)); arms(); return { tracks: band.tracks(b.world()) }; }, levels: { 'rectus_femoris@r': 1, 'vastus_lateralis@r': 1, 'vastus_medialis@r': 1, 'vastus_intermedius@r': 1, 'gluteus_maximus@r': 0.4 }, gear: (_, tracks) => [POST, band.gear(tracks, log)] });
    band.drift(res.frames, log);
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { body(u); const a = arms(60); log(`u ${u}: таз ${say(b.hips())}, колени ${r.knee.toFixed(0)} и ${l.knee.toFixed(0)}°, не достаёт ${r.miss.toFixed(1)} ${l.miss.toFixed(1)}, правое колено ${say(b.joint('shin_r'))}, рука ${a.error.toFixed(1)}/${a.tilt.toFixed(0)}°, тяжесть ${say(b.com())}`); }
    footing(b, res.frames, 0, log); return res;
  },

  // Спиной к стойке: резина от её основания тянет правую лодыжку назад. Колено поднимается до прямого угла, корпус стоит ровно
  'n327': (fig, log) => {
    const b = new Body(fig), foot = { x: 0.06, z: 0, yaw: 5 }, free = { x: 0.09, z: 0.01, yaw: 4 }, POST = { kind: 'post', x: -0.09, z: -0.84, r: 0.026, height: 1.15 }, A = ankles(b, { l: foot }), UP = { flexion: 91, abduction: 1, rotation: 0, knee: 92, foot: 4 };
    const rhythm = tempo([{ id: 'hold', dur: 1.1 }, { id: 'down', dur: 1.9 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.5 }]);
    let l;
    const body = (u) => {
      b.pitch = lerp(1, -1.5, u); b.pelvis = { flexion: lerp(1, -5, u), side_bend: lerp(0, -1.5, u) }; b.spine = { flexion: [2, 1.5, 1, 0, 0].map((v) => v * u), side_bend: [0.4, 0.4, 0.4, 0.3, 0].map((v) => v * u) }; b.neck = { flexion: lerp(-0.3, -1, u) };
      l = onFeet(b, { l: foot }, A, { s: 'l', knee: 5, x: lerp(0.036, 0.062, u), z: b.arch(foot), times: 6, also: () => liftLeg(b, 'r', free, UP, u, 0.9, [0, 26]) });
    };
    b.hipsAt(V(0.05, 0.86, 0)); body(1);
    const arms = onHips(b, { up: 0.185 }, log);
    body(0); arms(60);
    const band = strap('ankle', [ring(b, 'r', 'shin', { above: 0.07, reach: 0.036 }), { at: [POST.x, 0.09, POST.z], r: POST.r }], { width: 0.04, tight: 1.15 });
    const res = cycle(b, log, { rhythm, pose: (u) => { body(u); arms(); return { tracks: band.tracks(b.world()) }; }, levels: { 'iliacus@r': 1, 'psoas_major@r': 1, 'rectus_femoris@r': 1, 'vastus_lateralis@r': 0.5, 'vastus_medialis@r': 0.5, abs: 0.5, 'gluteus_medius@l': 0.4 }, gear: (_, tracks) => [POST, band.gear(tracks, log)] });
    band.drift(res.frames, log);
    for (const u of [1, 0.8, 0.6, 0.4, 0.2, 0.05, 0]) { body(u); const a = arms(60); log(`u ${u}: таз ${say(b.hips())}, опорное колено ${l.l.knee.toFixed(0)}°, не достаёт ${l.l.miss.toFixed(1)}, правое колено ${say(b.joint('shin_r'))}, голеностоп ${say(b.joint('foot_r'))}, до пола ${cm(footLow(b, 'r'))}, рука ${a.error.toFixed(1)}/${a.tilt.toFixed(0)}°, тяжесть ${say(b.com())}; ${inside(b, ['кисть r/бедро r'])}`); }
    footing(b, res.frames, 0, log); return res;
  },

  // Стойка на левой ноге: правая, согнутая в колене, поднимается до уровня таза и опускается; корпус ровный, голеностоп опорной ноги понемногу ловит равновесие
  'n1150': (fig, log) => {
    const b = new Body(fig), foot = { x: 0.045, z: 0, yaw: 6 }, free = { x: 0.085, z: 0.012, yaw: 5 }, A = ankles(b, { l: foot }), UP = { flexion: 88, abduction: 2, rotation: 0, knee: 90, foot: -6 };
    const rhythm = tempo([{ id: 'hold', dur: 1.4 }, { id: 'down', dur: 1.6 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.5 }]), TOTAL = rhythm.total, sway = (t) => { const p = (2 * Math.PI * t) / TOTAL; return [0.006 * Math.sin(2 * p + 0.6) + 0.003 * Math.sin(5 * p), 0.007 * Math.sin(3 * p + 1.9) + 0.003 * Math.sin(4 * p)]; };
    let l;
    const body = (u, t = 0) => {
      const [x, z] = sway(t);
      b.pitch = -0.5 + 40 * z; b.roll = 30 * x; b.pelvis = { flexion: lerp(1, -4, u) }; b.spine = { flexion: [1.5, 1, 0.5, 0, 0].map((v) => v * u), side_bend: [8, 8, 8, 0, 0].map((v) => v * x) }; b.neck = { flexion: -0.5 };
      l = onFeet(b, { l: foot }, A, { s: 'l', knee: 5, x: 0.05 + x, z: b.arch(foot) + z, times: 6, also: () => liftLeg(b, 'r', free, UP, u, 0.9, [14, 34]) });
    };
    b.hipsAt(V(0.04, 0.86, 0)); body(1);
    const arms = onHips(b, { up: 0.18 }, log);
    const res = cycle(b, log, { rhythm, pose: (u, t) => { body(u, t); arms(); }, levels: { 'gluteus_medius@l': 1, 'gluteus_minimus@l': 0.8, 'iliacus@r': 1, 'psoas_major@r': 1, 'rectus_femoris@r': 0.8, 'soleus@l': 0.4, 'vastus_medialis@l': 0.35, 'vastus_lateralis@l': 0.35 }, gear: () => [] });
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { body(u); const a = arms(60); log(`u ${u}: таз ${say(b.hips())}, опорное колено ${l.l.knee.toFixed(0)}°, не достаёт ${l.l.miss.toFixed(1)}, правое колено ${say(b.joint('shin_r'))}, стопа до пола ${cm(footLow(b, 'r'))}, рука ${a.error.toFixed(1)}/${a.tilt.toFixed(0)}°, тяжесть ${say(b.com())}; ${inside(b, ['кисть r/бедро r', 'голень r/голень l'])}`); }
    footing(b, res.frames, 0, log); return res;
  },

  // Ходьба с высоким подниманием колен: бедро выше уровня таза, навстречу идёт другая рука, стопа ставится мягко
  'n1599': (fig, log) => {
    const T = 1.8, off = 1, mid = off + (T - off) / 2, top = mid / T, ROAD = { kind: 'road', length: 1.8, width: 0.86, top: 0.014 };
    const heel = (t) => (t < 0.18 ? 9 * (1 - t / 0.18) ** 2 * (1 + (2 * t) / 0.18) : 40 * Math.max(0, (t - off + 0.26) / 0.26) ** 2);
    return drill(fig, log, {
      period: T, speed: 0.4, ground: ROAD.top, cycles: 2, fps: 30, from: mid, x: 0.068, yaw: 5,
      steps: [{ on: 0, off, z: 0, heel }], swings: [[[0.22, 46, 80, -38], [0.46, 100, 104, -14], [0.68, 82, 90, -4], [0.87, 34, 34, -5]]],
      height: curve([[0.05, 0.866], [0.5, 0.8845]], T / 2), sway: (t) => -0.024 * wave(t / T, off / 2 / T),
      pelvis: (t) => ({ flexion: -2, rotation: 5 * wave(t / T, top), side_bend: 2 * wave(t / T, top) }), trunk: { spine: [1, 1, 0, 0, 0], turn: (t) => -5 * wave(t / T, top), look: 2 },
      arms: (t) => { const w = wave(t / T, top - 0.5); return { flexion: 4 + 37 * w, abduction: 12, rotation: -13, elbow: 85 + 3 * w, supination: -84, hand: 0, deviation: 0, protraction: 4 * w, elevation: -1 }; },
      levels: { iliacus: 1, psoas_major: 1, rectus_femoris: 0.9, vastus_lateralis: 0.6, vastus_medialis: 0.6, gluteal: 0.5, calves: 0.5, soleus: 0.5, abs: 0.5 }, gear: (loop) => [{ ...ROAD, loop, marks: 4 }],
    });
  },
};
