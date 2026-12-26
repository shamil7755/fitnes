// Тренажёры для ног с рычагом: ось рычага проходит через оба колена, поэтому валик всё движение лежит на одном месте голени.
// Углы ног и рычага — φ, ° от +z вверх: 0 — вперёд, 90 — вверх, −90 — вниз, 180 — назад.
import * as THREE from 'three';
import { V, deg, rad, round } from './kit.mjs';
import { X, Y, along, at, cm, elbowTo, spin, toLine } from './body.mjs';
import { cycle } from './cycle.mjs';
import { root } from './solve.mjs';

/** Направление φ в плоскости yz. */
export const ray = (phi) => V(0, Math.sin(rad(phi)), Math.cos(rad(phi)));

const basis = (a, b) => { const x = a.clone().normalize(), y = b.clone().addScaledVector(x, -b.dot(x)).normalize(); return new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)); };
const turned = (from, to) => new THREE.Quaternion().setFromRotationMatrix(to.clone().multiply(from.clone().invert()));

/**
 * Правая нога (левая — отражение): бедро смотрит под углом thigh, колено согнуто на bend °, и ось колена стоит точно вдоль x.
 * foot — стопа к голени: + носок на себя; yaw — носок наружу; toes — пальцы на себя. twist — сколько разворота стопы берёт на себя голень, °.
 */
export function legAt(b, { thigh, bend, foot = 0, yaw = 9, toes = 0, twist = 0 }) {
  const { rig } = b, J = (n) => rig.joints[b.id(n)], hip = J('thigh_r'), knee = J('shin_r'), e = knee.dof.find(([n]) => n === 'flexion')[1];
  const pelvis = new THREE.Quaternion().setFromRotationMatrix(b.world()[hip.parent]);
  const Q = turned(basis(e, knee.offset), basis(X, ray(thigh)));
  const Qs = Q.clone().multiply(rig.compose(knee.i, { flexion: bend, rotation: twist }));
  // стопа: как у стоящего человека, вместе с голенью повёрнута вокруг x
  const w = b.fig.pose({}).world, a = b.fig.joint(w, 'foot_r'), t = b.fig.joint(w, 'toes_r'), out = deg(Math.atan2(a.x - t.x, t.z - a.z));
  const q = spin(X, -(thigh - bend + 90) - foot).multiply(spin(Y, out - yaw));
  b.leg.r = { thigh: { quat: pelvis.invert().multiply(Q) }, shin: { flexion: bend, rotation: twist }, foot: { quat: Qs.invert().multiply(q) }, toes: { extension: toes } };
  b.mirror('r', ['leg']);
}

/** Колено правой ноги в мире и направление её голени в плоскости yz. */
export function kneeOf(b, world = b.world()) { const k = b.joint('shin_r', world); return { k, d: b.joint('foot_r', world).sub(k).setX(0).normalize() }; }

const SHANK = /^(shin|foot|toes)(_ease\d)?_r/;
/**
 * Валик поперёк голени: at — сколько от колена вдоль голени, r — радиус, press — насколько он вдавлен в кожу, front — спереди голени или сзади.
 * Возвращает, где он относительно оси колена: arm — расстояние, phi — направление.
 */
export function rollerOn(b, { at, r, press, front }) {
  const { k, d } = kneeOf(b), n = V(0, d.z, -d.y).multiplyScalar(front ? 1 : -1), P = b.surface(b.patch('shank', SHANK)); // n — от голени к валику
  let m = 0.1;
  const c = V(0, 0, 0), put = () => c.copy(k).setX(0).addScaledVector(d, at).addScaledVector(n, m);
  for (let i = 0; i < 40; i++) { put(); const { gap } = toLine(P, V(-0.17, c.y, c.z), V(-0.01, c.y, c.z)); m += r - press - gap; if (Math.abs(gap - r + press) < 1e-5) break; }
  put();
  const v = c.clone().sub(k).setX(0);
  return { arm: v.length(), phi: deg(Math.atan2(v.y, v.z)), c };
}
/** Сколько валик в точке c не достаёт до кожи голени (минус — вдавлен), м. */
export const rollerGap = (b, c, r, world) => toLine(b.surface(b.patch('shank', SHANK), world), V(-0.17, c.y, c.z), V(-0.01, c.y, c.z)).gap - r;

/** Угол рычага для приложения: 0 — отвесно вниз, вперёд — плюс, радианы. */
export const leverOf = (phi) => round(rad(phi + 90), 1e5);
/** Кисти на неподвижных рукоятях: p — место правой, axis — от большого пальца к мизинцу, pole — куда смотрит локоть. Левая — отражение. */
export function holdOn(b, { p, axis, pole, twist = 0, wrist = 0, lim }, log) {
  const s = b.joint('upper_arm_r'), w = p.clone().addScaledVector(s.clone().sub(p).normalize(), 0.075);
  b.aimAt('r', w, pole, twist);
  let e;
  for (let i = 0; i < 3; i++) e = b.reach('r', (h) => [at(h.hold, p), along(h.dir, axis), elbowTo(h, pole, 160)], { wrist, iters: 120, lim: { hand: [-32, 32], ...lim } });
  b.mirror('r', ['arm']);
  const h = b.hand('r');
  log?.(`руки: рукоять ${p.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, ошибка ${e.error.toFixed(2)}, ${b.text()}`);
  return e;
}

/**
 * Тренажёр сидя. seat — сиденье и спинка (как Seat в machines.ts, но длину сиденья считает эта функция: до колена не доходит edge, м); sink, spine, neck — посадка (см. Body.lie).
 * thigh — куда смотрят бёдра, °; bend — сгиб колена [мышцы растянуты, конец усилия], foot — стопа на себя, ° [так же]. roller — валик на голени (rollerOn).
 * hand — рукояти: x — от середины, ahead — впереди тазобедренного сустава, up — на сколько ° приподнят передний конец, elbow — сгиб локтя (по нему находится высота). hold — подушка над бёдрами: at — сколько от её середины до колена, deep — ширина вдоль бедра, press — насколько прижата.
 */
export function seated(b, log, { seat: S, sink, spine, neck, thigh, bend, foot, yaw = 9, twist = 0, toes = 4, edge, roller, hand, hold, rhythm, levels, curl = false }) {
  const mix = ([p, q], u) => p + (q - p) * u, legs = (u) => legAt(b, { thigh, bend: mix(bend, u), foot: mix(foot, u), yaw, toes, twist });
  b.spine = { flexion: spine };
  for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: hand.girdle[0], elevation: hand.girdle[1] });
  for (let i = 0; i < 4; i++) { legs(0); b.lie({ top: S.top, width: S.width, sink, tilt: S.tilt, seat: S.rise, head: neck }); }
  const { k } = kneeOf(b), hips = b.hips(), n = V(0, Math.cos(rad(S.rise)), -Math.sin(rad(S.rise))), d = V(0, S.top, b.hinge).dot(n), long = round((k.z - edge - b.hinge) / Math.cos(rad(S.rise)), 1e3);
  // бёдра лежат на сиденье до самого края: насколько продавлена подушка по длине
  const P = b.surface(b.patch('under', /^(thigh|pelvis)/));
  const press = [0.04, 0.1, 0.16, 0.22, 0.28].map((z) => { let m = Infinity; for (let v = 0; v < P.length; v += 3) if (Math.abs(P[v + 2] - hips.z - z) < 0.02) m = Math.min(m, P[v + 1] * n.y + P[v + 2] * n.z - d); return cm(-m); });
  log(`сидит: таз ${cm(hips.y)} см, сгиб сиденья z ${b.hinge.toFixed(3)}, колени ${cm(k.y)} см от пола, z ${k.z.toFixed(3)}, плечи ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}; подушка под бёдрами продавлена на ${press.join(', ')} см`);

  // валик: место на голени находится один раз, дальше он ходит вместе с ней
  const on = rollerOn(b, roller), lever = (u) => leverOf(on.phi + bend[0] - mix(bend, u));
  const low = (u) => { legs(u); const P = b.surface(b.patch('soles', /^(foot|toes)/)); let m = Infinity; for (let i = 1; i < P.length; i += 3) m = Math.min(m, P[i]); return m; };
  log(`валик: ${cm(on.arm)} см от оси, рычаг ${deg(lever(0)).toFixed(0)}° → ${deg(lever(1)).toFixed(0)}°, стопы над полом ${[0, 0.5, 1].map((u) => cm(low(u))).join(' → ')} см`);

  // рукояти: высота — по сгибу локтя
  legs(0);
  const axis = ray(hand.up).negate(), pole = V(-0.45, 0, -1), place = (y) => V(-hand.x, y, hips.z + hand.ahead);
  let y = b.joint('upper_arm_r').y - 0.5;
  for (let i = 0; i < 8; i++) { holdOn(b, { p: place(y), axis, pole, twist: hand.twist, wrist: hand.wrist }); y += (hand.elbow - b.arm.r.elbow) * 0.002; }
  const p = place(round(y, 1e3));
  holdOn(b, { p, axis, pole, twist: hand.twist, wrist: hand.wrist }, log);

  // подушка над бёдрами: ложится на них сверху у самых коленей
  let lap = null;
  if (hold) {
    const T = b.surface(b.patch('lap', /^(thigh|shin)/)), z = k.z - hold.at, top = (at) => { let m = -Infinity; for (let v = 0; v < T.length; v += 3) if (Math.abs(T[v + 2] - at) < 0.012) m = Math.max(m, T[v + 1]); return m; };
    const d = hold.deep * 0.36, [y0, y1] = [top(z - d), top(z + d)], tilt = deg(Math.atan2(y1 - y0, 2 * d)); // наклон — как у самих бёдер
    lap = [round(Math.max((y0 + y1) / 2, top(z)) - hold.press), round(z), round(tilt, 10)];
    log(`подушка над бёдрами: низ на ${cm(lap[0])} см, z ${lap[1].toFixed(3)}, наклон ${tilt.toFixed(1)}°`);
  }
  return swing(b, log, {
    legs, k, on, lever, roller, p, rhythm, levels,
    gear: { kind: 'legseat', ...(curl ? { curl } : {}), seat: { top: S.top, z: round(b.hinge), width: S.width, thick: S.thick, tilt: S.tilt, back: S.back, seat: long, rise: S.rise }, axle: [round(k.y), round(k.z)], arm: round(on.arm), roller: roller.r, from: lever(0), hand: [hand.x, p.y, round(p.z), hand.up], grip: hand.r, ...(lap ? { hold: lap } : {}) },
  });
}

/** Повтор: двигаются только голени вместе с рычагом. Проверяет, что валик не ползёт по голени. */
function swing(b, log, { legs, k, on, lever, roller, p, rhythm, levels, gear }) {
  const res = cycle(b, log, { rhythm, levels, pose: (u) => { legs(u); return { at: { r: p }, tracks: { lever: lever(u) } }; }, gear: () => [gear] });
  const gaps = res.frames.map((f, i) => { const a = res.extra.lever[i], c = V(0, k.y - Math.cos(a) * on.arm, k.z + Math.sin(a) * on.arm); return -rollerGap(b, c, roller.r, f.world) * 1000; });
  log(`валик вдавлен в голень на ${Math.min(...gaps).toFixed(1)}…${Math.max(...gaps).toFixed(1)} мм`);
  return res;
}

/**
 * Тренажёр лёжа лицом вниз, головой к +z. Скамья — две подушки «домиком»: сгиб под тазом на высоте top, slope — их наклон вниз [к голове, к коленям], °. Место сгиба находится само: где сходятся плоскости, на которых лежат грудь и бёдра.
 * sink — насколько вдавлены грудь и бёдра, м; width — ширина подушек; edge — сколько подушки не доходят [до плеч, до оси колен], м. hand — рукояти: x, ahead — впереди плеч, up, elbow (как в seated).
 */
export function prone(b, log, { top, slope: [c1, c2], sink, width, thick, edge, spine, neck, bend, foot, yaw = 9, twist = 0, toes = 4, roller, hand, rhythm, levels }) {
  const thigh = 180 + c2, mix = ([p, q], u) => p + (q - p) * u, legs = (u) => legAt(b, { thigh, bend: mix(bend, u), foot: mix(foot, u), yaw, toes, twist });
  const n1 = V(0, Math.cos(rad(c1)), Math.sin(rad(c1))), n2 = V(0, Math.cos(rad(c2)), -Math.sin(rad(c2))), t1 = V(0, -n1.z, n1.y), t2 = V(0, n2.z, -n2.y), w = width[0] / 2;
  const chest = b.patch('ribs', /^(spine|scapula|clavicle)/, (p, n) => n[2] > 0.2 && p[1] > 1.1 && Math.abs(p[0]) < w), belly = b.patch('belly', /^(pelvis|spine_0[12])/, (p, n) => n[2] > 0.2 && p[1] > 0.84 && p[1] < 1.05 && Math.abs(p[0]) < w), quads = b.patch('quads', /^thigh/, (p, n) => n[2] > 0.2 && p[1] < 0.72);
  b.spine = { flexion: spine }; b.neck = { flexion: neck };
  for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: hand.girdle[0], elevation: hand.girdle[1] });
  let p0 = -8;
  for (let i = 0; i < 4; i++) { p0 = root((p) => { b.pitch = 90 + c1 + p; return b.gap(chest, n1, 0) - b.gap(belly, n1, 0); }, p0, p0 + 3); b.pitch = 90 + c1 + p0; legs(0); }
  b.hipsAt(V(0, 0, 0));
  const d1 = Math.min(b.gap(chest, n1, 0), b.gap(belly, n1, 0)) + sink[0], d2 = b.gap(quads, n2, 0) + sink[1], det = n1.y * n2.z - n1.z * n2.y, A = V(0, (d1 * n2.z - n1.z * d2) / det, (n1.y * d2 - n2.y * d1) / det);
  b.shift.y += top - A.y; A.y = top;
  const { k } = kneeOf(b), sh = b.joint('upper_arm_r'), long = [sh.clone().sub(A).dot(t1) - edge[0], k.clone().sub(A).dot(t2) - edge[1]].map((v) => round(v, 1e3));
  const on = rollerOn(b, roller), lever = (u) => leverOf(on.phi + bend[0] - mix(bend, u)), head = b.surface(b.patch('skull', /^head/)), feet = b.patch('soles', /^(foot|toes)/);
  let far = -Infinity, low = Infinity;
  for (let i = 0; i < head.length; i += 3) far = Math.max(far, head[i + 2]);
  for (const u of [0, 0.25, 0.5]) { legs(u); const P = b.surface(feet); for (let i = 1; i < P.length; i += 3) low = Math.min(low, P[i]); }
  legs(0);
  log(`лежит: сгиб скамьи ${cm(A.y)} см, z ${A.z.toFixed(3)}, корпус наклонён на ${b.pitch.toFixed(1)}°, колени ${cm(k.y)} см от пола, z ${k.z.toFixed(3)}, плечи ${sh.toArray().map(cm).join(' ')}, макушка z ${far.toFixed(3)}, стопы не ниже ${cm(low)} см`);
  log(`валик: ${cm(on.arm)} см от оси, рычаг ${deg(lever(0)).toFixed(0)}° → ${deg(lever(1)).toFixed(0)}°`);
  const axis = ray(hand.up).negate(), place = (y) => V(-hand.x, y, sh.z + hand.ahead);
  let y = sh.y - 0.42;
  for (let i = 0; i < 10; i++) { holdOn(b, { p: place(y), axis, pole: hand.pole, twist: hand.twist, wrist: hand.wrist }); y += (hand.elbow - b.arm.r.elbow) * 0.002; }
  const p = place(round(y, 1e3));
  holdOn(b, { p, axis, pole: hand.pole, twist: hand.twist, wrist: hand.wrist }, log);
  return swing(b, log, {
    legs, k, on, lever, roller, p, rhythm, levels,
    gear: { kind: 'legbench', top, z: round(A.z), chest: [long[0], width[0], c1], thighs: [long[1], width[1], c2], thick, axle: [round(k.y), round(k.z)], arm: round(on.arm), roller: roller.r, from: lever(0), hand: [hand.x, p.y, round(p.z), hand.up], grip: hand.r, head: round(far) },
  });
}
