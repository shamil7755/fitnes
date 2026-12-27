// Вис на прямых руках: колени вверх и вбок с разворотом таза, прямые ноги к перекладине с паузой, раскачивание «маятник».
import * as THREE from 'three';
import { Body, SIDES, along, at, cm, elbowTo, flip, toLine, xyz } from './body.mjs';
import { BAR, held } from './calpull.mjs';
import { OVER, legs } from './hang.mjs';
import { legBy, sum } from './hanglegs.mjs';
import { girdle, hangCycle, hanging } from './hangs.mjs';
import { V, deg, lerp, rad } from './kit.mjs';
import { clock, ease, film, mirrored } from './pushfloor.mjs';
import { minimize } from './solve.mjs';

const UP = V(0, 1, 0), turnOf = (m) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(m));
const own = (s, v) => (s === 'r' ? v : flip(v));
/** Прямые руки на перекладине, каждая сама по себе: на сколько вдоль way кисти не достают до неё (d > 0 — тело слишком высоко). */
function hands(b, half, { way = UP, pole, straight, iters }) {
  return Object.fromEntries(SIDES.map((s) => {
    const P = own(s, V(-half, BAR.height, 0)), q = V(0, 0, 0), e = b.reach(s, (h, [d]) => [at(h.hold, q.copy(P).addScaledVector(way, d)), along(h.dir, own(s, OVER)), elbowTo(h, own(s, pole), 160), (h.a.elbow - straight) * 3], { extra: [[0, -0.4, 0.4]], iters, lim: { hand: [-40, 40] } });
    return [s, { d: e.extra[0], error: e.error }];
  }));
}
/** Поставить руки перед началом виса. */
function hangUp(b) {
  for (const s of SIDES) b.aim(s, { u: own(s, V(-0.25, 1, 0.05)).normalize(), m: own(s, V(1, 0, 0)), bend: 8, twist: 0 });
  b.shift.y = BAR.height - 0.59 - b.joint('upper_arm_r').y;
}

/**
 * Колени вверх и вбок: таз подкручивается и поворачивается к одной руке, грудь почти на месте. turn — поворот поясницы и груди вместе, °; bend — наклон таза к рёбрам этой стороны, °;
 * aim — куда в плане смотрят колени, °; thigh, knee — [внизу, наверху]; time — отрезки половины повтора, она начинается наверху с левой стороны (так поворот лучше виден на картинке), вторая половина — отражение.
 */
export function kneeTwist(fig, log, { half = 0.29, turn = 32, bend = 11, aim = 40, thigh = [3, 106], knee = [8, 106], follow = 5, straight = 6, bow = [[1, 8], [1, 8], [0, 6], [0, 4], [0, 2]], time, levels, gear }) {
  const b = new Body(fig, held(fig, 15, log)), c = clock(time), pole = V(-1, 0, 0.25), id = b.id('spine_05'), rest = turnOf(fig.pose({}).world[id]);
  const place = (u, side, times = 3, iters = 30) => { // side: 1 — вправо, −1 — влево
    const k = u * side, share = [0.24, 0.24, 0.22, 0.18, 0.12];
    b.spine = { flexion: bow.map(([a, z]) => lerp(a, z, u)), rotation: share.map((v) => v * turn * k), side_bend: [0.28, 0.28, 0.24, 0.14, 0.06].map((v) => -v * bend * k) };
    b.neck = { flexion: lerp(-1, 2, u), rotation: (follow * k) / 3 };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(4, 1, u), elevation: lerp(6, 1, u) });
    let e;
    for (let i = 0; i <= times; i++) {
      // грудь висит посередине между кистями: чуть наклонена вперёд и следом за тазом поворачивается на несколько градусов
      const want = new THREE.Quaternion().setFromEuler(new THREE.Euler(rad(lerp(1, 5, u)), rad(-follow * k), 0, 'YXZ')).multiply(rest);
      const r = new THREE.Euler().setFromQuaternion(want.multiply(turnOf(b.world()[id]).invert()).multiply(b.turn()), 'YXZ');
      b.yaw = deg(r.y); b.pitch = deg(r.x); b.roll = -deg(r.z);
      for (const s of SIDES) legBy(b, s, { swing: lerp(...thigh, u), knee: lerp(...knee, u), to: -aim * k, close: lerp(0.6, 0.4, u), point: lerp(32, 20, u) });
      e = hands(b, half, { pole, straight, iters });
      b.shift.y -= (e.r.d + e.l.d) / 2;
      if (i === times) break;
      b.shift.x -= (b.joint('upper_arm_r').x + b.joint('upper_arm_l').x) / 2; b.shift.z -= b.com().z;
    }
    return e;
  };
  hangUp(b);
  for (const [u, side] of [[0, 1], [0, 1], [0.25, 1], [0.5, 1], [0.75, 1], [1, 1], [1, 1]]) {
    const e = place(u, side, 6, 80), t = b.joint('thigh_l').sub(b.joint('thigh_r')), h = b.surface(b.patch('колени', /^shin/, (p) => p[1] > 0.4));
    let near = Infinity;
    for (let i = 0; i < h.length; i += 3) near = Math.min(near, -h[i]);
    log(`${u}: плечи ${xyz(b.joint('upper_arm_r'))} | ${xyz(b.joint('upper_arm_l'))}, таз ${xyz(b.hips())} повёрнут на ${deg(Math.atan2(t.z, t.x)).toFixed(0)}°, крен таза ${deg(Math.asin(-t.y / t.length())).toFixed(0)}°, колени ${xyz(b.joint('shin_r'))} | ${xyz(b.joint('shin_l'))}, руки прямые: ошибка ${e.r.error.toFixed(1)} ${e.l.error.toFixed(1)}, разница ${((e.r.d - e.l.d) * 1000).toFixed(1)} мм, центр тяжести ${cm(b.com().x)} ${cm(b.com().z)}, ${b.text()}`);
  }
  for (const u of [0.75, 0.5, 0.25]) place(u, 1, 4, 60);
  for (const u of [0, 0.25, 0.5, 0.75, 1]) place(u, -1, 4, 60);
  const now = (t) => { const p = c.k(t), u = p.id === 'top' ? 1 : p.id === 'down' ? 1 - ease(p.x, 0, 1) : p.id === 'up' ? ease(p.x, 0, 1) : 0; return [u, p.id === 'up' ? 1 : -1]; };
  return film(b, log, { dur: c.total, phases: [...c.phases, ...c.phases], levels, pose: (t) => { place(...now(t)); }, rest: (f) => [...f, ...f.map((x) => mirrored(fig, x))], gear: () => gear });
}

/** Прямые ноги к перекладине и пауза с дыханием: носки остаются на ней и на вдохе, и на выдохе. pause — сколько длится пауза, с; bow — сгибы спины [внизу, наверху]. */
export function toesHold(fig, log, { half = 0.32, straight = 6, pause, rhythm: R, bow = [[1, 13], [1, 12], [0, 10], [0, 8], [0, 5]], knee = [5, 6], protraction = [2, -3], elevation = [2, -5], levels, gear }) {
  const end = [[-25, 172], [-25, 172]]; // грудь и бёдра от отвеса наверху: на выдохе и на вдохе
  let w = 0;
  const H = hanging(fig, {
    hold: held(fig, 15, log), bar: BAR.height, half, straight,
    posture: (b, u) => {
      const spine = bow.map(([a, z], i) => lerp(a, z, u) - (i > 1 ? 0.9 * w * u : 0)), [up, thigh] = end[0].map((v, i) => lerp(v, end[1][i], w)), chest = lerp(1, up, u), pelvis = chest - sum(spine);
      b.pitch = pelvis; b.spine = { flexion: spine }; b.neck = { flexion: lerp(-1, 4, u) + 0.4 * w };
      girdle(b, u, { protraction, elevation });
      legs(b, { thigh: lerp(2, thigh, u) + pelvis, spread: lerp(1, 0.6, u), knee: lerp(...knee, u), foot: lerp(-32, -34, u) });
    },
  }), { b, place } = H, foot = b.patch('foot', /^(foot|toes)_r/), A = V(-0.25, BAR.height, 0), C = V(0, BAR.height, 0);
  for (const u of [0, 0.2, 0.4, 0.6, 0.8, 1]) place(u, 4, 60);
  const touch = () => { const t = b.joint('toes_r'), f = t.clone().sub(b.joint('foot_r')).normalize(), g = toLine(b.surface(foot), A, C); return { gap: (g.gap - BAR.r - 0.001) * 1000, along: ((BAR.height - t.y) * f.y - t.z * f.z) * 1000 }; };
  for (const j of [0, 1]) {
    w = j;
    const s = minimize(end[j], (v) => { end[j] = [...v]; place(1, 2, 20); const e = touch(); return [e.gap, (e.along - 10) * 0.5]; }, [[-60, 10], [140, 215]], { iters: 12, h: 0.3 });
    end[j] = s.x; place(1, 5, 80);
    log(`наверху, ${j ? 'вдох' : 'выдох'}: грудь ${end[j][0].toFixed(1)}°, бёдра ${end[j][1].toFixed(1)}° от отвеса, до перекладины ${touch().gap.toFixed(1)} мм, вдоль стопы ${touch().along.toFixed(0)} мм, сгиб бедра в тазу ${(end[j][1] + b.pitch).toFixed(0)}°`);
  }
  w = 0.5; place(1, 5, 80); log(`посередине вдоха: до перекладины ${touch().gap.toFixed(1)} мм`);
  w = 0; for (const u of [0.8, 0.6, 0.4, 0.2]) place(u, 3, 60);
  const rhythm = { ...R, u: (t) => { const x = t % R.total; w = x < pause ? (1 - Math.cos((2 * Math.PI * x) / pause)) / 2 : 0; return R.u(t); } };
  return hangCycle(H, log, { rhythm, levels, gear: () => gear });
}

/**
 * «Маятник»: всё тело качается вокруг перекладины на прямых руках. Центр тяжести идёт точно по дуге, размах — синус, который медленно растёт и убывает.
 * period — один мах вперёд и назад, с; swings — сколько их в повторе; size — средний размах и его прибавка, °. Начинается впереди, в самой дальней точке.
 */
export function pendulum(fig, log, { half = 0.27, period = 2.4, swings = 3, size = [23, 8], straight = 5, levels, gear }) {
  const b = new Body(fig, held(fig, 12, log)), T = period * swings, O = V(0, BAR.height, 0), floor = b.patch('стопы', /^(foot|toes)/);
  const place = (t, times = 3, iters = 30) => {
    const a = size[0] + size[1] * Math.cos((2 * Math.PI * t) / T), f = (2 * Math.PI * t) / period, c = Math.cos(f), s = Math.sin(f), m = a / (size[0] + size[1]), g = rad(a * c), way = V(0, Math.cos(g), -Math.sin(g)), side = V(0, Math.sin(g), Math.cos(g));
    b.pitch = -a * c; b.spine = { flexion: [1, 1, 1, 1, 0].map((v) => v * (1 + 1.3 * m * c)) }; b.neck = { flexion: 1 + 2.5 * m * c };
    for (const q of SIDES) Object.assign(b.arm[q], { protraction: 4 + 2 * m * c, elevation: 2.5 + 1.2 * m * s * s });
    legs(b, { thigh: 2 + m * (6 * c + 5 * s), spread: 1, knee: 6 - 2.5 * m * s, foot: -36 }); // ноги чуть запаздывают за корпусом
    const pole = V(-1, 0, 0.25).applyAxisAngle(V(1, 0, 0), -g);
    let e;
    for (let i = 0; i <= times; i++) {
      const q = V(0, 0, 0), P = V(-half, BAR.height, 0);
      e = b.reach('r', (h, [d]) => [at(h.hold, q.copy(P).addScaledVector(way, d)), along(h.dir, OVER), elbowTo(h, pole, 160), (h.a.elbow - straight) * 3], { extra: [[0, -0.4, 0.4]], iters, lim: { hand: [-40, 40] } });
      b.mirror('r', ['arm']);
      b.shift.addScaledVector(way, -e.extra[0]);
      if (i < times) b.shift.addScaledVector(side, -b.com().sub(O).dot(side));
    }
    return { e, angle: deg(g) };
  };
  hangUp(b);
  for (let i = 0; i < 6; i++) place(period / 4, 3, 100);
  for (let i = 6; i <= 24; i++) place((i / 24) * period, 3, 60);
  const told = [], n = Math.round(T * 15);
  for (let i = 0; i < n; i++) {
    const { e, angle } = place(i / 15, 3, 40);
    if (i % 6 === 0) { const c = b.com().sub(O), h = b.hand('r'); told.push(`${(i / 15).toFixed(1)} с: ${angle.toFixed(0)}°, центр тяжести ${cm(c.length())} см от перекладины под ${deg(Math.atan2(c.z, -c.y)).toFixed(1)}°, плечи ${xyz(h.shoulder)}, стопы ${xyz(b.joint('foot_r'))}, до пола ${cm(b.gap(floor, UP, 0))} см, ошибка ${e.error.toFixed(1)}, ладонь мимо ${(h.hold.distanceTo(V(-half, BAR.height, 0)) * 1000).toFixed(2)} мм, ${b.text()}`); }
  }
  log(told.join('\n     '));
  return film(b, log, { dur: T, phases: Array.from({ length: swings }, () => [{ id: 'back', dur: period / 2 }, { id: 'forth', dur: period / 2 }]).flat(), levels, pose: (t) => { place(t); }, gear: () => gear });
}
