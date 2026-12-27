// Наклоны в сторону и повороты стоя, скручивания с весом, подъёмы корпуса с жимом. Помощники — lib/sidebends*.mjs.
import { cycle } from './lib/cycle.mjs';
import { deg, rad, round } from './lib/kit.mjs';
import { along, toLine } from './lib/body.mjs';
import { minimize, root } from './lib/solve.mjs';
import { behindEars, liftsText, lieDown, matGear } from './lib/supine.mjs';
import { chestHug, curling, deep, lean, levelAt, onBench, overInsteps, reachTo, sitting } from './lib/crunches.mjs';
import { CLOSED, floorReport, leg, legDir } from './lib/pilates-supine.mjs';
import { cushion, glide as curve, rolling } from './lib/pilates2-mat.mjs';
import { evenly } from './lib/pilates-roll.mjs';
import { F, fromTop, share, swing } from './lib/situps-floor.mjs';
import { armTo, wristOf } from './lib/flow-limbs.mjs';
import { dress, openHand } from './lib/hands.mjs';
import { lay } from './lib/stretch-touch.mjs';
import { gripFor } from './lib/grip.mjs';
import { KNURL } from './lib/elbow.mjs';
import { yoke } from './lib/lunges3-bar.mjs';
import { footing as steadyText } from './lib/lunge-kit.mjs';
import { BEND, Body, SIDES, TURN, V, X, Y, Z, arc, cm, elbowTo, feetOn, flip, gripTo, legText, lerp, onSpot, part, pivoted, poised, side, sideQ, spin, spread, stepper, taking, tempo, xyz } from './lib/sidebends.mjs';
import { armsText, ballHold, chestBell, facing, plateHold, track } from './lib/sidebends-floor.mjs';
import { flankSeat, romanSeat } from './lib/sidebends-seat.mjs';
import { ballParts, plateAtHead, sideOnBall } from './lib/sidebends-ball.mjs';

const SIDE = { external_oblique: 1, internal_oblique: 1, rectus_abdominis: 0.7 };
const ABS = { rectus_abdominis: 1, external_oblique: 0.45 };
const HIPS = { iliacus: 0.4, psoas_major: 0.4, rectus_femoris: 0.35 };

/** Части тела, которые не должны входить друг в друга. */
const ARMS = { r: /^(forearm|radius|hand)(_ease\d)?_r$/, l: /^(forearm|radius|hand)(_ease\d)?_l$/ }, LEGS = /^(thigh|shin)/, TRUNK = /^(pelvis|spine)/;
/** Стопы целиком на коврике, колени врозь на ширину таза. */
const soles = (b, foot) => SIDES.map((s) => b.step(s, { y: F, yaw: 8, ...foot, pole: V(s === 'r' ? -0.1 : 0.1, 1, 0) }));
const report = (b, res, log) => { floorReport(b, res.frames.filter((_, i) => i % 6 === 0), F, log); return res; };

export const moves = {
  // ---------- стоя ----------
  // Колено и локоть одной стороны встречаются сбоку у пояса; вес заранее уходит на другую ногу
  'n1286': (fig, log) => {
    const b = new Body(fig), { foot, spot, z } = feetOn(b, { x: 0.115, yaw: 8 });
    const hands = behindEars(b, {}, log), REST = V(-1, 0.15, 0.1), FREE = V(-1, 0.28, 0.02);
    const top = { bend: 38, az: 62, el: 20, drop: -0.3 }, tilt = 10;
    const free = () => { const h = Math.cos(top.el * Math.PI / 180); return { thigh: V(-h * Math.sin(top.az * Math.PI / 180), Math.sin(top.el * Math.PI / 180), h * Math.cos(top.az * Math.PI / 180)), shin: V(0.16, -1, -0.12).normalize(), point: 24 }; };
    const trunk = (c) => {
      const a = Math.abs(c);
      b.yaw = -5 * c; b.pitch = lerp(1, 3, a); b.roll = tilt * c;
      b.spine = { flexion: spread([0.8, 1, 1.1, 1.1, 1], 7 * a), side_bend: spread(BEND, -top.bend * c), rotation: spread(TURN, 6 * c) };
      b.neck = { flexion: 4, side_bend: -2 * c };
    };
    const arms = (k, iters) => SIDES.map((s) => hands.put([s], { pole: k[s] > 0 ? arc(REST, V(-1, top.drop, 0.3), k[s]) : arc(REST, FREE, k[s === 'r' ? 'l' : 'r']), iters })[0]);
    const rhythm = taking([{ id: 'up', dur: 1.1 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 1.1 }, { id: 'touch', dur: 0.5 }], { first: 1 });
    const { body, at } = stepper(b, { foot, spot, z }, { rhythm, trunk: (k) => trunk(k.r - k.l), free, how: { fold: 0.25 } });
    // где наверху встречаются локоть и колено: корпус, бедро и плечо подбираются вместе, чтобы кожа коснулась кожи
    const E = /^(upper_arm|forearm)(_ease\d)?_r$/, K = /^(thigh|shin)(_ease\d)?_r$/, UP = { r: 1, l: 0 };
    body(UP, 1, foot.x); arms(UP, 120);
    const meet = () => { body(UP, 1, foot.x - 0.004); arms(UP, 25); const w = b.world(); return { gap: deep(b, E, K, w), d: b.joint('forearm_r', w).sub(b.joint('shin_r', w)) }; };
    const set = ([p, q, r, d]) => Object.assign(top, { bend: p, az: q, el: r, drop: d / 20 });
    let far = 95; // от середины локтя до середины колена, когда кожа касается кожи, мм: уточняется
    for (let i = 0; i < 3; i++) {
      const m = minimize([top.bend, top.az, top.el, top.drop * 20], (x) => { set(x); const { d: v } = meet(); return [(v.length() * 1000 - far) * 0.5, (v.x * 1000 + 30) * 0.06, (v.z * 1000 + 20) * 0.06, (x[0] - 40) * 0.3, (x[1] - 64) * 0.15, (x[2] - 26) * 0.3, (x[3] + 7) * 0.3]; }, [[20, 50], [40, 85], [0, 42], [-16, 4]], { iters: 10, h: 0.2 });
      set(m.x);
      const { gap } = meet();
      if (gap < 30) far -= gap + 1.5; else far -= 15;
    }
    const now = meet();
    log(`встреча: наклон ${top.bend.toFixed(0)}°, бедро вбок ${top.az.toFixed(0)}° и вверх ${top.el.toFixed(0)}°, плечо ${top.drop.toFixed(2)}; кожа ${now.gap.toFixed(1)} мм, локоть от колена ${xyz(now.d)}, между ними ${far.toFixed(0)} мм`);
    const pose = (t, iters = 40) => { const r = at(t); return { ...r, arms: arms(r.k, iters) }; };
    for (const t of [0, 0.9, 1.3, 1.6, 2, 2.5]) { const r = pose(t, 120); log(`${t}: доля ${r.k.r.toFixed(2)} ${r.k.l.toFixed(2)}, вес ${r.w.toFixed(2)}, ${legText(r.legs)}, таз ${xyz(b.hips())}, центр тяжести ${cm(r.com.x)} ${cm(r.com.z)}, кисти мимо ${r.arms.map((a) => a.off.toFixed(1)).join(' ')} (${r.arms.map((a) => a.tilt.toFixed(0)).join(' ')}°)`); }
    const res = cycle(b, log, { rhythm, pose: (u, t) => { pose(t); }, gear: () => [], levels: { ...SIDE, ...HIPS, gluteus_medius: 0.35 } });
    steadyText(b, res.frames, 0, log, { load: () => [] });
    return res;
  },

  // Поворачивается только грудь: таз и стопы стоят, согнутые руки едут вместе с плечами
  'n1260': (fig, log) => {
    const b = new Body(fig), { spot, z, legs } = feetOn(b, { x: 0.17, yaw: 10 }), H = openHand(fig, { spread: 0, curl: [4, 5, 4] }), far = 42;
    b.pitch = 1; b.spine = { flexion: 0 }; b.neck = { flexion: 1 };
    const stand = () => poised(b, { hipX: 0, z, knee: 12, feet: spot, legs });
    stand();
    // кисти одна на другой перед грудью, локти в стороны; дальше руки стоят относительно груди
    dress(b, H);
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 8, elevation: 2 });
    const c = b.joint('spine_05'), arms = SIDES.map((s) => {
      const dir = V(1, 0, 0.12).normalize(), n = V(0, 1, 0.1).normalize(), p = V(-0.125, c.y + (s === 'r' ? 0.018 : -0.002), c.z + 0.262);
      return armTo(b, s, { p: side(s, p), q: sideQ(s, H.turn(n, dir)), pole: side(s, V(-1, -0.12, -0.35)) });
    });
    log(`руки: ${arms.map((a) => `локоть ${a.bend.toFixed(0)}°, предплечье ${a.supination.toFixed(0)}°, мимо ${a.miss.toFixed(1)}`).join(' | ')}; локоть ${xyz(b.joint('forearm_r'))}, кисть ${xyz(b.joint('hand_r'))}, грудь ${xyz(c)}`);
    // t = 0 — плечи повёрнуты вправо
    const rhythm = tempo([{ id: 'top', dur: 0.4 }, { id: 'down', dur: 1.75 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.75 }]);
    const pose = (u) => {
      const a = lerp(far, -far, u);
      b.spine = { flexion: 0, rotation: spread(TURN, a) }; b.neck = { flexion: 1, rotation: -a * 0.06 };
      return stand();
    };
    for (const u of [1, 0.5, 0]) { const r = pose(u); log(`${u}: ${legText(r.legs)}, таз ${xyz(b.hips())}, центр тяжести ${cm(r.com.x)} ${cm(r.com.z)}, плечи ${xyz(b.joint('upper_arm_r'))} | ${xyz(b.joint('upper_arm_l'))}`); }
    return cycle(b, log, { rhythm, pose: (u) => { pose(u); }, gear: () => [], levels: { external_oblique: 1, internal_oblique: 1, rectus_abdominis: 0.4, lower_back: 0.35 } });
  },

  // Гриф на верху спины наклоняется вместе с грудью; таз стоит, колени мягкие; стороны по очереди
  'n61': (fig, log) => {
    const Y0 = yoke(fig, log, { plates: [10], half: 0.36 }), { b } = Y0, { spot, z, legs } = feetOn(b, { x: 0.19, yaw: 12 }), far = 31;
    const rhythm = taking([{ id: 'up', dur: 1.3 }, { id: 'top', dur: 0.7 }, { id: 'down', dur: 1.3 }, { id: 'touch', dur: 0.4 }], { first: 1 });
    const pose = (t) => {
      const c = rhythm.u(t, 'r') - rhythm.u(t, 'l');
      b.pitch = 5; b.roll = -2 * c;
      b.spine = { flexion: [0, 0, -1, -1, -1], side_bend: spread(BEND, -far * c) }; b.neck = { flexion: -2.5, side_bend: 1.5 * c };
      return poised(b, { hipX: 0.014 * c, z, knee: 7, feet: spot, legs, load: () => Y0.load() });
    };
    for (const t of [0, 1.4, 2.2]) { const r = pose(t); log(`${t}: ${legText(r.legs)}, таз ${xyz(b.hips())}, центр тяжести ${cm(r.com.x)} ${cm(r.com.z)}, гриф ${xyz(Y0.bar())}`); }
    return cycle(b, log, { rhythm, pose: (u, t) => { pose(t); return Y0.out(); }, gear: () => [Y0.gear], levels: { ...SIDE, rectus_abdominis: 0.5, lower_back: 0.5 } });
  },

  // Гантель в правой руке скользит вдоль бедра, левая кисть у головы; корпус наклоняется и чуть поворачивается к гантели
  'n1178': (fig, log) => {
    const kg = 10, W = kg / 72, b = new Body(fig, { ...gripFor(fig, KNURL, 8, log), slant: 8 }), { spot, z, legs } = feetOn(b, { x: 0.17, yaw: 12 });
    const hands = behindEars(b, {}, log);
    b.fingers.r = b.grasp({ ...gripFor(fig, KNURL, 8), slant: 8 }, ['r']).fingers.r;
    b.setArm('r', { flexion: 2, abduction: 8, elbow: 10, supination: -85 });
    const leg = b.patch('бедро сбоку', /^(thigh|pelvis|shin)(_ease\d)?(_r)?$/), skinX = (y, z0) => { const P = b.surface(leg); let m = 0; for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i + 1] - y) < 0.09 && P[i] < 0 && Math.abs(P[i + 2] - z0) < 0.11) m = Math.max(m, -P[i]); return m; };
    const low = { bend: -30, turn: -17, flex: 7 }, high = { bend: 3, turn: 0, flex: 0 };
    let last = null;
    const pose = (u, iters = 40) => {
      const m = (n) => lerp(low[n], high[n], u);
      b.pitch = lerp(3, 1, u); b.roll = lerp(-1.5, 0, u);
      b.spine = { flexion: spread([0.8, 1, 1.1, 1.1, 1], m('flex')), side_bend: spread(BEND, m('bend')), rotation: spread(TURN, m('turn')) }; b.neck = { flexion: 1.5, side_bend: lerp(-1.5, 0, u), rotation: lerp(2, 0, u) };
      Object.assign(b.arm.r, { protraction: 2, elevation: lerp(-6, -2, u) });
      const r = poised(b, { hipX: lerp(0.015, 0, u), z, knee: 10, feet: spot, legs, load: () => [[W, b.hand('r').hold]], laps: 5 });
      const sh = b.joint('upper_arm_r'), y = last ?? sh.y - 0.58, at = sh.z + 0.015, out = Math.max(skinX(y, at) + 0.076, -sh.x - 0.01);
      const hold = b.reach('r', (h) => [(h.hold.x + out) * 1000, (h.hold.z - at) * 1000, (h.a.elbow - 8) * 3, along(h.dir, V(-0.12, 0, -1).normalize()), elbowTo(h, V(-0.35, 0, -1), 120)], { iters, stiff: 2, lim: { hand: [-30, 30] } });
      last = b.hand('r').hold.y;
      const [e] = hands.put(['l'], { pole: arc(V(-1, 0.12, 0.05), V(-1, 0.2, 0.1), 1 - u), iters });
      return { ...r, hold, e };
    };
    for (let i = 0; i < 4; i++) pose(0.5, 120);
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { const r = pose(u, 80); pose(u, 80); const h = b.hand('r'); log(`${u}: ${legText(r.legs)}, таз ${xyz(b.hips())}, центр тяжести ${cm(r.com.x)} ${cm(r.com.z)}, гантель ${xyz(h.hold)} (кожа ${cm(skinX(h.hold.y, h.hold.z))}), ошибка ${r.hold.error.toFixed(1)}, ${b.text()}, левая кисть мимо ${r.e.off.toFixed(1)}`); }
    return cycle(b, log, {
      rhythm: tempo([{ id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.5 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 1.9 }]), pose: (u) => { pose(u); }, grips: 'r',
      levels: { 'external_oblique@l': 1, 'internal_oblique@l': 1, 'external_oblique@r': 0.6, 'internal_oblique@r': 0.6, rectus_abdominis: 0.4, lower_back: 0.4, 'forearm@r': 0.25 },
      gear: (frames) => [{ kind: 'dumbbells', kg, r: KNURL, only: 'r', spin: b.upright('r', frames[0].world) }],
    });
  },

  // Прямые руки с гантелями ходят из стороны в сторону вместе с тазом и грудью; пятка дальней ноги разворачивается на носке
  'n731': (fig, log) => {
    const kg = 5, W = kg / 72, b = new Body(fig, { ...gripFor(fig, KNURL, 8, log), slant: 8 }), { foot, spot, z } = feetOn(b, { x: 0.29, yaw: 16 }), half = 0.19;
    const load = () => SIDES.map((s) => [W * 0.6, b.hand(s).hold]);
    const pose = (c) => { // c: 1 — повёрнут вправо, −1 — влево
      const a = c * c, far = { r: c < 0 ? a : 0, l: c > 0 ? a : 0 };
      b.yaw = -36 * c; b.pitch = 3; b.roll = 0;
      b.spine = { flexion: spread([1, 1, 1, 1, 1], 3), rotation: spread(TURN, -36 * c) }; b.neck = { flexion: 1, rotation: -2 * c };
      b.arm.r.protraction = 8 - 8 * c; b.arm.l.protraction = 8 + 8 * c;
      for (const s of SIDES) b.arm[s].elevation = lerp(-2, 1, a);
      const at = Object.fromEntries(SIDES.map((s) => [s, far[s] > 0 ? pivoted(b, s, foot, { yaw: foot.yaw - 50 * far[s], phi: 38 * far[s] }) : spot[s]]));
      const r = poised(b, { x: -0.06 * c, z, knee: 11, share: 1 - part(c, -0.6, 0.6), feet: spot, load, legs: () => Object.fromEntries(SIDES.map((s) => [s, onSpot(b, s, at[s], foot.yaw - 50 * far[s])])) });
      // руки: середина между кистями — перед грудью, чуть дальше неё по ходу маха
      const yaw = -77 * c * Math.PI / 180, f = V(Math.sin(yaw), 0, Math.cos(yaw)), wide = V(Math.cos(yaw), 0, -Math.sin(yaw)), el = lerp(-26, 3, a) * Math.PI / 180, S = b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5);
      const mid = S.addScaledVector(f, 0.568 * Math.cos(el)).add(V(0, 0.568 * Math.sin(el), 0));
      const arms = SIDES.map((s) => { const k = s === 'r' ? -1 : 1, down = V(0, -Math.cos(el), 0).addScaledVector(f, Math.sin(el)); return gripTo(b, s, { hold: mid.clone().addScaledVector(wide, k * half), along: wide.clone().multiplyScalar(k), palm: down, pole: wide.clone().multiplyScalar(k * 0.9).add(V(0, -1, 0)) }); });
      return { ...r, arms };
    };
    const rhythm = tempo([{ id: 'top', dur: 0.2 }, { id: 'down', dur: 1.3 }, { id: 'touch', dur: 0.2 }, { id: 'up', dur: 1.3 }]);
    b.setArms({ flexion: 90, abduction: 0, elbow: 8, supination: -120 });
    for (let i = 0; i < 3; i++) pose(0);
    for (const c of [0, 0.25, 0.5, 0.75, 1]) { pose(c); const r = pose(c); log(`${c}: ${legText(r.legs)}, таз ${xyz(b.hips())}, центр тяжести ${cm(r.com.x)} ${cm(r.com.z)}, плечи ${xyz(b.joint('upper_arm_r'))} | ${xyz(b.joint('upper_arm_l'))}, гантели ${xyz(b.hand('r').hold)} | ${xyz(b.hand('l').hold)}, руки ${r.arms.map((x) => `${x.bend.toFixed(0)}° ${x.supination.toFixed(0)}°${x.miss > 0.05 ? ` НЕ ДОСТАЁТ ${x.miss.toFixed(0)}` : ''}`).join(' | ')}, запястья ${SIDES.map((s) => wristOf(b, s).map((v) => v.toFixed(0)).join('/')).join(' ')}`); }
    return cycle(b, log, {
      rhythm, pose: (u) => { pose(2 * u - 1); }, grips: 'rl', levels: { external_oblique: 1, internal_oblique: 1, rectus_abdominis: 0.5, front_deltoids: 0.6, lower_back: 0.35, 'forearm': 0.25 },
      gear: (frames) => [{ kind: 'lightbells', kg, r: KNURL, spin: b.upright('r', frames[0].world), spinL: b.upright('l', frames[0].world) }],
    });
  },

  // Размеры гири — из src/body/gear/squats2.ts. Гиря висит в петле из ленты и покачивается вверх-вниз; человек стоит на одной ноге и меняет опорную ногу
  'n1152': (fig, log) => {
    const kg = 12, bell = { ball: 0.088, drop: 0.156, low: 0.236, r: 0.016 }, W = kg / 72, R = 0.012, b = new Body(fig, { ...gripFor(fig, R, 6, log), slant: 6 }), base = feetOn(b, { x: 0.09, yaw: 6 }), { foot } = base, long = 0.27;
    const soft = openHand(fig, { spread: 0, curl: [14, 16, 12] });
    b.fingers.l = soft.fingers;
    const rhythm = taking([{ id: 'up', dur: 0.9 }, { id: 'hold', dur: 1.2 }, { id: 'down', dur: 0.9 }, { id: 'touch', dur: 0.6 }], { first: 1 });
    const leg = b.patch('нога сбоку', /^(thigh|pelvis|shin)(_ease\d)?(_r)?$/), skinX = (y, z0) => { const P = b.surface(leg); let m = 0; for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i + 1] - y) < 0.1 && P[i] < 0 && Math.abs(P[i + 2] - z0) < 0.1) m = Math.max(m, -P[i]); return m; };
    b.setArm('r', { flexion: 2, abduction: 16, elbow: 6, supination: -85 });
    b.setArm('l', { flexion: 2, abduction: 12, rotation: 0, elbow: 14, supination: -80 });
    const trunk = (k) => { const c = k.r - k.l; b.pitch = 1; b.roll = 2 * c + 1; b.spine = { flexion: 0, side_bend: spread(BEND, -2 * c - 1) }; b.neck = { flexion: 0 }; Object.assign(b.arm.r, { protraction: 0, elevation: -3 }); };
    const free = () => ({ thigh: V(-0.06, -0.22, 0.97).normalize(), shin: V(0.03, -1, -0.1).normalize(), point: 26 });
    const hook = () => { const h = b.hand('r').hold; return V(h.x, h.y - long, h.z); };
    const S = stepper(b, base, { rhythm, trunk, free, load: () => [[W, hook()]] });
    // рука просто висит: кисть отведена от бедра, чтобы гиря не касалась ноги
    const arm = (iters = 40) => { const H = b.joint('upper_arm_r'); return b.reach('r', (h) => [(h.hold.x - H.x + 0.165) * 1000, (h.hold.z - H.z - 0.012) * 1000, (h.a.elbow - 7) * 3, along(h.dir, V(-0.1, 0, -1).normalize()), elbowTo(h, V(-0.35, 0, -1), 120)], { iters, stiff: 2, lim: { hand: [-30, 30] } }); };
    const N = 10, bob = (t) => 0.017 * Math.sin((2 * Math.PI * N * t) / rhythm.total);
    const pose = (t, iters = 40) => {
      let r, e;
      for (let i = 0; i < 2; i++) { r = S.at(t); e = arm(iters); }
      const h = b.hand('r').hold, y = h.y - long + bob(t), q = [0, 0, 0, 1], at = [h.x, y, h.z].map((v) => round(v));
      return { r, e, h, tracks: { bell: [...at, ...q], hook: [...at, 0, 0, round(-Math.SQRT1_2, 1e5), round(Math.SQRT1_2, 1e5)] } };
    };
    for (let i = 0; i < 3; i++) pose(0, 120);
    for (const t of [0, 1.2, 1.8, 2.3, 2.8, 3.6, 4.4, 5.6, 6.2]) { const { r, e, h } = pose(t), c = V(h.x, h.y - long - bell.drop, h.z); log(`${t}: ${legText(r.legs)}, вес ${r.w.toFixed(2)}, таз ${xyz(b.hips())}, центр тяжести ${cm(r.com.x)} ${cm(r.com.z)}, кисть ${xyz(h)} (ошибка ${e.error.toFixed(1)}), гиря до ноги ${cm(-c.x - bell.ball - skinX(c.y, c.z))} см, дно над полом ${cm(h.y - long - bell.low)} см`); }
    const res = cycle(b, log, {
      rhythm, pose: (u, t) => ({ tracks: pose(t).tracks }), grips: 'r', levels: { external_oblique: 0.9, internal_oblique: 0.9, rectus_abdominis: 0.8, gluteus_medius: 0.6, trapezius_upper: 0.45, 'forearm@r': 0.55 },
      gear: () => [{ kind: 'kettlebell', kg }, { kind: 'band', loop: true, over: [{ fist: 'r' }, { track: 'hook', r: bell.r + 0.001 }], width: 0.03, thick: 0.004, rest: 0.52 }],
    });
    let near = [Infinity, 0];
    for (const f of res.frames) { const P = b.surface(leg, f.world), h = b.hand('r', f.world).hold, c = V(h.x, h.y - long - bell.drop, h.z), v = V(0, 0, 0); let m = Infinity; for (let i = 0; i < P.length; i += 3) m = Math.min(m, v.set(P[i], P[i + 1], P[i + 2]).distanceTo(c)); if (m - bell.ball < near[0]) near = [m - bell.ball, f.t]; }
    log(`гиря к ноге ближе всего: ${cm(near[0])} см (${near[1].toFixed(2)} с)`);
    steadyText(b, res.frames, 0, log, { load: (w) => [[W, b.hand('r', w).hold.add(V(0, -long, 0))]] });
    return res;
  },

  // ---------- на коврике ----------
  // Гантель стоит вдоль груди и едет вместе с ней; отрываются только голова и лопатки
  'n1283': (fig, log) => {
    const kg = 16, b = new Body(fig), legs = () => soles(b, { x: 0.125, z: 0.5 });
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 12, elevation: -4 });
    const c = curling(b, { legs, top: { spine: [8, 10, 13, 14, 12], neck: [5, 5, 4] } }, log), D = chestBell(b, { kg, r: KNURL }, log), trunk = b.patch('trunk', /^(spine|clavicle|scapula|neck|head|pelvis)/);
    // гантель придвигается, пока не ляжет на грудь: в самом тесном месте повтора остаётся 2 мм
    for (let i = 0; i < 3; i++) { c.put(1); D.set(); const near = Math.min(...[0, 0.25, 0.5, 0.75, 1].map((u) => { c.put(u); return D.gap(trunk); })); D.move(0.002 - near); }
    c.put(1);
    const r = D.set();
    const pose = (u) => { c.put(u); return { tracks: { bell: D.track() } }; };
    for (const u of [0, 0.5, 1]) { pose(u); log(`u ${u}: корпус под ${lean(b).toFixed(0)}°, ${liftsText(b, F)}, гантель до груди ${(D.gap(trunk) * 1000).toFixed(1)} мм, локоть ${xyz(b.joint('forearm_r'))}`); }
    log(armsText(b, [r]));
    return report(b, cycle(b, log, { rhythm: fromTop(0.9, 1.9, 0.3, 1.3), pose, levels: ABS, gear: () => [matGear(-0.1, { length: 1.6 }), { kind: 'dumbbell', kg, r: KNURL }] }), log);
  },

  // Прямые руки держат мяч над грудью: он поднимается к потолку вместе с лопатками
  'n855': (fig, log) => {
    const R = 0.115, b = new Body(fig), legs = () => soles(b, { x: 0.125, z: 0.48 });
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 12, elevation: 0 });
    const c = curling(b, { legs, top: { spine: [7, 9, 12, 13, 11], neck: [5, 5, 4] } }, log), H = ballHold(b, R, {}, log);
    b.setArms({ flexion: 90, abduction: 0, elbow: 10, supination: -80 });
    const pose = (u) => {
      c.put(u);
      const S = b.joint('upper_arm_r').setX(0), at = { c: S.add(V(0, 0.545, 0.01)), q: facing(X, Y) }, r = H.put(at, V(-1, 0, 0.25));
      return { r, at, tracks: { ball: H.track(at) } };
    };
    for (const u of [0, 0.5, 1]) { const { r, at } = pose(u); log(`u ${u}: корпус под ${lean(b).toFixed(0)}°, ${liftsText(b, F)}, мяч ${xyz(at.c)}, ${armsText(b, r)}`); }
    return report(b, cycle(b, log, { rhythm: fromTop(0.9, 1.9, 0.3, 1.3), pose: (u) => ({ tracks: pose(u).tracks }), levels: { ...ABS, deltoid_anterior: 0.3 }, gear: () => [matGear(-0.1, { length: 1.6 }), { kind: 'slamball', r: R, kg: 4 }] }), log);
  },

  // Сидя, пятки на коврике; мяч идёт дугой над бёдрами и касается коврика сбоку от таза. Корпус у края чуть подаётся за мячом: иначе дальняя рука до него не достаёт
  'n1144': (fig, log) => {
    const R = 0.115, b = new Body(fig), { at, rhythm } = swing(1.7), sit = b.patch('sit', /^(pelvis|thigh)/, (p) => p[1] > 0.62 && p[1] < 1.0), turn = [8.7, 12, 14.2, 15.3, 14.2], bend = [2.2, 4.3, 4.3, 4.3, 2.2];
    const heel = Object.fromEntries(SIDES.map((s) => [s, b.heelOn(s, { x: 0.1, z: 0.6, y: F, yaw: 6, up: 22 })])), H = ballHold(b, R, { under: 6 }, log), body = b.patch('body', /^(thigh|shin|pelvis|spine)/);
    const trunk = (s) => { // s: −1 — вправо, 1 — влево
      const g = Math.abs(s) ** 1.5;
      b.pitch = lerp(-43, -34.4, g); b.yaw = 6.5 * s; b.roll = 3.5 * s; b.spine = { flexion: [4, 3, 1, 0, -1].map((v) => v + 2.1 * g), rotation: turn.map((v) => v * s), side_bend: bend.map((v) => v * s) }; b.neck = { flexion: [6, 6, 6], rotation: 2 * s };
      b.arm.r.protraction = 8 + 12 * s; b.arm.l.protraction = 8 - 12 * s;
      const legs = () => SIDES.map((k) => b.legTo(k, { ...heel[k], pole: V(k === 'r' ? -0.12 : 0.12, 1, 0.3) }));
      for (let i = 0; i < 2; i++) { legs(); b.rest(sit, Y, F, 0.005); b.hipsAt(V(0, b.hips().y, 0)); }
      return legs();
    };
    // мяч: в середине — перед грудью над коленями, у края — на коврике. yaw — поворот оси между ладонями, tip — насколько пальцы смотрят вниз, roll — на сколько ближняя ладонь ниже; локти: near — у руки, к которой идёт мяч, far — у другой.
    // Числа подобраны так, чтобы обе руки доставали, не входили в живот и бёдра, а запястья на всём пути гнулись не больше чем на 40°
    const END = { x: 0.339, z: 0.08, yaw: 44, tip: 43.6, roll: 35.3 }, MID = { y: 0.556, z: 0.211, tip: -9.8 }, ELBOW = { mid: V(-1, -0.54, -0.12), near: V(-1, -1.27, -1.92), far: V(0.36, -0.79, 1.06) };
    const ball = (s) => { const f = Math.abs(s) ** 2.6; return { c: V(END.x * Math.sin(Math.PI / 2 * s), lerp(MID.y, F + R - 0.002, f), lerp(MID.z, END.z, f)), q: spin(Y, END.yaw * s).multiply(spin(X, 90 + lerp(MID.tip, END.tip, f))).multiply(spin(Y, -END.roll * s * f)) }; };
    const pole = (s) => { const g = Math.abs(s); return ELBOW.mid.clone().lerp(s < 0 ? ELBOW.near : ELBOW.far, g * g * (3 - 2 * g)); }, hold = (s) => { const o = ball(s); return { o, r: H.put(o, { r: pole(s), l: flip(pole(-s)) }) }; };
    const pose = (_, t) => { const s = at(t), legs = trunk(s); return { s, legs, ...hold(s) }; };
    for (const t of [0, 0.2, 0.4, 0.5, 0.6, 0.7, 0.85]) { const { s, o, legs, r } = pose(0, t), w = b.world(), near = (part) => { const P = b.surface(part, w); let k = Infinity; for (let i = 0; i < P.length; i += 3) k = Math.min(k, Math.hypot(P[i] - o.c.x, P[i + 1] - o.c.y, P[i + 2] - o.c.z)); return ((k - R) * 1000).toFixed(0); }; log(`${t} с (${s.toFixed(2)}): мяч ${xyz(o.c)}, до тела ${near(body)} мм; ${armsText(b, r)}; колено ${legs[0].knee.toFixed(0)}°, плечи ${xyz(b.joint('upper_arm_r', w))} | ${xyz(b.joint('upper_arm_l', w))}, руки в ногах ${deep(b, ARMS.r, LEGS, w).toFixed(0)} ${deep(b, ARMS.l, LEGS, w).toFixed(0)}, в туловище ${deep(b, ARMS.r, TRUNK, w).toFixed(0)} ${deep(b, ARMS.l, TRUNK, w).toFixed(0)} мм`); }
    return report(b, cycle(b, log, { rhythm, pose: (u, t) => { const { o } = pose(u, t); return { tracks: { ball: H.track({ c: o.c, q: o.q.clone().multiply(spin(Z, 180)) }) } }; }, levels: { ...SIDE, lower_back: 0.35, deltoid_anterior: 0.3, iliacus: 0.3, psoas_major: 0.3 }, gear: () => [matGear(0.12, { length: 1.4, width: 1.02 }), { kind: 'slamball', r: R, kg: 4 }] }), log);
  },

  // Прямые ноги и корпус поднимаются навстречу друг другу; мяч в прямых руках проходит дугу от коврика за головой до голеней
  'n1100': (fig, log) => {
    const R = 0.115, KG = 4, LEGS = [-1, 60], b = new Body(fig), H = ballHold(b, R, {}, log), load = KG / 75;
    const bed = cushion(b, { part: b.patch('back', /^(pelvis|spine|scapula|clavicle|thigh|neck|head|upper_arm)/, (p, n) => n[2] < 0.5 && p[1] > 0.6), top: F, volume: 1e-5 }), shins = b.patch('shins', /^(shin|foot|toes)/);
    const legs = (u) => { leg(b, 'r', { dir: legDir('r', lerp(...LEGS, u), CLOSED.inward), bend: 3, pole: V(-0.09, 1, -lerp(0, 1.7, u)) }); b.mirror('r', ['leg']); };
    const low = lieDown(b, F, () => legs(0), {}, log), top = [9, 10, 10, 9, 7], more = [3, 5, 6, 7, 7], neck = curve([[0, 0], [0.25, 7], [0.7, 6], [1, 3]]);
    const set = (u, pitch) => {
      b.pitch = pitch; b.shift.set(0, 0, 0);
      const lead = Math.min(1, u * 1.6);
      b.spine = { flexion: low.spine.map((v, i) => lerp(v, top[i], lead) + more[i] * Math.sin(Math.PI * u)) }; b.neck = { flexion: low.neck.map((v) => lerp(v, 0, lead) + neck(u)) };
      for (const s of SIDES) Object.assign(b.arm[s], { elevation: lerp(10, 0, u), protraction: lerp(0, 12, u) });
      legs(u);
    };
    // мяч на прямых руках: a — угол от горизонтали вперёд (180 — за головой)
    const reach = 0.5 - H.hold.p.y, way = [181, 20], ball = (a) => { const d = V(0, Math.sin(rad(a)), Math.cos(rad(a))); return { c: b.joint('upper_arm_r').setX(0).addScaledVector(d, reach), q: facing(X, d) }; };
    const toShins = (c, w = b.world()) => { const P = b.surface(shins, w); let m = Infinity; for (let i = 0; i < P.length; i += 3) m = Math.min(m, Math.hypot(P[i] - c.x, P[i + 1] - c.y, P[i + 2] - c.z)); return m - R; };
    // плечо поднимается вслед за рукой, поэтому мяч ставится в несколько проходов
    const arms = (a) => { let o, r; for (let i = 0; i < 4; i++) { o = ball(a); r = H.put(o, V(-1, 0.1 * Math.cos(rad(a)), -0.1 * Math.sin(rad(a)))); } return { o, r }; };
    let high = -40;
    for (let i = 0; i < 4; i++) {
      set(1, high); arms(way[1]);
      high = root((p) => { set(1, p); return (b.com([[load, ball(way[1]).c]]).z - bed.press().z) * 100; }, high, high + 1, 0.02);
      set(1, high);
      let lo = -20, hi = 90; // руки опускаются, пока мяч не коснётся голеней
      for (let k = 0; k < 16; k++) { const m = (lo + hi) / 2; if (toShins(arms(m).o.c) > 0.001) hi = m; else lo = m; }
      way[1] = hi;
    }
    const pitch = (u) => lerp(low.pitch, high, u ** 1.6), z = rolling(b, bed, (k) => set(k, pitch(k))), z0 = (set(0, pitch(0)), b.hips().z);
    const body = (u) => { set(u, pitch(u)); b.shift.z = z(u) - z0; return bed.settle(); };
    body(0);
    for (let i = 0; i < 4; i++) { arms(way[0]); way[0] = 180 - deg(Math.asin((F + R + 0.001 - b.joint('upper_arm_r').y) / reach)); }
    log(`руки: ${way.map((v) => v.toFixed(0)).join('° → ')}°, от плеч до середины мяча ${cm(reach)} см, таз наверху ${(high + 90).toFixed(0)}°`);
    const pose = (u) => { body(u); const { o, r } = arms(lerp(...way, u)); return { o, r, tracks: { ball: H.track(o) } }; };
    for (const u of [1, 0.9, 0.75, 0.5, 0.25, 0.1, 0]) { const { o, r } = pose(u), w = b.world(); log(`u ${u}: таз ${(b.pitch + 90).toFixed(0)}°, линия корпуса ${lean(b, w).toFixed(0)}°, мяч ${xyz(o.c)}, до голеней ${(toShins(o.c, w) * 1000).toFixed(0)} мм, над ковриком ${((o.c.y - R - F) * 1000).toFixed(0)} мм; ${armsText(b, r)}; центр тяжести ${cm(b.com([[load, o.c]], w).z - bed.press(w).z)} см от опоры; ${liftsText(b, F)}`); }
    return report(b, cycle(b, log, { rhythm: fromTop(0.4, 2.2, 0.3, 1.7), pose: (u) => ({ tracks: pose(u).tracks }), levels: { rectus_abdominis: 1, external_oblique: 0.5, ...HIPS, iliacus: 0.5, psoas_major: 0.5, deltoid_anterior: 0.3 }, gear: () => [matGear(-0.2, { length: 2.3 }), { kind: 'slamball', r: R, kg: KG }] }), log);
  },

  // Стопы под мягким упором; корпус поднимается, и блин уходит от груди вверх — к прямым рукам над плечами
  'n524': (fig, log) => {
    const kg = 10, b = new Body(fig), stand = () => soles(b, { x: 0.14, z: 0.55, y: 0 }), S = sitting(b, { legs: stand, top: { pitch: -7, spine: [4, 4, 3, 1, -1], neck: [0, 0, 0] }, round: [5, 7, 8, 8, 6] }, log), from = levelAt(b, S.body, 21);
    S.body(1);
    const bar = overInsteps(b), P = plateHold(b, kg, {}, log), D = P.disc, trunkSkin = b.patch('front', /^(spine|clavicle|neck|head|pelvis|thigh)/), rhythm = fromTop(0.5, 2.2, 0.25, 1.7);
    const way = evenly((x) => { S.body(lerp(from, 1, x)); return [[1, b.joint('upper_arm_r')], [1, b.joint('spine_03')], [0.5, b.joint('head')], [1, b.joint('root')]]; }, { ease: 0.4 });
    const mid = () => b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5), forward = () => { const v = Z.clone().transformDirection(b.world()[b.id('spine_05')]); return deg(Math.atan2(v.y, v.z)); };
    const gapOf = ({ c, q }) => { const inv = q.clone().invert(), A = b.surface(trunkSkin), v = V(0, 0, 0); let m = Infinity, at = null; for (let i = 0; i < A.length; i += 3) { v.set(A[i], A[i + 1], A[i + 2]).sub(c).applyQuaternion(inv); const d = Math.max(D.outer(v.x, v.y, v.z), D.inner(v.x, v.y, v.z)); if (d < m) { m = d; at = V(A[i], A[i + 1], A[i + 2]); } } return { m, at }; };
    const girdle = (p) => SIDES.forEach((s) => Object.assign(b.arm[s], { protraction: lerp(4, 2, p), elevation: lerp(-4, 14, p) }));
    // у груди: блин лежит на ней, лицом от человека
    girdle(0); S.body(from);
    const t0 = forward(), n0 = V(0, Math.sin(rad(t0)), Math.cos(rad(t0))), u0 = V(0, Math.cos(rad(t0)), -Math.sin(rad(t0))), near = (h) => ({ c: mid().addScaledVector(u0, -0.1).addScaledVector(n0, h), q: spin(X, -t0) });
    let lo = 0.05, hi = 0.35;
    for (let i = 0; i < 20; i++) { const h = (lo + hi) / 2; if (gapOf(near(h)).m > 0.005) hi = h; else lo = h; }
    const r0 = near(hi).c.sub(mid()), r1 = V(0, 0.565, 0.02), polar = (v) => [Math.hypot(v.y, v.z), Math.atan2(v.z, v.y)], A = polar(r0), B = polar(r1);
    log(`у груди: лицо блина под ${t0.toFixed(0)}°, середина от плеч ${cm(r0.y)} ${cm(r0.z)} см`);
    const press = (x) => part(x, 0.12, 1), plate = (x) => { const p = press(x), l = lerp(A[0], B[0], p), a = lerp(A[1], B[1], p); return { c: mid().add(V(0, l * Math.cos(a), l * Math.sin(a))), q: spin(X, -lerp(t0, 88, p)) }; };
    const pose = (x) => { const w = way(x); girdle(press(x)); const legs = S.body(lerp(from, 1, w)), o = plate(x), r = P.put(o, arc(V(-0.7, -0.3, -1), V(-1, 0, 0.4), press(x))); return { o, legs, r, tracks: { disc: P.track(o) } }; };
    for (const x of [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1]) { const { o, legs, r } = pose(x), g = gapOf(o); log(`${x}: корпус под ${lean(b).toFixed(0)}°, блин ${xyz(o.c)}, до тела ${(g.m * 1000).toFixed(0)} мм у ${xyz(g.at)}, ${armsText(b, r)}, колено ${legs[0].knee.toFixed(0)}°, ${liftsText(b, F)}`); }
    return report(b, cycle(b, log, { rhythm, pose: (_, t) => ({ tracks: pose(share(rhythm, t)).tracks }), levels: { ...ABS, ...HIPS, deltoid_anterior: 0.6, deltoid_lateral: 0.4, triceps: 0.6 }, gear: () => [matGear(-0.36, { length: 1.34 }), bar, { kind: 'heldplate', kg }] }), log);
  },

  // ---------- на скамьях и тренажёрах ----------
  // Ноги под валиками наклонной скамьи; корпус садится, и штанга уходит от груди вверх — к прямым рукам над плечами
  'n561': (fig, log) => {
    const r = 0.014, half = 0.27, b = new Body(fig);
    b.setArms({ flexion: 90, abduction: 10, elbow: 40, supination: -80 });
    const S = onBench(b, { leg: { thigh: 18, shin: -74, x: 0.12, point: 18, out: 0.12, yaw: 8 }, top: { pitch: -9, spine: [4, 4, 3, 1, -1], neck: [0, 0, 0] }, round: [5, 7, 8, 8, 6] }, log), rhythm = fromTop(0.5, 2.4, 0.3, 1.8), front = b.patch('front', /^(spine|clavicle|neck|head|pelvis|thigh)/);
    const way = evenly((x) => { S.body(x); return [[1, b.joint('upper_arm_r')], [1, b.joint('spine_03')], [0.5, b.joint('head')], [1, b.joint('root')]]; }, { ease: 0.4 });
    const mid = () => b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5), forward = () => { const v = Z.clone().transformDirection(b.world()[b.id('spine_05')]); return deg(Math.atan2(v.y, v.z)); };
    const gapOf = (c) => toLine(b.surface(front), V(-0.4, c.y, c.z), V(0.4, c.y, c.z)).gap - r, girdle = (p) => SIDES.forEach((s) => Object.assign(b.arm[s], { protraction: lerp(-10, 0, p), elevation: lerp(-8, 14, p) }));
    // у груди: гриф касается её на ладонь ниже ключиц
    girdle(0); S.body(0);
    const t0 = forward(), n0 = V(0, Math.sin(rad(t0)), Math.cos(rad(t0))), u0 = V(0, Math.cos(rad(t0)), -Math.sin(rad(t0))), near = (h) => mid().addScaledVector(u0, -0.12).addScaledVector(n0, h);
    let lo = 0.02, hi = 0.4;
    for (let i = 0; i < 20; i++) { const h = (lo + hi) / 2; if (gapOf(near(h)) > 0.001) hi = h; else lo = h; }
    const polar = (v) => [Math.hypot(v.y, v.z), Math.atan2(v.z, v.y)], A = polar(near(hi).sub(mid())), B = polar(V(0, 0.55, 0.015)), press = (x) => part(x, 0.08, 1);
    log(`у груди: гриф от плеч ${cm(A[0])} см под ${deg(A[1]).toFixed(0)}° к отвесу, лицо груди под ${t0.toFixed(0)}°`);
    const pose = (x) => {
      const p = press(x); girdle(p); const legs = S.body(way(x)), l = lerp(A[0], B[0], p), a = lerp(A[1], B[1], p), c = mid().add(V(0, l * Math.cos(a), l * Math.sin(a)));
      const out = SIDES.map((s) => { const k = s === 'r' ? -1 : 1, e = arc(V(-0.5, -1, 0.7), V(-1, 0, 0.4), p); return gripTo(b, s, { hold: V(k * half, c.y, c.z), along: V(k, 0, 0), palm: V(0, 0.25, 1), pole: s === 'r' ? e : flip(e) }); });
      return { c, legs, r: out, tracks: { bar: [round(c.y), round(c.z)] } };
    };
    for (const x of [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1]) { const { c, r: q } = pose(x); log(`${x}: корпус под ${lean(b).toFixed(0)}° к полу, гриф ${xyz(c)}, до тела ${(gapOf(c) * 1000).toFixed(0)} мм, ${armsText(b, q)}, локоть ${xyz(b.joint('forearm_r'))}`); }
    return cycle(b, log, { rhythm, pose: (_, t) => ({ tracks: pose(share(rhythm, t)).tracks }), levels: { ...ABS, ...HIPS, deltoid_anterior: 0.6, deltoid_lateral: 0.4, triceps: 0.6 }, gear: () => [S.G, { kind: 'barbell', plates: [5] }] });
  },

  // Бёдра лежат на сиденье, стопы под валиками; прямой корпус ходит между наклоном назад и почти отвесом, руки скрещены
  'n1006': (fig, log) => {
    const b = new Body(fig);
    chestHug(fig, b, log);
    b.spine.flexion = [2, 3, 4, 4, 3]; b.neck.flexion = [1, 1, 1];
    const S = romanSeat(b, { leg: { thigh: -7, shin: -60, x: 0.12, point: 8, out: 0.1, yaw: 6 }, back: [24, 64] }, log);
    for (const u of [0, 0.5, 1]) { const r = S.put(u); log(`u ${u}: корпус под ${lean(b).toFixed(0)}° к полу, таз ${xyz(b.hips())}, колено ${r[0].knee.toFixed(0)}°, плечи ${xyz(b.joint('upper_arm_r'))}, руки в животе ${deep(b, ARMS.r, TRUNK).toFixed(0)} ${deep(b, ARMS.l, TRUNK).toFixed(0)} мм`); }
    return cycle(b, log, { rhythm: fromTop(0.4, 2, 0.3, 1.5), pose: (u) => { S.put(u); }, levels: { ...ABS, ...HIPS }, gear: () => [S.gear] });
  },

  // Таз зажат между упорами; корпус вместе с рычагом наклоняется вправо, секунду держит и возвращается
  'n1020': (fig, log) => {
    const b = new Body(fig);
    chestHug(fig, b, log);
    const S = flankSeat(b, { top: 0.43, foot: { x: 0.16, z: 0.45, yaw: 8, y: 0 }, bend: (u) => { b.pitch = -4; b.spine = { flexion: [1, 2, 2, 2, 1], side_bend: spread(BEND, -29 * u) }; b.neck = { flexion: 0, side_bend: -1.5 * u }; } }, log);
    for (const u of [0, 0.5, 1]) { const { a, legs } = S.put(u); log(`u ${u}: рычаг ${deg(a).toFixed(1)}°, до упоров ${S.touch(a).map((v) => v.toFixed(0)).join(' ')} мм (правое плечо, левое, спина), колено ${legs[0].knee.toFixed(0)}°, таз ${xyz(b.hips())}, плечи ${xyz(b.joint('upper_arm_r'))} | ${xyz(b.joint('upper_arm_l'))}`); }
    return cycle(b, log, {
      rhythm: fromTop(1, 1.7, 0.3, 1.3), pose: (u) => ({ tracks: { lean: [round(S.put(u).a, 1e5)] } }), gear: () => [S.gear],
      levels: { 'external_oblique@r': 1, 'internal_oblique@r': 1, 'external_oblique@l': 0.35, 'internal_oblique@l': 0.35, rectus_abdominis: 0.5, lower_back: 0.4 },
    });
  },
  // Левым боком на мяче, ноги ножницами; корпус поднимается вбок, таз остаётся на мяче и чуть прокатывает его. Правая ладонь прижимает блин к голове, левая лежит на косых мышцах
  'n853': (fig, log) => {
    const kg = 5, b = new Body(fig), trunk = (k, u) => { b.spine = { flexion: [1, 1, 1, 1, 1], side_bend: spread(BEND, k) }; b.neck = { flexion: 1, side_bend: lerp(2.5, -1, u) }; };
    Object.assign(b.arm.l, { protraction: 28, elevation: 12 }); Object.assign(b.arm.r, { protraction: 4, elevation: 8 });
    // руки ставятся на прямом корпусе: дальше левая кисть едет с поясницей, правая с блином — с головой
    trunk(8, 0.5);
    const belly = b.surface(b.patch('живот справа', /^(pelvis|spine)/, (p) => p[0] < 0)), az = 44, high = 1.075, n = V(-Math.sin(rad(az)), 0, Math.cos(rad(az))), to = V(0, 0, 0);
    for (let i = 0, m = 0; i < belly.length; i += 3) { const v = V(belly[i], belly[i + 1], belly[i + 2] - 0.05), d = v.dot(n); if (Math.abs(v.y - high) < 0.01 && Math.abs(v.x * n.z - v.z * n.x) < 0.01 && d > m) { m = d; to.copy(v).setZ(v.z + 0.05); } }
    const left = lay(b, 'l', { host: /^(pelvis|spine)/, to, n, dir: V(-0.72, -0.16, -0.68), hold: 'spine_03', pole: V(0.2, -0.1, 1), wrist: 0, twist: -60, flex: [14, 20], thumb: [0, 30, 8] }, log), P = plateAtHead(b, { kg }, log);
    log(`левая ладонь у ${xyz(to)}, локоть ${xyz(b.joint('forearm_l'))}, сгиб ${b.arm.l.elbow.toFixed(0)}°`);
    const arms = () => { const w = b.world(); return [reachTo(b, 'l', { ...left.follow(w), fingers: left.fingers }, V(-0.2, -0.1, 1), 'spine_05'), reachTo(b, 'r', P.hand(b.world()), V(-0.7, -0.3, 1), 'spine_05')]; };
    const S = sideOnBall(b, { tilt: 40, lift: 3, high: -15, knee: { r: 5, l: 13 }, press: [0.03, 0.004, 0.03], feet: { r: { x: -0.16, edge: 10 }, l: { x: 0.12, edge: 32 } }, bend: (k, u) => { trunk(k, u); arms(); } }, log);
    const pose = (u) => { const p = S.put(u), r = arms(); return { p, r, tracks: { ball: S.track(p), disc: track(P.plate()) } }; };
    for (const u of [0, 0.25, 0.5, 0.75, 1]) { const { p, r } = pose(u); log(`u ${u}: корпус под ${lean(b).toFixed(0)}°, таз ${xyz(b.hips())}, мяч ${(p.c.z * 1000).toFixed(1)} мм, до мяча ${ballParts(b, p.c)}, ${legText(p.legs)}, ${armsText(b, r.reverse())}, локти ${xyz(b.joint('forearm_r'))} | ${xyz(b.joint('forearm_l'))}, левая кисть в туловище ${deep(b, ARMS.l, TRUNK).toFixed(0)} мм, центр тяжести ${cm(b.com([[kg / 72, P.plate().c]]).z)}`); }
    return cycle(b, log, {
      rhythm: fromTop(1, 1.9, 0.3, 1.3), pose: (u) => ({ tracks: pose(u).tracks }), gear: () => [S.gear, { kind: 'heldplate', kg }],
      levels: { 'external_oblique@r': 1, 'internal_oblique@r': 1, 'external_oblique@l': 0.3, rectus_abdominis: 0.5, lower_back: 0.4, 'gluteus_medius@r': 0.3 },
    });
  },
};
