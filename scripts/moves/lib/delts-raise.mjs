// Подъёмы гантелей почти прямой рукой: в стороны, перед собой, в наклоне. Двигается плечо, локоть чуть согнут и угла не меняет.
import { V, deg, lerp, rad } from './kit.mjs';
import { SIDES, along, cm, elbowTo, flip } from './body.mjs';
import { cycle, edge } from './cycle.mjs';

/** Направление руки: rise — насколько она поднята от отвеса, °; ahead — куда: 0 — точно в сторону, 90 — вперёд. Для правой руки. */
export const reachOut = (rise, ahead) => V(-Math.sin(rad(rise)) * Math.cos(rad(ahead)), -Math.cos(rad(rise)), Math.sin(rad(rise)) * Math.sin(rad(ahead)));

/**
 * arm(u) → { d, bend, axis, pole, wrist } правой руки: направление от плеча к запястью, сгиб локтя, направление рукояти, куда смотрит локоть, наклон кисти (u = 1 — наверху).
 * turns — руки работают по очереди. body(ur, ul) — поза тела, если оно двигается.
 */
export function raise(b, log, { arm, protraction = [0, 0], elevation = [0, 0], turns = false, body, rhythm, levels, gear, grips = 'r', begin = 0, lim, near }) {
  const solve = (s, u, iters) => {
    const side = (v) => (s === 'r' ? v : flip(v)), { d, bend, axis, pole, wrist = 0 } = arm(u), dir = side(d), ax = side(axis), po = side(pole);
    Object.assign(b.arm[s], { protraction: lerp(protraction[0], protraction[1], u), elevation: lerp(elevation[0], elevation[1], u) });
    return b.reach(s, (h) => [along(h.wrist.clone().sub(h.shoulder).normalize(), dir, 60), h.a.elbow - bend, along(h.dir, ax), elbowTo(h, po, 200)], { wrist, stiff: 2, iters, lim: { hand: [-32, 32], ...lim } });
  };
  // начало: рука внизу, потом по шагам до того места, с которого начинается повтор
  let worst = 0;
  const place = (ur, ul, iters) => {
    body?.(ur, ul);
    const r = solve('r', ur, iters);
    worst = Math.max(worst, r.error);
    if (turns) worst = Math.max(worst, solve('l', ul, iters).error); else b.mirror('r', ['arm']);
  };
  const a0 = arm(0);
  for (const s of SIDES) { const f = (v) => (s === 'r' ? v.clone() : flip(v)); b.aim(s, { u: f(a0.d), m: f(a0.pole).negate(), bend: a0.bend, twist: begin }); }
  for (let i = 0; i < 3; i++) place(0, 0, 120);
  const r0 = rhythm.u(0, 'r'), l0 = rhythm.u(0, 'l');
  for (let i = 1; i <= 12; i++) place(r0 * i / 12, l0 * i / 12, 60);
  worst = 0;
  const res = cycle(b, log, { rhythm, levels, gear, grips, pose: (u, t) => { place(u, turns ? rhythm.u(t, 'l') : u, 40); } });
  for (const [k, name] of [[0, 'внизу'], [1, 'наверху']]) {
    const f = edge(res, k), h = b.hand('r', f.world), w = h.wrist.clone().sub(h.shoulder);
    log(`${name}: плечо ${h.shoulder.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, запястье ${h.wrist.toArray().map(cm).join(' ')}, рукоять ${h.hold.toArray().map(cm).join(' ')}, рука поднята на ${deg(Math.acos(-w.y / w.length())).toFixed(0)}°`);
  }
  log(`самая большая ошибка подбора ${worst.toFixed(1)}`);
  near?.(res);
  return res;
}
