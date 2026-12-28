// Упор сзади лицом вверх: «столик» на ладонях и стопах, обратная планка на предплечьях. Голова — к −z, стопы — к +z, ладони или локти — у z = 0.
import { V, lerp } from './kit.mjs';
import { SIDES, X, Y, cm, spin, xyz } from './body.mjs';
import { bend as kink } from './bridges-floor.mjs';
import { FORE, UPPER } from './deadbug-prone.mjs';
import { armTo, wristOf } from './flow-limbs.mjs';
import { dress, openHand } from './hands.mjs';
import { heelRoll, mixAll, turnOf } from './plankwork.mjs';
import { armPart, handPart, lowest } from './prone.mjs';
import { minimize, root } from './solve.mjs';
import { F, armSpan, palmDown } from './yoga-floor.mjs';

const seatOf = (b) => b.patch('ягодицы', /^(pelvis|thigh)/, (p, n) => p[1] > 0.7 && p[1] < 1.0 && n[2] < 0.2);
const girdle = (b, o) => { for (const s of SIDES) Object.assign(b.arm[s], { protraction: o.protraction, elevation: o.elevation }); };

/**
 * «Столик»: ладони и стопы стоят, таз ходит от коврика до линии плечи — таз — колени. up и sit — корпус наверху и сидя:
 * { pitch, spine, neck, protraction, elevation, lead — на сколько плечи позади ладоней, м }. foot — { x, yaw } стоп; голени наверху отвесны.
 * Возвращает pose(u): 1 — наверху, 0 — ягодицы на коврике; кисти, голеностопы и таз — в text().
 */
export function table(b, { up, sit, foot = { x: 0.12, yaw: 5 }, x = 0.2, yaw = 4, bend = 3, sink = 0.006 }, log) {
  const hand = openHand(b.fig, { spread: 5 }), palm = palmDown(hand, { x, z: 0, yaw }), far = armSpan(b.fig, bend), seat = seatOf(b);
  dress(b, hand);
  let z = 0.95, arm, legs;
  const place = (o) => {
    b.pitch = o.pitch; b.spine = { flexion: o.spine }; b.neck = { flexion: o.neck };
    girdle(b, o);
    for (let i = 0; i < 4; i++) {
      const S = b.joint('upper_arm_r'), dx = S.x - palm.p.x;
      b.shift.add(V(0, palm.p.y + Math.sqrt(far * far - dx * dx - o.lead * o.lead) - S.y, -o.lead - S.z));
      arm = armTo(b, 'r', { ...palm, pole: V(-0.45, 0, -1) }, { straight: -4 }); b.mirror('r', ['arm']);
    }
    legs = SIDES.map((s) => b.step(s, { ...foot, z, y: F, pole: V(s === 'r' ? -0.07 : 0.07, 1, 0.2) }));
  };
  for (let i = 0; i < 6; i++) {
    up.pitch = root((p) => { place({ ...up, pitch: p }); return kink(b); }, up.pitch, up.pitch + 1, 1e-3);
    z += b.joint('shin_r').z - b.joint('foot_r').z;
  }
  sit.pitch = root((p) => { place({ ...sit, pitch: p }); return (b.gap(seat, Y, F) + sink) * 1000; }, sit.pitch, sit.pitch + 1, 1e-2);
  const text = () => `корпус ${b.pitch.toFixed(0)}°, плечо ${xyz(b.joint('upper_arm_r'))}, таз ${xyz(b.hips())}, над ковриком ${cm(b.gap(seat, Y, F))} см, колено ${xyz(b.joint('shin_r'))} сгиб ${legs[0].knee.toFixed(0)}°, стопа ${xyz(b.joint('foot_r'))}, локоть ${arm.bend.toFixed(1)}°${arm.miss > 0.05 ? ` НЕ ДОСТАЁТ ${arm.miss.toFixed(1)}` : ''}, предплечье ${arm.supination.toFixed(0)}°, запястье ${wristOf(b, 'r').map((v) => v.toFixed(0)).join('/')}`;
  const pose = (u, more = 0) => { const o = mixAll(sit, up, u); o.spine = o.spine.map((v) => v - more); place(o); return { arm, legs }; };
  for (const u of [0, 0.25, 0.5, 0.75, 1]) { pose(u); log?.(`${u}: ${text()}`); }
  return { pose, text, foot: { ...foot, z } };
}

/**
 * Обратная планка на предплечьях: локти и пятки стоят, предплечья смотрят к стопам, ладони вниз. up и sit — { spine, neck, protraction, elevation, sole, thigh };
 * half — локоть от середины, lead — на сколько плечи наверху позади локтей (к голове), м. Возвращает pose(u): 1 — тело прямое, 0 — ягодицы на коврике.
 */
export function onElbows(b, { up, sit, half = 0.185, foot = 0.075, knee = 3, lead = 0.0, sink = 0.006 }, log) {
  const H = openHand(b.fig, { spread: 4 }), q = H.turn(Y, V(0.05, 0, 1)), E = V(-half, F + 0.043, 0), W = V(0, F + H.lift, 0), seat = seatOf(b);
  dress(b, H);
  const lie = () => { const dy = W.y - E.y, y = W.y; W.copy(E).add(V(0.05, 0, 1).normalize().multiplyScalar(Math.sqrt(FORE ** 2 - dy * dy))).setY(y); };
  lie();
  const roll = heelRoll(b, { x: foot, y: F, yaw: 6 }, up.sole, sit.sole);
  let z = 1.3, arm, leg;
  const place = (o) => {
    b.spine = { flexion: o.spine }; b.neck = { flexion: o.neck };
    girdle(b, o);
    for (const s of SIDES) b.leg[s] = { thigh: { flexion: o.thigh }, shin: { flexion: knee }, foot: {}, toes: {} };
    const heel = b.heelOn('r', { x: foot, z, y: F, yaw: 6, up: o.sole });
    heel.p.z = z + roll(o.sole);
    const put = ([p, y, d]) => { b.pitch = p; b.shift.y = y / 100; b.shift.z = d / 100; };
    for (let i = 0; i < 3; i++) {
      const m = minimize([b.pitch, b.shift.y * 100, b.shift.z * 100], (v) => { put(v); const w = b.world(), S = b.joint('upper_arm_r', w), A = b.joint('foot_r', w); return [(S.distanceTo(E) - UPPER) * 1000, (A.y - heel.p.y) * 1000, (A.z - heel.p.z) * 1000]; }, [], { iters: 25, h: 1e-3 });
      put(m.x);
      arm = armTo(b, 'r', { p: W, q, pole: (S) => E.clone().sub(S) }, { straight: -4 }); b.mirror('r', ['arm']);
    }
    leg = b.legTo('r', { ...heel, pole: V(-0.08, 1, 0) }); b.mirror('r', ['leg']);
    return b.joint('upper_arm_r').z;
  };
  b.pitch = -80;
  { const S = b.joint('upper_arm_r'); b.shift.add(V(0, E.y + UPPER, -lead)).sub(V(0, S.y, S.z)); }
  for (let i = 0; i < 12; i++) {
    z -= place(up) + lead;
    E.y -= lowest(b, armPart(b, 'r')) - F + 0.005; W.y -= lowest(b, handPart(b, 'r')) - F + 0.002; lie();
  }
  const down = (thigh) => { place({ ...sit, thigh }); return (b.gap(seat, Y, F) + sink) * 1000; };
  for (let k = 0.2; k < 1; k += 0.2) place(mixAll(up, sit, k));
  sit.thigh = root(down, sit.thigh, sit.thigh + 2, 1e-2);
  const text = () => `корпус ${b.pitch.toFixed(0)}°, плечо ${xyz(b.joint('upper_arm_r'))}, локоть ${xyz(b.joint('forearm_r'))}, таз ${xyz(b.hips())}, над ковриком ${cm(b.gap(seat, Y, F))} см, стопа ${xyz(b.joint('foot_r'))}, сгиб локтя ${arm.bend.toFixed(0)}°${arm.miss > 0.05 ? ` НЕ ДОСТАЁТ ${arm.miss.toFixed(1)}` : ''}, предплечье ${arm.supination.toFixed(0)}°, запястье ${wristOf(b, 'r').map((v) => v.toFixed(0)).join('/')}, рука над ковриком ${(1000 * (lowest(b, armPart(b, 'r')) - F)).toFixed(0)} мм, колено ${leg.knee.toFixed(1)}°${leg.miss > 0.05 ? ` НЕ ДОСТАЁТ ${leg.miss.toFixed(1)}` : ''}`;
  const pose = (u, more = 0) => { const o = mixAll(sit, up, u); o.spine = o.spine.map((v) => v - more); place(o); return { arm, leg }; };
  for (const u of [0, 0.25, 0.5, 0.75, 1]) { pose(u); log?.(`${u}: ${text()}`); }
  return { pose, text };
}

/** Прямая нога поднимается от пятки на полу: вся, без сгиба, вокруг тазобедренного сустава на a °. Снимок позы с обеими пятками на полу делается сразу. */
export function straightLift(b) {
  const w = b.world(), was = Object.fromEntries(SIDES.map((s) => [s, { d: b.joint('foot_' + s, w).sub(b.joint('thigh_' + s, w)), q: turnOf(w[b.id('foot_' + s)]) }]));
  return (s, a) => { const r = spin(X, -a), d = was[s].d.clone().applyQuaternion(r); return b.legTo(s, { p: b.joint('thigh_' + s).add(d), q: r.multiply(was[s].q), pole: V(0, d.z, -d.y) }); };
}

/** Нога из опоры (k = 0) выпрямляется вперёд до линии корпуса (k = 1): point — голеностоп в конце, q — поворот стопы. */
export function reachOut(b, s, from, to, k) {
  return b.legTo(s, { p: from.p.clone().lerp(to.p, k), q: from.q.clone().slerp(to.q, k), pole: V(s === 'r' ? -0.07 : 0.07, 1, 0.2) });
}
