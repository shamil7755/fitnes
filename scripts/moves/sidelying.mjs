// Упражнения лёжа на боку: махи и приведения, ракушка, копенгагенская планка, растяжка.
import * as THREE from 'three';
import { V, deg, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Body, Y, cm, flip, flipQ, xyz } from './lib/body.mjs';
import { ring, strap } from './lib/bands-ring.mjs';
import { cycle } from './lib/cycle.mjs';
import { planted } from './lib/hands.mjs';
import { layPalm, tangent } from './lib/neck-hands.mjs';
import { skull } from './lib/neck-skull.mjs';
import { armPart, forearm, handPart, lowest } from './lib/prone.mjs';
import { minimize } from './lib/solve.mjs';
import { lay, slide, touch } from './lib/stretch-touch.mjs';
import { into } from './lib/stretch2-skin.mjs';
import { F, HOLD, breath, floorText, leg, legAlong, legDown, lieOnArm, lieOnElbow, matGear, palmAhead, palmOnHip, partOf, ray, shellLeg, stacked } from './lib/sidelying.mjs';

/** Подъём с короткой паузой наверху; t = 0 — наверху. */
const REP = tempo([{ id: 'top', dur: 0.5 }, { id: 'down', dur: 2 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.3 }]);

/** Ракушка; band — петля над коленями. */
function shell(fig, log, { open, band }) {
  const b = new Body(fig), low = () => legDown(b, { ahead: 3, bend: 88, foot: 0 });
  lieOnElbow(b, { legs: () => { low(); b.leg.r = structuredClone({ thigh: { flexion: 45 }, shin: { flexion: 88 }, foot: {}, toes: {} }); } }, log);
  const up = shellLeg(b), closed = band ? 9 : 7, put = (up(closed), palmOnHip(b, {}, log)), loop = band && strap('knee', ['r', 'l'].map((s) => ring(b, s, 'thigh', { above: 0.085 })), { width: 0.05, tight: 1.15 });
  for (const phi of [closed, open / 2, open]) { const r = up(phi); log(`раскрыто на ${phi}°: колени ${xyz(b.joint('shin_r'))} | ${xyz(b.joint('shin_l'))}, сгиб ${r.knee.toFixed(0)}°, стопы: зазор ${(stacked(b, partOf(b, 'стопа r'), partOf(b, 'стопа l')) * 1000).toFixed(1)} мм, бёдра ${(stacked(b, partOf(b, 'бедро r'), partOf(b, 'бедро l')) * 1000).toFixed(1)} мм; ${floorText(b)}`); }
  const res = cycle(b, log, {
    rhythm: REP, levels: { 'gluteus_medius@r': 1, 'gluteus_maximus@r': band ? 0.8 : 0.6, 'deep_hip_rotators@r': 0.8, 'piriformis@r': 0.8, 'gluteus_minimus@r': 0.6, 'obliques@l': 0.25 },
    pose: (u) => { up(lerp(closed, open, u)); put(); return band ? { tracks: loop.tracks(b.world()) } : {}; },
    gear: (_, tracks) => [matGear(0.05, 1.6), ...(band ? [loop.gear(tracks, log)] : [])],
  });
  if (band) loop.drift(res.frames, log);
  return res;
}

/** Направление между a и b по кратчайшей дуге. */
const arc = (a, b, k) => { const u = a.clone().normalize(), v = b.clone().normalize(), w = u.angleTo(v); return u.multiplyScalar(Math.sin((1 - k) * w)).addScaledVector(v, Math.sin(k * w)).divideScalar(Math.sin(w)); };
const THIGH = 0.4223, SHIN = 0.3995;
/** Нижняя нога для растяжки: согнута под прямым углом и лежит впереди, чтобы тело не качалось. */
const anchor = (b) => legDown(b, { ahead: 17, bend: 90 });
/** Оси бедра или стопы в мире: наружу, назад, вниз (как у стоящего человека). */
const axesOf = (b, name) => { const m = b.world()[b.id(name)], v = (x, y, z) => V(x, y, z).transformDirection(m); return { out: v(-1, 0, 0), back: v(0, 0, -1), front: v(0, 0, 1), down: v(0, -1, 0) }; };

/** Не заходят ли части тела друг в друга, мм (минус — внутри). */
const skinText = (b, pairs) => 'кожа, мм: ' + pairs.map(([x, y]) => `${x}/${y} ${into(b, partOf(b, x), partOf(b, y)).mm.toFixed(0)}`).join(', ');

export const moves = {
  // Нижняя нога согнута для опоры, верхняя прямая поднимается вверх; таз и корпус стоят
  'side-leg-raise': (fig, log) => {
    const b = new Body(fig), low = () => legDown(b, { ahead: 22, bend: 75 }), high = (u) => legAlong(b, 'r', { dir: ray(lerp(1, -1, u), lerp(-3, 40, u)), foot: 4 });
    lieOnArm(b, { legs: () => { low(); high(0); } }, log);
    const put = palmAhead(b, {}, log);
    for (const u of [0, 1]) { high(u); log(`${u}: ${floorText(b)}`); }
    return cycle(b, log, {
      rhythm: REP, levels: { 'gluteus_medius@r': 1, 'gluteus_minimus@r': 1, 'tensor_fasciae_latae@r': 0.5, 'gluteus_maximus@r': 0.35 },
      pose: (u) => { high(u); put(); }, gear: () => [matGear(0.12, 2)],
    });
  },

  // Верхняя нога согнута и стоит стопой перед нижней; прямая нижняя нога поднимается
  'side-lying-adduction': (fig, log) => {
    const b = new Body(fig), rest = () => legDown(b, { ahead: 1, bend: 3, foot: 2 }), over = () => b.step('r', { x: 0.17, z: -0.3, y: F, yaw: 78, pole: V(-0.35, 1, 0.1) });
    lieOnArm(b, { legs: () => { rest(); over(); } }, log);
    const put = palmAhead(b, {}, log);
    rest();
    const d = b.joint('foot_l').sub(b.joint('thigh_l')).normalize(), low = deg(Math.asin(d.y)), high = low + 14;
    const lift = (u) => legAlong(b, 'l', { dir: ray(1, lerp(low, high, u)), foot: 2 });
    for (const u of [0, 1]) { lift(u); const l = over(); log(`${u}: голеностоп ${xyz(b.joint('foot_l'))}, верхнее колено ${l.knee.toFixed(0)}° ${xyz(b.joint('shin_r'))}, не достаёт ${l.miss.toFixed(1)}; ${floorText(b)}`); }
    return cycle(b, log, {
      rhythm: REP, levels: { 'adductor_longus@l': 1, 'adductor_magnus@l': 1, 'adductor_brevis@l': 1, 'gracilis@l': 1, 'pectineus@l': 0.7 },
      pose: (u) => { lift(u); over(); put(); }, gear: () => [matGear(0.12, 2)],
    });
  },

  // Обе ноги чуть впереди корпуса; верхняя идёт вперёд с двойной пульсацией, потом назад, всё время на высоте таза
  'pilates-side-kick': (fig, log) => {
    const b = new Body(fig), low = () => legDown(b, { ahead: 24, bend: 3, foot: -20 }), RHYTHM = tempo([{ id: 'top', dur: 1 }, { id: 'down', dur: 1.7 }, { id: 'touch', dur: 0.25 }, { id: 'up', dur: 1.55 }]);
    // u = 1 — нога впереди, 0 — позади; носок тянется назад и вперёд сокращён
    const kick = (u) => legAlong(b, 'r', { dir: ray(lerp(-14, 72, u), 1), bend: 3, foot: lerp(-42, 2, u), pole: ray(lerp(-14, 72, u) + 90) });
    lieOnArm(b, { legs: () => { low(); kick(0.4); } }, log);
    const put = palmAhead(b, {}, log), sp = b.spine.side_bend;
    for (const u of [0, 0.5, 1]) { kick(u); log(`${u}: стопа ${xyz(b.joint('foot_r'))}, ноги: зазор ${(stacked(b, partOf(b, 'голень r'), partOf(b, 'голень l')) * 1000).toFixed(0)} мм; ${floorText(b)}`); }
    return cycle(b, log, {
      rhythm: RHYTHM, levels: { 'gluteus_medius@r': 1, 'gluteus_minimus@r': 1, 'gluteus_maximus@r': 0.6, 'iliacus@r': 0.5, 'psoas_major@r': 0.5, 'tensor_fasciae_latae@r': 0.5 },
      pose: (u, t) => { const x = t; kick(u - (x < 1 ? 0.16 * Math.sin(Math.PI * x) ** 2 : 0)); b.spine.side_bend = sp; put(); },
      gear: () => [matGear(0.12, 2)],
    });
  },

  // На предплечье, колени согнуты, стопы вместе: верхнее колено раскрывается
  'clamshell': (fig, log) => shell(fig, log, { open: 46 }),
  // То же с петлёй над коленями: в нижнем положении колени чуть врозь, чтобы резина была натянута
  'band-clamshell': (fig, log) => shell(fig, log, { open: 40, band: true }),

  // На предплечье, верхняя нога внутренней стороной стопы лежит на скамье, нижняя висит под ней; отдых — опустить таз на коврик
  'copenhagen-plank': (fig, log) => {
    const UPPER = 0.2708, TOP = 0.43, b = new Body(fig), E = V(0.09, F + 0.043, 0.45), W = V(0, F + 0.036, 0), out = V(-Math.cos(rad(15)), 0, Math.sin(rad(15)));
    lieOnElbow(b, {}, log); // кулак, плечи и поворот тела — как в опоре на предплечье
    b.neck = { flexion: 0 };
    const on = fig.select(/^(shin(_ease\d)?|foot|toes)_r$/, (p) => p[1] < 0.16), hip = b.patch('hip', /^(pelvis|thigh)(_ease\d)?(_l)?$/, (p) => p[0] > 0.1), sole = partOf(b, 'стопа l');
    const forward = () => { const y = W.y; W.copy(E).addScaledVector(out, Math.sqrt(0.2476 ** 2 - (E.y - y) ** 2)).setY(y); };
    forward();
    let toe = 20, air = 0, x = [86, 0, 0], mark = null, low = null;
    const put = ([roll, lean, open], bend) => {
      b.roll = roll;
      b.spine = { flexion: [1, 1, -air / 2, -air, -air], side_bend: [-0.22, -0.2, -0.17, -0.12, -0.05].map((k) => k * bend) };
      b.neck = { flexion: air * 0.8, side_bend: 0.05 * bend };
      b.leg.r = { thigh: { flexion: 0, abduction: open }, shin: { flexion: 2 }, foot: { quat: new THREE.Quaternion().setFromAxisAngle(Y, rad(toe)) }, toes: {} };
      const was = b.joint('upper_arm_l');
      b.shift.add(V(E.x, E.y + UPPER * 0.999 * Math.cos(rad(lean)), E.z - UPPER * Math.sin(rad(lean)))).sub(was);
    };
    /** Стопа лежит на скамье на своём месте, таз — на высоте high (null — тело прямое). */
    const place = (u, high) => {
      const bend = 26 * (1 - u);
      const s = minimize(x, (v) => { put(v, bend); const w = b.world(); return [(b.gap(on, Y, TOP - 0.01, w)) * 1000, mark === null ? v[1] * 10 : (b.joint('foot_r', w).z - mark) * 1000, high === null ? v[2] * 10 : (b.hips(w).y - high) * 1000]; }, [[55, 125], [-40, 40], [-20, 40]], { h: 0.02, iters: 20 });
      x = s.x; put(x, bend);
      return Math.sqrt(s.cost);
    };
    const under = (y) => { const h = b.joint('thigh_l'); let a = Math.asin((y + 0.05 - h.y) / 0.82); for (let i = 0; i < 4; i++) { legAlong(b, 'l', { dir: V(0, Math.sin(a), -Math.cos(a)), foot: 0, turn: 20 }); a += (y - lowest(b, sole)) / 0.82; } return legAlong(b, 'l', { dir: V(0, Math.sin(a), -Math.cos(a)), foot: 0, turn: 20 }); };
    const prop = (iters) => forearm(b, 'l', { elbow: E, wrist: W, turn: -100 }, { iters });
    for (let i = 0; i < 6; i++) { place(1, null); prop(80); E.y -= lowest(b, armPart(b, 'l')) - F + 0.005; W.y -= lowest(b, handPart(b, 'l')) - F + 0.002; forward(); }
    // внутренний край стопы лежит на скамье весь — от пятки до большого пальца
    const a = fig.joint(fig.pose({}).world, 'foot_r'), heel = fig.select(/^foot_r$/, (p) => p[2] < a.z + 0.01), tip = fig.select(/^(foot|toes)_r$/, (p) => p[2] > a.z + 0.1);
    for (let i = 0; i < 6; i++) { place(1, null); toe += deg(Math.asin((lowest(b, tip) - lowest(b, heel)) / 0.17)); }
    log(`стопа на скамье повёрнута на ${toe.toFixed(1)}°, пятка и носок над подушкой: ${((lowest(b, heel) - TOP) * 1000).toFixed(0)} и ${((lowest(b, tip) - TOP) * 1000).toFixed(0)} мм`);
    place(1, null); prop();
    mark = b.joint('foot_r').z; const high = b.hips().y;
    under(0.12);
    log(`планка: крен ${x[0].toFixed(1)}°, таз ${xyz(b.hips())}, плечо ${xyz(b.joint('upper_arm_r'))}, стопа на скамье ${xyz(b.joint('foot_r'))}, нижняя ${xyz(b.joint('foot_l'))}`);
    const hand = palmOnHip(b, {}, log);
    low = high;
    for (let i = 0; i < 12; i++) { const h = high + (low - high) * (i + 1) / 12; place(1 - (i + 1) / 12, h); }
    for (let i = 0; i < 6; i++) { low -= lowest(b, hip) - F + 0.006; const e = place(0, low); under(0.065); log(`отдых: таз ${cm(low)} см, ошибка ${e.toFixed(1)}, крен и отклонения ${x.map((v) => v.toFixed(1)).join(' ')}, бедро до коврика ${((lowest(b, hip) - F) * 1000).toFixed(1)} мм`); }
    for (let i = 0; i <= 12; i++) { place(i / 12, lerp(low, high, i / 12)); prop(30); hand(30); }
    const zc = round(mark + 0.02);
    return cycle(b, log, {
      rhythm: HOLD, levels: { 'adductor_longus@r': 1, 'adductor_magnus@r': 1, 'adductor_brevis@r': 1, 'gracilis@r': 1, 'pectineus@r': 0.7, 'obliques@l': 0.6, rectus_abdominis: 0.35, 'gluteus_medius@l': 0.3, 'deltoid_lateral@l': 0.3 },
      pose: (u, t) => { air = 0.4 * breath(t); place(u, lerp(low, high, u)); prop(25); place(u, lerp(low, high, u)); under(lerp(0.065, 0.12, u)); hand(25); },
      gear: () => [{ kind: 'bench', top: TOP, width: 0.29, length: 1.1, thick: 0.075, from: -0.55, alone: true, at: [0.02, zc, 90] }, matGear(round(zc + 0.27 + 0.65), 1.3)],
    });
  },

  // Нижняя нога согнута впереди, рука держит верхнюю ногу сзади под коленом и тянет колено к плечу
  'side-groin-stretch': (fig, log) => {
    const b = new Body(fig), way = [[V(-0.82, 0.38, 0.3), V(-0.42, -0.25, -0.88)], [V(-0.44, 0.6, 0.66), V(-0.62, -0.2, -0.75)]];
    const knee = (u) => { const d = arc(way[0][0], way[1][0], u), s = arc(way[0][1], way[1][1], u); return leg(b, 'r', { p: b.joint('thigh_r').addScaledVector(d, THIGH).addScaledVector(s, SHIN), pole: d, foot: -14 }); };
    lieOnArm(b, { legs: () => { anchor(b); knee(0.6); } }, log);
    knee(1);
    // ладонь лежит на бедре сзади-сбоку, пальцы заходят назад и чуть к тазу
    const { out, back } = axesOf(b, 'thigh_r'), k = b.joint('shin_r'), h = b.joint('thigh_r'), away = h.clone().sub(k).normalize(), on = rad(75), tilt = rad(35);
    const n = back.clone().multiplyScalar(Math.cos(on)).addScaledVector(out, Math.sin(on)), dir = back.clone().multiplyScalar(Math.sin(on)).addScaledVector(out, -Math.cos(on)).multiplyScalar(Math.cos(tilt)).addScaledVector(away, Math.sin(tilt)), pole = V(0.3, 1, 0.3);
    const held = lay(b, 'r', { host: /^(thigh|shin)(_ease\d)?_r$/, hold: 'thigh_r', to: h.lerp(k, 0.74).addScaledVector(n, 0.07), n, dir, thumb: [0, 40, 8], flex: [22, 34], pole, wrist: 0 }, log);
    const pull = (u, iters = 30) => { Object.assign(b.arm.r, { protraction: lerp(22, 8, u) }); return touch(b, 'r', held, { pole, iters }); };
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { const l = knee(u), r = pull(u, 80); log(`${u}: колено ${l.knee.toFixed(0)}° ${xyz(b.joint('shin_r'))}, стопа ${xyz(b.joint('foot_r'))}, рука: ошибка ${r.error.toFixed(1)}, доворот ${r.tilt.toFixed(0)}°, ${b.text('r')}, до места ${(b.joint('hand_r').distanceTo(held.follow().p) * 1000).toFixed(1)} мм`); }
    for (let i = 0; i <= 8; i++) { knee(i / 8); pull(i / 8); if (i % 4 === 0) log(`${i / 8}: ${skinText(b, [['предплечье r', 'бедро r'], ['предплечье r', 'голень r'], ['плечо r', 'бедро r'], ['бедро r', 'рёбра'], ['плечо r', 'голень r'], ['кисть r', 'голень r']])}`); }
    return cycle(b, log, {
      rhythm: HOLD, levels: { 'adductor_longus@r': 1, 'adductor_magnus@r': 1, 'adductor_brevis@r': 1, 'gracilis@r': 1, 'gluteus_maximus@r': 0.4 },
      pose: (u, t) => { const v = u - 0.04 * breath(t); knee(v); pull(v); }, gear: () => [matGear(0.18)],
    });
  },

  // Нижняя нога согнута впереди, верхняя рука держит стопу сзади; бедро уходит назад, пятка — к ягодице
  'side-quad-stretch': (fig, log) => {
    const b = new Body(fig);
    const bend = (u) => { const a = lerp(2, -12, u), k = lerp(148, 138, u), d = ray(a, 1), s = ray(a - k, 0); return leg(b, 'r', { p: b.joint('thigh_r').addScaledVector(d, THIGH).addScaledVector(s, SHIN), pole: d, foot: lerp(-34, -40, u), toes: -6 }); };
    lieOnArm(b, { spine: -3.5, neck: 4, legs: () => { anchor(b); bend(0.6); } }, log);
    bend(1);
    // ладонь обнимает стопу сбоку у голеностопа, пальцы заходят на подъём и под свод
    const { out, down } = axesOf(b, 'foot_r'), a = b.joint('foot_r'), t = b.joint('toes_r'), toe = t.clone().sub(a).normalize(), top = down.clone().negate().addScaledVector(toe, down.dot(toe)).normalize(), on = rad(78);
    const n = top.clone().multiplyScalar(Math.cos(on)).addScaledVector(out, Math.sin(on)), across = top.clone().multiplyScalar(Math.sin(on)).addScaledVector(out, -Math.cos(on)), pole = V(0.8, 0.8, 0.15);
    Object.assign(b.arm.r, { protraction: -16, elevation: -8 });
    const held = lay(b, 'r', { host: /^(foot|toes|shin(_ease\d)?)_r$/, hold: 'foot_r', to: a.clone().lerp(t, 0.2).addScaledVector(n, 0.04), n, dir: across, thumb: [0, 40, 8], flex: [30, 40], pole, wrist: 0 }, log);
    const pull = (u, iters = 30) => { Object.assign(b.arm.r, { protraction: lerp(-14, -18, u), elevation: -8 }); return touch(b, 'r', held, { pole, iters }); };
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { const l = bend(u), r = pull(u, 80); log(`${u}: колено ${l.knee.toFixed(0)}° ${xyz(b.joint('shin_r'))}, стопа ${xyz(b.joint('foot_r'))}, плечо ${xyz(b.joint('upper_arm_r'))}, рука: ошибка ${r.error.toFixed(1)}, доворот ${r.tilt.toFixed(0)}°, ${b.text('r')}, до места ${(b.joint('hand_r').distanceTo(held.follow().p) * 1000).toFixed(1)} мм`); }
    for (let i = 0; i <= 8; i++) { bend(i / 8); pull(i / 8); if (i % 4 === 0) log(`${i / 8}: ${skinText(b, [['голень r', 'бедро r'], ['стопа r', 'таз'], ['предплечье r', 'таз'], ['предплечье r', 'рёбра'], ['кисть r', 'голень r'], ['кисть r', 'таз'], ['бедро r', 'бедро l']])}`); }
    return cycle(b, log, {
      rhythm: HOLD, levels: { 'rectus_femoris@r': 1, 'vastus_lateralis@r': 1, 'vastus_medialis@r': 1, 'vastus_intermedius@r': 1, 'iliacus@r': 0.5, 'psoas_major@r': 0.5 },
      pose: (u, t) => { const v = u - 0.04 * breath(t); bend(v); pull(v); }, gear: () => [matGear(0.18)],
    });
  },

  // Стоя: правая рука скользит по бедру и держит корпус, левая кисть за головой, корпус наклоняется вправо
  'standing-side-stretch': (fig, log) => {
    const b = new Body(fig), S = skull(fig), feet = { x: 0.2, z: 0, yaw: 14 }, B = { az: 128, y: 0.055, turn: 74 };
    const palm = layPalm(fig, S.sd, { at: S.at(B.az, B.y), dir: tangent(B.az, B.turn), spread: [-2, -0.5, 1, 2] }, log);
    let air = 0;
    const body = (u) => {
      const k = u - 0.03 * air;
      b.roll = lerp(0, -5, k); b.pitch = 2;
      b.spine = { flexion: [0, 0, -air * 0.4, -air * 0.4, 0], side_bend: [-6, -7, -7, -6, -4].map((v) => v * k) }; b.neck = { flexion: 1, side_bend: -2.5 * k };
      Object.assign(b.arm.l, { protraction: -6, elevation: lerp(10, 14, k) }); Object.assign(b.arm.r, { protraction: 6, elevation: lerp(-2, 6, k) });
      b.hipsAt(V(0, 0.857, 0));
      let l;
      for (let i = 0; i < 5; i++) { l = b.steps(feet); const c = b.com(); b.shift.x -= c.x; b.shift.z += b.arch(feet) - c.z; }
      return b.steps(feet);
    };
    const head = (iters = 40) => {
      const m = b.world()[S.joint], p = flip(palm.p).applyMatrix4(m), q = new THREE.Quaternion().setFromRotationMatrix(m), pole = V(1, 0.25, 0.1).applyQuaternion(q);
      q.multiply(flipQ(palm.q));
      return planted(b, 'l', { p, q, pole, wrist: -20, k: 60 }, { iters });
    };
    body(0);
    b.fingers.l = palm.fingers;
    b.setArm('l', { flexion: 40, abduction: 100, rotation: 0, elbow: 120, supination: -90 });
    b.aimAt('l', flip(palm.p).applyMatrix4(b.world()[S.joint]), V(1, 0.3, 0.1), -60);
    let r = head(200);
    log(`кисть за головой: ошибка ${r.error.toFixed(1)}, доворот ${r.tilt.toFixed(0)}°, ${b.text('l')}`);
    const host = /^(thigh(_ease\d)?_r|shin_ease\d_r|pelvis)$/, pole = V(-0.9, 0.2, -0.6);
    const lean = (u, k) => { // ладонь на бедре: k — место от таза до колена
      body(u);
      const h = b.joint('thigh_r'), kn = b.joint('shin_r'), n = V(-0.55, 0.12, 0.85).normalize();
      return lay(b, 'r', { host, hold: 'thigh_r', to: h.lerp(kn, k).addScaledVector(n, 0.075), n, dir: V(0.25, -1, 0.2), thumb: [0, 34, 8], flex: [12, 18], pole, wrist: -30, lim: { hand: [-75, 40] } }, log);
    };
    b.setArm('r', { flexion: 20, abduction: 12, rotation: 0, elbow: 25, supination: -80 });
    const ends = [lean(0, 0.2), lean(1, 0.52)];
    const arms = (u, iters = 30) => touch(b, 'r', slide(b, ends, u, { host }), { pole, iters, wrist: -30 });
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { const l = body(u), a = arms(u, 80), h = head(80); log(`${u}: колени ${l.map((e) => e.knee.toFixed(0)).join(' и ')}°, таз ${xyz(b.hips())}, плечи ${xyz(b.joint('upper_arm_r'))}, правая: ошибка ${a.error.toFixed(1)}, доворот ${a.tilt.toFixed(0)}°, ${b.text('r')}; левая: ${h.error.toFixed(1)}, ${h.tilt.toFixed(0)}°, ${b.text('l')}`); }
    for (let i = 0; i <= 8; i++) { body(i / 8); arms(i / 8); head(); if (i % 4 === 0) log(`${i / 8}: ${skinText(b, [['предплечье r', 'таз'], ['предплечье r', 'рёбра'], ['предплечье r', 'бедро r'], ['кисть l', 'голова'], ['предплечье l', 'голова'], ['плечо l', 'голова']])}`); }
    return cycle(b, log, {
      rhythm: HOLD, levels: { 'external_oblique@l': 1, 'internal_oblique@l': 1, 'latissimus_dorsi@l': 0.6, 'quadratus_lumborum@l': 0.6 },
      pose: (u, t) => { air = breath(t); body(u); arms(u); head(); }, gear: () => [],
    });
  },
};
