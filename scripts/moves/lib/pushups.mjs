// Отжимания на носках или коленях: тело — прямая линия, ладони (или кулаки) стоят на месте. Голова — к +z, лицом вниз.
// От классических (push-up.mjs) варианты отличаются постановкой рук, высотой опоры и тем, что служит опорой ногам.
import * as THREE from 'three';
import { V, deg, lerp, rad, round, tempo } from './kit.mjs';
import { Body, SIDES, at, cm, elbowTo, facing, xyz } from './body.mjs';
import { cycle } from './cycle.mjs';
import { dress, openHand, planted } from './hands.mjs';
import { DOWN, FIST, lowest, tiptoe } from './prone.mjs';
import { minimize, root } from './solve.mjs';

export const MAT = 0.012; // толщина коврика, м
const UPPER = 0.2708, FORE = 0.2476;
/** От плеча до запястья, если локоть согнут на bend °, м (у прямой руки кости стоят под углом около 14°). */
export const span = (bend) => Math.sqrt(UPPER ** 2 + FORE ** 2 + 2 * UPPER * FORE * Math.cos(rad(bend + 14.3)));
export const RHYTHM = tempo([{ id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.2 }, { id: 'up', dur: 1.3 }, { id: 'top', dur: 0.5 }]);
const Y = V(0, 1, 0);

/** Угол между предплечьем и пястью, °. */
const bent = (b) => { const w = b.world(), h = b.joint('hand_r', w); return deg(h.clone().sub(b.joint('forearm_r', w)).angleTo(b.joint('middle_01_r', w).sub(h))).toFixed(0); };

/** Ноги прямые, носки стоят: put(u, pitch) — тело под наклоном pitch; sole — подошва к полу внизу и вверху, °. */
export function onToes(b, { floor = 0, sole = [55, 66], x = 0.075, hip = 0, sink = 0.002 }) {
  const toe = tiptoe(b.fig, { x, floor, sink });
  const put = (u, pitch) => {
    b.pitch = pitch;
    for (const s of SIDES) b.leg[s] = { thigh: { flexion: hip }, shin: { flexion: 2 }, foot: {}, toes: {} };
    const t = toe.on(lerp(...sole, u)), a = b.joint('foot_r');
    b.shift.y += t.p.y - a.y; b.shift.z += t.p.z - a.z;
    const leg = b.legTo('r', { ...t, pole: DOWN });
    b.mirror('r', ['leg']);
    return leg;
  };
  return { put, back: toe.ball.z - 0.1 };
}

/** Опора на колени: бёдра продолжают корпус, голени подняты и вместе. */
export function onKneesUp(b, { floor = MAT, knee = 80, half = 0.075, sink = 0.006 }) {
  const part = b.patch('kneecap', /^(thigh|shin)(_ease\d)?_[rl]/, (p, n) => n[2] > -0.3 && p[1] > 0.34 && p[1] < 0.6);
  const put = (u, pitch) => {
    b.pitch = pitch;
    const open = deg(Math.asin((half - 0.087) / 0.4223));
    for (const s of SIDES) b.leg[s] = { thigh: { flexion: 0, abduction: open }, shin: { flexion: knee }, foot: { dorsiflexion: -32 }, toes: { extension: -6 } };
    b.shift.z -= b.joint('shin_r').z;
    b.shift.y -= lowest(b, part) - floor + sink;
    return { knee, miss: 0 };
  };
  return { put, back: -0.4 };
}

/**
 * Отжимание целиком. hand — кисть: { fingers, lift, q } (q — поворот правой кисти в мире), base — высота опоры под руками,
 * width — запястье от середины, tuck — локоть к корпусу внизу, °, lead — насколько внизу запястье впереди локтя, pole — куда локоть смотрит вверху,
 * gap — от тела до опоры внизу, lockout — сгиб локтя вверху, slide — сдвиг тела вперёд сверх подобранного. feet(b) — опора ног.
 */
export function setup(fig, log, { hand, base = MAT, width, tuck, lead = 0.045, pole = V(-0.5, 0, -0.87), gap = 0.035, lockout = 7, feet, part = /^(spine|scapula|clavicle|pelvis)/,
  scapula = [-13, 8], lift = -4, spine = [-1, -2, -1, 0, 1], neck = -4, wrist = -70, lim, z = null }) {
  const b = new Body(fig), legs = feet(b), p = V(-width, base + hand.lift, 0), { q } = hand;
  dress(b, hand);
  b.spine = { flexion: spine }; b.neck = { flexion: neck };
  for (const s of SIDES) b.arm[s].elevation = lift;
  const chest = b.patch('chest', part, (v, n) => n[2] > 0);
  const blades = (u) => { for (const s of SIDES) b.arm[s].protraction = lerp(...scapula, u); };
  const body = (u, pitch) => { blades(u); return legs.put(u, pitch); };
  const inside = { hand: [-105, 60], ...lim };

  // низ: грудь у опоры, локти под нужным углом к корпусу
  body(0, 80);
  const low = root((v) => { body(0, v); return (lowest(b, chest) - base - gap) * 100; }, 84, 82, 1e-4);
  body(0, low);
  const sh = b.joint('upper_arm_r');
  p.z = z ?? sh.z - 0.13;
  b.aimAt('r', p, V(-Math.sin(rad(tuck)), 0.6, -Math.cos(rad(tuck))), -25);
  let r;
  for (let i = 0; i < 3; i++) {
    r = b.reach('r', (h, [dz]) => {
      const u = h.elbow.clone().sub(h.shoulder);
      return [at(h.wrist, V(p.x, p.y, dz)), facing(h.m, q, 10), (h.wrist.z - h.elbow.z - lead) * 300, (deg(Math.atan2(-u.x, -u.z)) - tuck) * 0.5];
    }, { extra: [[p.z, sh.z - 0.5, sh.z + 0.2]], wrist, stiff: 0.2, lim: inside });
    if (z === null) p.z = r.extra[0];
  }
  const tilt = b.plant('r', q), h = b.hand('r'), axis = h.wrist.clone().sub(h.shoulder).normalize(), out = h.elbow.clone().sub(h.shoulder);
  const poles = [out.addScaledVector(axis, -out.dot(axis)).normalize(), pole.clone().normalize()];
  b.mirror('r', ['arm']);
  // разворот предплечья внизу и вверху: между ними он меняется ровно, иначе у почти прямого запястья он прыгает
  const twist = [b.arm.r.supination, b.arm.r.supination], turned = (u, k = 0.25) => (h) => (h.a.supination - lerp(...twist, u)) * k;
  log(`низ: наклон ${low.toFixed(1)}°, ладони ${(width * 200).toFixed(0)} см друг от друга, запястье на ${cm(p.z - sh.z)} см впереди плеч, плечо ${xyz(h.shoulder)}, локоть ${xyz(h.elbow)}, кисть довёрнута на ${tilt.toFixed(0)}°, ошибка ${r.error.toFixed(1)}, ${b.text()}, излом запястья ${bent(b)}°`);

  let soft = 0.03;
  const arms = (u, iters) => {
    const a = planted(b, 'r', { p, q, pole: poles[0].clone().lerp(poles[1], u).normalize(), wrist, lim, rest: turned(u, soft) }, { iters });
    b.mirror('r', ['arm']);
    return a;
  };
  // верх: руки почти прямые
  let high = low - 12;
  for (let i = 0; i < 4; i++) {
    high = root((v) => { body(1, v); return (b.joint('upper_arm_r').distanceTo(p) - span(lockout)) * 100; }, high, high + 0.4, 1e-4);
    body(1, high);
    r = arms(1);
  }
  twist[1] = b.arm.r.supination; soft = 0.25;
  const t = b.joint('upper_arm_r');
  log(`верх: наклон ${high.toFixed(1)}°, плечи ${cm(t.y)} см от пола и на ${cm(t.z - p.z)} см впереди запястий, кисть довёрнута на ${r.tilt.toFixed(0)}°, ошибка ${r.error.toFixed(1)}, ${b.text()}, излом запястья ${bent(b)}°, голова ${cm(b.joint('head').y)} см`);
  return { b, p, q, legs, body, arms, low, high, poles, twist, turned };
}
/** Коврик от ног до макушки. */
export const mat = (b, { from, width = 0.86, more = 0.1 }) => {
  const to = b.joint('head').z + 0.2 + more;
  return { kind: 'mat', width, length: round(to - from), thick: MAT, z: round((to + from) / 2) };
};

/** Обычный повтор: вниз, пауза, вверх. */
export function pushUp(fig, log, { levels, gear, rhythm = RHYTHM, ...how }) {
  const s = setup(fig, log, how), { b } = s;
  const things = gear(s), wrists = [];
  return cycle(b, log, {
    rhythm, levels,
    pose: (u) => {
      const leg = s.body(u, lerp(s.low, s.high, u)), r = s.arms(u, 40);
      wrists.push(r.tilt);
      if (leg.miss > 0.5) log(`НОГА НЕ ДОСТАЁТ ${leg.miss.toFixed(1)} мм`);
    },
    gear: () => { log(`кисть довёрнута не больше чем на ${Math.max(...wrists).toFixed(0)}°`); return things; },
  });
}

/** Ладони рядом: кончики больших и указательных пальцев сходятся на середине. half — запястье от середины, м; yaw — насколько пальцы повёрнуты внутрь, °. */
export function diamond(fig, log, { yaw = 42, gap = 0.0005 } = {}) {
  const w = fig.pose({}).world, inv = w[fig.rig.index.get('hand_r')].clone().invert(), H = openHand(fig, { spread: 1 }), was = H.fingers.thumb_01;
  const tips = { index: fig.select(/^index_0[23]_r/), thumb: fig.select(/^thumb_0[23]_r/), all: fig.select(/^(hand|(index|middle|ring|little|thumb)_0\d)_r/) };
  const make = ([turn, a, f, r]) => {
    const fingers = { ...H.fingers, thumb_01: { flexion: was.flexion + f, abduction: was.abduction + a, rotation: r } }, q = H.turn(Y, V(Math.sin(rad(turn)), 0, Math.cos(rad(turn))));
    const { world } = fig.pose(Object.fromEntries(Object.entries(fingers).map(([k, v]) => [k + '_r', v]))), v = V(0, 0, 0);
    const box = (part) => { const { P } = fig.surface(world, part); let x = -Infinity, y = Infinity, z = 0; for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(inv).applyQuaternion(q); if (v.x > x) { x = v.x; z = v.z; } y = Math.min(y, v.y); } return { x, y: y + H.lift, z }; };
    return { fingers, q, box };
  };
  const s = minimize([yaw, 5, 0, 0], (x) => { const { box } = make(x), i = box(tips.index), t = box(tips.thumb); return [(t.x - i.x) * 1000, (t.y + 0.001) * 700, (x[0] - yaw) * 0.15, x[1] * 0.05, x[2] * 0.05, x[3] * 0.05]; }, [[15, 65], [-15, 35], [-30, 30], [-30, 30]], { h: 0.1 });
  const { fingers, q, box } = make(s.x), i = box(tips.index), t = box(tips.thumb), all = box(tips.all), half = Math.max(i.x, t.x, all.x) + gap;
  log?.(`ромб: запястья в ${cm(half)} см от середины, пальцы внутрь и большой палец на ${s.x.map((v) => v.toFixed(0)).join(' ')}°, зазор до середины, мм: указательный ${((half - i.x) * 1000).toFixed(1)}, большой ${((half - t.x) * 1000).toFixed(1)}; ромб в длину ${cm(i.z - t.z)} см, низ большого ${(t.y * 1000).toFixed(1)}, всей кисти ${(all.y * 1000).toFixed(1)} мм`);
  return { fingers, lift: H.lift, q, half };
}

/** Кулак стоит на полу костяшками: пясть отвесно, ладонь смотрит к другой руке и на turn ° назад. */
export function fist(fig, turn, log) {
  const { world } = fig.pose(Object.fromEntries(Object.entries(FIST).map(([k, v]) => [k + '_r', v]))), J = (n) => fig.joint(world, n + '_r'), wrist = J('hand');
  const basis = (d, a) => { const x = d.clone().normalize(), y = a.clone().addScaledVector(x, -a.dot(x)).normalize(); return new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)); };
  const knuckles = J('index_01').add(J('middle_01')).multiplyScalar(0.5), row = J('little_01').sub(J('index_01'));
  const rest = basis(knuckles.sub(wrist), row), inv = new THREE.Matrix4().extractRotation(world[fig.rig.index.get('hand_r')]).invert();
  const want = basis(V(0, -1, 0), V(-Math.sin(rad(turn)), 0, -Math.cos(rad(turn)))); // указательный палец впереди, мизинец сзади
  const q = new THREE.Quaternion().setFromRotationMatrix(want.multiply(rest.invert()).multiply(inv.invert()));
  const own = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(world[fig.rig.index.get('hand_r')])).invert(), back = q.clone().multiply(own);
  const low = (re) => { const { P } = fig.surface(world, fig.select(re)), v = V(0, 0, 0); let m = Infinity; for (let i = 0; i < P.length; i += 3) m = Math.min(m, v.set(P[i], P[i + 1], P[i + 2]).sub(wrist).applyQuaternion(back).y); return m; };
  // наклонить кулак, чтобы указательный и средний пальцы опирались одинаково
  const flat = q.clone(), side = V(Math.cos(rad(turn)), 0, -Math.sin(rad(turn)));
  const tip = root((a) => { q.setFromAxisAngle(side, rad(a)).multiply(flat); back.copy(q).multiply(own); return (low(/^index_0\d_r/) - low(/^middle_0\d_r/)) * 1000; }, 0, 3, 1e-3);
  const all = low(/^(hand|(index|middle|ring|little|thumb)_0\d)_r/);
  log?.(`кулак наклонён на ${tip.toFixed(1)}°: запястье в ${cm(-all)} см над полом; до пола, мм: ${['index', 'middle', 'ring', 'little', 'thumb'].map((f) => `${f} ${((low(new RegExp(`^${f}_0\\d_r`)) - all) * 1000).toFixed(1)}`).join(', ')}`);
  return { fingers: FIST, lift: -all - 0.003, q };
}
export { Y, openHand };
