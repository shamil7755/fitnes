// Растяжка задней поверхности бедра: махи, наклоны стоя, растяжка на коврике. t = 0 — самая узнаваемая поза.
import { arc as arcOf, inLine } from './lib/asana-pose.mjs';
import { Body, along, at, elbowTo } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { armTo, footing, wristOf } from './lib/flow-limbs.mjs';
import { gripFor } from './lib/grip.mjs';
import { openHand } from './lib/hands.mjs';
import { curve } from './lib/jumps-air.mjs';
import { tempo } from './lib/kit.mjs';
import { apart } from './lib/squat-body.mjs';
import { ankles, hipHeight, legSpan } from './lib/stretch-pose.mjs';
import { palmOn } from './lib/stretch2-skin.mjs';
import { onLeg } from './lib/still-legstretch.mjs';
import { inside, longLeg } from './lib/yoga4.mjs';
import { F, floorText, kneeRise, layLeg, lieDown, matUnder, seatDown, seatedFour, skinText, splitLegs } from './lib/hamstretch-floor.mjs';
import { armText as handText, holdThigh } from './stretch2.mjs';
import { LONG, LOOSE, SIDES, V, Y, Z, alongLeg, armText, bisect, cm, dangle, deg, envelope, fingers, flatOn, flip, footLow, hang, lerp, mix, onFeet, onTips, part, rad, round, say, stay, steady, sweep, table, trunk, within } from './lib/hamstretch.mjs';

/** Ритм из отрезков { id, dur, side? } без своего хода: положение тела считает сама функция позы. */
const spans = (list) => { let from = 0; const phases = list.map(({ id, dur, side }) => ({ id, ...(side ? { side } : {}), from: round(from), to: round(from += dur) })); return { total: round(from), phases, u: () => 1 }; };
/** Самая низкая точка кистей (или другой части) над полом, м. */
const low = (b, what) => { const P = b.surface(b.patch('low ' + what, what === 'hand' ? /^(hand|index|middle|ring|little|thumb)\w*_[rl]$/ : new RegExp(what))); let m = Infinity; for (let i = 1; i < P.length; i += 3) m = Math.min(m, P[i]); return m; };
const low2 = (b) => low(b, 'hand');
/** Зазор между голенями и стопами, мм. */
const between = (b) => apart(b, b.patch('low r', /^(shin|foot|toes)(_ease\d)?_r$/), b.patch('low l', /^(shin|foot|toes)(_ease\d)?_l$/)).gap;

export const moves = {
  // Левая ладонь на стене сбоку; правая нога ходит перед собой поперёк тела и назад в сторону, каждый мах чуть шире прошлого
  'n1270': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 5 }), foot = { x: 0.07, z: 0, yaw: 5 }, A = ankles(b, { l: foot }), WALL = 0.74, T = 2.2, wide = curve([[0, 1], [T, 0.64], [1.5 * T, 0.7], [2 * T, 0.81], [2.5 * T, 0.9]], 3 * T);
    b.fingers.l = H.fingers; b.fingers.r = LOOSE;
    const palm = flatOn(H, 'l', V(WALL, 1.29, -0.03), V(-1, 0, 0), V(0, 1, -0.5)), elbow = V(0, -1, 0.05), over = V(foot.x, 0, b.arch(foot));
    let lift = 0;
    const raw = (u) => {
      const turn = mix([-9, 10], u), up = 1.6 * lift * Math.max(0, 1 - ((u - 0.55) / 0.4) ** 2) ** 2;
      b.pitch = mix([4, -1], u); b.roll = mix([2, 0.5], u);
      b.pelvis = { flexion: mix([2, -5], u), rotation: turn, side_bend: mix([4, 0], u) };
      b.spine = { flexion: mix([[-2, -1, -1, 0, 0], [2, 2, 1, 0, 0]], u), rotation: [0.24, 0.24, 0.2, 0.14, 0.08].map((k) => -k * turn), side_bend: mix([[-1.4, -1.3, -1, -0.6, 0], [0, 0, 0, 0, 0]], u) };
      b.neck = { flexion: 1, rotation: -0.03 * turn };
      b.leg.r = { thigh: { flexion: mix([-11, 40], u) + 5 * up, abduction: mix([38, -29], u), rotation: mix([5, 1], u) }, shin: { flexion: 5 + 12 * up }, foot: { dorsiflexion: mix([-14, -4], u) + 10 * up }, toes: {} };
      b.setArm('r', { flexion: mix([10, 2], u), abduction: mix([30, 38], u), rotation: 0, elbow: mix([18, 24], u), supination: -78 });
      let l;
      for (let i = 0; i < 5; i++) { hipHeight(b, 'l', A.l, 5); l = b.step('l', foot); const c = b.com(); b.shift.x += over.x - c.x; b.shift.z += over.z - c.z; }
      return l;
    };
    // рука держится за стену, поэтому таз почти стоит на месте, а центр тяжести чуть гуляет
    b.hipsAt(V(0.05, 0.87, 0));
    const spots = [0, 1].map((u) => { raw(u); return b.shift.clone(); }), rest = spots[0].clone().lerp(spots[1], 0.5);
    const arm = () => armTo(b, 'l', { ...palm, pole: elbow }, { straight: 4 });
    const body = (u) => { raw(u); b.shift.x = lerp(rest.x, b.shift.x, 0.3); b.shift.z = lerp(rest.z, b.shift.z, 0.14); hipHeight(b, 'l', A.l, 5); const l = b.step('l', foot); return { l, a: arm() }; };
    for (let i = 0, a = 0, c = 3; i < 9; i++) { lift = (a + c) / 2; const low = Math.min(...[0.3, 0.4, 0.5, 0.6, 0.7, 0.8].map((u) => { body(u); return footLow(b, 'r'); })); if (low < 0.02) a = lift; else c = lift; }
    const at = (t) => 0.5 + 0.5 * wide(t) * Math.cos((2 * Math.PI * t) / T);
    const rhythm = { ...spans([0, 1, 2].flatMap((i) => [...(i ? [] : [{ id: 'hold', dur: 0.12 }]), { id: 'down', dur: T / 2 - 0.12 }, { id: 'up', dur: T / 2 - 0.12 }, { id: 'hold', dur: i < 2 ? 0.24 : 0.12 }])), u: at };
    const res = cycle(b, log, { rhythm, pose: (u) => { body(u); }, levels: { 'adductor_longus@r': 1, 'adductor_brevis@r': 1, 'adductor_magnus@r': 1, 'gracilis@r': 1, 'pectineus@r': 0.8, 'hamstring@r': 0.8, 'gluteus_medius@r': 0.6, 'gluteus_minimus@r': 0.6, 'tensor_fasciae_latae@r': 0.5, 'gluteus_medius@l': 0.35 }, gear: () => [{ kind: 'wall', x: WALL, z: 0.05, turn: -90, width: 1.15, height: 1.85 }] });
    log(`у отвеса нога согнута сильнее в ${lift.toFixed(2)} раза`);
    for (const u of [1, 0.8, 0.6, 0.5, 0.4, 0.2, 0]) { const { l, a } = body(u); log(`u ${u}: таз ${say(b.hips())}, колено ${l.knee.toFixed(0)}°, стопа ${say(b.joint('foot_r'))}, до пола ${cm(footLow(b, 'r'))}, между ногами ${between(b).toFixed(0)} мм, тяжесть ${say(b.com())}, локоть ${a.bend.toFixed(0)}, супинация ${a.supination.toFixed(0)}, запястье ${wristOf(b, 'l').map((v) => v.toFixed(0)).join(' ')}`); }
    return res;
  },

  // Прямая нога махом идёт вперёд до уровня таза, к её носку тянется рука с другой стороны; потом то же другой ногой. Вес переходит на стоящую ногу, пока обе стопы на полу
  'n1264': (fig, log) => {
    const b = new Body(fig), X0 = 0.085, feet = { r: { x: X0, z: 0, yaw: 5 }, l: { x: X0, z: 0, yaw: 5 } }, A = ankles(b, feet), HALF = 2.9, over = b.arch(feet.r);
    const kick = curve([[-1.25, 0, 0], [0, 1, 0], [1.3, 0, 0]]), near = (t) => t - 2 * HALF * Math.round(t / (2 * HALF)), K = { r: (t) => kick(near(t)), l: (t) => kick(near(t - HALF)) };
    // вес: 1 — на левой ноге (махает правая), −1 — на правой
    const sway = curve([[-1.05, 1, 0], [0.8, 1, 0], [HALF - 1.05, -1, 0], [HALF + 0.8, -1, 0]], 2 * HALF);
    const arms = (k) => { // k: 1 — вперёд вытянута левая рука, 0 — правая
      for (const s of SIDES) {
        const f = s === 'l' ? k : 1 - k, side = (x, y, z) => V(s === 'l' ? x : -x, y, z), a = f * Math.PI / 2;
        Object.assign(b.arm[s], { protraction: lerp(-2, 13, f), elevation: lerp(0, 2, f) });
        // от бедра через низ вперёд: плечо идёт по дуге
        b.aim(s, { u: side(0.42 * Math.cos(a) - 0.12 * Math.sin(a), -Math.cos(a) - 0.12 * Math.sin(a), Math.sin(a) - 0.2 * Math.cos(a)), m: side(-0.3 * f + 0.1 * (1 - f), f, 1 - f + 0.02), bend: lerp(16, 8, f), twist: lerp(-10, -68, f) });
        b.fingers[s] = Object.fromEntries(Object.keys(LOOSE).map((n) => [n, Object.fromEntries([...new Set([...Object.keys(LOOSE[n]), ...Object.keys(LONG[n])])].map((d) => [d, lerp(LOOSE[n][d] ?? 0, LONG[n][d] ?? 0, f)]))]));
      }
    };
    const pose = (t) => {
      const k = { r: K.r(t), l: K.l(t) }, up = k.r + k.l, w = sway(t), d = k.r - k.l; // d — в какую сторону повёрнут таз: махает правая — чуть влево
      b.pitch = lerp(0, 1, up); b.roll = 0;
      b.pelvis = { flexion: lerp(0, -9, up), rotation: 6 * d, side_bend: 4.5 * (part(k.r, 0, 0.1) * (1 - 0.7 * part(k.r, 0.1, 1)) - part(k.l, 0, 0.1) * (1 - 0.7 * part(k.l, 0.1, 1))) };
      b.spine = { flexion: [3, 3, 3, 2, 1].map((v) => v * up), rotation: [1.6, 1.5, 1.3, 1, 0.6].map((v) => -v * d), side_bend: [0.8, 0.7, 0.5, 0.3, 0].map((v) => -v * (b.pelvis.side_bend / 2.6)) };
      b.neck = { flexion: [2, 2, 1].map((v) => v * up) };
      const stance = w > 0 ? 'l' : 'r', goal = V(w * X0 * 0.92, 0, over), l = {};
      for (let i = 0; i < 6; i++) {
        hipHeight(b, stance, A[stance], 6);
        for (const s of SIDES) {
          if (k[s] < 1e-5) { l[s] = { ...b.step(s, feet[s]), air: false }; continue; }
          const h = b.joint('thigh_' + s), a0 = deg(Math.atan2(A[s].z - h.z, h.y - A[s].y)), a = lerp(a0, 87, k[s]), x = lerp(A[s].x, (s === 'r' ? -1 : 1) * 0.015, k[s]);
          const g = sweep(b, s, { a, x, up: a - a0 + 4 * part(k[s], 0.05, 0.95), knee: 5, clear: 0.012 * part(k[s], 0, 0.1), soft: 0.0006 + 0.003 * part(k[s], 0, 0.1) });
          l[s] = { ...b.legTo(s, g), air: true };
        }
        arms(0.5 + 0.5 * swap(t));
        const c = b.com(); b.shift.x += goal.x - c.x; b.shift.z += goal.z - c.z;
      }
      return l;
    };
    const swap = curve([[-0.7, 1, 0], [0.45, 1, 0], [HALF - 0.7, -1, 0], [HALF + 0.45, -1, 0]], 2 * HALF);
    b.hipsAt(V(0.07, 0.87, 0)); pose(0);
    const P = 0.15, W = HALF / 2 - P, rhythm = spans([{ id: 'hold', dur: P, side: 'r' }, { id: 'down', dur: W, side: 'r' }, { id: 'up', dur: W, side: 'l' }, { id: 'hold', dur: 2 * P, side: 'l' }, { id: 'down', dur: W, side: 'l' }, { id: 'up', dur: W, side: 'r' }, { id: 'hold', dur: P, side: 'r' }]);
    const res = cycle(b, log, { rhythm, pose: (_, t) => { pose(t); }, levels: { hamstring: 1, iliacus: 0.6, psoas_major: 0.6, rectus_femoris: 0.6, gluteus_maximus: 0.8, gastrocnemius_medial: 0.4, gastrocnemius_lateral: 0.4 }, gear: () => [] });
    for (const t of [0, 0.5, 0.8, 1, 1.15, 1.25, 1.4, 1.6, 1.65, 1.8, 2, 2.3]) { const l = pose(t); log(`${t}: махи ${K.r(t).toFixed(2)} ${K.l(t).toFixed(2)}, колени ${l.r.knee.toFixed(0)} ${l.l.knee.toFixed(0)}°, не достаёт ${l.r.miss.toFixed(1)} ${l.l.miss.toFixed(1)}, стопы над полом ${cm(footLow(b, 'r'))} ${cm(footLow(b, 'l'))}, таз ${say(b.hips())}, тяжесть ${say(b.com())}, между ногами ${between(b).toFixed(0)} мм`); }
    return res;
  },

  // Левая рука на спинке стула. Правая нога мягко идёт вперёд и назад, потом в сторону, потом колено описывает круг: вверх, наружу, вниз
  'n1387': (fig, log) => {
    const slant = 8, CHAIR = { kind: 'stretchchair', height: 0.94, half: 0.225, r: 0.016, x: 0.44, z: 0.07, turn: 90 }, b = new Body(fig), foot = { x: 0.075, z: 0, yaw: 6 }, rail = V(CHAIR.x, CHAIR.height, CHAIR.z), A = ankles(b, { l: foot });
    b.grasp({ ...gripFor(fig, CHAIR.r, slant, log), slant }, ['l']); b.fingers.r = LOOSE;
    const over = V(foot.x, 0, b.arch(foot)), TOTAL = 10.4;
    // узлы: время, сгиб бедра, отведение, поворот наружу, сгиб колена, носок
    const N = [
      [0, 70, 40, 14, 92, -8], [1.1, 24, 44, 10, 66, -14], [2.1, -4, 14, 4, 34, -14], // круг: колено сбоку, идёт вниз
      [3.5, 52, 2, 2, 8, 2], [4.9, -21, 5, 2, 12, -14], // вперёд и назад
      [6.0, 8, 4, 2, 26, 0], [7.2, 5, 39, 3, 6, -4], [8.3, 12, 5, 3, 30, -2], // в сторону
      [9.5, 78, 8, 4, 96, -6], // круг: колено вверх
    ];
    const C = Object.fromEntries(['flexion', 'abduction', 'rotation', 'knee', 'foot'].map((n, i) => [n, curve(N.map((k) => [k[0], k[i + 1]]), TOTAL)]));
    let bow = () => 0;
    const raw = (t, e = bow(t)) => {
      const f = C.flexion(t) + 0.55 * e, a = C.abduction(t), up = Math.max(0, f) / 78, back = Math.max(0, -f) / 21, side = a / 44;
      b.pitch = 7 * back - 1.5 * up + 1; b.roll = 1.5 * side;
      b.pelvis = { flexion: 3 * back - 8 * up, rotation: -4 * side * up, side_bend: 1.5 + 3 * side };
      b.spine = { flexion: [3, 3, 2, 1, 0].map((v) => v * up - v * 0.8 * back), side_bend: [-1, -1.1, -1, -0.5, 0].map((v) => v * (0.5 + 1.2 * side)), rotation: [1, 1, 0.8, 0.5, 0].map((v) => v * side * up) };
      b.neck = { flexion: 1 - 2 * back };
      b.leg.r = { thigh: { flexion: f, abduction: a, rotation: C.rotation(t) }, shin: { flexion: C.knee(t) + e }, foot: { dorsiflexion: C.foot(t) + 0.5 * e }, toes: {} };
      b.setArm('r', { flexion: 12 * back - 6 * up + 6, abduction: 36 + 16 * side, rotation: 0, elbow: 24, supination: -80 });
      let l;
      for (let i = 0; i < 5; i++) { hipHeight(b, 'l', A.l, 6); l = b.step('l', foot); const c = b.com(); b.shift.x += over.x - c.x; b.shift.z += over.z - c.z; }
      return l;
    };
    b.hipsAt(V(0.05, 0.87, 0));
    const rest = V(0, 0, 0), M = 26;
    for (let i = 0; i < M; i++) { raw((i / M) * TOTAL); rest.addScaledVector(b.shift, 1 / M); }
    const pole = V(0.9, -0.3, -0.7), hold = (iters) => b.reach('l', (h) => [at(h.hold, rail), along(h.dir, Z.clone().negate()), elbowTo(h, pole, 60)], { iters, lim: { hand: [-40, 40] } });
    const body = (t, e) => { raw(t, e); b.shift.x = lerp(rest.x, b.shift.x, 0.35); b.shift.z = lerp(rest.z, b.shift.z, 0.2); hipHeight(b, 'l', A.l, 6); return b.step('l', foot); };
    bow = envelope(TOTAL, (t) => { let lo = 0, hi = 45; body(t, 0); if (footLow(b, 'r') > 0.014) return 0; for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; body(t, m); if (footLow(b, 'r') < 0.014) lo = m; else hi = m; } return hi; }, { n: 70, wide: 0.45 });
    body(0); b.aimAt('l', rail.clone().add(V(-0.03, 0.08, -0.02)), pole, 0); hold(200);
    const rhythm = spans([{ id: 'touch', dur: 2.1 }, { id: 'up', dur: 3.6 }, { id: 'top', dur: 2.5 }, { id: 'down', dur: 2.2 }]);
    const res = cycle(b, log, { rhythm, pose: (_, t) => { body(t); hold(30); return { at: { l: rail } }; }, levels: { 'hamstring@r': 1, 'gluteus_maximus@r': 0.9, 'rectus_femoris@r': 0.8, 'iliacus@r': 0.8, 'psoas_major@r': 0.8, 'gluteus_medius@r': 0.7, 'gluteus_minimus@r': 0.6, 'adductor_longus@r': 0.5, 'adductor_magnus@r': 0.5, 'gluteus_medius@l': 0.35 }, gear: () => [CHAIR] });
    for (let t = 0; t < TOTAL; t += 0.5) { const l = body(t), r = hold(60), c = b.com(); log(`${t}: стопа ${say(b.joint('foot_r'))}, до пола ${cm(footLow(b, 'r'))}, между ногами ${between(b).toFixed(0)} мм, опорное колено ${l.knee.toFixed(0)}, тяжесть ${cm(c.x)} ${cm(c.z)}, рука ${r.error.toFixed(1)}, ${b.text('l')}`); }
    return res;
  },

  // Стопы очень широко; корпус с ровной спиной наклоняется от таза, руки свисают и ложатся ладонями на пол под плечами
  'n1271': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 5 }), f = { x: 0.53, z: 0, yaw: 8 }, feet = { r: f, l: f }, A = ankles(b, feet), arch = b.arch(f), rhythm = stay({ near: 0.955, give: 0.03, out: 2.7, back: 2.9 });
    const T = { pitch: [1, 115], spine: [[0, 0, 0, 0, 0], [1, 1, 1, 0, 0]], neck: [[0, 0, 0], [-5, -5, -4]], protraction: [-2, 8], elevation: [0, 2] }, P = V(-0.175, H.lift - 0.001, 0.4);
    let l, r;
    const body = (u, air = 0) => { trunk(b, T, u, air); l = onFeet(b, feet, A, { knee: 4, z: arch - 0.01 * u }); };
    // ладони стоят на полу, когда поза набрана почти до конца; последние сантиметры корпус опускается, сгибая локти
    const S = () => b.joint('upper_arm_r'), on = 0.94, full = (u) => { for (let i = 0; i < 2; i++) { body(u); arms(u); } };
    b.hipsAt(V(0, 0.77, -0.1));
    const arms = (u) => { r = hang(b, H, LOOSE, { k: part(u, 0.6, on), P, yaw: 3, out: 0.015, fore: lerp(0.15, 0, part(u, 0, 0.45)), long: lerp(0.49, 0.508, part(u, 0, 0.5)), turn: lerp(35, 0, part(u, 0.05, 0.7)), pole: V(-0.7, 0, -0.7) }); };
    for (let i = 0; i < 3; i++) { T.pitch[1] = bisect((p) => { T.pitch[1] = p; full(on); const h = S(); return h.y - P.y - Math.sqrt(0.51 ** 2 - (h.x - P.x) ** 2 - (h.z - P.z) ** 2); }, 85, 135, 12); full(on); P.z = S().z + 0.02; }
    full(1);
    const res = cycle(b, log, { rhythm, pose: (u, t) => { body(u, rhythm.breath(t)); arms(u); }, levels: { hamstring: 1, adductor_magnus: 0.9, gracilis: 0.8, adductor_longus: 0.7, lower_back: 0.4 }, gear: () => [] });
    log(`наклон ${T.pitch[1].toFixed(1)}°, ладони z ${cm(P.z)}`);
    for (const u of [1, 0.955, 0.93, 0.85, 0.75, 0.6, 0.4, 0.2, 0]) { full(u); log(`u ${u}: колено ${l.r.knee.toFixed(0)}°, таз ${say(b.hips())}, плечо ${say(S())}, локоть ${r.bend.toFixed(0)}, мимо ${r.miss.toFixed(1)}, пальцы вниз ${r.tilt.toFixed(0)}°, запястье ${say(r.wrist)} ${wristOf(b, 'r').map((v) => v.toFixed(0)).join('/')}, супинация ${r.supination.toFixed(0)}, кисть над полом ${cm(low(b, 'hand'))}`); }
    return res;
  },

  // Глубокий наклон, ладони на полу перед стопами; колени сгибаются по очереди, другая нога в это время выпрямляется
  'n1267': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 6 }), F = footing(fig), f = { x: 0.1, z: 0, yaw: 5 }, feet = { r: f, l: f }, A = ankles(b, feet), arch = b.arch(f), HALF = 2;
    const side = curve([[-0.3, 1, 0], [0.3, 1, 0], [HALF - 0.3, -1, 0], [HALF + 0.3, -1, 0]], 2 * HALF), P = V(-0.2, H.lift - 0.001, 0.42);
    b.fingers.r = b.fingers.l = H.fingers;
    let l, a, deep = 105;
    const legs = (k) => { // k: 1 — согнута правая, −1 — левая
      const e = { r: (1 + k) / 2, l: (1 - k) / 2 };
      l = Object.fromEntries(SIDES.map((s) => { const g = F.place(s, { ...f, phi: 27 * part(e[s], 0.42, 1) }), m = s === 'r' ? 1 : -1; return [s, b.legTo(s, { p: g.p, q: g.q, toes: g.toes, pole: V(-m * 0.1, 0.1, 1) })]; }));
    };
    const pose = (t) => {
      const k = side(t), s = k > 0 ? 'l' : 'r', straight = 4 + 10 * (1 - k * k) ** 2;
      b.pitch = deep; b.pelvis = { flexion: 0, rotation: 6.5 * k };
      b.spine = { flexion: [7, 8, 8, 7, 5], rotation: [-1.7, -1.6, -1.3, -1, -0.6].map((v) => v * k) }; b.neck = { flexion: [2, 3, 3], rotation: 0.4 * k };
      for (const q of SIDES) Object.assign(b.arm[q], { protraction: 6, elevation: 4 });
      for (let i = 0; i < 7; i++) { hipHeight(b, s, A[s], straight); legs(k); const c = b.com(); b.shift.x += 0.012 * k - c.x; b.shift.z += arch + 0.055 - c.z; }
      hipHeight(b, s, A[s], straight); legs(k);
      a = SIDES.map((q) => { const m = q === 'r' ? 1 : -1; return armTo(b, q, { p: V(m * P.x, P.y, P.z), q: palmOn(H, q, Y, V(-m * 0.05, 0, 1)), pole: V(-m * 0.7, 0, -0.7) }, { straight: 2 }); });
    };
    b.hipsAt(V(0, 0.85, -0.1));
    deep = bisect((p) => { deep = p; pose(0); pose(0); return Math.max(...SIDES.map((q) => b.joint('upper_arm_' + q).distanceTo(V((q === 'r' ? 1 : -1) * P.x, P.y, P.z)))) - 0.505; }, 95, 135, 12); pose(0);
    log(`наклон таза ${deep.toFixed(1)}°`);
    const W = HALF / 2 - 0.3, rhythm = spans([{ id: 'hold', dur: 0.3, side: 'l' }, { id: 'down', dur: W, side: 'l' }, { id: 'up', dur: W, side: 'r' }, { id: 'hold', dur: 0.6, side: 'r' }, { id: 'down', dur: W, side: 'r' }, { id: 'up', dur: W, side: 'l' }, { id: 'hold', dur: 0.3, side: 'l' }]);
    const res = cycle(b, log, { rhythm, pose: (_, t) => { pose(t); }, levels: { hamstring: 1, gastrocnemius_medial: 0.8, gastrocnemius_lateral: 0.8, soleus: 0.4, lower_back: 0.35 }, gear: () => [] });
    for (const t of [0, 0.4, 0.6, 0.8, 1, 1.2, 2]) { pose(t); log(`${t}: колени ${l.r.knee.toFixed(0)} ${l.l.knee.toFixed(0)}°, не достаёт ${l.r.miss.toFixed(1)} ${l.l.miss.toFixed(1)}, таз ${say(b.hips())}, плечи ${say(b.joint('upper_arm_r'))} / ${say(b.joint('upper_arm_l'))}, локти ${a.map((e) => e.bend.toFixed(0)).join(' ')}, мимо ${a.map((e) => e.miss.toFixed(0)).join(' ')}, запястья ${SIDES.map((s) => wristOf(b, s).map((v) => v.toFixed(0)).join('/')).join(' ')}, пятки ${cm(footLow(b, 'r'))} ${cm(footLow(b, 'l'))}, голова ${say(b.joint('head'))}`); }
    return res;
  },

  // Правая нога стоит сзади накрест и остаётся прямой, левое колено чуть согнуто; корпус складывается, пальцы касаются носков
  'n1275': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 1, curl: [6, 8, 5] }), feet = { r: { x: -0.05, z: -0.052, yaw: 3 }, l: { x: -0.05, z: 0.052, yaw: 5 } }, rhythm = stay({ near: 0.965, give: 0.03, out: 2.7, back: 2.9 });
    b.hipsAt(V(0, 0.75, 0)); const A = Object.fromEntries(SIDES.map((s) => (b.step(s, feet[s]), [s, b.joint('foot_' + s)])));
    const T = { pitch: [1, 96], yaw: [-10, -15], spine: [[0, 0, 0, 0, 0], [6, 8, 9, 8, 6]], neck: [[0, 0, 0], [5, 5, 4]], protraction: [-2, 9], elevation: [0, 3] };
    let l, r;
    const body = (u, air = 0) => {
      trunk(b, T, u, air);
      // таз со стороны согнутой ноги чуть ниже и впереди: стоя это наклон вбок, в наклоне — поворот вокруг спины; позвоночник возвращает плечи на место
      const p = rad(b.pitch), c = Math.cos(p), q = Math.sin(p), drop = lerp(9, 13, u), W = [0.3, 0.27, 0.2, 0.13, 0.1];
      b.pelvis.side_bend = drop * c; b.pelvis.rotation = -drop * q;
      b.spine.side_bend = W.map((k) => k * (-drop * c - 1.6 * b.yaw * q)); b.spine.rotation = W.map((k) => k * (drop * q - b.yaw * c));
      l = onFeet(b, feet, A, { s: 'r', knee: 4, x: 0.002, z: lerp(0.05, 0.08, u) });
    };
    // кончики пальцев — на носках: левая рука — у правой стопы, правая — у левой
    const tip = (s) => { const t = b.joint('toes_' + (s === 'l' ? 'r' : 'l')); return V(t.x + (s === 'l' ? 0.01 : -0.012), 0.032, t.z + 0.035); };
    b.hipsAt(V(0, 0.85, -0.05)); body(0);
    const to = Object.fromEntries(SIDES.map((s) => { const m = s === 'r' ? 1 : -1, d = V(m * 0.1, -1, 0.12).normalize(), p = tip(s).addScaledVector(d, -0.18); return [s, { p, q: palmOn(H, s, V(0, 0.12, 1).normalize(), d) }]; }));
    const S = (s) => b.joint('upper_arm_' + s), reach = () => { full(0.96); return Math.max(...SIDES.map((s) => S(s).distanceTo(to[s].p))) - 0.508; };
    const arms = (u) => { r = SIDES.map((s) => dangle(b, s, H, LOOSE, { k: part(u, 0.45, 0.95), to: to[s], out: lerp(0.115, 0.02, part(u, 0.05, 0.6)), long: lerp(0.495, 0.505, part(u, 0, 0.5)), turn: lerp(80, 0, part(u, 0.05, 0.7)), pole: V(-0.8, 0, -0.6) })); }, full = (u) => { for (let i = 0; i < 2; i++) { body(u); arms(u); } };
    T.pitch[1] = bisect((p) => { T.pitch[1] = p; return reach(); }, 60, 125, 13);
    full(1); full(1);
    const res = cycle(b, log, { rhythm, pose: (u, t) => { body(u, rhythm.breath(t)); arms(u); }, levels: { 'hamstring@r': 1, 'hamstring@l': 0.5, 'gastrocnemius_medial@r': 0.5, 'gastrocnemius_lateral@r': 0.5, 'tensor_fasciae_latae@r': 0.4, lower_back: 0.4 }, gear: () => [] });
    log(`наклон ${T.pitch[1].toFixed(1)}°`);
    for (const u of [1, 0.94, 0.8, 0.6, 0.4, 0.2, 0]) { full(u); log(`u ${u}: колени ${l.r.knee.toFixed(0)} ${l.l.knee.toFixed(0)}°, не достаёт ${l.r.miss.toFixed(1)} ${l.l.miss.toFixed(1)}, таз ${say(b.hips())}, тяжесть ${say(b.com())}, плечи ${say(S('r'))} / ${say(S('l'))}, локти ${r.map((e) => e.bend.toFixed(0)).join(' ')}, мимо ${r.map((e) => e.miss.toFixed(0)).join(' ')}, кисть над полом ${cm(low(b, 'hand'))}; ${inside(b, ['бедро r/бедро l', 'голень r/голень l', 'бедро r/голень l', 'голень r/бедро l', 'кисть l/стопа r', 'кисть r/стопа l', 'кисть l/голень r', 'кисть r/голень l', 'кисть r/бедро r', 'кисть l/бедро l'])}`); }
    return res;
  },

  // Стоя: голова, шея, грудь, поясница и только потом таз уходят вперёд один за другим; руки висят, внизу ладони ложатся на пол. Назад — в обратном порядке
  'n1274': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 3 }), f = { x: 0.09, z: 0, yaw: 5 }, feet = { r: f, l: f }, A = ankles(b, feet), arch = b.arch(f), DOWN = 5.2, STAY = 1.2, STAND = 1, FROM = 0.6, tilt = (w) => part(w, 0.45, 1.16) / part(1, 0.45, 1.16);
    const SPINE = [13, 15, 16, 15, 12], WHEN = [[0.4, 0.8], [0.32, 0.7], [0.24, 0.6], [0.16, 0.5], [0.1, 0.42]], NECK = [[0.06, 0.32, 13], [0.03, 0.28, 12], [0, 0.24, 9]], P = V(-0.175, H.lift - 0.001, 0.2);
    let l, r, deep = 88;
    const body = (w, air = 0) => {
      const calm = part(w, 0.55, 0.95); // внизу шея расслаблена и просто висит
      b.pitch = deep * tilt(w); b.pelvis = { flexion: 0 }; // таз идёт последним и у самого низа не замирает раньше времени
      b.spine = { flexion: SPINE.map((v, i) => v * part(w, ...WHEN[i]) - (i > 1 ? 0.5 * air : 0)) }; b.neck = { flexion: NECK.map(([a, c, v]) => v * part(w, a, c) * (1 - 0.6 * calm)) };
      for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(-2, 11, part(w, 0.08, 0.6)), elevation: lerp(0, 4, part(w, 0.3, 1)) });
      l = onFeet(b, feet, A, { knee: lerp(4, 6, w), z: arch + lerp(0, 0.022, w) });
    };
    const S = () => b.joint('upper_arm_r');
    b.hipsAt(V(0, 0.85, -0.05));
    const arms = (w) => { r = hang(b, H, LOOSE, { k: part(w, 0.6, 0.97), P, yaw: 3, out: lerp(0.115, 0.015, part(w, 0.4, 0.72)), long: lerp(0.495, 0.508, part(w, 0, 0.5)), turn: lerp(80, 0, part(w, 0.05, 0.75)), pole: V(-0.6, 0, -0.8) }); }, full = (w) => { for (let i = 0; i < 2; i++) { body(w); arms(w); } };
    for (let i = 0; i < 3; i++) { deep = bisect((p) => { deep = p; full(1); const h = S(); return h.y - P.y - Math.sqrt(0.5 ** 2 - (h.x - P.x) ** 2 - (h.z - P.z) ** 2); }, 60, 125, 12); full(1); P.z = S().z + 0.01; }
    // время: вторая половина пути вниз и пауза внизу, весь путь вверх, пауза стоя, первая половина вниз
    let t0 = 0; { let lo = 0, hi = 1; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (steady(m) < FROM) lo = m; else hi = m; } t0 = lo * DOWN; }
    const A1 = DOWN - t0, A2 = A1 + STAY, A3 = A2 + DOWN, A4 = A3 + STAND;
    const way = (t) => (t < A1 ? steady((t + t0) / DOWN) : t < A2 ? 1 : t < A3 ? 1 - steady((t - A2) / DOWN) : t < A4 ? 0 : steady((t - A4) / DOWN)), air = (t) => (t > A1 && t < A2 ? Math.sin(Math.PI * (t - A1) / STAY) ** 2 : 0);
    for (const w of [0.8, FROM, FROM]) full(w);
    const rhythm = spans([{ id: 'touch', dur: round(A2, 100) }, { id: 'up', dur: DOWN }, { id: 'top', dur: STAND }, { id: 'down', dur: round(t0, 100) }]);
    const res = cycle(b, log, { rhythm, pose: (_, t) => { const w = way(t); body(w, air(t)); arms(w); }, levels: { hamstring: 1, lower_back: 0.7, gluteus_maximus: 0.35, gastrocnemius_medial: 0.4, gastrocnemius_lateral: 0.4 }, gear: () => [] });
    log(`таз наклонён на ${deep.toFixed(1)}°, ладони z ${cm(P.z)}, начало цикла на ${t0.toFixed(2)} с пути вниз`);
    for (const w of [1, 0.97, 0.9, 0.8, 0.7, 0.6, 0.4, 0.2, 0]) { full(w); log(`w ${w}: колено ${l.r.knee.toFixed(0)}°, таз ${say(b.hips())}, плечо ${say(S())}, голова ${say(b.joint('head'))}, локоть ${r.bend.toFixed(0)}, мимо ${r.miss.toFixed(1)}, пальцы вниз ${r.tilt.toFixed(0)}°, запястье ${say(r.wrist)} ${wristOf(b, 'r').map((v) => v.toFixed(0)).join('/')}, кисть над полом ${cm(low(b, 'hand'))}; ${inside(b, ['кисть r/бедро r', 'кисть r/голень r', 'предплечье r/бедро r', 'голова /голень r'])}`); }
    return res;
  },

  // Пятка правой ноги на ящике, обе ноги прямые; корпус с ровной спиной наклоняется к ней, ладони скользят по ноге
  'n1644': (fig, log) => {
    const b = new Body(fig), foot = { x: 0.09, z: 0, yaw: 6 }, A = ankles(b, { l: foot }), arch = b.arch(foot), TOP = 0.66, rhythm = stay();
    const T = { pitch: [16, 40], spine: [[0, 0, 0, 0, 0], [2, 3, 3, 2, 1]], neck: [[-2, -2, -1], [-2, -2, -2]], protraction: [8, 12], elevation: [-4, 1] };
    let heel = null, k;
    // таз почти не двигается: корпус наклоняется вокруг тазобедренных суставов, поэтому поднятая нога остаётся прямой
    const body = (u, air = 0) => { trunk(b, T, u, air); b.hipsAt(V(0.035, 0.87, -0.075)); hipHeight(b, 'l', A.l, 4); b.step('l', foot); if (heel) k = b.legTo('r', heel); };
    body(1);
    const h = b.joint('thigh_r'), on = (z) => b.heelOn('r', { x: 0.075, z, y: TOP, up: 82, yaw: 4 }), z = bisect((v) => on(v).p.distanceTo(h) - legSpan(fig, 5), 0.4, 1.1);
    heel = { ...on(z), pole: V(-0.06, 1, 0.15) };
    body(1);
    log(`пятка z ${cm(z)}, колено ${k.knee.toFixed(1)}°`);
    const place = alongLeg(b, 'r', { body, road: { r: { from: 0.35, to: 0.68, top: 50, side: 74, tilt: [20, 20] }, l: { from: 0.31, to: 0.56, top: 20, side: 28, tilt: [-26, -28] } }, elbow: { r: [5, -5], l: [-5, 5] } }, log);
    body(1); place(1, 120);
    const res = cycle(b, log, { rhythm, pose: (u, t) => { body(u, rhythm.breath(t)); place(u); }, levels: { 'hamstring@r': 1, 'gastrocnemius_medial@r': 0.5, 'gastrocnemius_lateral@r': 0.5, 'gluteus_maximus@r': 0.5, lower_back: 0.35 }, gear: () => [{ kind: 'squatbox', top: TOP, width: 0.5, depth: 0.42, z: round(z + 0.31) }] });
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { body(u); const r = place(u, 60); log(`u ${u}: колено ${k.knee.toFixed(1)}°, не достаёт ${k.miss.toFixed(1)}, таз ${say(b.hips())}, тяжесть ${say(b.com())}, плечо ${say(b.joint('upper_arm_r'))}; ${r.map(armText).join('; ')}; ${inside(b, ['кисть r/бедро r', 'кисть l/бедро r', 'кисть r/голень r', 'кисть l/голень r', 'предплечье r/бедро r', 'предплечье l/бедро r', 'кисть r/кисть l', 'предплечье l/бедро l'])}`); }
    return res;
  },

  // Стойка на правой ноге: корпус и левая нога — одна линия, наклоняются вместе, как качели; таз не раскрывается, руки в стороны
  'n1175': (fig, log) => {
    const b = new Body(fig), foot = { x: 0.03, z: 0, yaw: 6 }, A = ankles(b, { r: foot }), arch = b.arch(foot), rhythm = tempo([{ id: 'touch', dur: 0.5 }, { id: 'up', dur: 1.7 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.2 }]);
    b.fingers.r = b.fingers.l = LONG;
    // [в наклоне, стоя]
    const T = { pitch: [79, 3], knee: [10, 7], foot: [-30, -8] };
    const DOWN = V(-1, 0.02, 0.1), STANDING = V(-0.62, -0.78, 0.08);
    let l;
    const lay = (u) => {
      const m = Object.fromEntries(Object.entries(T).map(([n, v]) => [n, lerp(...v, u)]));
      b.pitch = m.pitch; b.pelvis = { flexion: 0 };
      b.spine = { flexion: [-2, -2, -2, -2, -1].map((v) => v * (1 - 0.8 * u)) }; b.neck = { flexion: lerp(-6, 0, u) };
      const near = part(u, 0.3, 1); // у пола колено чуть согнуто: стопа проходит над ним и веса не берёт
      b.leg.l = { thigh: { flexion: lerp(-4, 18, near), abduction: lerp(1, 5, near), rotation: 0 }, shin: { flexion: lerp(4, 56, near) }, foot: { dorsiflexion: m.foot }, toes: { extension: 0 } };
      const u0 = arcOf(DOWN, STANDING, u), arms = () => { for (const s of SIDES) { Object.assign(b.arm[s], { protraction: lerp(-3, -2, u), elevation: 0 }); inLine(b, s, s === 'r' ? u0 : flip(u0), V(0, -0.3 - 0.2 * u, 1), { bend: 7, straight: 0.6 }); } };
      l = onFeet(b, { r: foot }, A, { s: 'r', knee: m.knee, x: A.r.x + 0.002, z: arch, also: arms }).r;
    };
    b.hipsAt(V(-0.03, 0.85, 0)); lay(1);
    const res = cycle(b, log, { rhythm, pose: (u) => { lay(u); }, levels: { 'hamstring@r': 1, 'gluteus_maximus@r': 1, 'gluteus_medius@r': 0.6, 'gluteus_maximus@l': 0.6, 'hamstring@l': 0.4, lower_back: 0.45 }, gear: () => [] });
    for (const u of [0, 0.25, 0.5, 0.75, 0.9, 1]) { lay(u); const c = b.com(); log(`u ${u}: корпус ${b.pitch.toFixed(0)}°, колено ${l.knee.toFixed(0)}°, таз ${say(b.hips())}, тяжесть ${cm(c.x)} ${cm(c.z)} над ${cm(A.r.x)} ${cm(arch)}, свободная стопа ${say(b.joint('foot_l'))}, до пола ${cm(footLow(b, 'l'))}, между ногами ${between(b).toFixed(0)} мм, кисть ${say(b.joint('hand_r'))}`); }
    return res;
  },

  // Сидя: правая нога прямая, подошва левой у её бедра. Вдох — руки и макушка вверх, выдох — наклон от таза с длинной спиной, ладони берут стопу и голень
  'n1268': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 0, curl: [4, 5, 3] }), rhythm = stay({ hold: 3, out: 3.4, rest: 0.5, back: 3.6, more: 1.5, ease: (k) => steady(k, 0.4) });
    const T = { pitch: [3, 45], spine: [[0, 0, -1, -1, -1], [3, 4, 4, 3, 3]], turn: [[-1, -1, -1, 0, 0], [-2, -2, -2, -2, -1]], neck: [[-1, -1, -1], [1, 1, 1]], protraction: [2, 12], elevation: [10, 2] };
    const body = seatedFour(b, (u, air = 0) => trunk(b, T, u, air), {}, log);
    body(1);
    const E = { r: V(-1, -0.25, -0.2), l: V(1, -0.5, -0.1) };
    const held = {
      r: onLeg(b, 'r', 'r', { bone: 'foot', k: 0.8, n: V(-1, 0, -0.3), dir: V(0.1, 0.45, 1), pole: E.r, off: 0.05, wrist: 0, flex: [36, 40], hold: 'foot_r' }, log),
      l: onLeg(b, 'l', 'r', { bone: 'shin', k: 0.84, n: V(0.35, 1, 0), dir: V(-0.55, 0, 1), pole: E.l, off: 0.045, wrist: -10, flex: [16, 24], hold: 'shin_r' }, log),
    };
    const at = Object.fromEntries(SIDES.map((s) => [s, held[s].follow()])), curl = Object.fromEntries(SIDES.map((s) => [s, held[s].fingers]));
    let r;
    const arms = (u) => {
      const a = rad(lerp(78, -34, steady(u / 0.93, 0.25))), k = part(u, 0.36, 0.93), clear = (from) => part(u, 0.4, 0.66) * (1 - part(u, from, 0.94)); // ладони подходят к стопе сбоку и к голени сверху, а не сквозь них
      r = SIDES.map((s) => {
        const m = s === 'r' ? 1 : -1, dir = V(-m * lerp(0.05, 0, u), Math.sin(a), Math.cos(a)).normalize(), S = b.joint('upper_arm_' + s), p = within(S, S.clone().add(dir.clone().multiplyScalar(0.506)).lerp(at[s].p, k).addScaledVector(...(s === 'r' ? [V(-0.052, 0.01, 0), clear(0.86)] : [V(0.02, 0.055, 0), clear(0.83)])), 0.512);
        const free = palmOn(H, s, V(-m, 0.25 * Math.cos(a), -0.25 * Math.sin(a)).normalize(), dir), q = free.slerp(at[s].q, part(u, 0.3, 0.9)), pole = V(-m * 0.8, -0.35 - 0.3 * Math.cos(a), -0.35 + 0.8 * Math.sin(a)).lerp(E[s], k);
        b.fingers[s] = fingers(LONG, curl[s], part(u, 0.75, 0.95));
        return armTo(b, s, { p, q, pole }, { straight: 3 });
      });
    };
    body(1); arms(1);
    const res = cycle(b, log, { rhythm, pose: (u, t) => { body(u, rhythm.breath(t)); arms(u); }, levels: { 'hamstring@r': 1, 'gastrocnemius_medial@r': 0.5, 'gastrocnemius_lateral@r': 0.5, lower_back: 0.4 }, gear: () => [matUnder(b, 0.36)] });
    for (const u of [1, 0.95, 0.9, 0.8, 0.6, 0.4, 0.2, 0]) { const l = body(u); arms(u); log(`u ${u}: прямая нога ${l.r.knee.toFixed(0)}°, таз ${say(b.hips())}, плечо ${say(b.joint('upper_arm_r'))}, кисти ${say(b.joint('hand_r'))} / ${say(b.joint('hand_l'))}, локти ${r.map((e) => e.bend.toFixed(0)).join(' ')}, мимо ${r.map((e) => e.miss.toFixed(0)).join(' ')}, супинация ${r.map((e) => e.supination.toFixed(0)).join(' ')}, запястья ${SIDES.map((s) => wristOf(b, s).map((v) => v.toFixed(0)).join('/')).join(' ')}; ${inside(b, ['кисть r/стопа r', 'кисть l/стопа r', 'кисть l/голень r', 'кисть r/голень r', 'предплечье l/голень r', 'предплечье r/голень r', 'предплечье l/голень l'])}`); }
    log('коврик: ' + (body(1), arms(1), floorText(b)));
    return res;
  },

  // Прямые ноги вместе; руки тянутся вперёд, пока ладони не лягут на носки, потом корпус выпрямляется — и снова
  'n1269': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 0, curl: [15, 20, 14], thumb: { thumb_01: { flexion: 0, abduction: 2, rotation: 6 }, thumb_02: { flexion: 8 }, thumb_03: { flexion: 8 } } }), rhythm = tempo([{ id: 'hold', dur: 1.2 }, { id: 'down', dur: 2 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 2 }]);
    const T = { pitch: [0, 44], spine: [[0, 0, 0, 0, 0], [4, 5, 6, 5, 4]], neck: [[0, 0, 0], [1, 1, 0]], protraction: [6, 14], elevation: [0, 2] };
    trunk(b, T, 1);
    let leg = null;
    const legs = () => { const l = leg ? leg.put() : longLeg(b, 'r', { open: -2.4, toe: 7, roll: 3 }); b.mirror('r', ['leg']); return l; };
    seatDown(b, legs); leg = longLeg(b, 'r', { open: -2.4, toe: 7, roll: 3 }, log); legs();
    let seat = table(6, (u) => { trunk(b, T, u); return [seatDown(b, legs)]; });
    const body = (u, air = 0) => { trunk(b, T, u, air); b.hipsAt(V(0, seat(u)[0], 0)); return legs(); };
    body(1);
    // верх носка, на который ложится ладонь
    const P0 = b.surface(b.patch('foot top r', /^(foot|toes)_r/)), tip = V(0, 0, 0);
    for (let i = 0; i < P0.length; i += 3) if (P0[i + 1] > tip.y) tip.set(P0[i], P0[i + 1], P0[i + 2]);
    const dir = V(0.02, -0.3, 1).normalize(), n = V(0, 1, 0.3).normalize(), to = { p: V(tip.x - 0.014, tip.y, tip.z).addScaledVector(n, H.lift - 0.004).addScaledVector(dir, -0.062), q: H.turn(n, dir) }, S = () => b.joint('upper_arm_r');
    T.pitch[1] = bisect((p) => { T.pitch[1] = p; trunk(b, T, 1); seatDown(b, legs); return S().distanceTo(to.p) - 0.5; }, 20, 62);
    seat = table(6, (u) => { trunk(b, T, u); return [seatDown(b, legs)]; });
    let r;
    const arms = (u) => {
      const h = S(), aim = to.p.clone().sub(h).normalize(), d = arcOf(V(-0.02, -0.03, 1), aim, part(u, 0.1, 1)), k = part(u, 0.45, 0.97), p = within(h, h.clone().addScaledVector(d, 0.511).lerp(to.p, k), 0.513);
      r = armTo(b, 'r', { p, q: H.turn(V(-0.12, 1, -0.16).normalize(), V(0.04, 0.16, 1).normalize()).slerp(to.q, part(u, 0.1, 0.9)), pole: V(-0.75, -0.8, 0) }, { straight: 3 });
      b.fingers.r = b.fingers.l = fingers(LONG, H.fingers, k); b.mirror('r', ['arm']);
    };
    body(1); arms(1);
    const res = cycle(b, log, { rhythm, pose: (u, t) => { body(u, t < 1.2 ? Math.sin(Math.PI * t / 1.2) ** 2 * 0.6 : 0); arms(u); }, levels: { hamstring: 1, gastrocnemius_medial: 0.5, gastrocnemius_lateral: 0.5, lower_back: 0.5 }, gear: () => [matUnder(b, 0.36)] });
    log(`наклон ${T.pitch[1].toFixed(1)}°, носок ${say(tip)}`);
    for (const u of [1, 0.95, 0.85, 0.7, 0.5, 0.25, 0]) { const l = body(u); arms(u); log(`u ${u}: колено ${l.knee.toFixed(0)}°, таз ${say(b.hips())}, плечо ${say(S())}, кисть ${say(b.joint('hand_r'))}, локоть ${r.bend.toFixed(0)}, мимо ${r.miss.toFixed(1)}, запястье ${wristOf(b, 'r').map((v) => v.toFixed(0)).join('/')}, супинация ${r.supination.toFixed(0)}; ${inside(b, ['кисть r/стопа r', 'кисть r/голень r', 'предплечье r/голень r', 'кисть r/кисть l'])}`); }
    log('коврик: ' + (body(1), arms(1), floorText(b)));
    return res;
  },

  // Сидя: левая нога прямая на коврике. Правое бедро прижато к груди двумя руками, потом колено разгибается и нога тянется вверх
  'n1273': (fig, log) => {
    const b = new Body(fig), rhythm = stay({ out: 2.2, back: 2.4, give: 0.07 });
    const T = { pitch: [-18, -25], spine: [[5, 5, 4, 2, 1], [5, 5, 4, 3, 2]], neck: [[2, 2, 2], [3, 3, 3]], protraction: [2, 10], elevation: [0, 0] }, L = { thigh: [128, 119], knee: [100, 7], foot: [-10, 6] };
    const shape = (u, air = 0) => {
      trunk(b, T, u, air);
      b.leg.r = { thigh: { flexion: mix(L.thigh, u), abduction: 4, rotation: 2 }, shin: { flexion: mix(L.knee, u) }, foot: { dorsiflexion: mix(L.foot, u) }, toes: {} };
    };
    let heel, l;
    const legs = () => { l = layLeg(b, 'l', { x: 0.12, bend: 6, point: 14, roll: 8, z: heel }); return l; };
    shape(0); seatDown(b, legs); heel = l.z;
    const seat = table(6, (u) => { shape(u); return [seatDown(b, legs)]; }), body = (u, air = 0) => { shape(u, air); b.hipsAt(V(0, seat(u)[0], 0)); legs(); };
    body(1);
    const hold = holdThigh(b, 'r', [{ s: 'r', k: 0.57, turn: 60, tilt: 0.05, pole: V(-0.95, -0.4, 0) }, { s: 'l', k: 0.555, turn: 56, tilt: 0.25, pole: V(0.85, -0.55, 0) }], log);
    const res = cycle(b, log, { rhythm, pose: (u, t) => { body(u, rhythm.breath(t)); hold(); }, levels: { 'hamstring@r': 1, 'gastrocnemius_medial@r': 0.4, 'gastrocnemius_lateral@r': 0.4, 'rectus_femoris@r': 0.4 }, gear: () => [matUnder(b, 0.34)] });
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { body(u); const r = hold(); log(`u ${u}: таз ${say(b.hips())}, плечо ${say(b.joint('upper_arm_r'))}, колено ${say(b.joint('shin_r'))}, стопа ${say(b.joint('foot_r'))}, прямая ${l.knee.toFixed(0)}°; ${handText(r)}; ${skinText(b, ['кисть r/голень r', 'кисть l/голень r', 'кисть l/кисть r', 'предплечье r/голень r', 'предплечье l/голень r', 'предплечье l/бедро r', 'бедро r/корпус', 'голень r/корпус'])}`); }
    log('коврик: ' + (body(1), floorText(b)));
    return res;
  },

  // Лёжа: левая нога на коврике, правая поднята вверх; ладони держат бедро сзади и подтягивают почти прямую ногу к корпусу
  'n1725': (fig, log) => {
    const b = new Body(fig), rhythm = stay({ out: 2.2, back: 2.4 }), L = { thigh: [103, 110], knee: [44, 4], foot: [-10, 4] };
    const shape = (u, air = 0) => {
      b.spine = { flexion: [[1, 3], [1, 3], [0, 1], [-2, -2.5], [-2, -3]].map((v, i) => mix(v, u) - (i > 2 ? 0.4 * air : 0)) };
      b.leg.r = { thigh: { flexion: mix(L.thigh, u), abduction: 0, rotation: 2 }, shin: { flexion: mix(L.knee, u) }, foot: { dorsiflexion: mix(L.foot, u) }, toes: {} };
      for (const s of SIDES) Object.assign(b.arm[s], { protraction: mix(s === 'l' ? [34, 24] : [14, 9], u), elevation: mix(s === 'l' ? [-12, -7] : [-4, -2], u) });
    };
    const lying = table(6, (u) => { shape(u); return lieDown(b, -0.36); });
    let heel, l;
    const body = (u, air = 0) => { shape(u, air); const [pitch, neck, y, z] = lying(u); b.pitch = pitch; b.neck = { flexion: neck }; b.shift.set(0, y, z); l = layLeg(b, 'l', { x: 0.12, z: heel, bend: 6 }); heel ??= l.z; };
    body(0); body(1);
    const hold = holdThigh(b, 'r', [{ s: 'r', k: 0.56, turn: 62, tilt: 0.05, pole: V(-0.9, -0.45, 0) }, { s: 'l', k: 0.465, turn: 66, tilt: 0.3, pole: V(0.8, -0.5, 0) }], log);
    const res = cycle(b, log, { rhythm, pose: (u, t) => { body(u, rhythm.breath(t)); hold(); }, levels: { 'hamstring@r': 1, 'gastrocnemius_medial@r': 0.6, 'gastrocnemius_lateral@r': 0.6, 'gluteus_maximus@r': 0.6 }, gear: () => [matUnder(b)] });
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { body(u); const r = hold(); log(`u ${u}: таз ${say(b.hips())}, плечо ${say(b.joint('upper_arm_r'))}, колено ${say(b.joint('shin_r'))}, стопа ${say(b.joint('foot_r'))}, лежащая ${l.knee.toFixed(0)}°; ${handText(r)}; ${skinText(b, ['кисть r/голень r', 'кисть l/голень r', 'кисть l/кисть r', 'предплечье r/бедро r', 'предплечье l/бедро r', 'предплечье r/корпус', 'предплечье l/корпус'])}`); }
    log('коврик: ' + (body(1), hold(), floorText(b)));
    return res;
  },

  // Полушпагат на колене → продольный шпагат: пятка впереди и колено сзади скользят по коврику, кисти стоят на месте — сначала на кончиках пальцев, внизу на всей ладони. Таз не раскрывается
  'n1623': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 5 }), rhythm = stay({ out: 2.8, back: 3.2, rest: 0.6, more: 2, near: 0.94, give: 0.02 });
    const T = { pitch: [54, 42], spine: [[3, 4, 5, 4, 2], [-7, -8, -7, -5, -3]], neck: [[-3, -4, -4], [0, 0, 0]], protraction: [6, 0], elevation: [0, 0] };
    const low = b.patch('низ таза', /^(pelvis|thigh(_ease\d)?_[rl])$/, (p) => p[1] > (p[0] > 0.03 ? 0.76 : 0.55)), TIPS = V(-0.275, F, 0.48), YAW = 14, REACH = 0.507;
    let deep = 84, l, r, rise = () => 0.045, lean = null, drop = () => 0;
    const legs = (u, up = rise(u)) => { l = splitLegs(b, { a: lerp(11, deep, u), z: lerp(-0.32, -0.42, u), rise: up, bend: lerp(6, 4, u), point: lerp(6, 24, u), back: lerp(0.09, 0.085, u) }); };
    const palm = (u) => { const h = onTips(H, TIPS, YAW, 62 * (1 - part(u, 0.08, 0.93))); h.p.y -= drop(u); return h; };
    const body = (u, air = 0) => { trunk(b, T, u, air); if (lean) b.pitch = lean(u)[0]; legs(u); };
    const arms = (u) => { b.fingers.r = b.fingers.l = fingers(LONG, H.fingers, part(u, 0.3, 0.9)); r = armTo(b, 'r', { ...palm(u), pole: V(-0.75, 0, -0.65) }, { straight: 3 }); b.mirror('r', ['arm']); };
    b.hipsAt(V(0, 0.45, -0.24)); trunk(b, T, 1);
    const angle = (u) => lerp(11, deep, u), touch = (u) => kneeRise(b, (v) => legs(u, v), angle(u), lerp(0.004, 0.009, u));
    deep = bisect((a) => { deep = a; legs(1, touch(1)); return b.gap(low, Y, F) + 0.006; }, 72, 86.5, 11);
    rise = (() => { const t = table(7, (u) => { trunk(b, T, u); return [touch(u)]; }); return (u) => t(u)[0]; })();
    // наклон корпуса такой, чтобы почти прямые руки всё время доставали до коврика
    const solve = () => { const t = table(8, (u) => { const p = bisect((v) => { trunk(b, T, u); b.pitch = v; legs(u); arms(u); return b.joint('upper_arm_r').distanceTo(palm(u).p) - REACH; }, 15, 88, 12); return [p]; }); lean = t; };
    solve();
    drop = (() => { const t = table(8, (u) => { body(u); arms(u); return [low2(b) - F + 0.002]; }); return (u) => t(u)[0]; })();
    solve(); body(1); arms(1);
    const res = cycle(b, log, { rhythm, pose: (u, t) => { body(u, rhythm.breath(t)); arms(u); }, levels: { 'hamstring@r': 1, 'gastrocnemius_medial@r': 0.5, 'gastrocnemius_lateral@r': 0.5, 'iliacus@l': 1, 'psoas_major@l': 1, 'rectus_femoris@l': 1, 'vastus_lateralis@l': 0.5, 'vastus_medialis@l': 0.5, 'adductor_magnus@r': 0.6 }, gear: () => [{ kind: 'mat', length: 1.95, width: 0.72, thick: F, z: 0.12 }] });
    log(`бедро сзади до ${deep.toFixed(1)}° от отвеса`);
    for (const u of [1, 0.94, 0.8, 0.6, 0.4, 0.2, 0]) { body(u); arms(u); log(`u ${u}: наклон ${b.pitch.toFixed(0)}°, таз ${say(b.hips())}, пятка z ${cm(l.front.z)}, колени ${l.front.knee.toFixed(0)} и ${l.rear.knee.toFixed(0)}°, сустав колена ${cm(rise(u))} (мимо ${l.rear.off.toFixed(1)}), плечо ${say(b.joint('upper_arm_r'))}, кисть ${say(b.joint('hand_r'))}, локоть ${r.bend.toFixed(0)}, мимо ${r.miss.toFixed(1)}, запястье ${wristOf(b, 'r').map((v) => v.toFixed(0)).join('/')}, супинация ${r.supination.toFixed(0)}, кисть над ковриком ${((low2(b) - F) * 1000).toFixed(0)}; коврик ${floorText(b)}; ${inside(b, ['кисть r/бедро r', 'предплечье r/бедро r'])}`); }
    return res;
  },
};
