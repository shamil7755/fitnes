// Приседания: со штангой на плечах и на груди, с гантелью, в машине Смита, сумо; подъём на носки в машине Смита.
import { V, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Body, SIDES, X, at, cm, elbowTo, facing } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { KNURL } from './lib/elbow.mjs';
import { dress, openHand, planted } from './lib/hands.mjs';
import { crossed, drape } from './lib/squat-rack.mjs';
import { apart, barOnBack, onChest, squatting, stance, tell } from './lib/squat-body.mjs';
import { bowl } from './lib/squat-goblet.mjs';

/** Присед: пауза внизу (это кадр для картинки), подъём, пауза стоя, медленно вниз. */
const SQUAT = [{ id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.4 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.1 }];
const CALF = [{ id: 'top', dur: 0.9 }, { id: 'down', dur: 1.7 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.2 }]; // начинается наверху, на носках
const QUADS = { rectus_femoris: 1, vastus_lateralis: 1, vastus_medialis: 1, vastus_intermedius: 1 };
const LEVELS = { ...QUADS, gluteus_maximus: 0.8, adductor_magnus: 0.4, erector_spinae: 0.35, hamstring: 0.3 };

export const moves = {
  // Гриф на верху трапеции, ходит отвесно над серединой стопы
  'squat': (fig, log) => {
    const b = new Body(fig, { slant: 18 }), feet = stance({ x: 0.19, yaw: 21, knee: 26 }), half = 0.32;
    b.spine = { flexion: [0, 0, -1, -1, -1] };
    b.hipsAt(V(0, 0.87, 0.05)); b.pitch = 10; b.steps(feet);
    const bar = barOnBack(b, { half }, log), body = squatting(b, { feet, lean: [38, 10], knee: [124, 8], neck: [-6, -2], over: [0.008, -0.012], what: () => bar().z });
    for (const u of [1, 0.5, 0]) { body(u); tell(b, log, `u ${u}`, feet, [[0.8, bar()]]); }
    return cycle(b, log, {
      rhythm: tempo(SQUAT), levels: LEVELS, gear: () => [{ kind: 'barbell', plates: [20] }],
      pose: (u) => { body(u); const p = bar(); return { at: { r: V(-half, p.y, p.z) }, tracks: { bar: [round(p.y), round(p.z)] } }; },
    });
  },

  // Гриф на передних дельтах, руки скрещены и прижимают его сверху, корпус почти прямой
  'front-squat': (fig, log) => {
    const b = new Body(fig, drape(fig, { slant: 55, curl: [40, 42, 20], low: 0.08 })), feet = stance({ x: 0.19, yaw: 22, knee: 27 }), hx = 0.095;
    b.spine = { flexion: [0, 0, -1, -1, -1] }; b.neck = { flexion: -6 };
    b.setArms({ flexion: 90, abduction: 0, rotation: 10, elbow: 110, supination: -60 });
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 0, elevation: -9 });
    b.hipsAt(V(0, 0.87, 0)); b.steps(feet);
    const bar = crossed(b, { hx, elbow: { r: V(0.17, -0.03, 0.26), l: V(0.17, -0.075, 0.25) }, rise: { r: 0.105, l: 0.021 } }, log);
    const body = squatting(b, { feet, lean: [18, 3], knee: [130, 8], neck: [-6, -5], over: [0.045, 0.05], what: () => bar().z });
    for (const u of [1, 0.5, 0]) { body(u); tell(b, log, `u ${u}`, feet, [[0.6, bar()]]); }
    return cycle(b, log, {
      rhythm: tempo(SQUAT), levels: { ...LEVELS, gluteus_maximus: 0.7 }, gear: () => [{ kind: 'barbell', plates: [15] }],
      pose: (u) => { body(u); const p = bar(); return { at: { r: V(hx, p.y, p.z), l: V(-hx, p.y, p.z) }, tracks: { bar: [round(p.y), round(p.z)] } }; },
    });
  },

  // Гантель стоит на ладонях перед грудью, локти внизу проходят между коленями
  'goblet-squat': (fig, log) => {
    const b = new Body(fig), B = bowl(fig, { kg: 16, r: KNURL, out: 8, roll: 40, turn: 180 }, log), feet = stance({ x: 0.235, yaw: 30, knee: 36 });
    dress(b, B);
    b.spine = { flexion: [0, 0, -1, -1, -1] }; b.neck = { flexion: -4 };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 12, elevation: -4 });
    b.hipsAt(V(0, 0.87, 0)); b.steps(feet);
    const S = b.joint('upper_arm_r'), bell = onChest(b, V(0, S.y - 0.045, S.z + 0.25)), elbow = V(0.5, -1, 1.1);
    const body = squatting(b, { feet, lean: [24, 1], knee: [129, 7], neck: [-7, -3], over: [0, 0.004], what: () => b.com([[0.22, bell()]]).z });
    const axis = () => { const a = rad(b.pitch * 0.25); return V(0, Math.cos(a), Math.sin(a)); }; // гантель почти отвесна, даже когда корпус наклонён
    const pose = (u) => {
      body(u);
      const w = axis(), { q, from } = B.place(w), p = bell().add(from), pole = elbow.clone().applyAxisAngle(X, rad(b.pitch));
      const r = b.reach('r', (h) => [at(h.wrist, p, 2000), facing(h.m, q, 20), elbowTo(h, pole, 60)], { wrist: -50, stiff: 0.2, lim: { hand: [-85, 40], deviation: [-25, 32] } });
      const tilt = b.plant('r', q);
      b.mirror('r', ['arm']);
      return { tracks: { bell: B.track(b.hand('r').wrist.sub(from), w) }, r, tilt };
    };
    b.aimAt('r', bell().add(B.place(axis()).from), elbow, -60);
    for (const u of [1, 0.5, 0]) {
      for (let i = 0; i < 4; i++) pose(u);
      const { r, tilt } = pose(u), h = b.hand('r'), w = axis(), c = h.wrist.clone().sub(B.place(w).from), low = b.patch('low', /^(forearm|radius).*_r$/), text = ({ gap, where }) => `${gap.toFixed(0)} мм (${where.toArray().map(cm).join(' ')})`;
      tell(b, log, `u ${u}`, feet, [[0.22, bell()]]);
      log(`  плечо ${h.shoulder.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, запястье ${h.wrist.toArray().map(cm).join(' ')}, ошибка ${r.error.toFixed(1)}, доворот ${tilt.toFixed(0)}°, ${b.text()}`);
      log(`  гантель до груди ${cm(B.gap(b.surface(b.patch('trunk', /^(spine|clavicle|scapula)/)), c, w).gap)} см, до головы ${cm(B.gap(b.surface(b.patch('head', /^(head|neck)/)), c, w).gap)} см; предплечье до груди ${text(apart(b, low, b.patch('ribs', /^spine/)))}, до бедра ${text(apart(b, low, b.patch('leg', /^(thigh|shin).*_r$/)))}`);
    }
    return cycle(b, log, { rhythm: tempo(SQUAT), levels: LEVELS, gear: () => [{ kind: 'dumbbell', kg: 16, r: KNURL }], pose });
  },

  // Машина Смита: гриф ходит только отвесно, стопы чуть впереди него, поэтому корпус прямее, а колени не выходят за носки
  'smith-squat': (fig, log) => {
    const b = new Body(fig, { slant: 18 }), feet = stance({ x: 0.175, z: 0.12, yaw: 18, knee: 22 }), z = 0;
    b.spine = { flexion: [0, 0, -1, -1, -1] }; b.neck = { flexion: -2 };
    b.hipsAt(V(0, 0.87, 0.04)); b.steps(feet);
    const half = 0.32, bar = barOnBack(b, { half }, log), over = z - b.arch(feet);
    const body = squatting(b, { feet, lean: [23, 2], knee: [115, 8], neck: [-6, -2], over: [over, over], what: () => bar().z });
    for (const u of [1, 0.5, 0]) { body(u); tell(b, log, `u ${u}`, feet, [[0.8, bar()]]); log(`  гриф ${bar().toArray().map(cm).join(' ')}`); }
    const low = bar().y;
    return cycle(b, log, {
      rhythm: tempo(SQUAT), levels: { ...LEVELS, erector_spinae: 0.25 }, gear: () => [{ kind: 'smith', z, half: 0.6, height: 2.1, plates: [20], stop: round(low - 0.14) }],
      pose: (u) => { body(u); const p = bar(); return { at: { r: V(-half, p.y, z) }, tracks: { bar: [round(p.y), round(p.z)] } }; },
    });
  },

  // Та же машина: носки на краю низкой платформы, колени почти прямые, работает только голеностоп
  'smith-calf-raise': (fig, log) => {
    const b = new Body(fig, { slant: 18 }), z = 0, high = 0.09, ball = 0.062, yaw = 6; // ball — подушечки стоп впереди грифа
    const feet = (u) => stance({ x: 0.1, z: ball - 0.108, y: high, yaw, heel: lerp(-18, 44, u) });
    b.spine = { flexion: [0, 0, -1, -1, -1] }; b.neck = { flexion: -2 };
    b.hipsAt(V(0, 1, 0.05)); b.steps(feet(1));
    const half = 0.32, bar = barOnBack(b, { half }, log), over = z - b.arch(feet(1));
    const body = squatting(b, { feet, lean: [6, 3], knee: [4, 4], neck: [-3, -2], over: [over, over], what: () => bar().z });
    let low = Infinity;
    for (const u of [1, 0.5, 0]) {
      body(u);
      const toe = b.joint('toes_r'), a = b.joint('foot_r'), P = b.surface(b.patch('sole', /^(foot|toes)_r/));
      let heel = Infinity; for (let i = 0; i < P.length; i += 3) heel = Math.min(heel, P[i + 1]);
      low = Math.min(low, bar().y);
      log(`u ${u}: гриф ${bar().toArray().map(cm).join(' ')}, таз ${cm(b.hips().y)} ${cm(b.hips().z)}, голеностоп ${cm(a.y)} ${cm(a.z)}, сустав пальцев ${cm(toe.y)} ${cm(toe.z)}, ниже всего стопа ${cm(heel)} см, колено ${b.leg.r.shin.flexion.toFixed(1)}°, корпус ${b.pitch.toFixed(0)}°`);
    }
    return cycle(b, log, {
      rhythm: tempo(CALF), levels: { gastrocnemius_medial: 1, gastrocnemius_lateral: 1, soleus: 0.7 },
      gear: () => [{ kind: 'smith', z, half: 0.6, height: 2.1, plates: [20], stop: round(low - 0.14), block: [high, round(ball - 0.02), round(ball + 0.26), 0.56] }],
      pose: (u) => { body(u); const p = bar(); return { at: { r: V(-half, p.y, z) }, tracks: { bar: [round(p.y), round(p.z)] } }; },
    });
  },

  // Без веса: стопы широко, носки наружу на 45°, колени над носками, корпус почти прямой, ладони сложены перед грудью
  'sumo-squat': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: -4 }, log), feet = stance({ x: 0.36, yaw: 46, knee: 62 });
    dress(b, H);
    b.spine = { flexion: [0, 0, -1, -1, -1] }; b.neck = { flexion: -3 };
    b.setArms({ flexion: 45, abduction: 15, rotation: 30, elbow: 110, supination: -80 });
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 6, elevation: -4 });
    b.hipsAt(V(0, 0.83, 0)); b.steps(feet);
    // обе ладони лежат на плоскости x = 0, пальцы вверх и вперёд; дальше руки едут вместе с корпусом
    const S = b.joint('upper_arm_r'), up = rad(62), p = V(-H.lift, S.y - 0.13, S.z + 0.23), pole = V(-0.9, -1, -0.1);
    b.aimAt('r', p, pole, 0);
    const r = planted(b, 'r', { p, q: H.turn(V(-1, 0, 0), V(0, Math.sin(up), Math.cos(up))), pole, k: 100, wrist: -30 });
    b.mirror('r', ['arm']);
    const h = b.hand('r'), chest = apart(b, b.patch('low', /^(forearm|radius|hand).*_r$/), b.patch('ribs', /^spine/));
    log(`ладони вместе: запястье ${h.wrist.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, ошибка ${r.error.toFixed(1)}, доворот ${r.tilt.toFixed(0)}°, ${b.text()}; до груди ${chest.gap.toFixed(0)} мм (${chest.where.toArray().map(cm).join(' ')})`);
    const body = squatting(b, { feet, lean: [15, 1], knee: [112, 7], neck: [-5, -3] });
    for (const u of [1, 0.5, 0]) { body(u); tell(b, log, `u ${u}`, feet); }
    return cycle(b, log, { rhythm: tempo(SQUAT), levels: { ...Object.fromEntries(Object.keys(QUADS).map((n) => [n, 0.8])), gluteus_maximus: 1, abductors: 0.8 }, gear: () => [], pose: (u) => { body(u); return {}; } });
  },
};
