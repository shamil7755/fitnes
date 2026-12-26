// Упражнения на шею: удержание против ладоней, сгибания и разгибания с блином, упряжь.
import * as THREE from 'three';
import { V, deg, lerp, round, s5, tempo } from './lib/kit.mjs';
import { Body, SIDES, at, cm, elbowTo, flip, flipQ } from './lib/body.mjs';
import { onBench, sit } from './lib/base.mjs';
import { cycle } from './lib/cycle.mjs';
import { planted } from './lib/hands.mjs';
import { limb, skull } from './lib/neck-skull.mjs';
import { around, between, layPalm, rests, tangent, touch, wristOf } from './lib/neck-hands.mjs';
import { holdPlate, onHead, plateGear, towel } from './lib/neck-plate.mjs';
import { harness, harnessGear } from './lib/neck-harness.mjs';
import { root } from './lib/solve.mjs';
import { LYING } from './bench-press.mjs';

/** Сидя на краю скамьи: корпус прямо, стопы целиком на полу. */
const SEAT = { top: 0.43, width: 0.28, length: 1.1, thick: 0.08, from: -1.0 };
const upright = (b, log, more = {}) => sit(b, { top: SEAT.top, z: 0, lean: 0, spine: 0, neck: 0, feet: { x: 0.2, z: 0.42, yaw: 14 }, seat: [-0.2, 0.1], ...more }, log);
const BENCH = { kind: 'bench', ...SEAT, alone: true };

/** Ритм из отрезков, у каждого свой ход: id, dur и k — [откуда, куда] (0 — лоб, 1 — затылок). */
function parts(list) {
  let from = 0;
  const spans = list.map((p) => ({ ...p, from: round(from), to: round(from += p.dur) })), total = round(from);
  const find = (t) => { const x = ((t % total) + total) % total, p = spans.find((s) => x < s.to) ?? spans.at(-1); return [p, (x - p.from) / (p.to - p.from)]; };
  return { total, spans, find, phases: spans.map(({ id, from: a, to, side }) => ({ id, ...(side ? { side } : {}), from: a, to })), u: () => 1 };
}

/** Скамья, за краем которой висит голова: край — у линии плеч. */
const LEDGE = { top: 0.43, width: 0.29, length: 1.2, thick: 0.075 };
/** Где голова: для полотенца, блина и упряжи, которые двигаются вместе с ней. */
const headTrack = (m) => { const p = new THREE.Vector3(), q = new THREE.Quaternion(); m.decompose(p, q, new THREE.Vector3()); return [...p.toArray().map((v) => round(v)), ...q.toArray().map((v) => round(v, 1e5))]; };

/**
 * Лечь животом на скамью: грудь, таз и бёдра на подушке, голова и верх плеч — за её краем edge (по z), стопы свисают с другого конца.
 * Плечевые суставы — в z = 0, голова смотрит в пол.
 */
function prone(b, { top, width, edge, sink = 0.014, apart = 5, knee = 4, foot = -38 }, log) {
  const n = V(0, 1, 0), half = width / 2, up = b.joint('upper_arm_r').y; // пока фигура стоит
  const chest = b.patch('chest', /^(spine_0[345]|scapula|clavicle)/, (p, k) => k[2] > 0.2 && Math.abs(p[0]) < half && p[1] < up + edge - 0.01 && p[1] > up - 0.24);
  const hips = b.patch('belly', /^(pelvis|spine_01|thigh)/, (p, k) => k[2] > 0.2 && Math.abs(p[0]) < half && p[1] > 0.78 && p[1] < 1);
  const thigh = b.patch('thighs', /^thigh/, (p, k) => k[2] > 0.2 && p[1] > 0.5 && p[1] < 0.74);
  const lean = (p) => { b.pitch = 90 + p; return b.gap(hips, n, 0) - b.gap(chest, n, 0); };
  b.shift.set(0, 0, 0);
  const tilt = root(lean, 0, 4);
  lean(tilt);
  b.shift.y += top - sink - b.gap(chest, n, 0);
  b.shift.z -= b.joint('upper_arm_r').z;
  // ноги прямые: бёдра лежат, голени продолжают их, носки вытянуты
  const legs = (t) => { for (const s of SIDES) b.leg[s] = { thigh: { flexion: t, abduction: apart, rotation: 4 }, shin: { flexion: knee }, foot: { dorsiflexion: foot }, toes: { extension: -6 } }; return b.gap(thigh, n, top - sink); };
  const t = root(legs, 0, 4);
  legs(t);
  log(`лежит на животе: наклон ${b.pitch.toFixed(1)}°, бёдра ${t.toFixed(1)}°, плечи ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}, колени ${b.joint('shin_r').toArray().map(cm).join(' ')}, голеностоп ${b.joint('foot_r').toArray().map(cm).join(' ')}`);
  return b;
}

/** Блин лежит на голове, руки держат его за края: ходит только шея. neck(u) — углы шеи и верха спины, pole(u) — куда смотрят локти. */
function plateMove(b, fig, log, { S, hold, rhythm, neck, pole, wrist, roll: turn, shoulder, start, levels, gear }) {
  let worst = 0;
  const pose = (u) => {
    neck(u);
    const m = b.world()[S.joint], q = new THREE.Quaternion().setFromRotationMatrix(m), p = hold.p.clone().applyMatrix4(m);
    Object.assign(b.arm.r, shoulder(u));
    const r = planted(b, 'r', { p, q: q.multiply(hold.q), pole: pole(u), wrist, k: 60, rest: turn ? roll(turn[0], turn[1], u) : undefined }, { iters: 40 });
    worst = Math.max(worst, r.tilt);
    b.mirror('r', ['arm']);
    return { tracks: { head: headTrack(b.world()[S.joint]) } };
  };
  for (const s of SIDES) b.fingers[s] = hold.fingers;
  neck(0); Object.assign(b.arm.r, shoulder(0));
  b.aimAt('r', hold.p.clone().applyMatrix4(b.world()[S.joint]), pole(0), start);
  for (let i = 0; i <= 12; i++) pose(i / 12);
  worst = 0;
  const res = cycle(b, log, { rhythm, pose, levels, gear: () => gear });
  for (const u of [0, 0.5, 1]) {
    for (let i = 0; i < 3; i++) pose(u);
    const h = b.hand('r'), m = b.world()[S.joint], face = V(0, 0, 1).transformDirection(m);
    log(`${u}: лицо смотрит ${deg(Math.asin(face.y)).toFixed(0)}° от горизонтали, локоть ${h.elbow.toArray().map(cm).join(' ')}, кисть ${h.wrist.toArray().map(cm).join(' ')}, запястье ${wristOf(b, 'r').map((v) => v.toFixed(0)).join('/')}, ${b.text()}`);
  }
  log(`кисть довёрнута не больше чем на ${worst.toFixed(0)}°`);
  return res;
}

/** Предплечье поворачивается равномерно от a к b: иначе у предела запястья оно срывается рывком. */
const roll = (a, b, k, w = 0.5) => (h) => (h.a.supination - lerp(a, b, k)) * w;



export const moves = {
  // Голова стоит прямо и не двигается: сначала лоб давит в ладони, потом затылок. Ладони обходят голову по бокам
  'neck-isometric-front-back': (fig, log) => {
    const S = skull(fig), b = upright(new Body(fig), log);
    const F = { az: 38, y: 0.096, turn: 12, spread: [-3, -1, 0, -1] }, B = { az: 126, y: 0.055, turn: 76, spread: [-2, -0.5, 1, 2] };
    const lay = (h) => layPalm(fig, S.sd, { at: S.at(h.az, h.y), dir: tangent(h.az, h.turn), ...(h.spread ? { spread: h.spread } : {}) }, log);
    const path = around(fig, S, { ...F, ...lay(F) }, { ...B, ...lay(B) }, { gap: 0.05, curl: 5 });
    // между удержаниями — смена места рук: первая половина — руки уходят, вторая — ложатся
    const swap = 0.85, rhythm = parts([{ id: 'hold', dur: 2.6, k: [0, 0] }, { id: 'top', dur: swap, k: [0, 0.5] }, { id: 'down', dur: swap, k: [0.5, 1] }, { id: 'up', dur: 2.6, k: [1, 1] }, { id: 'top', dur: swap, k: [1, 0.5] }, { id: 'down', dur: swap, k: [0.5, 0] }]);
    const share = (t) => { const [p, x] = rhythm.find(t), k = p.k[0] + (p.k[1] - p.k[0]) * x; return s5(k); };
    const pole = [V(-0.6, -0.7, 0.5), V(-1, 0, 0.6)];
    let worst = 0;
    const pose = (_, t) => {
      const k = share(t), air = Math.sin(2 * Math.PI * t * 2 / rhythm.total) * 0.35;
      b.spine.flexion = [0, 0, -air, -air, -air]; b.neck.flexion = [air, air, air];
      for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(6, -4, k), elevation: lerp(3, 5, k) });
      const m = b.world()[S.joint], h = path(k), p = h.p.applyMatrix4(m), q = new THREE.Quaternion().setFromRotationMatrix(m).multiply(h.q);
      for (const s of SIDES) b.fingers[s] = h.fingers;
      const r = planted(b, 'r', { p, q, pole: pole[0].clone().lerp(pole[1], k), wrist: -20, k: 60, rest: roll(-47, -95, k) }, { iters: 40 });
      worst = Math.max(worst, r.tilt);
      b.mirror('r', ['arm']);
      return { at: {} };
    };
    b.setArm('r', { flexion: 40, abduction: 40, rotation: 0, elbow: 120, supination: -80 });
    b.aimAt('r', path(0).p.applyMatrix4(b.world()[S.joint]), pole[0], -40);
    for (let i = 0; i < 3; i++) pose(1, 0);
    const res = cycle(b, log, {
      rhythm, pose, levels: { sternocleidomastoid: 1, scalenes: 0.6, splenius: 1, semispinalis_capitis: 1, trapezius_upper: 0.6, levator_scapulae: 0.5 }, gear: () => [BENCH],
    });
    touch(fig, S, res.frames, log);
    for (const t of [0, 2.6 + swap, 2.6 + 2 * swap + 1]) { pose(1, t); const h = b.hand('r'); log(`${t.toFixed(1)} с: локоть ${h.elbow.toArray().map(cm).join(' ')}, кисть ${h.wrist.toArray().map(cm).join(' ')}, запястье ${wristOf(b, 'r').map((v) => v.toFixed(0)).join('/')}, ${b.text()}`); }
    log(`кисть довёрнута не больше чем на ${worst.toFixed(0)}°`);
    return res;
  },

  // Одна ладонь давит на голову сбоку, другая лежит на бедре; потом руки меняются
  'neck-isometric-side': (fig, log) => {
    const S = skull(fig), b = upright(new Body(fig), log), m0 = b.world(), head = m0[S.joint], hq = new THREE.Quaternion().setFromRotationMatrix(head);
    const T = limb(fig, m0, /^(thigh|shin)(_ease\d)?_r/, b.joint('thigh_r', m0), b.joint('shin_r', m0));
    const H = layPalm(fig, S.sd, { at: S.at(90, 0.097), dir: tangent(90, 38), spread: [-2, -0.5, 1, 2] }, log);
    const L = layPalm(fig, T.sd, { at: T.at(0.56, V(-0.12, 1, 0)), dir: T.d.clone().add(V(0.55, 0, 0)), relax: [12, 14], spread: [-1, 0, 1, 2], calm: 2, name: 'на бедре' }, log);
    const up = { p: H.p.clone().applyMatrix4(head), q: hq.clone().multiply(H.q), fingers: H.fingers }, low = { p: L.p, q: L.q, fingers: L.fingers };
    const path = between(low, up, { a: V(-0.03, 0.2, 0.1), b: V(-0.26, -0.1, 0.1), curl: 6 }), pole = [V(-0.75, 0.1, -1), V(-1, -1, 0.45)];
    const half = 1.05, rhythm = parts([{ id: 'hold', side: 'l', dur: 2.6 }, { id: 'top', side: 'l', dur: half }, { id: 'down', side: 'r', dur: half }, { id: 'hold', side: 'r', dur: 2.6 }, { id: 'top', side: 'r', dur: half }, { id: 'down', side: 'l', dur: half }]);
    // k: 1 — ладонь на голове, 0 — на бедре; рука, которая поднимается, чуть отстаёт
    const lag = 0.28, swap = 2 * half, ease = (x) => s5(Math.min(1, Math.max(0, x)));
    const share = (t, s) => { const x = ((s === 'l' ? t : t + rhythm.total / 2) % rhythm.total), h = rhythm.total / 2; return x < 2.6 ? 1 : x < h ? 1 - ease((x - 2.6) / (swap - lag)) : x < h + 2.6 ? 0 : ease((x - h - 2.6 - lag) / (swap - lag)); };
    let worst = 0;
    // у опор кисть стоит точно по коже, а в воздухе запястье просто переходит от одного сгиба к другому
    const wrist = [{ supination: -173, hand: -34, deviation: 18 }, { supination: -69, hand: -46, deviation: 6 }];
    const arm = (s, k) => {
      const side = (v) => (s === 'r' ? v : flip(v)), sideQ = (q) => (s === 'r' ? q : flipQ(q)), h = path(k), p = side(h.p), pull = side(pole[0].clone().lerp(pole[1], k));
      Object.assign(b.arm[s], { protraction: lerp(0, 2, k), elevation: lerp(-2, 5, k) });
      b.fingers[s] = h.fingers;
      b.reach(s, (e) => [at(e.wrist, p), elbowTo(e, pull, 60), Object.keys(wrist[0]).map((n) => (e.a[n] - lerp(wrist[0][n], wrist[1][n], k) - (n === 'hand' ? 8 * Math.sin(Math.PI * k) ** 2 : 0)) * 0.5)], { iters: 40, stiff: 0, lim: { hand: [-105, 60] } });
      const own = new THREE.Quaternion().setFromRotationMatrix(b.hand(s).m), near = s5(Math.max(0, 1 - Math.min(k / 0.4, (1 - k) / 0.28))), q = own.clone().slerp(sideQ(h.q), near);
      worst = Math.max(worst, b.plant(s, q));
    };
    const pose = (_, t) => { for (const s of SIDES) arm(s, share(t, s)); return {}; };
    for (const s of SIDES) { b.setArm(s, { flexion: 10, abduction: 10, rotation: 0, elbow: 30, supination: -80 }); const f = (v) => (s === 'r' ? v : flip(v)); b.aimAt(s, f(low.p), f(pole[0]), -70); for (let i = 0; i <= (s === 'l' ? 40 : 3); i++) arm(s, s === 'l' ? i / 40 : 0); }
    worst = 0;
    const res = cycle(b, log, { rhythm, pose, levels: { sternocleidomastoid: 1, scalenes: 1, levator_scapulae: 1, splenius: 0.5, semispinalis_capitis: 0.5, trapezius_upper: 0.6 }, gear: () => [BENCH] });
    touch(fig, S, res.frames, log, SIDES);
    rests(fig, T.sd, res.frames, log, 'на бедре');
    for (const k of [0, 0.25, 0.5, 0.75, 1]) { for (let i = 0; i < 4; i++) arm('r', k); const h = b.hand('r'); log(`${k}: локоть ${h.elbow.toArray().map(cm).join(' ')}, кисть ${h.wrist.toArray().map(cm).join(' ')}, запястье ${wristOf(b, 'r').map((v) => v.toFixed(0)).join('/')}, ${b.text()}`); }
    log(`кисть довёрнута не больше чем на ${worst.toFixed(0)}°`);
    return res;
  },

  // Лёжа на спине, голова за краем скамьи, на лбу блин через полотенце: голова идёт от лёгкого наклона назад до подбородка у груди
  'neck-curl-plate': (fig, log) => {
    const bench = { ...LEDGE, from: -0.02 }, S = skull(fig), b = onBench(new Body(fig), { bench, sink: LYING.sink, spine: LYING.arch, feet: LYING.feet, head: 0 }, log);
    const at = { az: 0, y: 0.1 }, disc = onHead(S, { kg: 5, ...at, slide: 0.015 }), cloth = towel(S, disc, at);
    const hold = holdPlate(fig, disc, { side: 125, aim: 10, tilt: 25, obstacle: S.sd }, log);
    const low = [-9, -9, -8], high = [14, 13, 9];
    return plateMove(b, fig, log, {
      S, hold, wrist: -25, start: -40, shoulder: () => ({ protraction: 6, elevation: 6 }),
      rhythm: tempo([{ id: 'down', dur: 2.3 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.7 }, { id: 'top', dur: 0.6 }]),
      neck: (u) => { b.neck.flexion = low.map((v, i) => lerp(v, high[i], u)); b.spine.flexion = [...LYING.arch.slice(0, 4), lerp(-2, 2, u)]; },
      pole: () => V(-0.6, 0.6, 1), levels: { sternocleidomastoid: 1, scalenes: 0.6 },
      gear: [{ kind: 'bench', ...bench, alone: true }, plateGear(disc, cloth)],
    });
  },

  // Лёжа на животе, голова за краем скамьи, на затылке блин через полотенце: голова идёт снизу до линии спины и чуть выше
  'neck-extension-plate': (fig, log) => {
    const edge = -0.03, bench = { ...LEDGE, from: round(edge - LEDGE.length) }, S = skull(fig), b = prone(new Body(fig), { ...LEDGE, edge }, log);
    const at = { az: 180, y: 0.075 }, disc = onHead(S, { kg: 5, ...at, slide: 0.02 }), cloth = towel(S, disc, at);
    const hold = holdPlate(fig, disc, { side: 100, aim: 5, tilt: 25, obstacle: S.sd }, log);
    const low = [12, 12, 10], high = [-4, -4, -4];
    return plateMove(b, fig, log, {
      S, hold, wrist: 0, start: 60, shoulder: () => ({ protraction: 0, elevation: 8 }),
      rhythm: tempo([{ id: 'down', dur: 2.3 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.7 }, { id: 'top', dur: 0.8 }]),
      neck: (u) => { b.neck.flexion = low.map((v, i) => lerp(v, high[i], u)); b.spine.flexion = [0, 0, 0, 0, lerp(3, -1, u)]; },
      pole: () => V(-1, 0, 0.5), levels: { splenius: 1, semispinalis_capitis: 1, trapezius_upper: 0.6, levator_scapulae: 0.5 },
      gear: [{ kind: 'bench', ...bench, alone: true }, plateGear(disc, cloth)],
    });
  },

  // Сидя, груз на цепи висит под головой: голова медленно опускается подбородком к груди и возвращается на линию корпуса
  'neck-harness': (fig, log) => {
    const S = skull(fig), start = [2, 0, -2], chin = [17, 14, 7], spine = [1, 2, 2, 1];
    const b = upright(new Body(fig), log, { lean: 19, spine: [...spine, 1], neck: start, feet: { x: 0.3, z: 0.42, yaw: 28 } }), m0 = b.world();
    const T = limb(fig, m0, /^(thigh|shin)(_ease\d)?_r/, b.joint('thigh_r', m0), b.joint('shin_r', m0));
    const L = layPalm(fig, T.sd, { at: T.at(0.74, V(-0.1, 1, 0)), dir: T.d.clone().add(V(0.8, 0, 0)), relax: [12, 14], spread: [-1, 0, 1, 2], calm: 2, name: 'на бедре' }, log);
    const h = harness(S, {}), DROP = 0.56, pole = V(-0.7, 0, -1);
    const rhythm = tempo([{ id: 'down', dur: 2.4 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.8 }, { id: 'top', dur: 0.8 }]);
    const neck = (u) => { b.neck.flexion = start.map((v, i) => lerp(chin[i], v, u)); b.spine.flexion = [...spine, lerp(4, 1, u)]; };
    /** Точка между кольцами. */
    const hang = (u) => { neck(u); return V(0, h.hook.y, h.hook.z).applyMatrix4(b.world()[S.joint]); };
    for (const s of SIDES) b.fingers[s] = L.fingers;
    b.setArm('r', { flexion: 10, abduction: 10, rotation: 0, elbow: 30, supination: -80 });
    b.aimAt('r', L.p, pole, -70);
    let worst = 0;
    const pose = (u, t) => {
      // груз чуть отстаёт от головы: наклон цепи — по ускорению колец
      const e = 0.05, z = [t - e, t, t + e].map((x) => hang(rhythm.u((x + rhythm.total) % rhythm.total)).z), tilt = Math.atan2((z[0] - 2 * z[1] + z[2]) / e ** 2, 9.81), at = hang(u);
      Object.assign(b.arm.r, { protraction: 4, elevation: 0 });
      worst = Math.max(worst, planted(b, 'r', { p: L.p, q: L.q, pole, wrist: -20, k: 60 }, { iters: 40 }).tilt);
      b.mirror('r', ['arm']);
      return { tracks: { head: headTrack(b.world()[S.joint]), hang: [...at.toArray().map((v) => round(v)), round(Math.sin(tilt / 2), 1e5), 0, 0, round(Math.cos(tilt / 2), 1e5)] } };
    };
    for (let i = 0; i < 12; i++) pose(1, 0);
    worst = 0;
    const res = cycle(b, log, { rhythm, pose, levels: { splenius: 1, semispinalis_capitis: 1, trapezius_upper: 0.6, levator_scapulae: 0.5 }, gear: () => [BENCH, harnessGear(h, { kg: 5, drop: DROP })] });
    rests(fig, T.sd, res.frames, log, 'на бедре');
    // цепь, блин и тело: сколько между ними места
    for (const u of [1, 0.5, 0]) {
      pose(u, u ? 0 : 2.6);
      const a = hang(u), P = b.surface(b.patch('all', /./)), q = V(0, 0, 0), x = Math.abs(h.hook.x), near = { chain: Infinity, plate: Infinity }, on = {};
      for (let i = 0; i < P.length; i += 3) {
        q.set(P[i], P[i + 1], P[i + 2]).sub(a);
        const k = Math.min(1, Math.max(0.03, -q.y / DROP)), c = Math.hypot(Math.abs(q.x) - lerp(x, 0.017, k), q.y + k * DROP, q.z), r = Math.hypot(q.y + DROP + 0.02, q.z), d = Math.hypot(Math.max(0, r - 0.115), Math.max(0, Math.abs(q.x) - 0.012));
        if (c < near.chain) { near.chain = c; on.chain = q.clone(); }
        if (d < near.plate) near.plate = d;
      }
      log(`${u}: кольца ${a.toArray().map(cm).join(' ')}, блин ${cm(a.y - DROP - 0.02)} см от пола, до тела: цепь ${cm(near.chain)} (ниже колец на ${cm(-on.chain.y)}), блин ${cm(near.plate)}; запястье ${wristOf(b, 'r').map((v) => v.toFixed(0)).join('/')}, ${b.text()}`);
    }
    log(`кисть довёрнута не больше чем на ${worst.toFixed(0)}°`);
    return res;
  },
};
