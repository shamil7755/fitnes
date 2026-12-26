// Отжимания на брусьях. На грудь: корпус наклонён вперёд, локти чуть в стороны, вниз — пока плечо не станет вровень с полом.
// Тело висит на руках: центр тяжести всё время над ладонями.
import { Man, V, balance, deg, elbowTo, lerp, round, tempo } from './lib/kit.mjs';
import { gripFor } from './lib/grip.mjs';
import { root } from './lib/solve.mjs';

export const BARS = { height: 1.2, width: 0.6, length: 0.96, r: 0.0215 };
export const TECH = {
  lean: [36, 24],     // корпус вперёд: внизу и вверху, °
  lockout: 8,         // вверху локти почти прямые, °
  depth: 0.0,         // внизу плечевой сустав на столько ниже локтя, м
  flare: 38,          // локти назад и в стороны, ° от прямого «назад»
  thigh: [4, -6], knee: 88, ankle: -28, // бёдра почти на линии корпуса, голени назад
  scapula: [-10, 2], depress: [4, -8],  // лопатки: внизу сведены, вверху опущены (тело поднято на руках)
  spine: [2, 2, 1, 0, -1], neck: -9,    // взгляд вперёд-вниз
  slant: 20, wrist: -32,                // бревно лежит в основании ладони, предплечье стоит над ним
};
export const RHYTHM = tempo([{ id: 'down', dur: 2.2 }, { id: 'touch', dur: 0.25 }, { id: 'up', dur: 1.5 }, { id: 'top', dur: 0.6 }]);

const CHEST = { pectoralis_major_abdominal: 1, pectoralis_major_sternocostal: 1, pectoralis_major_clavicular: 0.45, triceps: 0.5, deltoid_anterior: 0.45 };
export const solveMove = (fig, log = console.log) => dips(fig, log, { tech: TECH, levels: CHEST });

export function dips(fig, log, { tech, bars = BARS, rhythm = RHYTHM, levels }) {
  const { grip, offset } = gripFor(fig, bars.r, tech.slant, log);
  const man = new Man(fig, {
    common: { ...grip, spine: { flexion: tech.spine } }, slant: tech.slant, hold: offset, free: true, lim: { hand: [-75, 20] },
    arm: { flexion: 0, abduction: 12, rotation: 0, elbow: 8, supination: -90, hand: tech.wrist, deviation: 0, protraction: tech.scapula[1], elevation: tech.depress[1] },
  });
  man.tilt = 90; // тело стоймя, лицом к +z; наклон — в man.pitch
  man.neck = tech.neck;
  const at = V(-bars.width / 2, bars.height - bars.r, 0), axis = V(0, 0, -1), sin = Math.sin(tech.flare * Math.PI / 180), cos = Math.cos(tech.flare * Math.PI / 180);
  const pole = V(-sin, 0, -cos);
  const legs = (u) => ({ thigh: { flexion: lerp(tech.thigh[0], tech.thigh[1], u), abduction: 1 }, shin: { flexion: tech.knee }, foot: { dorsiflexion: tech.ankle }, toes: { extension: -8 } });
  const pose = (u) => { man.pitch = lerp(tech.lean[0], tech.lean[1], u); man.leg = legs(u); };
  const girdle = (a, u) => ({ ...a, protraction: lerp(tech.scapula[0], tech.scapula[1], u), elevation: lerp(tech.depress[0], tech.depress[1], u) });
  const goal = (u, prev) => ({
    at, axis, prev, wrist: tech.wrist,
    // над бруском стоит запястье, локоть смотрит назад и наружу
    rest: (r) => [...elbowTo(r, pole, 200), (r.wrist.x - at.x) * 150 * u],
  });
  /** Высота тела h: руки достают до брусьев, центр тяжести — над ладонями. */
  const settle = (u, start, h, more, prev) => {
    pose(u);
    let r = { arm: girdle(start, u), extra: [h] };
    for (let i = 0; i < 4; i++) {
      r = man.reach(r.arm, (a, [y]) => { man.shift.y = y; return { ...goal(u, prev), more: (k) => more(a, k) }; }, { extra: [[r.extra[0], 0.2, 1.4]] });
      man.shift.y = r.extra[0];
      man.shift.z -= balance(fig, man.world(r.arm)).z;
    }
    return r;
  };
  const sh = (r) => r.shoulder ?? fig.joint(r.world, 'upper_arm_r');
  const top = settle(1, man.arm, 0.6, (a) => [(a.elbow - tech.lockout) * 0.5]), yTop = top.extra[0], zTop = man.shift.z;
  log(`верх: плечи ${(fig.joint(man.world(top.arm), 'upper_arm_r').y * 100).toFixed(0)} см от пола, ошибка ${top.error.toFixed(2)} |`, man.text(top.arm));
  const low = settle(0, { ...top.arm, elbow: 90 }, yTop - 0.25, (a, r) => [(sh(r).y - r.elbow.y + tech.depth) * 300]), yLow = low.extra[0], zLow = man.shift.z;
  {
    const w = man.world(low.arm), s = fig.joint(w, 'upper_arm_r'), e = fig.joint(w, 'forearm_r'), k = fig.joint(w, 'hand_r');
    log(`низ: тело опустилось на ${((yTop - yLow) * 100).toFixed(0)} см, локоть ${low.arm.elbow.toFixed(0)}°, локти ${deg(Math.atan2(s.x - e.x, s.z - e.z)).toFixed(0)}° в стороны, предплечье от отвеса ${deg(Math.atan2(Math.hypot(e.x - k.x, e.z - k.z), e.y - k.y)).toFixed(0)}°, ошибка ${low.error.toFixed(2)} |`, man.text(low.arm));
  }

  // весь повтор: высоту задаёт ритм, центр тяжести каждый раз возвращается к ладоням
  let prev = top.arm;
  man.shift.set(0, yTop, zTop);
  const frames = man.repeat(rhythm, (time, u) => {
    pose(u);
    man.shift.y = lerp(yLow, yTop, u);
    const was = prev;
    let arm = girdle(prev, u);
    man.shift.z = root((z) => { man.shift.z = z; arm = man.reach(arm, () => goal(u, was), { iters: 25 }).arm; return balance(fig, man.world(arm)).z; }, lerp(zLow, zTop, u), lerp(zLow, zTop, u) + 0.01, 2e-4, 6);
    prev = arm;
    return { arm: prev, at };
  }, log);
  return {
    man, frames, tempo: rhythm,
    extra: {
      levels,
      gear: [{ kind: 'dipbars', height: bars.height, width: bars.width, length: bars.length, z: round(0.06), r: bars.r }],
    },
  };
}
