// Выходы силой и удержания на перекладине и брусьях, подъём коленей в упоре на локтях.
import { V, lerp, round, tempo } from './lib/kit.mjs';
import { Body, along, at, cm, elbowTo } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { gripFor } from './lib/grip.mjs';
import { OVER } from './lib/hang.mjs';
import { clear, flowing, posture, say, shouldersAt, straightArms, track } from './lib/muscleup.mjs';

/** Удержание, выход из позы, короткий отдых, возвращение. */
const HOLD = tempo([{ id: 'hold', dur: 3 }, { id: 'down', dur: 2.3 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 2.3 }]);
const breath = (t, dur = 3) => (t < dur ? (1 - Math.cos((2 * Math.PI * t) / dur)) / 2 : 0);
const ALONG = V(0, 0, -1); // брус под опущенной рукой: от большого пальца к мизинцу
const bow = (p, k) => ({ ...p, spine: p.spine.map((v, i) => v - (i > 1 ? k : 0)) }); // вдох: грудь чуть раскрывается
const off = (b, P) => `ладонь мимо на ${(1000 * b.hand('r').hold.distanceTo(P)).toFixed(2)} мм`;

/** Вис на прямых руках перед началом подбора. */
const hangStart = (b, P, twist, m) => { b.aim('r', { u: V(-0.25, 1, 0.05).normalize(), m, bend: 8, twist }); b.mirror('r', ['arm']); b.shift.y = P.y - 0.59 - b.joint('upper_arm_r').y; };
/** Упор на прямых руках перед началом подбора. */
const propStart = (b, P) => { b.setArms({ flexion: 0, abduction: 10, rotation: 0, elbow: 8, supination: -90, hand: -30 }); b.shift.y = P.y + 0.57 - b.joint('upper_arm_r').y; };

/**
 * Выход силой: keys — опорные позы от виса (k = 0) до упора (k = 1). y, z — плечевые суставы от рукояти, м; gap — просвет до перекладины вместо z;
 * pole — куда смотрит локоть; hand — наклон кисти. У крайних поз место тела находится само: руки прямые, тяжесть над опорой.
 */
function muscleUp(fig, log, { hold, P, axis, twist, out, keys, r, levels, gear }) {
  const b = new Body(fig, hold), wide = { hand: [-80, 45] };
  const arm = (p, iters = 40) => {
    const e = b.reach('r', (h) => [at(h.hold, P, 2000), along(h.dir, axis), elbowTo(h, p.pole, 90)], { wrist: p.hand, stiff: 1.5, iters, lim: wide });
    b.mirror('r', ['arm']);
    return e;
  };
  const place = (p, iters) => { posture(b, p); let e; for (let i = 0; i < 2; i++) { shouldersAt(b, P.y + p.y, p.z); e = arm(p, iters); } shouldersAt(b, P.y + p.y, p.z); return arm(p, iters); };
  // крайние позы: сначала вис, потом упор
  const ends = [keys[0], keys.at(-1)].map((p, i) => {
    posture(b, p);
    if (i) propStart(b, P); else hangStart(b, P, twist, out);
    const e = straightArms(b, { P, axis, pole: p.pole, straight: p.straight, wrist: p.hand, over: p.over ?? 0 }, { times: 6, iters: 120 }), s = b.joint('upper_arm_r');
    log(`${i ? 'упор' : 'вис'}: ошибка ${e.error.toFixed(1)}, ${off(b, P)}, ${say(b)}, просвет ${cm(clear(b, P.y, r))}`);
    return { ...p, y: s.y - P.y, z: s.z };
  });
  const list = [ends[0], ...keys.slice(1, -1), ends[1]].map(({ straight, over, gap, ...p }) => {
    if (gap === undefined) return p;
    posture(b, p); shouldersAt(b, P.y + p.y, 0);
    const z = clear(b, P.y, r) - gap;
    return { ...p, z };
  });
  const at01 = track(list), n = 24;
  posture(b, list[0]); hangStart(b, P, twist, out);
  const ways = [0], spots = [];
  for (let i = 0; i <= n; i++) {
    const p = at01(i / n), e = place(p, i ? 40 : 150);
    const now = ['upper_arm_r', 'thigh_r', 'foot_r', 'forearm_r'].map((j) => b.joint(j));
    if (i) ways.push(ways.at(-1) + now.reduce((t, q, j) => t + q.distanceTo(spots[j]) * [1, 1, 0.6, 1][j], 0));
    spots.splice(0, 4, ...now);
    if (i % 2 === 0) log(`${(i / n).toFixed(2)}: ошибка ${e.error.toFixed(1)}, ${off(b, P)}, ${say(b)}, просвет ${cm(clear(b, P.y, r))}`);
  }
  const flow = flowing(at01, ways);
  return cycle(b, log, { rhythm: UP_AND_DOWN, levels, gear, pose: (u) => { place(flow(u), 25); return { at: { r: P } }; } });
}

/** Опорные позы выхода силой хватом сверху: ноги — [бедро, колено] в каждой позе, °; over — где в упоре центр тяжести: тело прислонено к перекладине сзади. */
const path = (legs, over) => [
  { k: 0, y: 0, z: 0, pitch: 2, spine: [0, 0, -1, -1, 0], neck: [-1, -1, -1], pro: 4, up: 6, pole: V(-1, -0.1, 0.1), hand: 0, straight: 7 },
  { k: 0.3, y: -0.3, z: -0.2, pitch: -14, spine: [0, 0, -2, -2, -1], neck: [-1, -1, -1], pro: -4, up: 0, pole: V(-0.7, -1, 0), hand: 0 },
  { k: 0.52, y: 0.02, gap: 0.03, pitch: 2, spine: [1, 1, 1, 1, 1], neck: [0, 0, 0], pro: -4, up: 0, pole: V(-0.7, -0.9, -0.7), hand: 5 },
  { k: 0.68, y: 0.17, gap: 0.02, pitch: 24, spine: [2, 3, 3, 3, 2], neck: [-3, -3, -3], pro: -2, up: 2, pole: V(-0.7, 0.1, -1), hand: -10 },
  { k: 0.8, y: 0.29, gap: 0.02, pitch: 26, spine: [1, 2, 2, 2, 1], neck: [-5, -5, -5], pro: -2, up: 0, pole: V(-0.5, 0.2, -1), hand: -28 },
  { k: 1, y: 0.55, z: 0, pitch: 7, spine: [0, 0, 0, 0, 0], neck: [-1, -1, -1], pro: 2, up: -8, pole: V(-0.5, 0, -1), hand: -34, straight: 7, over },
].map((p, i) => ({ ...p, thigh: legs[i][0], knee: legs[i][1] }));
const UP_AND_DOWN = tempo([{ id: 'top', dur: 0.6 }, { id: 'down', dur: 3.4 }, { id: 'touch', dur: 0.5 }, { id: 'up', dur: 2.4 }]);

export const moves = {
  // Турник: подтянуться к груди, перевести локти над перекладину, выжать себя в упор
  'bar-muscle-up': (fig, log) => {
    const BAR = { height: 2.24, r: 0.0155 };
    return muscleUp(fig, log, {
      hold: { ...gripFor(fig, BAR.r, 14, log), slant: 14 }, P: V(-0.27, BAR.height, 0), axis: OVER, twist: 0, out: V(1, 0, 0), r: BAR.r,
      keys: path([[4, 8], [20, 14], [40, 26], [48, 30], [26, 18], [-5, 6]], -0.08),
      levels: { latissimus_dorsi: 1, triceps: 0.8, chest: 0.7, teres_major: 0.7, rhomboids: 0.4, trapezius_lower: 0.4, biceps: 0.45, deltoid_anterior: 0.45, forearm: 0.4, abs: 0.3 },
      gear: () => [{ kind: 'pullup', ...BAR }],
    });
  },

  // Брусья: руки на одном брусе, второй — перед человеком; брусья ниже турника, поэтому колени согнуты
  'dip-bar-muscle-up': (fig, log) => {
    const B = { height: 1.76, apart: 0.62, length: 1.36, r: 0.0215 };
    return muscleUp(fig, log, {
      hold: { ...gripFor(fig, B.r, 14, log), slant: 14 }, P: V(-0.27, B.height - B.r, 0), axis: OVER, twist: 0, out: V(1, 0, 0), r: B.r,
      keys: path([[4, 88], [20, 86], [38, 84], [46, 82], [26, 80], [-3, 76]], -0.108),
      levels: { triceps: 1, chest: 0.85, latissimus_dorsi: 0.85, teres_major: 0.5, deltoid_anterior: 0.5, biceps: 0.4, forearm: 0.35, rhomboids: 0.35, abs: 0.3 },
      gear: () => [{ kind: 'crossbars', ...B }],
    });
  },

  // Вис лицом вверх на прямых руках: спина вровень с полом, колени у груди; отдых — опуститься в вис
  'tuck-front-lever': (fig, log) => {
    const BAR = { height: 2.24, r: 0.0155 }, P = V(-0.26, BAR.height, 0), b = new Body(fig, { ...gripFor(fig, BAR.r, 14, log), slant: 14 });
    const pose = track([
      { k: 0, pitch: 2, spine: [0, 0, -1, -1, 0], neck: [-1, -1, -1], pro: 4, up: 5, thigh: 6, knee: 14, turn: 0, pole: V(-1, 0, 0.1) },
      { k: 0.35, pitch: -16, spine: [2, 2, 1, 1, 0], neck: [1, 1, 1], pro: 0, up: -2, thigh: 78, knee: 92, turn: 5, pole: V(-1, 0, 0) },
      { k: 1, pitch: -92, spine: [4, 4, 3, 2, 1], neck: [3, 4, 4], pro: -2, up: -8, thigh: 112, knee: 128, turn: 7, pole: V(-1, 0, 0) },
    ]);
    const place = (u, t, o) => { const p = pose(u); posture(b, bow(p, 0.5 * breath(t))); return straightArms(b, { P, axis: OVER, pole: p.pole, straight: 6 }, o); };
    posture(b, pose(0)); hangStart(b, P, 0, V(1, 0, 0));
    for (let i = 0; i <= 8; i++) { const e = place(i / 8, 9, { times: 5, iters: 100 }); if (i % 2 === 0) log(`${i / 8}: ошибка ${e.error.toFixed(1)}, ${off(b, P)}, ${say(b)}`); }
    return cycle(b, log, {
      rhythm: HOLD, levels: { latissimus_dorsi: 1, abs: 0.9, teres_major: 0.6, obliques: 0.45, deltoid_posterior: 0.45, trapezius_lower: 0.45, rhomboids: 0.35, triceps_long: 0.3, forearm: 0.35 },
      pose: (u, t) => { place(u, t, { times: 3, iters: 25 }); return { at: { r: P } }; },
      gear: () => [{ kind: 'pullup', ...BAR }],
    });
  },

  // Упор на прямых руках, прямые ноги держатся вровень с полом; отдых — опустить ноги
  'l-sit': (fig, log) => {
    const B = { height: 1.2, width: 0.54, length: 0.96, r: 0.0215 }, P = V(-B.width / 2, B.height - B.r, 0), b = new Body(fig, { ...gripFor(fig, B.r, 2, log), slant: 2 });
    const pose = track([
      { k: 0, pitch: 4, spine: [0, 0, 0, 0, 0], neck: [-1, -1, -1], pro: 4, up: -9, thigh: 6, knee: 6, spread: 0.5, foot: -34 },
      { k: 1, pitch: 0, spine: [3, 3, 2, 0, 0], neck: [-1, -1, -1], pro: 4, up: -11, thigh: 90, knee: 3, spread: -1.5, foot: -38 },
    ]);
    const place = (u, t, o) => { posture(b, bow(pose(u), 0.5 * breath(t))); return straightArms(b, { P, axis: ALONG, pole: V(-0.35, 0, -1), straight: 5, wrist: -32 }, o); };
    posture(b, pose(0)); propStart(b, P);
    for (const u of [0, 0.25, 0.5, 0.75, 1]) { const e = place(u, 9, { times: 6, iters: 100 }); log(`${u}: ошибка ${e.error.toFixed(1)}, ${off(b, P)}, ${say(b)}`); }
    return cycle(b, log, {
      rhythm: HOLD, levels: { abs: 1, triceps: 0.6, rectus_femoris: 0.7, quadriceps: 0.45, obliques: 0.4, iliacus: 0.5, psoas_major: 0.5, trapezius_lower: 0.4, chest: 0.25 },
      pose: (u, t) => { place(u, t, { times: 3, iters: 25 }); return { at: { r: P } }; },
      gear: () => [{ kind: 'dipbars', ...B, z: 0 }],
    });
  },

  // Предплечья на подушках, спина прижата к спинке; двигаются только ноги
  'captains-chair-knee-raise': (fig, log) => {
    const G = { kind: 'captainschair', top: 1.34, half: 0.235, back: 0, r: 0.0165 }, b = new Body(fig, { ...gripFor(fig, G.r, 4, log), slant: 4 }), axis = V(0, -1, -0.12).normalize();
    b.pitch = 0; b.spine = { flexion: [0, 0, 0, 0, 0] }; b.neck = { flexion: [0, 0, 0] };
    for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: 0, elevation: 2 });
    const legsAt = (u) => { for (const s of ['r', 'l']) b.leg[s] = { thigh: { flexion: lerp(7, 104, u), abduction: lerp(-0.5, 0, u), rotation: lerp(0, 9, u) }, shin: { flexion: lerp(16, 98, u) }, foot: { dorsiflexion: lerp(-26, -16, u) }, toes: { extension: -6 } }; };
    legsAt(0);
    const under = 0.043, ey = G.top + under, spot = V(-G.half, ey, 0.14);
    b.shift.y = ey + 0.262 - b.joint('upper_arm_r').y;
    const spine = b.patch('spineback', /^(spine_0[2345]|scapula)/, (p, n) => n[2] < -0.3 && Math.abs(p[0]) < 0.14);
    b.rest(spine, V(0, 0, 1), G.back, 0.016);
    b.aim('r', { u: V(-0.2, -1, 0.1).normalize(), m: V(0, 0, 1), bend: 88, twist: 0 });
    let e;
    for (let i = 0; i < 5; i++) { // плечо стоит почти отвесно над локтем, предплечье лежит на подушке
      e = b.reach('r', (h) => [(h.elbow.y - ey) * 1000, (h.elbow.x + G.half + 0.01) * 1000, (h.wrist.y - ey - 0.004) * 1000, (h.wrist.x + G.half) * 1000, along(h.dir, axis, 40)], { iters: 150, lim: { hand: [-30, 30] } });
      const h = b.hand('r');
      b.shift.y += (0.262 - (h.shoulder.y - h.elbow.y)) * 0.5;
    }
    b.mirror('r', ['arm']);
    const h = b.hand('r');
    Object.assign(G, { grip: [round(h.hold.x), round(h.hold.y), round(h.hold.z)], lean: round(Math.atan2(-h.dir.z, -h.dir.y)), from: round(h.elbow.z - 0.075), to: round(h.wrist.z - 0.02) });
    log(`руки: ошибка ${e.error.toFixed(1)}, кисть ${h.hold.toArray().map(cm).join(' ')}, рукоять ${h.dir.toArray().map((v) => v.toFixed(2)).join(' ')}, ${say(b)}`);
    const P = h.hold.clone();
    return cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: 0.4 }, { id: 'down', dur: 2 }, { id: 'touch', dur: 0.35 }, { id: 'up', dur: 1.4 }]),
      levels: { abs: 1, obliques: 0.45, iliacus: 0.6, psoas_major: 0.6, rectus_femoris: 0.4, triceps: 0.15, latissimus_dorsi: 0.15 },
      pose: (u) => { legsAt(u); return { at: { r: P } }; },
      gear: () => [G],
    });
  },
};
