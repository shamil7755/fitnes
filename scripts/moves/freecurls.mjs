// Подъёмы гантелей и EZ-штанги на бицепс: варианты упражнений из biceps.mjs. Плечо стоит, работает локоть; меняются хват, опора и наклон.
import { V, lerp, rad, round, s5, tempo } from './lib/kit.mjs';
import { Body, SIDES, Z, cm, flip, flipQ, taking } from './lib/body.mjs';
import { gripFor } from './lib/grip.mjs';
import { elbowOnly, ezAxis, ezBar, inclineGear, kneeling, onBench, sit, square, stand } from './lib/base.mjs';
import { cycle } from './lib/cycle.mjs';
import { KNURL, dumbbells, elbows } from './lib/elbow.mjs';
import { dress, openHand, planted } from './lib/hands.mjs';
import { root } from './lib/solve.mjs';
import { STANCE } from './biceps.mjs';
import { SITTING } from './pec-deck.mjs';

const CURL = [{ id: 'top', dur: 0.45 }, { id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.25 }, { id: 'up', dur: 1.3 }];
const LEVELS = { biceps_brachii_long: 1, biceps_brachii_short: 1, brachialis: 0.7, brachioradialis: 0.4 };
const HAMMER = { biceps_brachii_long: 1, biceps_brachii_short: 0.8, brachialis: 1, brachioradialis: 0.85 };
/** Скамья под гантели — такая же, как в подъёме гантелей на наклонной скамье. */
const BENCH = { top: 0.41, width: 0.27, thick: 0.07, tilt: 56, back: 0.88, seat: 0.36, rise: 4 };
/** Плечо: насколько отведено в сторону и подано вперёд. */
const hang = (side, fore) => V(-side, -1, fore).normalize();
/** Плавно от 0 до 1, пока x идёт от a до b. */
const ease = (x, a, b) => s5(Math.min(1, Math.max(0, (x - a) / (b - a))));
/** Внизу ладони смотрят друг на друга, на подъёме (сгиб локтя от from до to) разворачиваются вверх. */
const palmsUp = (bend, from = 22, to = 100) => lerp(2, 88, ease(bend, from, to));
/** Хват гантели: slant — насколько наискось рукоять лежит в ладони. */
const held = (fig, slant, log) => ({ ...gripFor(fig, KNURL, slant, log), slant });
const curls = (fig, log, set) => elbows(fig, log, { rhythm: tempo(CURL), levels: LEVELS, grips: 'r', ...set });

/**
 * Лечь грудью на наклонную подушку, которая поднимается вперёд: edge — её верхний край, slope — наклон к полу, °, length — сколько подушки ниже края.
 * over — на сколько плечевые суставы выше края (вдоль подушки). Наклон таза подбирается: грудь и живот прижаты одинаково.
 */
function chestOn(b, { edge, slope, width, length }, { over, sink = 0.014, spine = 0, neck = 0 }, log) {
  const a = rad(slope), n = V(0, Math.cos(a), -Math.sin(a)), d = V(0, Math.sin(a), Math.cos(a));
  const part = b.patch('front', /^(pelvis|spine|scapula|clavicle)/, (p, k) => k[2] > 0.2 && Math.abs(p[0]) < width / 2);
  const above = (from, to) => { // насколько тело выше подушки на отрезке от from до to ниже плеч
    const P = b.surface(part), s = b.joint('upper_arm_r');
    let low = Infinity;
    for (let i = 0; i < P.length; i += 3) {
      const down = (s.y - P[i + 1]) * d.y + (s.z - P[i + 2]) * d.z;
      if (down > Math.max(from, over) && down < Math.min(to, over + length)) low = Math.min(low, (P[i + 1] - edge.y) * n.y + (P[i + 2] - edge.z) * n.z);
    }
    return low;
  };
  const lay = (lean) => {
    b.pitch = 90 - slope + lean;
    for (let i = 0; i < 3; i++) { b.shift.addScaledVector(d, over - b.joint('upper_arm_r').sub(edge).dot(d)); b.shift.addScaledVector(n, -sink - above(0, 1)); }
  };
  b.spine = { ...b.spine, flexion: spine }; b.neck = { ...b.neck, flexion: neck };
  const lean = root((v) => { lay(v); return (above(0, 0.27) - above(0.33, 0.5)) * 100; }, 0, 3, 1e-3, 12);
  lay(lean);
  const s = b.joint('upper_arm_r');
  log(`грудью на подушке: наклон таза ${b.pitch.toFixed(1)}°, плечи ${s.toArray().map(cm).join(' ')}, над подушкой на ${cm(s.clone().sub(edge).dot(n))} см, таз ${b.hips().toArray().map(cm).join(' ')}`);
  return { n, d };
}

/** Подушка под плечом правой руки: её плоскость касается руки снизу там, где подушка есть (ниже края на edge от сустава). poses — положения руки, для которых это верно. */
function padUnder(b, slope, edge, poses) {
  const a = rad(slope), n = V(0, Math.cos(a), Math.sin(a)), d = V(0, -Math.sin(a), Math.cos(a)), part = b.patch('arm', /^(upper_arm|forearm|radius).*_r$/);
  const S = b.joint('upper_arm_r');
  let low = Infinity;
  for (const p of poses) {
    elbowOnly(b, 'r', p);
    const P = b.surface(part);
    for (let k = 0; k < P.length; k += 3) if (P[k + 1] * d.y + P[k + 2] * d.z > S.dot(d) + edge) low = Math.min(low, P[k + 1] * n.y + P[k + 2] * n.z);
  }
  return { top: S.clone().setX(0).addScaledVector(d, edge).addScaledVector(n, low + 0.008 - S.dot(n)), n, d };
}

export const moves = {
  // Как подъём на наклонной скамье, но ладони всё время смотрят друг на друга
  'incline-hammer-curl': (fig, log) => {
    const b = onBench(new Body(fig, held(fig, 6, log)), { bench: BENCH, sink: { hips: 0.012, back: 0.01, head: 0.004, seat: 0.016 }, spine: [-1, -1, 0, 1, 1], head: 3, feet: { x: 0.14, z: 0.7, yaw: 9 } }, log);
    const u = hang(0.16, 0), m = square(u, V(-0.15, 0, 1));
    return curls(fig, log, {
      b, arm: (k) => ({ u, m, bend: lerp(8, 122, k), twist: 4, wrist: 0 }), levels: HAMMER,
      gear: (body, frames) => [...dumbbells(10)(body, frames), { ...inclineGear(body, BENCH), kind: 'curlincline' }],
    });
  },

  // Гантель идёт наискось к противоположному плечу, ладонь повёрнута к телу
  'cross-body-hammer-curl': (fig, log) => {
    const b = stand(new Body(fig, held(fig, 6, log)), STANCE, log);
    const rhythm = taking([{ id: 'up', dur: 1.3 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 1.8 }, { id: 'touch', dur: 0.1 }], { first: 1 });
    return curls(fig, log, {
      b, rhythm, turns: true, grips: 'rl', levels: HAMMER,
      arm: (k) => { const u = hang(lerp(0.2, 0.04, k), lerp(0.03, 0.46, k)); return { u, m: square(u, V(lerp(0, 1.12, k), 0, 1)), bend: lerp(12, 106, k), twist: lerp(4, 20, k), wrist: 0 }; },
      gear: (body, frames) => dumbbells(12, { spinL: body.upright('l', frames[0].world) })(body, frames),
    });
  },

  // Вверх — ладонями вверх, наверху кисти разворачиваются, вниз — ладонями вниз
  'zottman-curl': (fig, log) => {
    const b = stand(new Body(fig, held(fig, 10, log)), STANCE, log), u = hang(0.2, 0.04), m = square(u, Z), OVER = -80;
    const rhythm = tempo([{ id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.3 }, { id: 'top', dur: 1.2 }]);
    const twist = (bend, t) => {
      const p = rhythm.phases.find((q) => t < q.to - 1e-6) ?? rhythm.phases.at(-1);
      if (p.id === 'down') return lerp(2, OVER, ease(bend, 16, 52)); // у бёдер ладони снова смотрят друг на друга
      return p.id === 'top' ? lerp(88, OVER, ease(t - p.from, 0.12, 1.12)) : palmsUp(bend);
    };
    const arm = (k, t) => { const bend = lerp(13, 125, k), w = twist(bend, t); return { u, m, bend, twist: w, wrist: Math.min(0, w * 0.1) }; };
    b.aim('r', arm(1, 0));
    let worst = 0;
    const res = cycle(b, log, {
      rhythm, grips: 'r', levels: { ...LEVELS, brachioradialis: 1, forearm: 0.55 }, gear: (frames) => dumbbells(12)(b, frames),
      pose: (k, t) => { worst = Math.max(worst, elbowOnly(b, 'r', arm(k, t)).error); b.mirror('r', ['arm']); },
    });
    log(`самая большая ошибка подбора ${worst.toFixed(1)}`);
    return res;
  },

  // Спина прижата к почти отвесной спинке: корпусом не помочь
  'seated-dumbbell-curl': (fig, log) => {
    const seat = { ...BENCH, width: 0.3, tilt: 80, back: 0.68, rise: 0 };
    const b = onBench(new Body(fig, held(fig, 12, log)), { bench: seat, sink: SITTING.sink, spine: SITTING.spine, head: -3, feet: { x: 0.14, z: 0.43, yaw: 9 } }, log), u = hang(0.2, 0.02), m = square(u, V(-0.16, 0, 1));
    return curls(fig, log, {
      b, arm: (k) => { const bend = lerp(10, 128, k); return { u, m, bend, twist: palmsUp(bend, 38, 122), wrist: 2 }; },
      gear: (body, frames) => [...dumbbells(10)(body, frames), { ...inclineGear(body, seat), kind: 'curlseat' }],
    });
  },

  // Обе руки сразу, ладони всё время смотрят вперёд и вверх
  'dumbbell-curl': (fig, log) => {
    const b = stand(new Body(fig, held(fig, 12, log)), STANCE, log), u = hang(0.2, 0.05), m = square(u, V(-0.12, 0, 1));
    return curls(fig, log, { b, arm: (k) => ({ u, m, bend: lerp(14, 128, k), twist: 88, wrist: 2 }), gear: dumbbells(12) });
  },

  // Грудь на спинке, колени на сиденье: руки висят отвесно, раскачаться нельзя
  'prone-incline-curl': (fig, log) => {
    const bench = { ...BENCH, tilt: 45 }, a = rad(bench.tilt), rise = rad(bench.rise), hinge = V(0, bench.top, 0), b = new Body(fig, held(fig, 12, log));
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 10, elevation: 2 });
    b.setArms({ flexion: 45, abduction: 6, elbow: 10, supination: -10 });
    chestOn(b, { edge: hinge.clone().add(V(0, Math.sin(a), Math.cos(a)).multiplyScalar(bench.back)), slope: bench.tilt, width: bench.width, length: bench.back }, { over: 0, spine: [0, -1, -1, -1, 0], neck: [-5, -5, -5] }, log);
    // колено лежит на сиденье, голень — вдоль него, стопа свисает за край
    const up = V(0, Math.cos(rise), Math.sin(rise)), back = V(0, Math.sin(rise), -Math.cos(rise)), H = b.joint('thigh_r'), K = V(-0.082, 0, 0), thigh = H.distanceTo(b.joint('shin_r')), high = H.clone().sub(hinge).dot(up) - 0.038;
    K.add(hinge).addScaledVector(up, 0.038).addScaledVector(back, H.clone().sub(hinge).dot(back) + Math.sqrt(thigh ** 2 - high ** 2 - (H.x - K.x) ** 2));
    const leg = b.legTo('r', { p: K.clone().addScaledVector(back, 0.399).addScaledVector(up, -0.012), q: kneeling(fig, 34), pole: V(0, -1, 0.5) });
    b.mirror('r', ['leg']);
    log(`колено ${b.joint('shin_r').toArray().map(cm).join(' ')} (задумано ${K.toArray().map(cm).join(' ')}), сгиб ${leg.knee.toFixed(0)}°, не хватает ${leg.miss.toFixed(0)} мм`);
    const u = hang(0.1, 0), m = square(u, V(-0.08, 0, 1));
    return curls(fig, log, {
      b, arm: (k) => ({ u, m, bend: lerp(8, 126, k), twist: 88, wrist: 2 }),
      gear: (body, frames) => [...dumbbells(8)(body, frames), { ...bench, kind: 'curlincline', z: 0, turned: true }],
    });
  },

  // Грудь и живот на подушке скамьи Скотта с обратной стороны, руки висят перед её верхним краем
  'spider-curl': (fig, log) => {
    const pad = { slope: 47, width: 0.56, length: 0.38, thick: 0.045 }, edge = V(0, 0.835, 0), b = new Body(fig, { slant: 14 }), G = { x: 0.221, y: -0.026, slope: 0.4727 };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 10, elevation: 2 });
    b.setArms({ flexion: 45, abduction: 4, elbow: 14, supination: -20 });
    chestOn(b, { edge, ...pad }, { over: 0.225, sink: 0.012, spine: [0, -1, -1, -1, 0], neck: [-6, -6, -6] }, log);
    // носки упираются в пол, колени почти прямые
    const toes = (z) => b.steps({ x: 0.12, z, yaw: 7, heel: 46 })[0];
    let far = b.hips().z - 0.8, near = b.hips().z - 0.2;
    for (let i = 0; i < 20; i++) { const z = (far + near) / 2; if (toes(z).knee > 7) near = z; else far = z; }
    const leg = toes(near);
    log(`стопы на носках: z ${near.toFixed(3)}, колени ${leg.knee.toFixed(0)}°, не хватает ${leg.miss.toFixed(0)} мм`);
    const u = hang(0.08, 0.02), m = square(u, Z), out = (bend) => V(0, Math.sin(rad(bend)), Math.cos(rad(bend)));
    const spec = (k) => { const bend = lerp(12, 124, k), o = out(bend + 3); return { u, m, bend, twist: 65, axis: ezAxis(o, G.slope), half: G.x, wrist: 2, o }; };
    return curls(fig, log, {
      b, grips: '', arm: spec, track: ({ hold }, k) => ({ bar: ezBar(hold, spec(k).o, G.y).map((v) => round(v)) }),
      gear: () => [{ kind: 'ezbar', plates: [5] }, { kind: 'curlpreacher', seat: [0.43, -0.287], pad: [edge.y, 0], ...pad }],
    });
  },

  // Плечо лежит на подушке, другая ладонь упирается в неё же
  'one-arm-preacher-curl': (fig, log) => {
    const slope = 47, seat = 0.43, b = sit(new Body(fig, held(fig, 12, log)), { top: seat, z: 0, lean: 13, spine: [2, 2, 2, 2, 2], neck: [-3, -3, -3], feet: { x: 0.21, z: 0.31, yaw: 16 } }, log);
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 21, elevation: 3 });
    // плечо чуть круче подушки: у локтя рука тоньше, и так она лежит на подушке вся
    const steep = rad(slope + 11), u = V(0, -Math.sin(steep), Math.cos(steep)), m = square(u, V(0, 1, 0.35)), arm = (k) => ({ u, m, bend: lerp(22, 130, k), twist: 88, wrist: 2 });
    b.aim('r', arm(1));
    const { top, n, d } = padUnder(b, slope, 0.168, [1, 0.8, 0.6, 0.4, 0.2, 0.1, 0].map(arm)), S = b.joint('upper_arm_l');
    log(`подушка: верхний край ${cm(top.y)} см от пола, z ${top.z.toFixed(3)}; левое плечо ${S.toArray().map(cm).join(' ')}`);
    // свободная ладонь — на подушке, пальцы внутрь и вниз по скату
    const H = openHand(fig, { spread: 4 }, log), p = top.clone().addScaledVector(d, 0.17).addScaledVector(n, H.lift - 0.004).setX(0.2), dir = d.clone().multiplyScalar(0.75).add(V(-0.66, 0, 0)), pole = V(1, 0.1, -0.35);
    dress(b, H, ['l']);
    b.aimAt('l', p, pole, -80);
    const rest = planted(b, 'l', { p, q: flipQ(H.turn(n, flip(dir))), pole, wrist: -10 });
    log(`свободная рука: ошибка ${rest.error.toFixed(1)}, кисть довёрнута на ${rest.tilt.toFixed(0)}°, локоть ${b.joint('forearm_l').toArray().map(cm).join(' ')}, ${b.text('l')}`);
    return curls(fig, log, {
      b, only: true, arm, near: (at) => { const v = b.hand('r', at(0).world).hold.sub(top); log(`внизу гантель над плоскостью подушки на ${cm(v.dot(n) - 0.058)} см, до её нижнего края ${cm(0.38 - v.dot(d))} см`); }, levels: Object.fromEntries(Object.entries(LEVELS).map(([k, v]) => [k + '@r', v])),
      gear: (body, frames) => [...dumbbells(10, { only: 'r' })(body, frames), { kind: 'preacher', seat: [seat, -0.02], pad: [round(top.y), round(top.z)], slope, width: 0.56, length: 0.38, thick: 0.045 }],
    });
  },
};
