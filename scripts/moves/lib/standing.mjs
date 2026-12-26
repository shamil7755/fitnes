// Упражнения стоя с тросами: кроссовер на верхних блоках.
import { Man, V, balance, deg, elbowTo, lerp, rad, round } from './kit.mjs';
import { gripFor } from './grip.mjs';

const cm = (v) => (v * 100).toFixed(1);
/** Направление между a и b по дуге. */
const arc = (a, b, k) => { const w = a.angleTo(b); return a.clone().multiplyScalar(Math.sin((1 - k) * w)).addScaledVector(b, Math.sin(k * w)).divideScalar(Math.sin(w)).normalize(); };

/** Человек стоит, корпус наклонён, одна нога впереди. Плечевые суставы — в z = 0. */
function onFeet(fig, { tech, grip, hold, arm }, log) {
  const man = new Man(fig, {
    common: { ...grip, spine: { flexion: tech.spine } }, slant: tech.slant, hold, depress: tech.depress, free: true, lim: tech.lim,
    arm: { deviation: 0, hand: tech.wrist, protraction: tech.scapula[0], ...arm },
  });
  man.tilt = 90; man.pitch = tech.lean; man.neck = tech.neck;
  man.shift.z = -fig.joint(man.world(), 'upper_arm_r').z;
  const lim = [[-40, 70], [-5, 30], [-30, 30], [3, 100], [-20, 25], [-30, 32], [-18, 22]];
  man.shift.y = tech.hip - fig.joint(man.world(), 'thigh_r').y;
  for (const side of ['_r', '_l']) {
    const f = tech.feet[side], r = man.foot({ ...f, side, sink: 0.002, start: [f.knee / 2, 4, 0, f.knee, 0, 0, 0], lim });
    log(`нога${side}:`, r.text);
  }
  const c = balance(fig, man.world()), s = fig.joint(man.world(), 'upper_arm_r');
  log(`плечи на ${cm(s.y)} см от пола, центр тяжести z ${c.z.toFixed(3)} (стопы ${tech.feet._r.z} и ${tech.feet._l.z})`);
  return man;
}

/** Кроссовер: рука с постоянным сгибом локтя идёт по широкой дуге от «в стороны» до «вместе перед собой»; трос тянет к ролику. */
export function crossover(fig, log, { tech, rhythm, levels, pulley }) {
  const { grip, offset } = gripFor(fig, tech.handle, tech.slant, log);
  const man = onFeet(fig, { tech, grip, hold: offset, arm: { flexion: 40, abduction: 60, rotation: 0, elbow: tech.elbow, supination: -90 } }, log);
  const sh = fig.joint(man.world(), 'upper_arm_r'), P = V(-pulley.x, pulley.y, pulley.z);
  const d0 = V(...tech.open).normalize(), d1 = V(-tech.gap - sh.x, tech.together.y, tech.together.z).normalize(), e0 = V(...tech.pole[0]).normalize(), e1 = V(...tech.pole[1]).normalize();
  const at = (u, R) => sh.clone().addScaledVector(arc(d0, d1, u), R);
  const goal = (u, R, prev) => {
    const p = at(u, R), c = P.clone().sub(p).normalize();
    // рукоять стоит поперёк троса и поперёк предплечья: тогда скоба проходит по бокам запястья; большой палец сверху
    const across = ({ dir, elbow }) => [dir.dot(c) * 57, dir.dot(p.clone().sub(elbow).normalize()) * 40, Math.max(0, dir.y + 0.2) * 57];
    return { at: p, axis: null, prev, wrist: tech.wrist, rest: (r) => [(r.a.elbow - tech.elbow) * 2, ...elbowTo(r, arc(e0, e1, u), 200), ...across(r)] };
  };
  const girdle = (arm, u) => ({ ...arm, protraction: lerp(tech.scapula[0], tech.scapula[1], u) });
  const solve = (from, u, R, prev, iters) => man.reach(girdle(from, u), (a, [r]) => goal(u, r, prev), { extra: [[R, 0.4, 0.7]], iters });
  let s = solve(man.arm, 0.5, 0.57), prev = s.arm, R = s.extra[0];
  const u0 = rhythm.u(0);
  for (let k = 1; k <= 8; k++) { s = solve(prev, lerp(0.5, u0, k / 8), R, prev); prev = s.arm; R = s.extra[0]; }
  const info = [];
  const frames = man.repeat(rhythm, (time, u) => {
    const r = solve(prev, u, R, prev, 40);
    prev = r.arm; R = r.extra[0];
    const p = at(u, R), w = man.world(prev), e = fig.joint(w, 'forearm_r'), k = fig.joint(w, 'hand_r');
    info.push({ u, p, e, rope: P.distanceTo(p), along: deg(k.clone().sub(e).angleTo(p.clone().sub(P))), arm: prev });
    return { arm: prev, at: p };
  }, log);
  for (const [name, i] of [['руки в стороны', info.reduce((a, b, i) => (b.u < info[a].u ? i : a), 0)], ['руки вместе', info.reduce((a, b, i) => (b.u > info[a].u ? i : a), 0)]]) {
    const f = info[i];
    log(`${name}: рукоять ${f.p.toArray().map((v) => v.toFixed(2)).join(' ')}, локоть ${f.e.toArray().map((v) => v.toFixed(2)).join(' ')}, трос ${cm(f.rope)} см, предплечье и трос расходятся на ${f.along.toFixed(0)}° |`, man.text(f.arm));
  }
  return {
    man, frames, tempo: rhythm,
    extra: { grip: man.grips(frames), levels, gear: [{ kind: 'crossover', pulley: [pulley.x, pulley.y, pulley.z], r: tech.handle, rope: round(Math.min(...info.map((f) => f.rope))) }] },
  };
}
