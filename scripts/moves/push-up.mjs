// Классические отжимания: тело — прямая линия от головы до пяток, поворачивается вокруг носков; ладони стоят на месте.
// Голова — к +z, лицом вниз.
import * as THREE from 'three';
import { Man, V, deg, elbowSide, elbowTo, lerp, lowest, rad, round, tempo } from './lib/kit.mjs';
import { flatHand } from './lib/palm.mjs';
import { minimize, root } from './lib/solve.mjs';

const MAT = { width: 0.86, length: 1.96, thick: 0.012 };
const TECH = {
  gap: 0.035,       // внизу от груди до пола, м
  lockout: 7,       // вверху локти почти прямые, °
  width: 0.325,     // ладони чуть шире плеч, м от середины
  tuck: 45,         // локти к корпусу внизу, °
  lead: 0.045,      // внизу предплечье почти отвесно: ладонь впереди локтя на столько, м
  yaw: 8,           // пальцы вперёд, чуть наружу, °
  sole: [55, 66],   // стопа к полу: внизу тело чуть уходит вперёд, пятки опускаются, °
  feet: 0.075,      // стопы рядом, м от середины
  scapula: [-13, 8], // лопатки: внизу сведены, вверху разведены, °
  spine: [-1, -2, -1, 0, 1], neck: -4,
};
const RHYTHM = tempo([{ id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.2 }, { id: 'up', dur: 1.3 }, { id: 'top', dur: 0.5 }]);

export function solveMove(fig, log = console.log) {
  const F = MAT.thick, palm = flatHand(fig, 5, log);
  const man = new Man(fig, {
    common: { ...palm.hand, spine: { flexion: TECH.spine } }, free: true,
    lim: { hand: [-105, 10], supination: [-175, 10] }, depress: -4,
    arm: { flexion: 75, abduction: 15, rotation: -30, elbow: 10, supination: -120, hand: -80, deviation: 0, protraction: TECH.scapula[1] },
  });
  man.tilt = 180; // лицом вниз
  man.neck = TECH.neck;

  // ---------- стопы: подушечки и пальцы на полу, пятки над ними ----------
  const J = (n) => fig.rig.index.get(n), turn = (world, n) => new THREE.Quaternion().setFromRotationMatrix(world[J(n)]);
  const legs = (x) => ({ thigh: { flexion: x[0], abduction: x[1], rotation: x[2] }, shin: { flexion: 2 }, foot: { dorsiflexion: x[3], inversion: x[4] }, toes: { extension: x[5] } });
  let sole, toes, ball, heel;
  man.pitch = -14;
  {
    // в покое стопа смотрит наружу: её собственные «поперёк» и «вперёд»
    const side = V(0.9, 0, 0.43).normalize(), fore = V(-0.55, 0, 0.83).normalize();
    const s = minimize([-2, 0, -25, 10, 0, 60], (x) => {
      man.leg = legs(x);
      const world = man.world(), h = fig.anchor(world, 'heel_r'), b = fig.joint(world, 'toes_r'), an = fig.joint(world, 'foot_r');
      const d = b.clone().sub(h), sh = fig.joint(world, 'spine_04'), line = an.clone().sub(sh), at = fig.joint(world, 'thigh_r').sub(sh); // таз — на линии плечи — лодыжки
      return [d.x * 300, deg(Math.atan2(-d.y, d.z)) - TECH.sole[1], fig.dir(world, 'foot_r', side).y * 57, fig.dir(world, 'toes_r', fore).y * 57, (an.x + TECH.feet) * 500, (at.y - line.y * (at.z / line.z)) * 300, x[4] * 0.05];
    }, [[-20, 15], [-10, 15], [-45, 10], [-10, 35], [-25, 35], [0, 80]]);
    man.leg = legs(s.x);
    const world = man.world();
    sole = turn(world, 'foot_r'); toes = turn(world, 'toes_r'); ball = fig.joint(world, 'toes_r'); heel = fig.joint(world, 'foot_r').sub(ball);
    ball.set(ball.x, ball.y + F - 0.001 - lowest(fig.surface(world, fig.select(/^toes_r/)).P), 0);
    log(`ноги: ${s.x.map((v) => v.toFixed(1)).join(' ')} | ошибка ${Math.sqrt(s.cost).toFixed(2)}, лодыжка ${((ball.y + heel.y) * 100).toFixed(1)} см от пола`);
  }
  /** Наклон тела pitch и стоп (u): носки на месте. */
  const body = (pitch, u) => {
    const roll = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), rad(lerp(TECH.sole[0], TECH.sole[1], u) - TECH.sole[1]));
    const ankle = heel.clone().applyQuaternion(roll).add(ball), foot = roll.multiply(sole);
    man.pitch = pitch;
    man.shift.set(0, 0, 0);
    const world = man.world(), at = fig.joint(world, 'foot_r');
    man.shift.set(0, ankle.y - at.y, ankle.z - at.z);
    man.leg.foot = { quat: turn(world, 'shin_r').invert().multiply(foot) };
    man.leg.toes = { quat: foot.clone().invert().multiply(toes) };
  };
  const chest = fig.select(/^(spine|scapula|clavicle|pelvis)/, (p, n) => n[2] > 0);
  const shoulder = () => fig.joint(man.world(), 'upper_arm_r');

  // ---------- низ: грудь почти у пола, локти под углом к корпусу ----------
  man.arm.protraction = TECH.scapula[0];
  const down = root((p) => { body(p, 0); return lowest(man.surface(chest)) - F - TECH.gap; }, -4, -8);
  body(down, 0);
  const low = shoulder(), q = palm.rotation(TECH.yaw), y = F + palm.lift;
  const s = man.reach({ ...man.arm, quat: undefined, flexion: -45, abduction: 45, rotation: 20, elbow: 95, supination: -110, hand: -75 },
    (a, [z]) => ({
      p: V(-TECH.width, y, z), q,
      rest: ({ elbow, wrist, shoulder: sh }) => { const u = elbow.clone().sub(sh); return [(wrist.z - elbow.z - TECH.lead) * 300, (deg(Math.atan2(-u.x, -u.z)) - TECH.tuck) * 0.5]; },
    }), { extra: [[low.z - 0.15, low.z - 0.4, low.z + 0.1]] });
  const hand = V(-TECH.width, y, s.extra[0]), bottom = s.arm;
  // куда смотрит локоть: вверху — к ногам и чуть наружу, внизу — как получилось под нужным углом к корпусу
  const poles = [elbowSide({ ...man.planted(bottom, { p: hand, q }), shoulder: shoulder() }).normalize(), V(-0.5, 0, -0.87)];
  log(`низ: наклон ${(-down).toFixed(1)}°, ладони ${(hand.x * -200).toFixed(0)} см друг от друга, запястье добавляет ${s.tilt.toFixed(0)}°, ошибка ${s.error.toFixed(2)} |`, man.text(bottom));

  // ---------- верх: руки почти прямые ----------
  const t = man.reach({ ...man.arm, quat: undefined, flexion: 75, abduction: 15, rotation: -30, elbow: 10, supination: -120, hand: -80, protraction: TECH.scapula[1] },
    (a, [p]) => { body(p, 1); return { p: hand, q, rest: (r) => [(a.elbow - TECH.lockout) * 0.5, ...elbowTo(r, poles[1])] }; }, { extra: [[-14, -30, -4]] });
  const up = t.extra[0];
  body(up, 1);
  man.arm = t.arm;
  const high = shoulder();
  log(`верх: наклон ${(-up).toFixed(1)}°, плечи ${(high.y * 100).toFixed(0)} см от пола и на ${((high.z - hand.z) * 100).toFixed(0)} см впереди запястий, запястье добавляет ${t.tilt.toFixed(0)}°, ошибка ${t.error.toFixed(2)} |`, man.text(t.arm));

  let prev = t.arm;
  const frames = man.repeat(RHYTHM, (time, u) => {
    body(lerp(down, up, u), u);
    const start = { ...prev, protraction: lerp(TECH.scapula[0], TECH.scapula[1], u) }, was = prev;
    const pole = poles[0].clone().lerp(poles[1], u);
    prev = man.reach(start, () => ({ p: hand, q, prev: was, rest: (r) => elbowTo(r, pole) }), { iters: 40 }).arm;
    man.arm = prev;
    return { arm: prev, at: hand, fixed: true };
  }, log);
  return {
    man, frames, tempo: RHYTHM,
    extra: { levels: { chest: 1, triceps: 0.45, deltoid_anterior: 0.45, abs: 0.2 }, gear: [{ kind: 'mat', ...MAT, z: round((ball.z + high.z + 0.3) / 2) }], // от носков до макушки
    },
  };
}
