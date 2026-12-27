// Гимнастический мостик из положения лёжа и поворот грудного отдела у стены.
import { V, deg, lerp, rad, round, tempo } from './kit.mjs';
import { Body, Y, cm } from './body.mjs';
import { cycle } from './cycle.mjs';
import { dress, openHand, planted } from './hands.mjs';
import { minimize } from './solve.mjs';
import { LOOSE } from './posterior-arms.mjs';
import { fromTop } from './situps-floor.mjs';
import { F, MAT, THIGH, armSpan, blend, breath, kneel, legSpan, shinDown, spot3, touches } from './yoga-floor.mjs';
import { wristOf } from './neck-hands.mjs';

/** Плавный ход от 0 до 1 на участке от a до b. */
const part = (u, a, b) => { const x = Math.min(1, Math.max(0, (u - a) / (b - a))); return x * x * (3 - 2 * x); };
/** Число x, при котором растущая функция f равна y. */
const solve = (f, y, lo, hi) => { for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (f(m) < y) lo = m; else hi = m; } return (lo + hi) / 2; };

/** Плавная кривая через равноотстоящие значения; u — от 0 до 1. */
const curve = (v, u) => { const n = v.length - 1, x = Math.min(n - 1e-9, Math.max(0, u * n)), i = Math.floor(x), k = x - i, [a, b, c, d] = [-1, 0, 1, 2].map((j) => v[Math.min(n, Math.max(0, i + j))]); return b + 0.5 * k * (c - a + k * (2 * a - 5 * b + 4 * c - d + k * (3 * (b - c) + d - a))); };

/**
 * Мостик: ладони у ушей и стопы стоят на месте. Верхнее положение находится из того, что почти прямые руки и ноги достают до опоры;
 * между ним и положением лёжа плечи и таз идут каждый своей дорогой: таз первым, плечи следом. u: 1 — наверху, 0 — лёжа на спине.
 */
export function gymBridge(fig, log) {
  const b = new Body(fig), H = openHand(fig, { spread: 5 }), LIE = { spine: [0, 0, 0, 0, 0], elevation: 8 }, TOP = { spine: [-14, -16, -17, -17, -15], elevation: 14, elbow: 6, knee: 20, hip: 23 };
  // наклон шеи по ходу движения, ° (через каждые 0,05): пока таз идёт вверх, затылок лежит на коврике, потом голова отрывается и запрокидывается
  const NOD = [-4, -3, 0, 6, 14, 21, 25, 26, 24, 19, 11, 1, -9, -18, -26, -32, -36, -38.5, -40, -40.8, -41];
  dress(b, H);
  const palm = { p: V(-0.24, F + H.lift, -0.24), q: H.turn(Y, V(-0.22, 0, 1)) }, foot = { x: 0.15, z: 0.82, y: F, yaw: 12 }, back = b.patch('спина и голова', /^(head|neck|spine|scapula|clavicle|pelvis|thigh)/, (p) => p[1] > 0.7), head = b.patch('голова', /^head/), trunk = b.patch('спина', /^(spine|scapula|clavicle|pelvis)/);
  const tilt = (v) => deg(Math.atan2(v.y, -v.z)); // угол направления в плоскости движения: 0 — к голове лежащего, 90 — вверх
  const angles = (u, air = 0) => { const s = part(u, 0.05, 1), n = curve(NOD, u); b.spine = { flexion: blend(LIE.spine, TOP.spine, s).map((v, i) => v + (i > 2 ? air : 0)) }; b.neck = { flexion: [0.32 * n, 0.34 * n, 0.34 * n] }; for (const k of ['r', 'l']) Object.assign(b.arm[k], { protraction: lerp(0, 2, s), elevation: lerp(LIE.elevation, TOP.elevation, s) }); };
  /** Нынешние расстояния рук и ног до опоры и разгибание бедра к тазу (0 — на одной прямой). */
  const now = () => {
    const leg = b.step('r', foot), w = b.world(), hip = b.joint('thigh_r', w), sh = b.joint('upper_arm_r', w);
    return { leg, w, hip, sh, arm: sh.distanceTo(palm.p), far: hip.distanceTo(b.joint('foot_r', w)), ext: tilt(hip.clone().sub(b.joint('shin_r', w))) - tilt(V(0, 1, 0).transformDirection(w[b.id('pelvis')])) };
  };
  const put = ([p, y, z]) => { b.pitch = p; b.shift.y = y / 100; b.shift.z = z / 100; }, at0 = () => [b.pitch, b.shift.y * 100, b.shift.z * 100];
  const fit = (x0, errors) => { const r = minimize(x0, (x) => { put(x); return errors(); }, [], { iters: 60, h: 1e-3 }); put(r.x); return r; };
  // запястье согнуто под прямым углом: увод кисти и скрутка предплечья — один и тот же поворот, поэтому кисть держится без увода
  const pole = (u) => V(-0.25, 1, lerp(-0.3, -0.6, u)), arms = (u, iters = 40) => { const r = planted(b, 'r', { ...palm, pole: pole(u), wrist: -80, k: 25, rest: (h) => h.a.deviation * 0.5, lim: { elbow: [2, 150] } }, { iters }); b.mirror('r', ['arm']); return r; };
  // лопатка поднимается вместе с рукой, поэтому крайние положения находятся по очереди: корпус — рука — корпус
  const lie = () => { b.pitch = -91; b.shift.y -= b.gap(trunk, Y, F) + 0.004; b.shift.z += 0.02 - b.joint('upper_arm_r').z; };
  angles(0); lie(); b.setArm('r', { flexion: 150, abduction: 20, elbow: 100, supination: -100 }); b.aimAt('r', palm.p, pole(0), -10);
  for (let i = 0; i < 4; i++) { arms(0, 120); angles(0); lie(); }
  const low = now(), x0 = at0(), start = structuredClone({ ...b.arm.r, quat: null }), startQ = b.arm.r.quat.clone();
  const E = armSpan(fig, TOP.elbow), L = legSpan(fig, TOP.knee);
  angles(1); b.pitch = -72; b.hipsAt(V(0, 0.71, 0.33)); b.aimAt('r', palm.p, pole(1), -10);
  let r1;
  for (let i = 0; i < 6; i++) { r1 = fit(at0(), () => { const q = now(); return [(q.arm - E) * 1000, (q.far - L) * 1000 + q.leg.miss, (q.ext - TOP.hip) * 2]; }); arms(1, 120); angles(1); }
  const high = now();
  log(`лёжа: таз ${spot3(low.hip)}, плечо ${spot3(low.sh)}; наверху: ошибка ${Math.sqrt(r1.cost).toFixed(2)}, наклон ${b.pitch.toFixed(0)}, таз ${spot3(high.hip)}, плечо ${spot3(high.sh)}, колено ${high.leg.knee.toFixed(0)}°`);
  /** Плечи и таз — на своей дороге: errors для подбора места корпуса. */
  const way = (u) => {
    const y = lerp(low.sh.y, high.sh.y, part(u, 0.2, 1)), z = lerp(low.sh.z, high.sh.z, part(u, 0.25, 1)), hipY = lerp(low.hip.y, high.hip.y, part(u, 0, 0.92));
    return () => { const w = b.world(), h = b.joint('thigh_r', w), q = b.joint('upper_arm_r', w); return [(q.y - y) * 1000, (q.z - z) * 1000, (h.y - hipY) * 1000]; };
  };
  put(x0); b.arm.r = { ...start, quat: startQ }; b.mirror('r', ['arm']);
  const pose = (u, t = 9, iters = 40, times = 2) => {
    let r, arm;
    for (let i = 0; i < times; i++) { angles(u, -0.4 * breath(t)); r = fit(at0(), way(u)); arm = arms(u, iters); }
    const leg = b.step('r', foot);
    b.mirror('r', ['leg']);
    return { r, leg, arm };
  };
  for (const u of [0, 0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1]) {
    const { r, leg, arm } = pose(u, 9, 120, 3), q = now(), chest = tilt(V(0, 1, 0).transformDirection(q.w[b.id('spine_05')])), over = tilt(palm.p.clone().sub(q.sh).setX(0));
    log(`u ${u}: ошибка ${Math.sqrt(r.cost).toFixed(2)}, наклон ${b.pitch.toFixed(0)}, грудь ${chest.toFixed(0)}, таз ${spot3(q.hip)}, плечо ${spot3(q.sh)}, голова ${spot3(b.joint('head'))}, над полом, мм: голова ${(b.gap(head, Y, F) * 1000).toFixed(0)}, спина ${(b.gap(trunk, Y, F) * 1000).toFixed(0)}; колено ${leg.knee.toFixed(0)}° (${leg.miss.toFixed(1)}), бедро назад ${q.ext.toFixed(0)}°, рука за линию груди ${(chest - over).toFixed(0)}°, локоть ${spot3(b.joint('forearm_r'))}; рука: ошибка ${arm.error.toFixed(1)}, доворот ${arm.tilt.toFixed(0)}°, запястье ${wristOf(b, 'r').map((v) => v.toFixed(0)).join('/')}, ${b.text()}`);
  }
  touches(b, log, 'мостик');
  return cycle(b, log, {
    rhythm: tempo([{ id: 'hold', dur: 3 }, { id: 'down', dur: 3 }, { id: 'touch', dur: 0.5 }, { id: 'up', dur: 2.7 }]), pose: (u, t) => { pose(u, t); },
    levels: { lower_back: 1, gluteal: 1, front_deltoids: 0.6, triceps: 0.6, hamstring: 0.4, trapezius_lower: 0.4 }, gear: () => [{ kind: 'mat', ...MAT, width: 0.9, length: 1.75, z: 0.3 }],
  });
}

/**
 * Полувыпад на левом колене левым боком к стене: мяч зажат между коленом передней, правой ноги и стеной, поэтому таз стоит.
 * Правая прямая рука открывается в сторону и назад, за ней поворачиваются грудь и голова; левая остаётся впереди. u: 1 — повёрнут, 0 — руки впереди.
 */
export function wallTurn(fig, log) {
  const b = new Body(fig), WALL = 0.295, R = 0.152, TURN = [2, 6, 11, 13.5, 13.5], ARC = 158, M = { kind: 'mat', ...MAT, width: 0.54, length: 1.35, z: 0.02 };
  dress(b, openHand(fig, LOOSE));
  // ноги и таз неподвижны: левая голень на коврике, правая стопа впереди, оба колена согнуты под прямым углом
  const spot = shinDown(fig, { x: 0.09, z: -0.02 }), a = rad(1.5);
  b.shift.add(V(0.088, spot.K.y + THIGH * Math.cos(a), spot.K.z + THIGH * Math.sin(a)).sub(b.joint('thigh_l')));
  const left = kneel(b, 'l', spot), right = b.step('r', { x: 0.06, z: 0.395, y: F, yaw: 0, pole: V(0.1, 0, 1) });
  // мяч: между внутренней стороной правого колена и стеной, чуть сплющен
  const K = b.joint('shin_r'), P = b.surface(b.patch('колено r', /^(thigh|shin)(_ease\d)?_r/, (p) => p[1] > 0.38 && p[1] < 0.6)), C = V(0, K.y + 0.005, K.z - 0.03);
  let inner = -1;
  for (let i = 0; i < P.length; i += 3) if (Math.hypot(P[i + 1] - C.y, P[i + 2] - C.z) < 0.03) inner = Math.max(inner, P[i]);
  C.x = (inner - 0.006 + WALL) / 2;
  const flat = Math.round((WALL - inner + 0.006) / 2 / R * 1000) / 1000;
  log(`ноги: колени ${left.knee.toFixed(0)}° (мимо ${left.off.toFixed(1)}) и ${right.knee.toFixed(0)}°, таз ${spot3(b.hips())}, правое колено ${spot3(K)}, внутри до ${cm(inner)}, мяч ${spot3(C)}, сжат до ${flat}`);
  /** Прямая рука s: way — угол от «вперёд» наружу, rise — над горизонтом, °; ладонь смотрит внутрь, большой палец вверх. */
  const arm = (s, way, rise, girdle) => {
    const k = s === 'r' ? -1 : 1, w = rad(way), e = rad(rise), d = V(k * Math.sin(w) * Math.cos(e), Math.sin(e), Math.cos(w) * Math.cos(e)), palm = V(-k * Math.cos(w), 0, Math.sin(w));
    Object.assign(b.arm[s], { protraction: girdle[0], elevation: girdle[1] });
    for (let i = 0; i < 2; i++) b.aim(s, { u: d, m: palm.clone().add(Y).normalize(), bend: 5, twist: 45 });
    Object.assign(b.arm[s], { hand: 0, deviation: 0 });
  };
  const pose = (u) => {
    b.spine = { flexion: [0, 0, 0, -1 * u, -1 * u], rotation: TURN.map((v) => -v * u) }; b.neck = { flexion: 0, rotation: -11 * u };
    arm('r', ARC * u, 2 * u, [lerp(10, -17, u), lerp(0, -3, u)]); arm('l', 0, 0, [lerp(10, 15, u), 0]);
    return { tracks: { ball: C.toArray().map((v) => round(v)) } };
  };
  for (const u of [0, 0.5, 1]) { pose(u); log(`u ${u}: правая кисть ${spot3(b.joint('hand_r'))}, левая ${spot3(b.joint('hand_l'))}, плечи ${spot3(b.joint('upper_arm_r'))} | ${spot3(b.joint('upper_arm_l'))}, ${b.text('r')} | ${b.text('l')}, до стены ${cm(WALL + b.gap(b.patch('левый бок', /_l$/), V(-1, 0, 0), 0))} см`); }
  touches(b, log, 'на колене');
  return cycle(b, log, {
    rhythm: fromTop(0.8, 2.4, 0.5, 2.6), pose, gear: () => [{ kind: 'wall', x: WALL, z: 0.1, turn: -90, width: 1.5, height: 1.55 }, { kind: 'kneeball', r: R, flat }, M],
    levels: { 'external_oblique@l': 1, 'internal_oblique@r': 1, lower_back: 0.8, 'rhomboids@r': 0.6, 'trapezius_middle@r': 0.6, 'deltoid_posterior@r': 0.5 },
  });
}
