// Тяги и наклоны, часть четвёртая: сумо с лентами и цепями, широкая постановка, нижние блоки, гудморнинги на цепях и с лентой, нордические сгибания.
import { V, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Body, SIDES, X, Y, along, at, cm, elbowTo, spin } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { gripFor } from './lib/grip.mjs';
import { KNURL, dumbbells } from './lib/elbow.mjs';
import { dress, openHand } from './lib/hands.mjs';
import { LOOSE, crossArms } from './lib/posterior-arms.mjs';
import { headClasp } from './lib/posterior2-prone.mjs';
import { SHAFT, carry, corner, onFeet, pull } from './lib/hinge-bar.mjs';
import { dumbbellGap, hinge } from './lib/deads2-hinge.mjs';
import { overNape } from './lib/deads3-band.mjs';
import { PEGS, banded, caged } from './lib/barsquat.mjs';
import { chains } from './lib/chainbench.mjs';
import { above, mixLeg, onFours, thigh } from './lib/quadruped.mjs';
import { slung, stepped, throughLegs, wayTracks } from './lib/deads4-bands.mjs';
import { calfTop, falling, onKnees } from './lib/deads4-knees.mjs';
import { sliding } from './lib/deads4-bridge.mjs';
import { creased } from './lib/deads4-crease.mjs';
import { alongSpine } from './lib/deads4-spine.mjs';

/** Цикл начинается внизу: это кадр для картинки. */
const FROM_LOW = [{ id: 'touch', dur: 0.5 }, { id: 'up', dur: 1.7 }, { id: 'top', dur: 0.5 }, { id: 'down', dur: 2.1 }];
const BACK = { lower_back: 1, hamstring: 1, gluteus_maximus: 1 }, HELD = { ...BACK, trapezius: 0.35, forearm: 0.35 };
/** Локти прямых рук смотрят назад и чуть в стороны. */
const POLE = [V(-0.55, 0, -0.85), V(-0.45, 0, -0.9)];
/** Спина ровная, шея продолжает её линию. */
const FLAT = { spine: [0, 0, -1, -1, -1], neck: [[-6, 0], [-6, 0], [-6, 0]], girdle: [[10, 0], [-4, -3]], pole: POLE };
const barbell = (...plates) => ({ kind: 'barbell', plates });

/** Становая сумо: стопы очень широко, носки наружу, руки между ног — как в готовой sumo-deadlift. */
const SUMO = { x: 0.38, z: 0, yaw: 38 };
function sumo(fig, log, { plates = [25], rhythm = FROM_LOW, over = [0.02, 0.035] } = {}) {
  const lean = corner(52, 54, 0, 1.4);
  return pull(new Body(fig, { slant: 10 }), log, {
    ...FLAT, feet: SUMO, half: 0.185, floor: 0.225, path: (low) => { const knee = corner(low, 30, 3, 1.4); return (s) => ({ knee: knee(s), lean: lean(s) }); },
    share: 1, over, line: [0.04, 0.05], rhythm: tempo(rhythm), levels: { ...HELD, abductors: 0.6, quadriceps: 0.55 }, gear: () => [barbell(...plates)],
  });
}

const say = (p) => p.toArray().map(cm).join(' ');
/** Наклон без штанги: таз уходит назад ровно настолько, чтобы центр тяжести остался над стопами (ahead — чуть впереди их середины). path(u) → { knee, lean }. */
function bowing(b, { feet, path, ahead = 0, neck = -4 }) {
  const stand = onFeet(b, feet), mid = b.arch(feet) + ahead;
  let hz = 0;
  return (u, times = 6) => {
    const { knee, lean } = path(u);
    b.pitch = lean; b.spine = { flexion: FLAT.spine }; b.neck = { flexion: neck };
    for (let i = 0; i < times; i++) { stand(knee, hz); hz += (mid - b.com().z) * 0.85; }
    return stand(knee, hz);
  };
}
const MAT = { kind: 'mat', width: 0.66, thick: 0.012 };

export const moves = {
  // Стопы широко, ноги почти прямые, таз далеко сзади; блины до пола не доходят
  'n869': (fig, log) => pull(new Body(fig, { slant: 10 }), log, {
    ...FLAT, feet: { x: 0.35, z: 0, yaw: 26 }, half: 0.19, path: (s) => ({ knee: lerp(11, 5, s), lean: lerp(87, 0, s) }),
    share: 0.9, over: [0.01, 0.035], line: [0.03, 0.05], rhythm: tempo(FROM_LOW), levels: { ...HELD, abductors: 0.55 }, gear: () => [barbell(20)],
  }),

  // Ленты с верха рамы помогают у пола, где тяжелее всего
  'n589': (fig, log) => {
    const move = caged(sumo(fig, log), { front: 0.42, rear: -0.72, high: [0.045], stop: 0.165 }, log);
    return banded(move, { x: 0.507, r: 0.0147, ends: [{ y: PEGS.high, z: 0.045, r: PEGS.r + 0.0006 }], tight: 1.04 }, log);
  },

  // Каждая стопа стоит в своей петле, концы петли надеты на гриф по обе стороны голени
  'n806': (fig, log) => stepped(sumo(fig, log, { plates: [20] }), { inner: 0.29, outer: 0.48, foot: SUMO }, log),

  // Цепи перекинуты через концы грифа за блинами: у пола лежат почти целиком
  'n807': (fig, log) => { const move = sumo(fig, log); move.extra.gear.push(chains(move.extra.bar, { x: 0.82, drop: 0 }, log)); return move; },

  // Гриф висит на цепях у живота: каждый повтор начинается с наклона, внизу штанга снова ложится в петли
  'n319': (fig, log) => slung(carry(new Body(fig, { ...gripFor(fig, SHAFT, 30, log), slant: 30 }), log, {
    feet: { x: 0.17, z: 0, yaw: 12 }, half: 0.37, high: -0.03, path: (s) => ({ knee: lerp(19, 6, s), lean: lerp(80, 6, s) }),
    spine: FLAT.spine, neck: FLAT.neck, girdle: [-12, 0], pole: V(-1, -1, -0.4), share: 0.6, over: [0.035, 0.035],
    rhythm: tempo([{ id: 'touch', dur: 0.8 }, { id: 'up', dur: 1.7 }, { id: 'top', dur: 0.5 }, { id: 'down', dur: 2.3 }]), levels: { ...BACK, trapezius: 0.3, abs: 0.3 }, gear: () => [barbell(15)],
  }), {}, log),

  // Спиной к стойке: петля идёт от неё между ног и вокруг шеи, кулаки держат её у груди
  'n37': (fig, log) => {
    const b = new Body(fig, { slant: 0 }), feet = { x: 0.21, z: 0, yaw: 12 }, post = { kind: 'post', x: 0, z: -1.05, r: 0.026, height: 0.75 }, hook = 0.17;
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 3, elevation: 0 });
    const place = bowing(b, { feet, path: (u) => ({ knee: lerp(17, 5, u), lean: lerp(84, 4, u) }), ahead: 0.012 });
    place(1, 14);
    // руки ставятся один раз и дальше едут вместе с грудью
    const turn = spin(X, b.pitch), from = (x, y, z) => V(x, y, z).applyQuaternion(turn), S = b.joint('upper_arm_r').setX(0);
    const fist = S.clone().add(from(-0.098, -0.1, 0.165)), dir = from(0.14, -1, -0.02).normalize(), pole = from(-0.6, -1, -0.1);
    b.aimAt('r', fist.clone().add(from(-0.05, -0.02, -0.02)), pole, 0);
    let e;
    for (let i = 0; i < 3; i++) { e = b.reach('r', (h) => [at(h.hold, fist), along(h.dir, dir), elbowTo(h, pole, 60)], { iters: 200, lim: { hand: [-45, 45] } }); b.mirror('r', ['arm']); }
    const held = b.hand('r').hold;
    log(`кулак у груди: ошибка ${e.error.toFixed(1)}, промах ${(held.distanceTo(fist) * 1000).toFixed(1)} мм, ${b.text()}`);
    const nape = overNape(b, { hold: held, fist: held.clone().addScaledVector(dir, -0.045), top: b.joint('neck_01').add(from(0, 0.03, 0)), width: 0.036 }, log);
    const part = b.patch('путь ленты', /^(pelvis|thigh|spine_0[123])/, (p) => Math.abs(p[0]) < 0.12 && p[1] > 0.55), to = V(-(post.r + 0.003), hook, post.z);
    const way = () => { const h = b.hand('r'), out = h.hold.clone().addScaledVector(h.dir, 0.052), r = throughLegs(b, part, { from: out, to, mid: 0.021 }); return { ...r, points: [h.hold, ...r.points] }; };
    let rest = Infinity, far = 0;
    for (const u of [0, 0.15, 0.3, 0.5, 0.75, 1]) {
      const l = place(u, 14), r = way(), c = b.com();
      rest = Math.min(rest, r.long); far = Math.max(far, r.long);
      log(`${u}: колено ${l[0].knee.toFixed(0)}°, корпус ${b.pitch.toFixed(0)}°, таз ${say(b.hips())}, плечи ${say(b.joint('upper_arm_r'))}, лента ${cm(r.long)} см, у ног на ${cm(r.near)} см, касается тела в ${r.touch} точках: ${r.points.map((p) => `${cm(p.y)}/${cm(p.z)}`).join(' ')}`);
    }
    return cycle(b, log, {
      rhythm: tempo([{ id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.6 }, { id: 'top', dur: 0.5 }, { id: 'down', dur: 2.2 }]), levels: { ...BACK, trapezius: 0.2, abs: 0.3 },
      pose: (u) => { place(u); return { tracks: { ...nape.tracks(b.world()), ...wayTracks('way', way().points) } }; },
      gear: () => [post, nape.gear, { kind: 'longband', track: 'way', count: 15, width: 0.034, thick: 0.004, rest: round(rest / 1.12), post: [hook, post.z, post.r] }],
    });
  },

  // Палка вдоль спины касается крестца, лопаток и затылка: так видно, что наклон идёт только из таза
  'n1380': (fig, log) => {
    const r = 0.0125, b = new Body(fig, { ...gripFor(fig, r, 6, log), slant: 6 });
    b.spine = { flexion: FLAT.spine };
    Object.assign(b.arm.r, { protraction: -4, elevation: 8 }); Object.assign(b.arm.l, { protraction: 2, elevation: -2 });
    const stick = alongSpine(b, { r }, log), place = bowing(b, { feet: { x: 0.13, z: 0, yaw: 8 }, path: (u) => ({ knee: lerp(18, 8, u), lean: lerp(80, 1, u) }), ahead: 0.005, neck: stick.neck });
    place(1, 14);
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { const l = place(u, 14); log(`${u}: колено ${l[0].knee.toFixed(0)}°, корпус ${b.pitch.toFixed(0)}°, таз ${say(b.hips())}, плечи ${say(b.joint('upper_arm_r'))}, колено z ${cm(b.joint('shin_r').z)}, тяжесть ${say(b.com())}`); }
    return cycle(b, log, {
      rhythm: tempo([{ id: 'touch', dur: 0.6 }, { id: 'up', dur: 1.8 }, { id: 'top', dur: 0.5 }, { id: 'down', dur: 2.4 }]), pose: (u) => { place(u); return { tracks: { stick: stick.track() } }; },
      levels: { ...BACK, abs: 0.25 }, gear: () => [{ kind: 'spinestick', r, long: stick.long }],
    });
  },

  // Без веса, ладони на затылке, локти разведены; ноги шире плеч, носки чуть наружу
  'n1272': (fig, log) => {
    const b = new Body(fig);
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: -4, elevation: 4 });
    const place = bowing(b, { feet: { x: 0.34, z: 0, yaw: 22 }, path: (u) => ({ knee: lerp(12, 5, u), lean: lerp(82, 3, u) }), ahead: 0.005, neck: -3 }), hands = headClasp(b, { tip: 4 }, log);
    place(1, 14); hands(undefined, 200);
    const pose = (u, times = 4) => { const l = place(u, times), r = hands(V(-1, 0, -0.05), 40); return { l, r }; };
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { const { l, r } = pose(u, 12); log(`${u}: колено ${l[0].knee.toFixed(0)}°, корпус ${b.pitch.toFixed(0)}°, таз ${say(b.hips())}, локоть ${say(b.joint('forearm_r'))}, кисти мимо на ${r.map((x) => x.off.toFixed(1)).join(' и ')} мм, довёрнуты на ${r.map((x) => x.tilt.toFixed(0)).join(' и ')}°, ${b.text()}`); }
    return cycle(b, log, { rhythm: tempo(FROM_LOW), pose: (u) => { pose(u); return {}; }, levels: { ...BACK, abductors: 0.5, abs: 0.25 }, gear: () => [] });
  },

  // Рукояти нижних блоков по бокам, руки прямые: колени и таз разгибаются вместе
  'n113': (fig, log) => {
    const lean = corner(46, 45, 0, 1.4), knee = corner(100, 42, 4, 1.3), pulley = { x: 0.88, y: 0.17, z: 0.07 };
    return hinge(new Body(fig, { ...gripFor(fig, KNURL, 6, log), slant: 6 }), log, {
      ...FLAT, neck: [[-8, 0], [-7, 0], [-6, 0]], girdle: [[6, -3], [-4, -3]], feet: { x: 0.13, z: 0, yaw: 12 }, path: (s) => ({ knee: knee(s), lean: lean(s) }),
      hand: (s, sh) => ({ x: -lerp(0.345, 0.33, s), z: lerp(0.075, sh.z + 0.02, s), axis: V(-0.05, 0, -1).normalize(), pole: V(-0.3, 0, -0.95) }), gap: dumbbellGap(0.02, 0.002),
      share: 0.5, over: [0.01, 0.03], start: -90, rhythm: tempo(FROM_LOW), levels: { quadriceps: 1, gluteus_maximus: 1, hamstring: 0.55, lower_back: 0.5, trapezius: 0.45, forearm: 0.3 }, grips: 'r',
      gear: (b, frames) => {
        const far = frames.map((f) => b.hand('r', f.world).hold.distanceTo(V(-pulley.x, pulley.y, pulley.z)));
        log(`трос от ролика до рукояти: ${cm(Math.min(...far))}–${cm(Math.max(...far))} см`);
        return [{ kind: 'pulleys', pulley: [pulley.x, pulley.y, pulley.z], r: KNURL, rope: round(Math.min(...far)), picked: 9 }];
      },
    });
  },

  // Стоя на правой ноге: гантель идёт вдоль неё, левая нога и корпус — одна линия, внизу пауза
  'n1470': (fig, log) => {
    const b = new Body(fig, { ...gripFor(fig, KNURL, 6, log), slant: 6 }), H = openHand(fig, LOOSE), T = { thigh: [2, 12], shin: [5, 42], out: [0.35, 0.18] };
    dress(b, { fingers: { ...H.fingers } }, ['l']);
    return hinge(b, log, {
      ...FLAT, neck: [[-4, 0], [-4, 0], [-4, 0]], feet: { x: 0.02, z: 0, yaw: 6 }, path: (s) => ({ knee: lerp(17, 8, s), lean: lerp(85, 2, s) }),
      free: (s) => ({ thigh: { flexion: lerp(...T.thigh, s), abduction: 1 }, shin: { flexion: lerp(...T.shin, s) }, foot: { dorsiflexion: -4 }, toes: { extension: -4 } }),
      one: true, other: (s) => b.aim('l', { u: V(lerp(...T.out, s), -1, -0.09), m: V(0.25, 0, 1), bend: 12, twist: -14 }),
      hand: (s, sh) => ({ x: sh.x - lerp(-0.01, 0.09, s), z: sh.z + lerp(-0.05, 0.02, s), axis: V(-Math.sin(rad(lerp(8, 4, s))), 0, -Math.cos(rad(lerp(8, 4, s)))), pole: V(-0.3, 0, -0.95) }), gap: dumbbellGap(0.065, 0.082), sag: 0,
      share: 0.2, over: [0.035, 0.035], start: -90, rhythm: tempo([{ id: 'touch', dur: 0.8 }, { id: 'up', dur: 1.7 }, { id: 'top', dur: 0.5 }, { id: 'down', dur: 2.3 }]), grips: 'r',
      levels: { 'hamstring@r': 1, 'gluteal@r': 0.85, lower_back: 0.5, 'forearm@r': 0.3, 'calves@r': 0.2 }, gear: dumbbells(16, { only: 'r' }),
    });
  },

  // На четвереньках: гантель зажата в сгибе правого колена, бедро поднимается до уровня спины
  'n1401': (fig, log) => {
    const Q = onFours(fig, log), { b } = Q, r = KNURL, bell = creased(b, { r }), end = { turn: thigh({ back: 88, side: 3 }), knee: 92, ankle: 80 };
    const place = (u, iters = 30) => ({ ...Q.stand({ x: 0.014 * u, knees: ['l'], iters }), ...Q.leg('r', mixLeg(Q.rest('r'), end, u)) });
    for (const u of [0, 0.25, 0.5, 0.75, 1]) { const k = place(u), g = bell(); log(`u ${u}: колено ${k.knee.toFixed(0)}° ${say(b.joint('shin_r'))}, голеностоп ${say(b.joint('foot_r'))}, над ковриком ${above(b, 'r').toFixed(0)} мм, гантель ${say(g.p)}, от сустава ${cm(g.far)} см, ошибка руки ${k.error.toFixed(1)}, колено мимо ${k.off.toFixed(1)} мм`); }
    return cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: 1.0 }, { id: 'down', dur: 1.8 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.5 }]), pose: (u) => { place(u); return { tracks: { bell: bell().track } }; },
      levels: { 'gluteus_maximus@r': 1, 'hamstring@r': 0.55, lower_back: 0.25, abs: 0.25 }, gear: () => [{ ...MAT, width: 0.78, length: 1.74, z: -0.12 }, { kind: 'dumbbell', kg: 8, r }],
    });
  },

  // Спиной к тренажёру: колени на сиденье, голеностопы под валиками; внизу ладони встают на бокс и помогают оттолкнуться
  'n480': (fig, log) => {
    const b = new Body(fig), seat = 0.47, box = 0.42, lean = (u) => lerp(75, 1, u), sink = 0.012;
    b.neck = { flexion: 0 };
    const lay = onKnees(b, { top: seat, ankle: -0.265, sink: [sink, sink + 0.002], hang: 62, lean, half: 0.5 }, log);
    const { pose, rhythm } = falling(b, lay, { floor: box, lean, hand: [0.25, 0.02], D: { down: 2.8, touch: 0.4, up: 1.9, top: 0.5 } }, log);
    lay(0.5);
    const z = lay.ankle.z + 0.07, r = 0.048, top = calfTop(b, z), y = round(top + r - 0.008);
    lay(0); const S = b.joint('upper_arm_r').z;
    log(`валик: верх голени ${cm(top)} см, ось ${cm(y)} ${cm(z)}; бокс до z ${cm(S + 0.2)}`);
    return cycle(b, log, {
      rhythm, pose, levels: { hamstring: 1, gluteal: 0.45, gastrocnemius_medial: 0.3, gastrocnemius_lateral: 0.3, lower_back: 0.3 },
      gear: () => [{ kind: 'latback', machine: { seat, pulley: [2.24, 0.13], roller: [y, round(-z)], bend: [0.35, 16], r: 0.0145, rope: 0.2 }, bar: [2.03, 0.13] }, { kind: 'squatbox', top: box, width: 0.62, depth: 0.42, z: round(S + 0.24) }],
    });
  },

  // На коленях, подъём стоп прижат к коврику: тело от коленей до головы отклоняется назад одной линией
  'n1077': (fig, log) => {
    const b = new Body(fig), T = MAT.thick, lean = (u) => lerp(-46, 0, u);
    b.spine = { flexion: [0, 0, 0, 0, 0] }; b.neck = { flexion: 1 };
    crossArms(fig, b, {
      girdle: { protraction: 16, elevation: 0 },
      hands: { under: { wrist: [0.03, 1.23, 0.275], palm: [0.12, -0.25, -0.96], pole: [-0.5, -1, 0.5] }, over: { wrist: [0.05, 1.255, 0.322], palm: [-0.35, -0.38, -0.88], pole: [-0.5, -1, 0.7] } },
    }, log);
    const lay = onKnees(b, { top: T, ankle: -0.4, lean, half: 1 }, log), calf = b.patch('икра', /^(shin|foot)(_ease\d)?_r/, (p) => p[1] < 0.4), seat = b.patch('ягодицы', /^(pelvis|thigh)/, (p, n) => n[2] < 0 && p[1] > 0.7);
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { const l = lay(u); log(`${u}: корпус ${b.pitch.toFixed(0)}°, колено ${l[0].knee.toFixed(0)}°, таз ${say(b.hips())}, плечи ${say(b.joint('upper_arm_r'))}, ягодицы над ковриком ${cm(b.gap(seat, Y, T))} см, икры ${cm(b.gap(calf, Y, T))}, тяжесть ${say(b.com())}`); }
    return cycle(b, log, {
      rhythm: tempo([{ id: 'touch', dur: 0.6 }, { id: 'up', dur: 1.9 }, { id: 'top', dur: 0.5 }, { id: 'down', dur: 2.9 }]), pose: (u) => { lay(u); return {}; },
      levels: { quadriceps: 1, gluteal: 0.35, abs: 0.25 }, gear: () => [{ ...MAT, length: 1.74, z: -0.36 }],
    });
  },

  // Мостик на лопатках, пятки на скользящих дисках: таз на весу, пятки едут от него и обратно
  'n1510': (fig, log) => {
    const b = new Body(fig), T = MAT.thick, thick = 0.012, { pose, heel } = sliding(b, { floor: T, disc: thick, knee: [28, 104], up: [38, 12], tilt: [14, 23] }, log);
    return cycle(b, log, {
      rhythm: tempo([{ id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.7 }, { id: 'top', dur: 0.6 }, { id: 'down', dur: 2.3 }]), pose: (u) => { pose(u); return { tracks: { glide: [round(heel(u) + 0.02)] } }; },
      levels: { hamstring: 1, gluteal: 0.6, calves: 0.35, lower_back: 0.3 }, gear: () => [{ ...MAT, width: 0.78, length: 1.15, z: 0.13 }, { kind: 'heelgliders', x: 0.125, r: 0.095, thick }],
    });
  },
};
