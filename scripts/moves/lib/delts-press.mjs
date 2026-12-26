// Жимы над головой: рукояти идут от плеч вверх до почти прямых рук. Плечевой сустав при этом сам поднимается вслед за рукой.
import { V, lerp, rad } from './kit.mjs';
import { SIDES, along, at, cm, elbowTo } from './body.mjs';
import { cycle } from './cycle.mjs';

/** Плавная ступенька: 0 до a, 1 после b. */
export const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Скамья с почти отвесной спинкой: опора для жимов сидя (в приложении — upright). */
export const BENCH = { top: 0.395, width: 0.28, thick: 0.07, tilt: 80, back: 0.68, seat: 0.35, rise: 2 };
const SINK = { hips: 0.012, back: 0.01, head: 0.004, seat: 0.02 };

/**
 * Сесть к спинке: ягодицы на сиденье у самого сгиба, таз и верх спины касаются спинки, стопы целиком на полу. Плечевые суставы — в z = 0, сгиб — b.hinge.
 * У lie() плоскость сиденья бесконечная, а бёдра за его краем опускаются ниже, поэтому посадка по высоте считается здесь — только там, где сиденье есть.
 */
export function seated(b, { bench = BENCH, spine = [-1, -1, 0, 1, 1], neck = 0, feet = { x: 0.21, z: 0.48, yaw: 14 } } = {}, log) {
  const c = Math.cos(rad(bench.tilt)), s = Math.sin(rad(bench.tilt)), n = V(0, Math.cos(rad(bench.rise)), -Math.sin(rad(bench.rise))), part = b.patch('sit', /^(pelvis|thigh)/, (p) => p[1] > 0.5 && p[1] < 1.0);
  b.spine = { ...b.spine, flexion: spine };
  let legs;
  for (let i = 0; i < 4; i++) {
    b.lie({ top: bench.top, width: bench.width, sink: SINK, tilt: bench.tilt, seat: null, head: neck });
    for (let k = 0; k < 5; k++) {
      const P = b.surface(part);
      let low = Infinity;
      for (let e = 0; e < P.length; e += 3) { const z = P[e + 2] - b.hinge; if (z > 0 && z < bench.seat - 0.02 && Math.abs(P[e]) < bench.width / 2 + 0.01) low = Math.min(low, (P[e + 1] - bench.top) * n.y + z * n.z); }
      const t = (-SINK.seat - low) / (s * n.y - c * n.z); // вдоль спинки
      b.shift.y += s * t; b.hinge += c * t; // плечи остаются в z = 0, отодвигается скамья
      legs = b.steps(feet);
    }
  }
  log?.(`сидит у спинки: колени ${legs[0].knee.toFixed(0)}° на высоте ${cm(b.joint('shin_r').y)} см, таз ${cm(b.hips().y)} см, плечи ${cm(b.joint('upper_arm_r').y)} см от пола, сгиб скамьи z ${b.hinge.toFixed(3)}, не достаёт ${legs[0].miss.toFixed(0)} мм`);
  return b;
}

/**
 * way(v, high) → { p, axis, pole, wrist } правой руки: место рукояти, её направление, куда смотрит локоть, наклон кисти (v = 0 — у плеч, 1 — над головой).
 * Вместо axis можно дать turn(рука) — свои ошибки разворота рукояти.
 * high — высота рукоятей наверху: подбирается так, чтобы локоть был согнут ровно на straight °. body(v, p) — поза тела (если стоит — вместе со снарядом над серединой стоп).
 * begin — примерная рука внизу: место запястья от рукояти и разворот предплечья (см. aimAt). track(v, p) — числа для снаряда.
 */
export function overhead(b, log, { way, body, protraction, elevation, straight = 7, begin, rhythm, track, levels, gear, grips = '', k = 160, stiff = 1, lim, near }) {
  let high = 0;
  const girdle = (v) => { for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(protraction[0], protraction[1], v), elevation: lerp(elevation[0], elevation[1], v) }); };
  const errors = (h, w, p = w.p) => [at(h.hold, p), w.axis ? along(h.dir, w.axis) : w.turn(h), elbowTo(h, w.pole, k)];
  const opts = (w, more) => ({ wrist: w.wrist, stiff, ...more, lim: { hand: [-34, 34], ...lim } });
  const place = (v, iters) => {
    const w = way(v, high);
    girdle(v);
    body(v, w.p);
    const r = b.reach('r', (h) => errors(h, w), opts(w, { iters }));
    b.mirror('r', ['arm']);
    return { ...r, w };
  };
  // внизу рука сложена, дальше — по шагам вверх, пока локоть не разогнётся
  girdle(0);
  body(0, way(0, high).p);
  high = b.joint('upper_arm_r').y + 0.55;
  const w0 = way(0, high);
  b.aimAt('r', w0.p.clone().add(begin.wrist), w0.pole, begin.twist);
  b.mirror('r', ['arm']);
  let r;
  for (let i = 0; i < 3; i++) r = place(0, 120);
  const first = b.arm.r, low = b.hand('r');
  log(`внизу: рукоять ${low.hold.toArray().map(cm).join(' ')} (от плеча ${low.hold.clone().sub(low.shoulder).toArray().map(cm).join(' ')}), локоть ${low.elbow.toArray().map(cm).join(' ')}, запястье ${low.wrist.toArray().map(cm).join(' ')}, ошибка ${r.error.toFixed(1)}, ${b.text()}`);
  for (let i = 1; i <= 20; i++) place(i / 20 * 0.92, 60);
  for (let i = 0; i < 6; i++) {
    const w = way(1, high);
    girdle(1);
    body(1, w.p);
    const q = w.p.clone(), s = b.reach('r', (h, [d]) => [errors(h, w, q.copy(w.p).setY(w.p.y + d)), (h.a.elbow - straight) * 3], opts(w, { extra: [[i ? 0 : -0.05, -0.4, 0.4]], iters: 150 }));
    b.mirror('r', ['arm']);
    high += s.extra[0];
  }
  r = place(1, 200);
  const last = b.arm.r, top = b.hand('r');
  log(`наверху: рукоять ${top.hold.toArray().map(cm).join(' ')} (от плеча ${top.hold.clone().sub(top.shoulder).toArray().map(cm).join(' ')}), плечо ${top.shoulder.toArray().map(cm).join(' ')}, локоть ${top.elbow.toArray().map(cm).join(' ')}, ошибка ${r.error.toFixed(1)}, ${b.text()}`);
  // и рукоять, и локоть идут ровно: у прямой руки локоть разгибается быстро, а кисть почти стоит
  const N = 40, table = [[0, 0]];
  b.arm.r = first; b.mirror('r', ['arm']);
  let worst = 0, was = null;
  for (let i = 0; i <= N; i++) {
    r = place(i / N, 80);
    worst = Math.max(worst, r.error);
    const now = [r.w.p, b.arm.r.elbow, b.joint('forearm_r')];
    if (was) table.push([i / N, table.at(-1)[1] + Math.hypot(now[0].distanceTo(was[0]) / 0.3, (now[1] - was[1]) / 60, now[2].distanceTo(was[2]) / 0.2)]);
    was = now;
  }
  log(`самая большая ошибка подбора ${worst.toFixed(1)}`);
  const share = (u) => { const want = u * table[N][1], i = Math.max(1, table.findIndex(([, c]) => c >= want - 1e-9)), [v0, c0] = table[i - 1], [v1, c1] = table[i]; return v0 + (v1 - v0) * Math.min(1, Math.max(0, (want - c0) / (c1 - c0))); };
  if (rhythm.u(0, 'r') < 0.5) { b.arm.r = first; b.mirror('r', ['arm']); } else { b.arm.r = last; b.mirror('r', ['arm']); }
  const res = cycle(b, log, {
    rhythm, levels, gear, grips,
    pose: (u) => { const v = share(u), { w } = place(v, 40); return { at: { r: w.p }, tracks: track?.(v, w.p) }; },
  });
  near?.(res);
  return res;
}
