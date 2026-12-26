// Отжимания: руки или ноги на скамье, узко и широко, с хлопком, с колен, на кулаках, сидя от пола, пилатес.
import { V, lerp, rad, round, s5, tempo } from './lib/kit.mjs';
import { Body, cm, xyz } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { dress, planted } from './lib/hands.mjs';
import { lowest } from './lib/prone.mjs';
import { pilatesPushUp } from './lib/pushups-pilates.mjs';
import { MAT, Y, diamond, fist, mat, onKneesUp, onToes, openHand, pushUp, setup, span } from './lib/pushups.mjs';

/** Раскрытая ладонь, пальцы вперёд и на yaw ° наружу. */
const palm = (fig, log, yaw, how = {}) => { const H = openHand(fig, { spread: 5, ...how }, log); return { ...H, q: H.turn(Y, V(-Math.sin(rad(yaw)), 0, Math.cos(rad(yaw)))) }; };
const WORK = { chest: 1, triceps: 0.45, deltoid_anterior: 0.45, abs: 0.2 };
const BENCH = { kind: 'bench', top: 0.43, width: 0.29, length: 1.2, thick: 0.075, from: -0.6, alone: true };

export const moves = {
  // Руки на скамье, поставленной поперёк: тело наклонено головой вверх, нагрузка меньше
  'incline-push-up': (fig, log) => pushUp(fig, log, {
    hand: palm(fig, log, 6), base: BENCH.top - 0.004, width: 0.3, tuck: 45, gap: 0.03, wrist: -55, part: /^(spine_0[345]|scapula|clavicle)/,
    feet: (b) => onToes(b, { sole: [48, 58] }), levels: { ...WORK, chest: 0.9 },
    gear: ({ p }) => [{ ...BENCH, at: [0, round(p.z + 0.055), 90] }],
  }),
  // Носки на скамье: голова ниже ног
  'decline-push-up': (fig, log) => pushUp(fig, log, {
    hand: palm(fig, log, 8), width: 0.325, tuck: 45, lead: 0.085, gap: 0.03, part: /^(spine|scapula|clavicle|pelvis|head|neck)/, neck: -5,
    feet: (b) => onToes(b, { floor: BENCH.top, sole: [68, 80], sink: 0.012 }), levels: { chest: 1, deltoid_anterior: 0.6, triceps: 0.45, abs: 0.25 },
    gear: ({ b }) => [{ ...BENCH, at: [0, 0, 90] }, mat(b, { from: 0.55 })],
  }),
  // Ладони шире обычного, локти уходят в стороны
  'wide-push-up': (fig, log) => pushUp(fig, log, {
    hand: palm(fig, log, 22), width: 0.45, tuck: 68, lead: 0.03, pole: V(-0.8, 0, -0.6), feet: (b) => onToes(b, { floor: MAT }),
    levels: { chest: 1, deltoid_anterior: 0.45, triceps: 0.3, abs: 0.2 }, gear: ({ b, legs }) => [mat(b, { from: legs.back, width: 1.16 })],
  }),
  // Ладони под грудью на ширине плеч, локти вдоль тела
  'close-grip-push-up': (fig, log) => pushUp(fig, log, {
    hand: palm(fig, log, 0), width: 0.17, tuck: 14, lead: 0.07, pole: V(-0.2, 0, -1), feet: (b) => onToes(b, { floor: MAT }),
    levels: { triceps: 1, chest: 0.6, deltoid_anterior: 0.45, abs: 0.2 }, gear: ({ b, legs }) => [mat(b, { from: legs.back })],
  }),
  // Колени на коврике, от колен до макушки — прямая линия
  'knee-push-up': (fig, log) => pushUp(fig, log, {
    hand: palm(fig, log, 8), width: 0.3, tuck: 45, feet: (b) => onKneesUp(b, {}),
    levels: { chest: 1, triceps: 0.45, deltoid_anterior: 0.4, abs: 0.2 }, gear: ({ b }) => [mat(b, { from: -0.3 })],
  }),
  // Большие и указательные пальцы сходятся под грудью в ромб
  'diamond-push-up': (fig, log) => {
    const hand = diamond(fig, log);
    return pushUp(fig, log, {
      hand, width: hand.half, tuck: 38, lead: 0.05, gap: 0.06, pole: V(-0.7, 0, -0.7), feet: (b) => onToes(b, { floor: MAT }),
      levels: { triceps: 1, chest: 0.8, deltoid_anterior: 0.45, abs: 0.2 }, gear: ({ b, legs }) => [mat(b, { from: legs.back })],
    });
  },
  // Опора на кулаки: предплечье и кисть — одна линия
  'knuckle-push-up': (fig, log) => pushUp(fig, log, {
    hand: fist(fig, 25, log), width: 0.25, tuck: 32, lead: 0.03, gap: 0.05, wrist: 0, feet: (b) => onToes(b, { floor: MAT }),
    levels: { chest: 1, triceps: 0.5, deltoid_anterior: 0.45, forearm: 0.3, abs: 0.2 }, gear: ({ b, legs }) => [mat(b, { from: legs.back })],
  }),

  // Взрывное отжимание: руки отрываются от пола, хлопок под грудью, мягкое приземление. Полёт показан чуть медленнее настоящего
  'clap-push-up': (fig, log) => {
    const AIR = 0.4, WORK_T = 2 / 3, s = setup(fig, log, { hand: palm(fig, log, 8), width: 0.3, tuck: 45, lockout: 18, feet: (b) => onToes(b, { floor: MAT }) });
    const { b, p, q, low, high } = s, H = openHand(fig, { spread: 1, curl: [4, 6, 6] });
    // угол тела: от хлопка (выше на rise °) к полу, вниз до груди у пола и обратно; скорость при отрыве и приземлении не меняется скачком
    const rise = 5.6, top = high - rise, speed = (2 * rise) / AIR;
    const swoop = (x) => { const k = x / WORK_T, m = speed * WORK_T, a = high, z = low; return a * (2 * k ** 3 - 3 * k * k + 1) + m * (k ** 3 - 2 * k * k + k) + z * (3 * k * k - 2 * k ** 3); };
    const rhythm = tempo([{ id: 'fly', dur: AIR }, { id: 'down', dur: WORK_T }, { id: 'touch', dur: 0.2 }, { id: 'up', dur: WORK_T }, { id: 'top', dur: AIR }]), T = rhythm.total;
    const lean = (t) => { const x = Math.min(t, T - t); return x < AIR ? top + rise * (x / AIR) ** 2 : x < AIR + WORK_T ? swoop(x - AIR) : low; };
    s.body(1, top);
    const sh = b.joint('upper_arm_r'), dir = V(0, -0.35, 1), clapQ = H.turn(V(-1, 0, 0), dir), clap = V(-H.lift + 0.001, sh.y - 0.36, sh.z - 0.02), poles = [s.poles[1], V(-1, 0.1, -0.35).normalize()];
    log(`хлопок: плечи ${xyz(sh)}, запястье ${xyz(clap)}, руки на полу ${xyz(p)}, угол ${top.toFixed(1)} → ${high.toFixed(1)} → ${low.toFixed(1)}`);
    const gear = [mat(b, { from: s.legs.back })];
    let worst = 0;
    const pose = (u, t) => {
      const x = Math.min(t, T - t), pitch = lean(t), k = Math.min(1, Math.max(0, (low - pitch) / (low - high))), air = Math.max(0, 1 - x / AIR), c = s5(air);
      s.body(k, pitch);
      // ладонь сначала отрывается, потом идёт к середине
      const at = p.clone().lerp(clap, c), turn = q.clone().slerp(clapQ, s5(air));
      at.y = lerp(p.y, clap.y, s5(air ** 0.85));
      const pole = air > 0 ? poles[0].clone().lerp(poles[1], c).normalize() : s.poles[0].clone().lerp(s.poles[1], k).normalize();
      const r = planted(b, 'r', { p: at, q: turn, pole, wrist: lerp(-70, -20, c), rest: (h) => (h.a.supination - lerp(lerp(...s.twist, k), -72, c)) * 0.25 }, { iters: 50 });
      b.mirror('r', ['arm']);
      worst = Math.max(worst, r.tilt);
    };
    const res = cycle(b, log, { rhythm, pose, levels: { chest: 1, triceps: 0.55, deltoid_anterior: 0.5, abs: 0.3 }, gear: () => gear });
    log(`кисть довёрнута не больше чем на ${worst.toFixed(0)}°`);
    return res;
  },

  // Сидя: руки сзади, пальцы к стопам, таз на весу; локти сгибаются назад
  'floor-dips': (fig, log) => {
    const F = MAT, b = new Body(fig), H = palm(fig, log, 0), p = V(-0.2, F + H.lift, 0), pole = V(-0.25, 0.15, -1);
    dress(b, H);
    const seat = b.patch('seatlow', /^(pelvis|thigh)/), foot = { x: 0.085, z: 0.83, y: F, yaw: 6, pole: V(-0.04, 1, 0.4) };
    // u = 1 — руки прямые, таз поднят
    const body = (u, bend, lean) => {
      b.pitch = -lean; b.spine = { flexion: [lerp(4, 2, u), lerp(4, 2, u), lerp(3, 1, u), 1, 0] }; b.neck = { flexion: lerp(9, 9, u) };
      for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: lerp(-6, -10, u), elevation: lerp(8, -4, u) });
      const S = b.joint('upper_arm_r'), z = lerp(0.035, 0.0, u), side = p.x - S.x, d = span(bend);
      b.shift.y += p.y + Math.sqrt(d * d - z * z - side * side) - S.y; b.shift.z += z - S.z;
      return b.steps(foot);
    };
    const bends = [57, 7], lean = [53, 57];
    b.pitch = -55;
    body(1, bends[1], lean[1]);
    b.aimAt('r', p, pole, -76);
    const pose = (u, iters) => { // плечо чуть сдвигается за рукой, поэтому в два прохода
      let legs, r;
      for (let i = 0; i < 2; i++) { legs = body(u, lerp(...bends, u), lerp(...lean, u)); r = planted(b, 'r', { p, q: H.q, pole, wrist: -60 }, { iters }); b.mirror('r', ['arm']); }
      return { legs, r };
    };
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { const { legs, r } = pose(u, 80); log(`${u}: таз ${xyz(b.hips())}, ягодицы над ковриком ${cm(lowest(b, seat) - F)} см, плечо ${xyz(b.joint('upper_arm_r'))}, локоть ${xyz(b.joint('forearm_r'))}, колено ${legs[0].knee.toFixed(0)}°, не достаёт ${legs[0].miss.toFixed(1)}, ошибка ${r.error.toFixed(1)}, кисть довёрнута на ${r.tilt.toFixed(0)}°, ${b.text()}`); }
    return cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: 0.4 }, { id: 'down', dur: 1.9 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.4 }]), pose: (u) => { pose(u, 30); },
      levels: { triceps: 1, deltoid_anterior: 0.45, pectoralis_major_abdominal: 0.35, pectoralis_major_sternocostal: 0.3 },
      gear: () => [{ kind: 'mat', width: 0.72, length: 1.5, thick: F, z: 0.33 }],
    });
  },
  // Из стойки — вниз, шагами ладоней в упор, узкое отжимание и обратно
  'pilates-push-up-prep': (fig, log) => pilatesPushUp(fig, log, { hand: palm(fig, log, 0, { spread: 3 }) }),
};
