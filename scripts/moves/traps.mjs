// Упражнения на трапецию: шраги, прогулка фермера, тяга к подбородку.
import { V, lerp, round, tempo } from './lib/kit.mjs';
import { SIDES, Y, Z, along, cm, elbowTo, sign, toLine } from './lib/body.mjs';
import { gripFor } from './lib/grip.mjs';
import { stand } from './lib/base.mjs';
import { KNURL, dumbbells } from './lib/elbow.mjs';
import { OVER } from './lib/hang.mjs';
import { curve, press, row } from './lib/row.mjs';
import { Girdle, shrug } from './lib/traps-shrug.mjs';
import { stroll } from './lib/traps-walk.mjs';

/** Шраги: наверху задержаться, опускать медленнее, чем поднимать. Цикл начинается наверху. */
const SHRUG = [{ id: 'top', dur: 0.8 }, { id: 'down', dur: 1.7 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.0 }];
const TRAPS = { trapezius_upper: 1, levator_scapulae: 0.6, trapezius_middle: 0.5, forearm: 0.3 };
/** Плечи внизу (вес тянет их вниз) и наверху (у ушей): лопатка немного отходит назад, поэтому плечо поднимается отвесно, а не вперёд. */
const LOW = { elevation: -7, upward: 0, protraction: 0 }, HIGH = { elevation: 23, upward: 10, protraction: -12 };

export const moves = {
  // Хват сверху чуть шире плеч, гриф скользит вдоль бёдер
  'barbell-shrug': (fig, log) => {
    const b = new Girdle(fig, { slant: 12 }), half = 0.26, load = V(0, 0.8, 0.16);
    b.girdle(LOW, HIGH, 0);
    for (let i = 0; i < 2; i++) stand(b, { feet: { x: 0.13, z: 0, yaw: 10 }, hip: 0.873, lean: 3, spine: [0, 0, 0, 0, 0], neck: [-1, -1, -1], load: [[0.7, load]] }, i ? log : null);
    // гриф идёт отвесно и почти касается бёдер
    const legs = b.patch('front', /^(thigh|pelvis|spine)/), y0 = b.joint('upper_arm_r').y - 0.6, side = V(0, 0, 1);
    const z = Math.max(...[0, 0.02, 0.04, 0.06, 0.08].map((d) => press(b, legs, V(0, y0 + d, 0.4), side.clone().negate(), 0.014 + 0.004, 0.3).z));
    log(`гриф в ${cm(z)} см, плечи z ${cm(b.joint('upper_arm_r').z)}`);
    return shrug(b, log, {
      low: LOW, high: HIGH, start: V(-0.12, -1, 0.15).normalize(), axis: () => OVER, pole: V(-0.6, 0, -1),
      where: (h) => [(h.hold.x + half) * 1000, (h.hold.z - z) * 1000],
      track: (_, h) => ({ at: { r: V(-half, h.hold.y, z) }, tracks: { bar: [round(h.hold.y), round(z)] } }),
      rhythm: tempo(SHRUG), levels: TRAPS, gear: () => [{ kind: 'barbell', plates: [20, 10] }],
    });
  },

  // Гантели по бокам, ладони смотрят на бёдра
  'dumbbell-shrug': (fig, log) => {
    const b = new Girdle(fig, { ...gripFor(fig, KNURL, 6, log), slant: 6 }), x = 0.29;
    b.girdle(LOW, HIGH, 0);
    stand(b, { feet: { x: 0.125, z: 0, yaw: 10 }, hip: 0.873, lean: 1, spine: 0, neck: [-1, 0, 0] }, log);
    const z = b.joint('upper_arm_r').z + 0.02;
    return shrug(b, log, {
      low: LOW, high: HIGH, start: V(-0.18, -1, 0.05).normalize(), twist: 0, axis: () => Z.clone().negate(), pole: V(-0.5, 0, -1), grips: 'r',
      where: (h) => [(h.hold.x + x) * 1000, (h.hold.z - z) * 1000], track: (_, h) => ({ at: { r: V(-x, h.hold.y, z) } }),
      rhythm: tempo(SHRUG), levels: TRAPS, gear: (frames) => dumbbells(24)(b, frames),
    });
  },

  // Хват сверху на ширине плеч, гриф идёт вдоль тела, локти ведут вверх и в стороны до высоты плеч
  'upright-row': (fig, log) => {
    const b = new Girdle(fig, { slant: 16 }), half = 0.24, load = V(0, 0.95, 0.14);
    for (let i = 0; i < 2; i++) stand(b, { feet: { x: 0.13, z: 0, yaw: 10 }, hip: 0.873, lean: 2, spine: [0, 0, 0, 0, 0], neck: [-1, -1, -1], load: [[0.35, load]] }, i ? log : null);
    // ось грифа перед телом на высоте y: gap — просвет до кожи
    const front = b.patch('front', /^(thigh|pelvis|spine|scapula|clavicle)/), skin = (y, gap) => press(b, front, V(0, y, 0.45), Z.clone().negate(), 0.014 + gap, 0.2).z;
    const y0 = 0.78, y1 = 1.22, low = V(-half, y0, skin(y0, 0.003)), mid = V(-half, 0.97, skin(0.97, 0.042)), top = V(-half, y1, skin(y1, 0.02));
    return row(b, log, {
      far: low, out: Y.clone().negate(), path: (v, far) => ({ p: curve(far, mid, top, v), axis: OVER }), twist: -90, straight: 6,
      protraction: [0, 0], elevation: [-6, 10], body: (u) => { for (const s of SIDES) b.arm[s].upward = lerp(0, 12, u); },
      pole: [V(-0.8, 0, -0.2), V(-0.9, 1, -0.1)],
      rhythm: tempo([{ id: 'top', dur: 0.4 }, { id: 'down', dur: 2 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.3 }]),
      levels: { deltoid_lateral: 1, trapezius_upper: 0.9, deltoid_anterior: 0.4, biceps: 0.3, forearm: 0.2 },
      track: (_, v, p) => ({ bar: [round(p.y), round(p.z)] }), gear: () => [{ kind: 'barbell', plates: [10] }],
      near: ({ frames, extra }) => {
        const gaps = extra.bar.map(([y, z], i) => toLine(b.surface(front, frames[i].world), V(-0.2, y, z), V(0.2, y, z)).gap - 0.014), h = b.hand('r', frames[0].world);
        log(`гриф до тела: ${cm(Math.min(...gaps))}…${cm(Math.max(...gaps))} см; наверху плечо на ${cm(h.shoulder.y)}, локоть на ${cm(h.elbow.y)}, гриф на ${cm(h.hold.y)} см`);
      },
    });
  },

  // Стоя на площадке между рычагами: рукояти по бокам, ладони друг к другу. Ось рычагов впереди, рукояти ходят почти отвесно
  'lever-shrug': (fig, log) => {
    const r = 0.0165, b = new Girdle(fig, { ...gripFor(fig, r, 6, log), slant: 6 }), x = 0.29, top = 0.06, arm = 0.94;
    b.girdle(LOW, HIGH, 0);
    stand(b, { feet: { x: 0.125, z: 0, y: top, yaw: 10 }, hip: 0.873 + top, lean: 1, spine: 0, neck: [-1, 0, 0] }, log);
    const z = b.joint('upper_arm_r').z + 0.02, axle = [0.89, round(z + arm)], away = (h) => V(0, h.hold.y - axle[0], h.hold.z - axle[1]), angle = (h) => { const d = away(h); return Math.atan2(d.y, -d.z); };
    return shrug(b, log, {
      low: LOW, high: HIGH, start: V(-0.18, -1, 0.05).normalize(), twist: 0, axis: (_, h) => away(h).normalize(), pole: V(-0.5, 0, -1),
      where: (h) => [(h.hold.x + x) * 1000, (away(h).length() - arm) * 1000],
      track: (_, h) => { const a = angle(h); return { at: { r: V(-x, axle[0] + arm * Math.sin(a), axle[1] - arm * Math.cos(a)) }, tracks: { lever: round(a, 1e5) } }; },
      rhythm: tempo(SHRUG), levels: TRAPS,
      gear: (_, { lever }) => [{ kind: 'levershrug', top, z: 0.06, axle, arm, half: x, r, from: round(Math.min(...lever) - 0.03), plates: [20, 10] }],
    });
  },

  // Тяжёлые гантели по бокам, короткие шаги на месте: пол едет назад
  'farmers-walk': (fig, log) => {
    const b = new Girdle(fig, { ...gripFor(fig, KNURL, 6, log), slant: 6 }), W = { kind: 'walkway', length: 1.3, width: 0.56, step: 0.2, top: 0.012, z: 0.03 };
    b.setArms({ flexion: 0, abduction: 12, elbow: 8, supination: -75, protraction: -5, elevation: 0 });
    const arms = (body, f) => {
      const at = {};
      for (const s of SIDES) {
        const k = sign(s), sh = body.joint('upper_arm_' + s), swing = -0.016 * Math.cos(2 * Math.PI * (s === 'r' ? f : f + 0.5)), z = sh.z + 0.015 + swing, a = (z - sh.z) / 0.6, x = sh.x + k * 0.105;
        body.reach(s, (h) => [(h.hold.x - x) * 1000, (h.hold.z - z) * 1000, along(h.dir, V(0, -Math.sin(a), -Math.cos(a))), elbowTo(h, V(k * 0.5, 0, -1), 160), (h.a.elbow - 6) * 3], { iters: 40, lim: { hand: [-32, 32] } });
        const h = body.hand(s).hold;
        at[s] = V(x, h.y, z);
      }
      return { at };
    };
    return stroll(b, log, {
      walk: { step: 0.4, floor: W.top }, period: 4 / 3, strides: 3, hip: 0.8675 + W.top, first: 0.5, neck: [-1, 0, 0], arms, mark: W.step,
      rhythm: tempo([{ id: 'hold', dur: 4 }]), levels: { forearm: 1, trapezius_upper: 0.8, abs: 0.35, obliques: 0.35, quadriceps: 0.12, hamstring: 0.12, gluteal: 0.12, calves: 0.12, soleus: 0.12 },
      gear: (frames) => [W, ...dumbbells(24, { spinL: b.upright('l', frames[0].world) })(b, frames)],
    });
  },
};
