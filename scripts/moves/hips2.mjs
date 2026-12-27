// Ягодицы: мостики и хип-трасты, отведения ноги лёжа, на четвереньках и стоя.
import { V, lerp, round, tempo } from './lib/kit.mjs';
import { Body, SIDES, Y, along, at, cm, elbowTo, flip, flipQ, taking } from './lib/body.mjs';
import { strap } from './lib/bands-ring.mjs';
import { T, bridge } from './lib/bridges-floor.mjs';
import { EDGE, across, thrust } from './lib/bridges-bench.mjs';
import { cycle } from './lib/cycle.mjs';
import { gripFor } from './lib/grip.mjs';
import { dress, openHand, planted } from './lib/hands.mjs';
import { crossArms } from './lib/posterior-arms.mjs';
import { bellOnHip, belt, heldBridge, onBall } from './lib/hips2-bridges.mjs';
import { circling, lifting, onBench, reaching, thigh } from './lib/hips2-fours.mjs';
import { aside, footUp, lowShell, openLeg, overLow, restLeg, shellText } from './lib/hips2-lying.mjs';
import { curlAtChair, kneeAside, straightBack } from './lib/hips2-stand.mjs';
import { proneRest } from './lib/legmach-curls.mjs';
import { lieOnArm, lieOnElbow, matGear as sideMat, palmAhead, palmOnHip, shellLeg } from './lib/sidelying.mjs';
import { alongside, lieDown } from './lib/supine.mjs';
import { MAT as YMAT } from './lib/yoga-floor.mjs';
import { BRIDGE, MAT, palms } from './posterior.mjs';

/** Куда смотрит колено правой ноги, стоящей на полу: вверх и чуть наружу. */
const KNEE = V(-0.08, 1, 0.6), kneeOf = (s) => (s === 'r' ? KNEE : flip(KNEE));
const mat = (more = {}) => ({ kind: 'mat', ...MAT, z: 0.39, ...more });
/** Коврик под четвереньками: голова — к +z. */
const under = (more = {}) => ({ kind: 'mat', ...YMAT, z: -0.12, ...more });
/** Удержание, выход, пауза, вход; breath — ровное дыхание, пока держим: 0…1. */
const HOLDS = (hold = 4, way = 2) => tempo([{ id: 'hold', dur: hold }, { id: 'down', dur: way }, { id: 'touch', dur: 0.5 }, { id: 'up', dur: way }]), breath = (t, hold = 4) => (t < hold ? (1 - Math.cos((4 * Math.PI * t) / hold)) / 2 : 0);
/** Ладони на коврике вдоль тела. */
const flat = (fig, b, log, at = { x: 0.295, z: 0.482, pole: V(-1, -0.2, 0) }) => { const H = openHand(fig, { spread: 3 }, log); dress(b, H); return palms(b, H, at); };
/** Руки, скрещённые на груди: как в хип-трасте на одной ноге. */
const CROSS = { girdle: { protraction: 16, elevation: 0 }, hands: { under: { wrist: [0.03, 1.23, 0.275], palm: [0.12, -0.25, -0.96], pole: [-0.5, -1, 0.5] }, over: { wrist: [0.05, 1.255, 0.322], palm: [-0.35, -0.38, -0.88], pole: [-0.5, -1, 0.7] } } };

export const moves = {
  // Лопатки на скамье, работает правая нога; колено левой всё время над тазом, гантель лежит в сгибе правого бедра
  'n1203': (fig, log) => {
    const R = 0.0165, b = new Body(fig, { ...gripFor(fig, R, 8, log), slant: 8 }), H = openHand(fig, { spread: 1, curl: [4, 8, 8] }), palm = { p: V(0.44, EDGE.top + H.lift - 0.002, -0.17), q: flipQ(H.turn(Y, V(-0.5, 0, 0.87))), pole: V(0.25, 0.3, -1) };
    dress(b, H, ['l']);
    let off = 0;
    const bell = bellOnHip(b, {
      x: -0.133, size: [0.054, 0.132], yaw: 14, poles: [V(-0.8, 0.5, 0.4), V(-0.7, -0.9, 0.1)],
      reach: (c, axis, pole, first) => {
        if (first) b.aimAt('r', c.clone().add(V(0, 0.02, -0.08)), pole, -60);
        b.reach('r', (h) => [at(h.hold, c), along(h.dir, axis), elbowTo(h, pole, 160)], { lim: { hand: [-40, 40] } });
      },
    });
    let first = true;
    const hands = (_, u) => {
      const r = bell(b, u);
      if (first) { b.aimAt('l', palm.p, palm.pole, -80); first = false; }
      const e = planted(b, 'l', { ...palm, wrist: -30 }, { iters: 60 });
      off = Math.max(off, b.joint('hand_l').distanceTo(palm.p) * 1000, e.tilt);
      return r;
    };
    const res = thrust(fig, log, b, {
      feet: { x: 0.1, yaw: 5 }, bottom: 0.08, hands, rhythm: tempo(BRIDGE),
      legs: (_, step) => { b.leg.l = { thigh: { flexion: 95, abduction: 7 }, shin: { flexion: 92 }, foot: { dorsiflexion: 2 }, toes: {} }; return step('r'); },
      levels: { 'gluteal@r': 1, 'gluteus_medius@r': 0.7, 'hamstring@r': 0.6, 'quadriceps@r': 0.5, lower_back: 0.3, abs: 0.3, 'iliacus@l': 0.3 }, gear: () => [{ kind: 'dumbbell', kg: 10, r: R }, across()],
    });
    log(`левая ладонь: сдвиг или доворот не больше ${off.toFixed(1)}`);
    return res;
  },

  // Верх спины на фитболе, таз опускается между мячом и стопами и поднимается до одной линии; мяч чуть катится
  'n541': (fig, log) => {
    const b = new Body(fig);
    b.spine = { flexion: [0, 0, 0, 1, 2] };
    crossArms(fig, b, CROSS, log);
    return onBall(fig, log, b, {
      r: 0.275, flat: 0.015, press: 0.018, feet: { x: 0.14, yaw: 8 }, bottom: 0.17, girdle: CROSS.girdle, rhythm: tempo([{ id: 'top', dur: 0.9 }, { id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.5 }]),
      levels: { gluteal: 1, hamstring: 0.6, lower_back: 0.3, abs: 0.25 },
    });
  },

  // Лента-петля натянута между штырями рамы и проходит поперёк таза: чем выше таз, тем она длиннее и тоньше
  'n328': (fig, log) => {
    const b = new Body(fig), hands = flat(fig, b, log, { x: 0.32, z: 0.36, pole: V(-1, -0.1, -0.35) }), pin = { r: 0.0165, y: 0.09, x: 0.56 };
    const legs = () => SIDES.map((s) => b.step(s, { x: 0.13, z: 0.86, yaw: 7, y: T, pole: kneeOf(s) }));
    const own = { hands, legs, rhythm: tempo(BRIDGE), levels: { gluteal: 1, hamstring: 0.6, lower_back: 0.3 } }, dry = bridge(fig, () => {}, b, { ...own, gear: () => [] });
    // сечения таза — из крайних и средних поз повтора
    const keep = (f) => () => { b.world = () => f.world; }, real = b.world, at4 = [0, 0.3, 0.6, 1].map((k) => dry.frames.reduce((p, f) => (Math.abs(dry.tempo.u(f.t, 'r') - k) < Math.abs(dry.tempo.u(p.t, 'r') - k) ? f : p)));
    const B = belt(b, { above: 0.072, poses: at4.map(keep) });
    b.world = real;
    log(`таз под лентой меняется: ${B.spread.map((l) => `${Math.min(...l).toFixed(0)}…${Math.max(...l).toFixed(0)}`).join(', ')} мм`);
    const q = [Math.SQRT1_2, 0, 0, Math.SQRT1_2].map((v) => round(v, 1e5)), z = 0.46, one = (s) => ({ at: [s * pin.x, pin.y, z, ...q], r: pin.r });
    const on = strap('hip', [one(-1), B.layer(0.001), one(1), B.layer(0.0052)], { width: 0.062, thick: 0.0045, tight: 1.12 });
    return bridge(fig, log, b, {
      ...own, after: () => ({ tracks: on.tracks(b.world()) }),
      gear: (_, tracks) => [{ kind: 'powercage', half: pin.x, front: 0.36, back: -0.72, height: 2.1, hook: 1.25, stop: 0.95 }, { kind: 'bandpins', x: pin.x, y: pin.y, r: pin.r, z: 0.395, long: 0.13 }, on.gear(tracks, log), mat({ width: 0.72 })],
    });
  },

  // Таз всё время наверху, опора на пятки; голени по очереди выпрямляются вперёд, бёдра остаются рядом
  'n1558': (fig, log) => {
    const b = new Body(fig), hands = flat(fig, b, log), rhythm = taking([{ id: 'up', dur: 1.3 }, { id: 'top', dur: 0.6 }, { id: 'down', dur: 1.4 }, { id: 'touch', dur: 0.3 }], { first: 1 });
    const legs = () => SIDES.map((s) => b.legTo(s, { ...b.heelOn(s, { x: 0.1, z: 0.8, y: T, up: 17, yaw: 5 }), pole: kneeOf(s) }));
    const still = bridge(fig, () => {}, b, { hands, legs, rhythm: tempo([{ id: 'hold', dur: 0.2 }]), levels: {}, gear: () => [] });
    legs();
    const base = Object.fromEntries(SIDES.map((s) => [s, { thigh: b.leg[s].thigh.quat.clone(), knee: b.leg[s].shin.flexion, foot: b.leg[s].foot.quat.clone(), end: b.rig.compose(b.id('foot_' + s), { dorsiflexion: 3 }).normalize() }])), hip = b.hips(), sole = b.patch('стопа r', /^(foot|toes)_r/);
    const put = (s, k) => { const l = base[s]; b.leg[s] = { thigh: { quat: l.thigh }, shin: { flexion: lerp(l.knee, 3, k) }, foot: { quat: l.foot.clone().slerp(l.end, k) }, toes: {} }; };
    log(`опора на пятки: колено ${base.r.knee.toFixed(0)}°, таз ${hip.toArray().map(cm).join(' ')}; стопа над ковриком: ${[0, 0.05, 0.1, 0.2, 0.5, 1].map((k) => { put('r', k); return `${k}: ${((b.gap(sole, Y, T)) * 1000).toFixed(0)} мм`; }).join(', ')}, голеностоп наверху ${b.joint('foot_r').toArray().map(cm).join(' ')}`);
    const res = cycle(b, log, {
      rhythm, levels: { gluteal: 1, hamstring: 0.6, abs: 0.5, quadriceps: 0.35, lower_back: 0.3 }, gear: () => [mat()],
      pose: (_, t) => { for (const s of SIDES) put(s, rhythm.u(t, s)); hands(b, 1); return {}; },
    });
    log(`сдвиг таза за цикл ${cm(b.hips().distanceTo(hip))} см, кадров подготовки ${still.frames.length}`);
    return res;
  },

  // Медленно вверх, таз держится чуть выше прямой линии, дыхание ровное
  'n954': (fig, log) => {
    const b = new Body(fig), hands = flat(fig, b, log);
    return heldBridge(fig, log, b, {
      hands, rhythm: HOLDS(), more: 5, air: breath,
      legs: () => SIDES.map((s) => b.step(s, { x: 0.12, z: 0.83, yaw: 6, y: T, pole: kneeOf(s) })),
      levels: { gluteal: 1, hamstring: 0.6, lower_back: 0.35, abs: 0.3 }, gear: () => [mat()],
    });
  },

  // ---------- на четвереньках ----------
  // Нога выпрямляется назад до уровня спины и держится секунду; ноги чередуются
  'n1110': (fig, log) => {
    const { b, place } = lifting(fig, log, { end: { turn: thigh({ back: 89, side: 2 }), knee: 3, ankle: 66, toes: 60 }, x: 0.016 });
    const rhythm = taking([{ id: 'up', dur: 1.4 }, { id: 'top', dur: 1 }, { id: 'down', dur: 1.5 }, { id: 'touch', dur: 0.3 }], { first: 1 });
    return cycle(b, log, {
      rhythm, pose: (_, t) => { const [r, l] = SIDES.map((s) => rhythm.u(t, s)); place(Math.max(r, l), l > r ? 'l' : 'r'); },
      levels: { gluteus_maximus: 1, hamstring: 0.6, lower_back: 0.35, abs: 0.3 }, gear: () => [under({ length: 2, z: -0.3 })],
    });
  },

  // Правая нога и левая рука вытянуты и подняты, поза держится
  'n1562': (fig, log) => {
    const { b, pose } = reaching(fig, log, {
      arm: { upper: V(-0.1, 0.27, 1), fore: V(0.03, 0.26, 1), back: V(-1, 0.3, 0), dir: V(0, 0.22, 1), pole: V(-0.7, -0.7, 0) },
      leg: { turn: thigh({ back: 101, side: 3 }), knee: 3, ankle: 84, toes: 80 }, spine: [-1, -1.5, -1, -0.5, 0],
    });
    return cycle(b, log, {
      rhythm: HOLDS(4, 1.8), pose: (u, t) => { pose(u, breath(t)); }, gear: () => [under({ length: 2.05, z: -0.2 })],
      levels: { 'gluteus_maximus@r': 1, lower_back: 0.9, 'hamstring@r': 0.6, 'deltoid_anterior@l': 0.5, 'deltoid_lateral@l': 0.4, trapezius: 0.4, abs: 0.5, 'gluteus_medius@l': 0.4 },
    });
  },

  // Колено поднято в сторону и рисует круги: сначала вперёд, потом назад; корпус стоит на месте
  'n1593': (fig, log) => {
    const { b, pose } = circling(fig, log, { side: 63, cone: 17 }), D = 4.2, STOP = 0.4, rhythm = tempo([{ id: 'down', dur: D }, { id: 'touch', dur: STOP }, { id: 'up', dur: D }, { id: 'top', dur: STOP }]), ease = 0.7;
    // два круга с плавным разгоном и остановкой: доля пути за время x
    const way = (x) => { const v = 1 / (D - ease), s = Math.min(x, ease), e = Math.max(0, x - (D - ease)); return Math.min(1, v * ((s * s) / (2 * ease) + Math.max(0, Math.min(x, D - ease) - ease) + e - (e * e) / (2 * ease))); };
    const at = (t) => (t < D ? way(t) : t < D + STOP ? 1 : t < 2 * D + STOP ? 1 - way(t - D - STOP) : 0);
    return cycle(b, log, {
      rhythm, pose: (_, t) => { pose(90 - 720 * at(t)); }, gear: () => [under()],
      levels: { 'gluteus_medius@r': 1, 'gluteus_minimus@r': 0.8, 'gluteus_maximus@r': 0.7, 'deep_hip_rotators@r': 0.6, 'tensor_fasciae_latae@r': 0.4, 'gluteus_medius@l': 0.3, abs: 0.25 },
    });
  },

  // ---------- лёжа на животе ----------
  // Лоб на кистях, обе прямые ноги поднимаются за счёт ягодиц; грудь и таз лежат
  'n1723': (fig, log) => {
    const b = new Body(fig), low = proneRest(b, log, { T, foot: -56 }), sole = b.patch('стопы', /^(foot|toes)/), knees = b.patch('колени', /^(thigh|shin)(_ease\d)?_[rl]/, (p, n) => n[2] > 0.3 && p[1] > 0.3 && p[1] < 0.6);
    const legs = (u) => { for (const s of SIDES) b.leg[s] = { thigh: { flexion: lerp(low.thigh, -14, u), abduction: 3 }, shin: { flexion: lerp(low.shin, 2, Math.min(1, u * 2)) }, foot: { dorsiflexion: -56 }, toes: { extension: -5 } }; };
    for (const u of [0, 0.25, 0.5, 1]) { legs(u); log(`${u}: колени над ковриком ${cm(b.gap(knees, Y, T))}, стопы ${cm(b.gap(sole, Y, T))} см`); }
    return cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: 0.8 }, { id: 'down', dur: 2 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.8 }]), pose: legs, gear: () => [{ kind: 'mat', width: 0.72, length: 1.95, thick: T, z: round(b.hips().z - 0.05) }],
      levels: { gluteal: 1, lower_back: 0.8, hamstring: 0.6 },
    });
  },

  // Таз на краю скамьи, кисти держат передний край; прямые ноги по очереди поднимаются, как при плавании кролем
  'n279': (fig, log) => {
    const b = new Body(fig), pad = { top: 0.45, width: 0.29, thick: 0.06, length: 1.1 };
    onBench(b, log, { pad, hands: { x: 0.08, curl: [40, 20, 10], back: 0.066 } });
    const legs = (u) => { for (const s of SIDES) { const k = s === 'r' ? u : 1 - u; b.leg[s] = { thigh: { flexion: b.pitch - 90 - lerp(-9, 12, k), abduction: 1.5 }, shin: { flexion: 3 }, foot: { dorsiflexion: -48 }, toes: { extension: -5 } }; } };
    for (const u of [0, 0.5, 1]) { legs(u); log(`${u}: голеностопы ${b.joint('foot_r').toArray().map(cm).join(' ')} | ${b.joint('foot_l').toArray().map(cm).join(' ')}`); }
    return cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: 0.15 }, { id: 'down', dur: 1.25 }, { id: 'touch', dur: 0.15 }, { id: 'up', dur: 1.25 }]), pose: legs, gear: () => [{ kind: 'bench', ...pad, from: 0, alone: true }],
      levels: { gluteal: 1, lower_back: 0.8, hamstring: 0.6 },
    });
  },

  // ---------- лёжа на боку и на спине ----------
  // Колени лежат одно на другом, поднимается только верхняя стопа: бедро поворачивается внутрь
  'n1607': (fig, log) => {
    const b = new Body(fig);
    lieOnArm(b, { legs: () => { lowShell(b); overLow(b); } }, log);
    const raise = footUp(b, {}, log), put = palmAhead(b, {}, log);
    for (const v of [0, 8, 16, 32]) { const r = raise(v); log(`${v}°: колено ${r.knee.toFixed(0)}°, зазор ног ${r.gap.toFixed(0)} мм; ${shellText(b)}`); }
    return cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: 0.6 }, { id: 'down', dur: 2 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.5 }]), pose: (u) => { raise(32 * u); put(); }, gear: () => [sideMat(0.12, 1.75)],
      levels: { 'gluteus_medius@r': 1, 'gluteus_minimus@r': 0.9, 'tensor_fasciae_latae@r': 0.6, 'obliques@l': 0.2 },
    });
  },

  // Верхнее колено всё время поднято: то оно раскрывается вверх, а стопа внизу, то стопа поднимается выше колена
  'n1608': (fig, log) => {
    const b = new Body(fig);
    lieOnElbow(b, { legs: () => { lowShell(b); overLow(b); } }, log);
    shellLeg(b)(7);
    const foot = { quat: b.leg.r.foot.quat.clone() }, put = palmOnHip(b, {}, log), way = (u) => openLeg(b, { up: lerp(23, 13, u), turn: lerp(-42, 26, u), foot });
    for (const u of [0, 0.5, 1]) { const r = way(u); log(`${u}: колено ${r.knee.toFixed(0)}°; ${shellText(b)}`); }
    return cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: 0.6 }, { id: 'down', dur: 1.9 }, { id: 'touch', dur: 0.6 }, { id: 'up', dur: 1.9 }]), pose: (u) => { way(u); put(); }, gear: () => [sideMat(0.05, 1.6)],
      levels: { 'gluteus_medius@r': 1, 'gluteus_minimus@r': 0.9, 'gluteus_maximus@r': 0.6, 'deep_hip_rotators@r': 0.7, 'piriformis@r': 0.7, 'tensor_fasciae_latae@r': 0.5, 'obliques@l': 0.25 },
    });
  },

  // Прямая нога уходит в сторону над самым полом, как через низкое препятствие; таз и корпус лежат неподвижно
  'n1551': (fig, log) => {
    const b = new Body(fig), top = MAT.thick, stay = () => restLeg(b, 'l', { top });
    lieDown(b, top, () => { stay(); restLeg(b, 'r', { top }); }, {}, log);
    const put = alongside(b, top, { out: 0.125, bend: 24, toe: 11 }, log), rest = restLeg(b, 'r', { top }), low = b.patch('leg r low', /^(shin|foot|toes)(_ease\d)?_r/);
    stay(); put(80);
    for (const u of [0, 0.1, 0.25, 0.5, 0.75, 1]) { const r = aside(b, u, { rest }); log(`${u}: колено ${r.knee.toFixed(1)}°, голеностоп ${b.joint('foot_r').toArray().map(cm).join(' ')}, над ковриком ${((b.gap(low, Y, top)) * 1000).toFixed(0)} мм`); }
    return cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: 0.7 }, { id: 'down', dur: 2.2 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 2 }]), pose: (u) => { aside(b, u, { rest }); }, gear: () => [{ kind: 'mat', ...MAT, z: 0.03, length: 1.9 }],
      levels: { 'gluteus_medius@r': 1, 'gluteus_minimus@r': 0.9, 'tensor_fasciae_latae@r': 0.6, 'sartorius@r': 0.4 },
    });
  },

  // ---------- стоя на одной ноге ----------
  // Согнутое колено поднимается в сторону, бедро развёрнуто наружу; ладонь на стене держит равновесие
  'n1722': (fig, log) => kneeAside(fig, log, {
    rhythm: tempo([{ id: 'top', dur: 0.8 }, { id: 'down', dur: 2 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.8 }]),
    levels: { 'gluteus_medius@r': 1, 'gluteus_minimus@r': 0.9, 'gluteus_maximus@r': 0.6, 'deep_hip_rotators@r': 0.7, 'tensor_fasciae_latae@r': 0.5, 'gluteus_medius@l': 0.4 },
  }),

  // Корпус прямой, прямая нога с манжетой уходит назад
  'n1170': (fig, log) => straightBack(fig, log, {
    rhythm: tempo([{ id: 'top', dur: 0.7 }, { id: 'down', dur: 2 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.7 }]), levels: { 'gluteus_maximus@r': 1, 'hamstring@r': 0.55 },
  }),

  // Левая рука на спинке стула, пятка правой ноги идёт к ягодице, бедро отвесно
  'n416': (fig, log) => curlAtChair(fig, log, {
    rhythm: tempo([{ id: 'top', dur: 0.8 }, { id: 'down', dur: 2 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.7 }]), levels: { 'hamstring@r': 1, 'gastrocnemius_medial@r': 0.35, 'gastrocnemius_lateral@r': 0.35 },
  }),
};
