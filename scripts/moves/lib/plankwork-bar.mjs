// Ролл-ауты со штангой: прямые руки держат гриф сверху, штанга стоит на полу на блинах и катится без проскальзывания: поворот = путь / радиус блина.
// Голова — к +z, лицом вниз; правая сторона — x < 0. Углы — в градусах, длины — в метрах.
import * as THREE from 'three';
import { V, deg, rad, round } from './kit.mjs';
import { Body, SIDES, cm, xyz } from './body.mjs';
import { armTo, wristOf } from './flow-limbs.mjs';
import { gripFor } from './grip.mjs';
import { OVER } from './hang.mjs';
import { lowest, onKnees, shoulders, straight, tiptoe } from './prone.mjs';
import { minimize, root } from './solve.mjs';
import { armSpan } from './yoga-floor.mjs';
import { F, mixAll, turnOf } from './plankwork.mjs';

const RADIUS = { 20: 0.225, 10: 0.1625, 5: 0.115 }; // блины — как в src/body/gear/free.ts

/**
 * Тело, которое держит гриф прямыми руками. plates — блины с одной стороны, half — ладонь от середины грифа, bend — сгиб локтя, out — куда смотрят локти: 0 — назад, 90 — в стороны, °.
 * hold({ arms, wrist }) — взяться за гриф там, где руки (от плеча до запястья) под углом arms к отвесу, wrist — кисть разогнута на столько; under(o) — угол arms, при котором гриф ровно под плечами;
 * high({ arms, wrist }) — на какой высоте тогда плечевой сустав. Кисть и гриф сходятся точно: кисть сначала кладётся на гриф, потом к ней ставится рука.
 */
export function rollBar(fig, log, { plates = [5], half = 0.24, slant = 8, bend = 4, out = 60 } = {}) {
  const r = RADIUS[plates[0]], b = new Body(fig, { ...gripFor(fig, 0.014, slant, log), slant }), P = V(-half, r, 0), G = b.holds.r, L = armSpan(fig, bend);
  const frame = (x, n) => { const z = x.clone().cross(n).normalize(); return new THREE.Matrix4().makeBasis(x.clone().normalize(), z.clone().cross(x).normalize(), z); }, own = frame(G.along, G.palm).invert();
  let start = null, seen = null;
  b.setArms({ flexion: 95, abduction: 0, rotation: 0, elbow: 10, supination: -120, hand: -15 });
  /** Кисть на грифе: a — на сколько пальцы смотрят вперёд от отвеса, °. w — от грифа до запястья. */
  const palm = (a) => { const q = turnOf(frame(OVER, V(0, -Math.sin(rad(a)), -Math.cos(rad(a)))).multiply(own)); return { q, w: G.at.clone().applyQuaternion(q).negate() }; };
  const long = (w) => Math.sqrt(L ** 2 - (b.joint('upper_arm_r').x + half - w.x) ** 2);
  const high = ({ arms, wrist }) => { const { w } = palm(arms + wrist); return r + w.y + long(w) * Math.cos(rad(arms)); };
  const under = ({ wrist }) => { let a = 0; for (let i = 0; i < 12; i++) { const { w } = palm(a + wrist); a = deg(Math.asin(w.z / long(w))); } return a; };
  const hold = ({ arms, wrist }) => {
    const { q, w } = palm(arms + wrist), S = b.joint('upper_arm_r'), a = rad(arms), o = rad(out);
    P.z = S.z + long(w) * Math.sin(a) - w.z;
    seen = armTo(b, 'r', { p: P.clone().add(w), q, pole: V(-Math.sin(o), -Math.cos(o) * Math.sin(a), -Math.cos(o) * Math.cos(a)) }, { straight: 1 });
    b.mirror('r', ['arm']);
    return seen;
  };
  const track = () => { start ??= P.z; return [r, round(P.z), round((P.z - start) / r, 1e4)]; };
  const text = () => { const S = b.joint('upper_arm_r'); return `плечо ${xyz(S)}, гриф z ${cm(P.z)} (от плеча вперёд ${cm(P.z - S.z)}), локоть ${seen.bend.toFixed(1)}°${seen.miss > 0.05 ? ` НЕ ДОСТАЁТ ${seen.miss.toFixed(1)}` : ''}, предплечье ${seen.supination.toFixed(0)}°, запястье ${wristOf(b, 'r').map((v) => v.toFixed(0)).join('/')}, ладонь мимо на ${(1000 * b.hand('r').hold.distanceTo(P)).toFixed(2)} мм`; };
  return { b, P, r, high, under, hold, track, text, from: (z) => { start = z; } };
}

/**
 * Стоя на коленях: штанга уходит вперёд из-под плеч и возвращается. near — у коленей (u = 1), far — далеко впереди (u = 0): { thigh — бёдра от отвеса, arms — руки от отвеса, spine, neck, protraction, elevation, wrist }.
 * floor — на чём стоят колени (коврик или скамья), sink — на сколько они в это вдавлены.
 */
export function rollKneel(fig, log, { near, far, floor = F, knee = 0.095, sink = 0.004, ...bar }) {
  const R = rollBar(fig, log, bar), { b } = R, kneel = onKnees(b, { floor, half: knee, sink });
  let leg;
  const pose = (u) => {
    const o = mixAll(far, near, u);
    kneel.set(o.thigh);
    b.spine = { flexion: o.spine }; b.neck = { flexion: o.neck };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: o.protraction, elevation: o.elevation });
    for (let i = 0; i < 3; i++) { // лопатка идёт за рукой, поэтому в несколько проходов
      const lay = (p) => { b.pitch = p; b.hipsAt(kneel.hip); return (b.joint('upper_arm_r').y - R.high(o)) * 100; };
      lay(root(lay, b.pitch, b.pitch + 0.5, 1e-6));
      R.hold(o);
    }
    leg = kneel.legs();
    return leg;
  };
  const text = () => `корпус ${b.pitch.toFixed(0)}°, таз ${xyz(b.hips())}, колено ${xyz(b.joint('shin_r'))} сгиб ${leg.knee.toFixed(0)}°${leg.miss > 0.05 ? ` НЕ ДОСТАЁТ ${leg.miss.toFixed(1)}` : ''}, ${R.text()}, грудь и живот до пола ${cm(lowest(b, b.patch('belly', /^(spine|pelvis|scapula|clavicle)/)))} см, голова ${cm(lowest(b, b.patch('head', /^(head|neck)/)))} см`;
  b.pitch = 60;
  return { ...R, kneel, pose, text };
}

/**
 * Упор лёжа на грифе: таз поднимается, штанга катится к стопам и всё время стоит ровно под плечами. plank и pike — корпус внизу и наверху:
 * { thigh — сгиб в тазу, sole — наклон подошвы, knee, spine, neck, protraction, elevation, wrist }.
 */
export function rollPike(fig, log, { plank, pike, foot = { x: 0.085 }, floor = F, ...bar }) {
  const R = rollBar(fig, log, bar), { b } = R, toe = tiptoe(fig, { z: 0, floor, ...foot });
  let leg, error = 0;
  const pose = (u) => {
    const o = mixAll(plank, pike, u), A = toe.on(o.sole);
    b.spine = { flexion: o.spine }; b.neck = { flexion: o.neck };
    for (const s of SIDES) { Object.assign(b.arm[s], { protraction: o.protraction, elevation: o.elevation }); b.leg[s] = { thigh: { flexion: o.thigh }, shin: { flexion: o.knee }, foot: {}, toes: {} }; }
    const put = ([p, y, z]) => { b.pitch = p; b.shift.y = y / 100; b.shift.z = z / 100; };
    for (let i = 0; i < 3; i++) {
      o.arms = R.under(o);
      const H0 = R.high(o), m = minimize([b.pitch, b.shift.y * 100, b.shift.z * 100], (v) => { put(v); const w = b.world(), a = b.joint('foot_r', w); return [(b.joint('upper_arm_r', w).y - H0) * 1000, (a.y - A.p.y) * 1000, (a.z - A.p.z) * 1000]; }, [], { iters: 25, h: 1e-3 });
      put(m.x); error = Math.sqrt(m.cost);
      R.hold(o);
    }
    const H = b.joint('thigh_r').sub(A.p).setX(0).normalize();
    leg = b.legTo('r', { ...A, pole: V(-0.02, -H.z, H.y) }); b.mirror('r', ['leg']);
    return leg;
  };
  const text = () => `ошибка ${error.toFixed(2)}, корпус ${b.pitch.toFixed(0)}°, таз ${xyz(b.hips())}, колено ${leg.knee.toFixed(1)}°${leg.miss > 0.05 ? ` НЕ ДОСТАЁТ ${leg.miss.toFixed(1)}` : ''}, от прямой ${JSON.stringify(straight(b))}, ${R.text()}`;
  { const was = shoulders(b); b.pitch = 72; b.shift.add(V(0, 0.7, 1.2)).sub(was); }
  return { ...R, toe, pose, text };
}
