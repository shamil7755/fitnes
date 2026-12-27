// Резина для плеч: трубка с рукоятями под стопами.
import { V, round } from './kit.mjs';
import { cm, flip } from './body.mjs';

const STRAP = 0.17; // от рукояти до втулки, как в barpress.ts

/** Где трубка выходит из-под стопы наружу: [от середины, z]. */
export function underSole(b, feet, log) {
  const z = b.arch(feet) - 0.02, P = b.surface(b.patch('foot', /^(foot|toes)_r/));
  let out = 0;
  for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i + 2] - z) < 0.012 && P[i + 1] < 0.03) out = Math.max(out, -P[i]);
  log?.(`трубка выходит из-под стопы: ${cm(out + 0.004)} ${cm(z)}`);
  return [round(out + 0.004), round(z)];
}

/** Снаряд standtube и его пути: стропа и трубка — на одной прямой от рукояти к стопе. Пути дописываются в res после расчёта через tubeTracks. */
export function tubeGear(b, frames, foot, log) {
  const from = V(-foot[0], 0.012, foot[1]), long = frames.map((f) => b.hand('r', f.world).hold.distanceTo(from) - STRAP), rest = round(Math.min(...long) / 1.06);
  log?.(`трубка: ${cm(Math.min(...long))}…${cm(Math.max(...long))} см от стопы, в покое ${cm(rest)}, растягивается до ${(Math.max(...long) / rest).toFixed(2)}`);
  return { kind: 'standtube', r: 0.0085, rest, grip: 0.0165, foot };
}
/** Куда смотрит стропа и где проходит трубка — по кадрам, для правой руки (левая — отражение). */
export function tubeTracks(b, frames, foot) {
  const from = V(-foot[0], 0.012, foot[1]), strap = [], tube = [];
  for (const f of frames) {
    const h = b.hand('r', f.world).hold, d = from.clone().sub(h).normalize(), mid = h.clone().addScaledVector(d, STRAP).lerp(from, 0.5);
    strap.push(flip(flip(d)).toArray().map((v) => round(v))); tube.push(mid.toArray().map((v) => round(v)));
  }
  return { strap, tube };
}
