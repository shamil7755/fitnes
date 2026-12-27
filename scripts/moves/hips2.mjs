// Ягодицы: мостики и хип-трасты, отведения ноги лёжа, на четвереньках и стоя.
import * as THREE from 'three';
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
import { BRIDGE, MAT, palms } from './posterior.mjs';

/** Куда смотрит колено правой ноги, стоящей на полу: вверх и чуть наружу. */
const KNEE = V(-0.08, 1, 0.6), kneeOf = (s) => (s === 'r' ? KNEE : flip(KNEE));
const mat = (more = {}) => ({ kind: 'mat', ...MAT, z: 0.39, ...more });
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
    const b = new Body(fig), hands = flat(fig, b, log), HOLD = tempo([{ id: 'hold', dur: 4 }, { id: 'down', dur: 2 }, { id: 'touch', dur: 0.5 }, { id: 'up', dur: 2 }]);
    return heldBridge(fig, log, b, {
      hands, rhythm: HOLD, more: 5, air: (t) => (t < 4 ? (1 - Math.cos(Math.PI * t)) / 2 : 0),
      legs: () => SIDES.map((s) => b.step(s, { x: 0.12, z: 0.83, yaw: 6, y: T, pole: kneeOf(s) })),
      levels: { gluteal: 1, hamstring: 0.6, lower_back: 0.35, abs: 0.3 }, gear: () => [mat()],
    });
  },
};
export { THREE };
