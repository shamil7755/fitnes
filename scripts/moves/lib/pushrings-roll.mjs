// Разведение рук в упоре лёжа: ладони на грифах, которые лежат на блинах вдоль тела и катятся в стороны. Локти почти не сгибаются — грудь опускается сама.
import { cm, xyz } from './body.mjs';
import { cycle } from './cycle.mjs';
import { V, lerp } from './kit.mjs';
import { Prone, ahead } from './pushfloor.mjs';
import { onHands, still, tell } from './pushrings.mjs';

/** Гладкая кривая через значения, взятые через равные промежутки от 0 до 1. */
const smooth = (list) => (u) => {
  const n = list.length - 1, i = Math.min(n - 1, Math.max(0, Math.floor(u * n))), t = u * n - i, [a, b, c, d] = [-1, 0, 1, 2].map((k) => list[i + k] ?? 2 * list[i + (k < 0 ? 0 : 1)] - list[i + (k < 0 ? 1 : 0)]);
  return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
};

/**
 * axle — высота оси грифа (радиус блина), x — [широко, рядом]: кисть от середины, bend — сгиб локтей там же, °; phi — угол подошв к полу, blades — выдвижение лопаток, lead — на сколько кисти впереди плеч, когда грифы рядом, м;
 * pole(u) — куда смотрит правый локоть. u = 0 — грифы разведены, 1 — рядом.
 */
export function rollOn(fig, log, { hold, axle, x, bend, phi = [58, 66], blades = [-12, 8], lift = -4, lead = 0, neck, line = 1.5, wrist = -12, pole, feet = { x: 0.11 }, nodes = 12, rhythm, levels, gear }) {
  const b = new Prone(fig, { feet, floor: 0, lift, neck }).grasp(hold);
  b.setArms({ flexion: 80, abduction: 5, rotation: 0, elbow: 10, supination: -90, hand: -10 });
  let z = 1.28, r;
  const body = (y, u) => { b.blades(lerp(...blades, u)); b.lay({ at: V(0, y, ahead(b, y, lerp(...phi, u))), line }); };
  const arms = (u, iters, more) => { const S = still(V(-lerp(...x, u), axle, z)); return { S, error: onHands(b, { spots: S, pole: pole(u), wrist, over: null, lim: [-60, 40], ...more }, { times: 1, iters }) }; };
  /** Высота плечевого пояса, при которой локти согнуты как задано. */
  const settle = (y, u, times, iters) => { for (let i = 0; i < times; i++) { body(y, u); const was = b.shift.y; arms(u, iters, { straight: lerp(...bend, u) }); y += b.shift.y - was; } return y; };
  let y = axle + 0.57;
  for (let i = 0; i < 6; i++) { y = settle(y, 1, 2, 80); body(y, 1); z = b.chest().z + lead; }
  z = Math.round(z * 1000) / 1000;
  const heights = [];
  for (let i = nodes; i >= 0; i--) heights[i] = y = settle(y, i / nodes, i === nodes ? 6 : 4, 60);
  const height = smooth(heights), go = (u, iters) => { body(height(u), u); return arms(u, iters); };
  for (const u of [0, 0.5, 1]) {
    for (let i = 0; i < 3; i++) r = go(u, 90);
    log(`${u}: грифы ${cm(lerp(...x, u))} см от середины, z ${cm(z)}, ошибка ${r.error.toFixed(1)}, подошвы ${b.phi.r.toFixed(0)}°, плечевой пояс ${xyz(b.chest())}, до пола грудь ${cm(b.gapOf())}, лицо ${cm(b.gapOf('face'))} см\n     ${tell(b)}`);
  }
  for (let i = nodes; i >= 0; i--) go(i / nodes, 40);
  if (rhythm.u(0) > 0.5) for (let i = 1; i <= nodes; i++) go(i / nodes, 40);
  return cycle(b, log, { rhythm, levels, gear, grips: 'r', pose: (u) => { const { S } = go(u, 25); return { at: { r: S.r.p, l: S.l.p } }; } });
}
