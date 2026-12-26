// Выпады в движении: человек шагает по полу, а в кадре остаётся на месте — вместо него назад едет дорожка (walkway).
import { V, lerp, round } from './kit.mjs';
import { SIDES, cm, flip, other } from './body.mjs';
import { cycle } from './cycle.mjs';
import { flow, legLevels, sway } from './lunge-kit.mjs';
import { wayTrack } from './traps-walk.mjs';
import { chest, deep, floorOf, hipUnder, kneeRow, pose, put, swing, tellHeld } from './lunges2-step.mjs';

/** Отрезки одного выпада, с: пауза внизу, подъём с переносом задней ноги вперёд, опускание. */
export const WALK = [{ id: 'touch', dur: 0.2 }, { id: 'up', dur: 1.2 }, { id: 'down', dur: 1.6 }];

/** T — нижнее положение, как у lunges; floor — высота дорожки. Время внутри выпада τ идёт от нижнего положения; отрыв задней стопы — go.off, касание — go.on, heel — когда пятка стоящей ноги начинает подниматься, com(c, L) — путь центра тяжести от передней стопы. */
export function walking(fig, log, { b, hands, T, go: G, levels, floor, mark: marks = 3 }) {
  const H = WALK.reduce((s, p) => s + p.dur, 0), stay = { x: 0.1, z: 0, y: floor, yaw: 6 }, rel = (z) => ({ ...stay, z });
  const torso = (k) => { b.pitch = lerp(...T.lean, k); b.spine = { ...b.spine, flexion: chest(lerp(-0.3, 0, k)) }; b.neck = { flexion: lerp(-0.5, -2, k) }; };
  const mass = () => b.com(hands.load());
  torso(1); b.hipsAt(V(0, 0.6, 0));
  hands.set(true);
  const { place, low, long } = deep(b, { stay, over: { ...stay }, T: { ...T, gap: T.gap + floor } });
  const legs = place(); hands.set();
  const c1 = mass(), mark = round((2 * long) / (2 * marks), 1e5), W = { kind: 'walkway', length: 2.3, width: 0.62, step: mark, top: floor, z: 0.02 };
  log(`внизу: таз ${cm(low)} см, шаг ${cm(long)} см, колени ${legs.map((l) => l.knee.toFixed(0)).join(' и ')}°, центр тяжести ${cm(c1.z)}`);
  // передняя стопа: касание пяткой, вся стопа на полу, потом пятка поднимается, стопа отрывается и уходит на два шага вперёд
  const first = G.on - H, land = flow([[first, -13], [first + 0.4, 0]]), leave = flow([[G.heel, 0], [H, T.heel], [H + G.off, T.heel + 5], [H + lerp(G.off, G.on, 0.5), 20], [H + G.on, -13]]);
  const tilt = (x) => (x < first + 0.4 ? land(x) : x < G.heel ? 0 : leave(x));
  const step = swing(fig, { from: rel(0), to: rel(2 * long), tilt, air: [H + G.off, H + G.on], lift: G.lift, peak: G.peak, wait: G.wait });
  // стопа, которая в нижнем положении n впереди; x — время от него
  const foot = (x) => (x > H + G.on ? { ...step(x - 2 * H), p: step(x - 2 * H).p.add(V(0, 0, 2 * long)) } : step(Math.max(first, x)));
  const y = flow(G.y(low)), total = 2 * H, lap = (t) => ((t % total) + total) % total;
  // центр тяжести вдоль дорожки: пауза внизу, ровный проход над стоящей стопой, торможение на передней ноге; вбок — к той ноге, на которой человек стоит
  const cz = flow(G.com(c1.z, long)), px = [0, 1].flatMap((n) => [[0.35, 0], [0.7, 1], [G.on - 0.15, 1], [G.on + 0.5, 0]].map(([t, v]) => [n * H + t, 0.085 * v * (n ? -1 : 1)]));
  const cx = sway(px, total, 2.6), at = (t) => { const n = Math.floor(t / H + 1e-9); return cz(t - n * H) + n * long; };
  const h = b.hips(), rows = [];
  let miss = 0;
  const note = [];
  h.set(0, low, 0);
  const body = (t0) => {
    const t = lap(t0), n = t < H ? 0 : 1, tau = t - n * H, F = n ? 'r' : 'l', R = other(F), go = at(t);
    const k = Math.min(1, Math.max(0, (y(tau) - 0.872 - floor) / (low - 0.872 - floor))), spinTo = G.turn * Math.cos((Math.PI * t) / H); // таз чуть повёрнут за задней ногой
    torso(k);
    b.spine.rotation = spinTo / 5; b.pelvis = { rotation: -spinTo };
    // мир едет: центр тяжести остаётся в середине кадра
    const move = (f, z) => ({ ...f, p: f.p.clone().add(V(0, 0, z)) }), pf = move(foot(tau), n * long - go), pr = move(foot(tau + H), (n - 1) * long - go), side = (s, p) => (s === 'r' ? p : flip(p));
    let lf, lr;
    for (let i = 0; i < 5; i++) {
      b.hipsAt(h);
      h.y = hipUnder(b, y(tau), { [F]: [side(F, pf.p), 9], [R]: [side(R, pr.p), 9] }, h, i === 4 && note, tau);
      b.hipsAt(h); lf = put(b, F, pf); lr = put(b, R, pr); hands.set();
      if (i < 4) { const m = mass(); h.x += cx(t) - m.x; h.z -= m.z; }
    }
    miss = Math.max(miss, lf.miss, lr.miss);
    rows.push(F === 'r' ? [lf.knee, lr.knee] : [lr.knee, lf.knee]);
    return { tracks: { way: wayTrack(at(t), mark) } };
  };
  let from = 0;
  const phases = [0, 1].flatMap(() => WALK.map((p) => ({ id: p.id, from: round(from), to: round(from += p.dur) })));
  const res = cycle(b, log, { rhythm: { total, phases, u: () => 0 }, grips: hands.grips ?? '', pose: (_, t) => body(t), levels: legLevels(levels), gear: (frames) => [W, ...(hands.gear?.(frames) ?? [])] });
  kneeRow(rows.slice(-res.frames.length), log);
  tellHeld(note, log);
  if (miss > 0.5) log(`НОГА НЕ ДОСТАЁТ ${miss.toFixed(1)} мм`);
  floorOf(b, res.frames, log, floor);
  // стоящая стопа едет вместе с дорожкой: насколько она по ней скользит
  const soles = SIDES.map((s) => b.patch('sole_' + s, new RegExp(`^(foot|toes)_${s}`), (p, k) => k[1] < -0.3)), N = res.frames.length;
  let slip = 0, when = 0, zs = [0, 0];
  res.frames.forEach((f, i) => {
    const g = res.frames[(i + 1) % N], d = at((i + 1) / 15) - at(i / 15);
    for (const part of soles) { const P = b.surface(part, f.world), Q = b.surface(part, g.world); for (let v = 0; v < P.length; v += 3) if (P[v + 1] < floor + 0.004) { zs = [Math.min(zs[0], P[v + 2]), Math.max(zs[1], P[v + 2])]; if (Q[v + 1] < floor + 0.004) { const e = Math.hypot(P[v] - Q[v], P[v + 2] - Q[v + 2] - d); if (e > slip) { slip = e; when = f.t; } } } }
  });
  log(`стоящая стопа скользит по дорожке до ${(slip * 1000).toFixed(1)} мм за кадр (в ${when.toFixed(2)} с); стопы на ней от ${cm(zs[0])} до ${cm(zs[1])} см; метка ${mark} м`);
  return res;
}
