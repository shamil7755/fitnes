// Пилатес на животе: таз и бёдра лежат на коврике, голени сгибаются, грудь поднята на предплечьях или мышцами спины; руки в замке за спиной.
import { V } from './kit.mjs';
import { SIDES, X, at, elbowTo, facing, flip, spin } from './body.mjs';
import { clasp } from './absfloor-clasp.mjs';
import { nearest, skinOf } from './pilates2-mat.mjs';
import { root } from './solve.mjs';
import { F, flatLeg, gapOf, shape } from './yoga-floor.mjs';

/**
 * Лечь на живот. lie(c) ставит корпус по описанию c = { pitch, hip — тазобедренные суставы над полом, spine, neck, turn — поворот головы, ° на сустав, protraction, elevation },
 * прямые ноги лежат на коврике коленями и подъёмами стоп; knee = { r, l } — на сколько ° согнуты колени: бёдра при этом не двигаются.
 */
export function prone(b, { apart = 0.075 } = {}) {
  let last;
  return (c, knee = { r: 0, l: 0 }) => {
    shape(b, c); b.neck = { flexion: c.neck, rotation: c.turn ?? 0 }; b.pitch = c.pitch; b.hipsAt(V(0, c.hip, 0));
    last = flatLeg(b, 'r', { x: apart, last });
    b.mirror('r', ['leg']);
    for (const s of SIDES) b.leg[s].shin.flexion += knee[s];
    return last;
  };
}
/** Насколько таз вдавлен в коврик: подобрать высоту тазобедренных суставов. */
export function sinkHips(b, lie, c, sink = 0.006) { c.hip = root((h) => { c.hip = h; lie(c); return gapOf(b, 'таз') + sink; }, c.hip, c.hip + 0.002, 1e-5); lie(c); return c; }

/**
 * Руки в замке за спиной: c — середина замка в мире, turn — насколько пальцы подняты от линии «к стопам», °.
 * put(c, turn, pole) ставит обе руки; fit(c, turn, pole, line) — ещё и подбирает поворот замка, при котором запястья прямее всего.
 */
export function behindBack(b, { yaw = 34 } = {}) {
  const C = clasp(b.fig, { yaw });
  for (const s of SIDES) b.fingers[s] = C[s].fingers;
  const frame = (turn) => spin(X, turn).multiply(spin(X, 180)); // большие пальцы — к телу, остальные — к стопам
  const goal = (s, c, turn) => { const q = frame(turn); return { p: C[s].p.clone().applyQuaternion(q).add(c), q: q.clone().multiply(C[s].q) }; };
  const solve = (s, c, turn, pole, opts = {}) => {
    const side = s === 'r' ? pole : flip(pole), g = goal(s, c, turn), r = b.reach(s, (h) => [at(h.wrist, g.p), facing(h.m, g.q, 14), elbowTo(h, side, 60)], { stiff: 0.3, iters: opts.iters ?? 60, lim: { elbow: [-6, 150], hand: [-70, 70], deviation: [-28, 40] } });
    return { ...r, tilt: b.plant(s, g.q), miss: b.joint('hand_' + s).distanceTo(g.p) * 1000 };
  };
  return {
    goal, put: (c, turn, pole, opts) => SIDES.map((s) => solve(s, c, turn, pole, opts)),
    fit(c, turn, pole) {
      let k = turn;
      for (let i = 0; i < 4; i++) k = b.reach('r', (h, [x]) => { const g = goal('r', c, x); return [at(h.wrist, g.p), facing(h.m, g.q, 20), elbowTo(h, pole, 60)]; }, { extra: [[k, turn - 80, turn + 80]], stiff: 3, lim: { elbow: [-6, 150], hand: [-70, 70], deviation: [-28, 40] } }).extra[0];
      return k;
    },
    /** Зазор между кистями и спиной, м. */
    clear(world = b.world()) {
      const back = b.patch('спина и таз', /^(pelvis|spine|thigh)/, (p, n) => n[2] < 0.3 && p[1] > 0.6 && p[1] < 1.25), hands = b.patch('обе кисти', /^(hand|index|middle|ring|little|thumb)/);
      return nearest(b, hands, skinOf(b, back, world, 0.12), world).gap;
    },
  };
}
export { F, gapOf };
