// Резиновая лента в кулаках: растянутая между ними или пропущенная под стопами (снаряд band в src/body/gear/bands.ts).
import * as THREE from 'three';
import { lay } from '../../../src/body/gear/bands.ts';
import { V, round } from './kit.mjs';
import { cm } from './body.mjs';

/** Лента через опоры over: длина в покое — чуть короче самого короткого положения (tight — во сколько раз она растянута уже в нём). */
export function strip(frames, tracks, { over, width, thick, tight = 1.04 }, log) {
  const hand = (g) => g && { p: V(...g), q: new THREE.Quaternion(...g.slice(3)) }, set = { over, width, thick, rest: 1e9 };
  const long = frames.map((_, i) => lay(set, { at: {}, grip: hand(tracks.grip[i]), gripL: hand(tracks.gripL?.[i]) }).length), rest = Math.min(...long) / tight;
  log?.(`лента: ${cm(Math.min(...long))}…${cm(Math.max(...long))} см, в покое ${cm(rest)}, растягивается до ${(Math.max(...long) / rest).toFixed(2)}`);
  return { kind: 'band', over, width, thick, rest: round(rest) };
}

/** Под обеими стопами, поперёк их середины. */
export function underfoot(b, frames, tracks, own, log) {
  const w = frames[0].world, a = b.joint('foot_r', w), t = b.joint('toes_r', w), p = a.lerp(t, 0.55), at = (s) => [round(s * -p.x), 0.0005, round(p.z)];
  return strip(frames, tracks, { over: [{ fist: 'r' }, { at: at(1).map((v, i) => (i ? v : -v)), half: 0.052 }, { at: at(1), half: 0.052 }, { fist: 'l' }], ...own }, log);
}
