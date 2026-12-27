// Тренажёры для спины: тяга сидя с рычагом, подвешенным над коленями, рычажная тяга сверху, пуловер с подушками под локти.
import { V, deg, lerp, rad, round } from './kit.mjs';
import { Body, SIDES, along, at, cm, toLine } from './body.mjs';
import { onBench, sit } from './base.mjs';
import { atMachine, chestUp, fromTop, held } from './cablats1.mjs';
import { cycle } from './cycle.mjs';
import { OVER, UNDER } from './hang.mjs';
import { LATS } from './barrows.mjs';
import { axisOf, press, row, trunk } from './row.mjs';
import { SITTING } from '../pec-deck.mjs';

/**
 * Тяга сидя: рычаг висит на оси axle [высота, z] над коленями, рукоять ходит под ней по пологой дуге. Место рукояти у корпуса: k — от плеч (0) до таза (1), gap — от её оси до кожи.
 * hold: side — два рычага по бокам, ручки отвесные; v — две параллельные ручки посередине; bar — короткий гриф, хват снизу. pad — упор для груди, foot — площадки [высота, z, наклон, от середины].
 */
export function seatRow(fig, log, { hold, half, seat = 0.47, k, gap, pad = false, foot, lean = 0, spine = [0, 0, -1, -2, -1], neck = [-1, -1, -1], tower, high = 1.66, tilt = 20, r = 0.016, slant = 6, straight = 8, pole, lim, twist = 0, wrist = [0, 0], protraction = [13, -16], rhythm = fromTop(), levels = LATS }) {
  const b = new Body(fig, { ...held(fig, log, r, slant), lim }), G = { kind: 'brseat', hold, seat, half, r, tilt, axle: [high, 0], arm: 0, from: 0, foot, tower };
  sit(b, { top: seat, z: 0, lean, spine, neck, feet: { x: foot[3], y: foot[0], z: foot[1], yaw: pad ? 10 : 6, tip: foot[2] }, seat: [-0.2, 0.12] }, log);
  const T = axisOf(b);
  if (pad) { // упор прижат к груди: нижний край выше живота, верхний ниже ключиц
    const yp = T.s.y - 0.16, P = b.surface(b.patch('chest', /^(spine|clavicle|pelvis)/, (p, n) => n[2] > 0.3 && Math.abs(p[0]) < 0.11));
    let front = -Infinity; for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i + 1] - yp) < 0.12) front = Math.max(front, P[i + 2]);
    G.pad = [round(yp), round(front - 0.012), 0.26];
  }
  // рукоять у корпуса и на вытянутых руках; ось — над серединой пути
  const end = press(b, trunk(b), T.point(k).addScaledVector(T.front, 0.3), T.front.clone().negate(), gap), near = V(-half, end.y, end.z), sh = b.joint('upper_arm_r'), far = sh.z + 0.555;
  G.axle[1] = round((near.z + far) / 2);
  G.arm = round(Math.hypot(high - near.y, near.z - G.axle[1]));
  const [ya, za] = G.axle, on = (a) => V(-half, ya - G.arm * Math.cos(a), za - G.arm * Math.sin(a)), a1 = Math.asin((za - near.z) / G.arm);
  let a0 = -a1;
  const angle = (v) => lerp(a0, a1, v), side = (a) => (hold === 'bar' ? UNDER : V(0, -Math.cos(a + rad(tilt)), -Math.sin(a + rad(tilt))));
  const res = row(b, log, {
    straight, further: (d) => { a0 -= d / G.arm; }, out: V(0, 0, 1), path: (v) => ({ p: on(angle(v)), axis: side(angle(v)) }), twist, wrist, pole, protraction, elevation: [2, -4], rhythm, levels, lim,
    track: (_, v) => ({ lever: round(angle(v), 1e5) }), gear: () => [Object.assign(G, { from: round(a0, 1e5) })],
  });
  // ближе всего рычаг к лицу и рукояти к бёдрам
  const face = b.patch('skull', /^(head|neck)/), legs = b.patch('front', /^(thigh|shin)/);
  let head = Infinity, lap = Infinity;
  for (const f of res.frames) { const a = res.extra.lever[res.frames.indexOf(f)], p = on(a); if (hold !== 'side') head = Math.min(head, toLine(b.surface(face, f.world), V(0, ya, za), V(0, p.y, p.z)).gap); lap = Math.min(lap, toLine(b.surface(legs, f.world), V(-half - 0.05, p.y, p.z), V(half + 0.05, p.y, p.z)).gap); }
  log(`рычаг ${deg(a0).toFixed(1)}…${deg(a1).toFixed(1)}°, длина ${G.arm.toFixed(2)} м, ось z ${za}; ручки у корпуса ${cm(near.y)} ${cm(near.z)}${hold === 'side' ? '' : `, до лица ${cm(head)} см`}, до бёдер ${cm(lap)} см`);
  return res;
}

/**
 * Рычажная тяга сверху: бёдра под валиками, оси рычагов — впереди (axle [высота, z]). Рукоять идёт по дуге вокруг оси к месту k на груди (gap — от её оси до кожи).
 * tilt — рукоять опущена наружу, °. pin — груз — стопка плиток, иначе блины plates на плечах рычагов.
 */
export function leverDown(fig, log, { axle, half, tilt, k, gap, plates, pin = false, lean = -10, slant = 14, r = 0.016, feet, pole = [V(-1, 0, 0.2), V(-0.5, -1, -0.15)], wrist = [0, -6], protraction = [4, -14], elevation = [8, -8], straight = 8, lift = 1, rhythm = fromTop(), levels = LATS }) {
  const b = new Body(fig, held(fig, log, r, slant)), { seat, roller } = atMachine(b, log, { lean, feet }), body = (u) => chestUp(lift)(b, u), [ya, za] = axle;
  body(1);
  const T = axisOf(b), end = press(b, trunk(b), T.point(k).addScaledVector(T.front, 0.3), T.front.clone().negate(), gap), R = Math.hypot(end.y - ya, za - end.z), a1 = Math.atan2(end.y - ya, za - end.z);
  body(0);
  const G = { kind: pin ? 'brpin' : 'brdown', seat, roller, half, tilt, axle, arm: round(R), r, from: 0, to: round(a1, 1e5), mid: 0, ...(pin ? {} : { plates }) };
  const on = (a) => V(-half, ya + R * Math.sin(a), za - R * Math.cos(a)), t = rad(tilt);
  let a0 = Math.asin(Math.min(0.95, (1.6 - ya) / R));
  const mid = rad(-4); // при этом угле рычага рукоять наклонена точно наружу вниз
  G.mid = round(mid, 1e5);
  const angle = (v) => lerp(a0, a1, v), axis = (a) => V(-Math.cos(t), -Math.sin(t) * Math.cos(a - mid), -Math.sin(t) * Math.sin(a - mid));
  const res = row(b, log, {
    straight, further: (d) => { a0 += d / R; }, out: V(0, Math.cos(a0), Math.sin(a0)), body, path: (v) => ({ p: on(angle(v)), axis: axis(angle(v)) }), twist: -90, wrist, pole, protraction, elevation, rhythm, levels,
    track: (_, v) => ({ lever: round(angle(v), 1e5) }), gear: () => [Object.assign(G, { from: round(a0, 1e5) })],
  });
  const part = b.patch('skull', /^(head|neck)/);
  let head = Infinity; res.frames.forEach((f, i) => { const p = on(res.extra.lever[i]), P = b.surface(part, f.world); head = Math.min(head, toLine(P, p.clone().addScaledVector(axis(res.extra.lever[i]), -0.09), p).gap - r); });
  log(`рычаги: от ${deg(a0).toFixed(1)}° до ${deg(a1).toFixed(1)}°, длина ${R.toFixed(3)}; рукояти: ${on(a0).toArray().map(cm).join(' ')} → ${on(a1).toArray().map(cm).join(' ')}; до головы ${cm(head)} см; валики ${roller.map(cm).join(' ')}`);
  return res;
}

/**
 * Пуловер: рычаг вращается вокруг плечевых суставов, на нём подушки под локтями и перекладина для кистей. to — углы плеча к полу [в начале, в конце], °: плюс — локоть выше плеча.
 * elbow — локоть от середины, half — кисть от середины перекладины, bend — сгиб локтя: его держит сам рычаг.
 */
export function pullover(fig, log, { seat, feet, to: [from, end], elbow = 0.2, half = 0.17, bend = 78, slant = 8, r = 0.0145, wrist = -6, rhythm, levels }) {
  const b = new Body(fig, held(fig, log, r, slant)), UP = 0.2708;
  onBench(b, { bench: seat, sink: SITTING.sink, spine: SITTING.spine, head: -3, feet }, log);
  const put = (f, u) => { for (const s of SIDES) Object.assign(b.arm[s], { protraction: f, elevation: u }); }, own = (v) => [lerp(4, -3, v), lerp(6, -5, v)];
  put(...own(0.45));
  const S = b.joint('upper_arm_r'), side = elbow + S.x, long = Math.sqrt(UP ** 2 - side ** 2), reach = 0.329, c = rad(bend), axle = V(0, S.y, S.z);
  const turn = (a, y, z) => V(0, y * Math.cos(a) + z * Math.sin(a), z * Math.cos(a) - y * Math.sin(a)).add(axle); // a = 0 — плечо смотрит вперёд
  const E = (a) => turn(a, 0, long).setX(-elbow), inward = elbow - half, fore = Math.sqrt(reach ** 2 - inward ** 2), H = (a) => turn(a, fore * Math.sin(c), long + fore * Math.cos(c)).setX(-half);
  const angle = (v) => rad(lerp(from, end, v));
  // лопатка идёт вслед за рукой ровно настолько, чтобы локоть остался на своём месте на подушке
  const girdle = (v) => {
    const x = own(v), e = E(angle(v)), off = (f, u) => { put(f, u); return b.joint('upper_arm_r').distanceTo(e) - UP; };
    for (let i = 0; i < 6; i++) { const o = off(...x), g = [(off(x[0] + 1, x[1]) - o), (off(x[0], x[1] + 1) - o)], n = g[0] ** 2 + g[1] ** 2; x[0] -= o * g[0] / n; x[1] -= o * g[1] / n; }
    put(...x);
    return x;
  };
  let worst = [0, 0];
  const pose = (v, iters = 40) => {
    const a = angle(v), p = H(a), e = E(a);
    let res;
    for (let lap = 0; lap < 3; lap++) { girdle(v); res = b.reach('r', (h) => [at(h.hold, p), along(h.dir, OVER, 30), at(h.elbow, e, 120)], { wrist, stiff: 1, iters, lim: { hand: [-40, 40], supination: [-184, 10] } }); }
    b.mirror('r', ['arm']);
    return { p, e, res };
  };
  b.aimAt('r', H(angle(0)).add(V(0, 0, 0.07)), E(angle(0)).sub(b.joint('upper_arm_r')), -90);
  for (let i = 0; i < 4; i++) pose(0, 150);
  for (const v of [0, 0.25, 0.5, 0.75, 1]) { const { p, res } = pose(v, 100), h = b.hand('r'); log(`${deg(angle(v)).toFixed(0)}°: лопатка ${b.arm.r.protraction.toFixed(0)} ${b.arm.r.elevation.toFixed(0)}, перекладина ${cm(p.y)} ${cm(p.z)}, локоть ${h.elbow.toArray().map(cm).join(' ')}, ошибка ${res.error.toFixed(1)}, ${b.text()}`); }
  for (let v = 1; v >= -1e-9; v -= 0.1) pose(Math.max(0, v), 60);
  const res = cycle(b, log, {
    rhythm, levels, gear: () => [{ kind: 'brpull', seat: { ...seat, top: seat.top - 0.009, z: round(b.hinge) }, axle: [round(axle.y), round(axle.z)], elbow: [elbow, round(long)], hand: [round(fore * Math.sin(c)), round(long + fore * Math.cos(c))], half, r, from: round(rad(from), 1e5) }],
    pose: (v) => { const { p, e, res: k } = pose(v); worst = [Math.max(worst[0], k.error), Math.max(worst[1], b.joint('forearm_r').distanceTo(e) * 1000)]; return { at: { r: p }, tracks: { lever: round(angle(v), 1e5) } }; },
  });
  log(`ось рычага ${cm(axle.y)} ${cm(axle.z)}; ошибка подбора до ${worst[0].toFixed(1)}, локоть сходит с места на подушке до ${worst[1].toFixed(0)} мм`);
  return res;
}
