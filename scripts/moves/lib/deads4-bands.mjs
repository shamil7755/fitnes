// Короткие резиновые петли на грифе: в каждую встают стопой, лента проходит под пяткой.
import * as THREE from 'three';
import { round } from './kit.mjs';
import { strap } from './bands-ring.mjs';

const turned = (x, y, z, deg) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(x, y, z), (deg * Math.PI) / 180).toArray().map((v) => round(v, 1e5));
/** Ось опоры ленты (местная y) — вдоль грифа. */
const ALONG = turned(0, 0, 1, -90);

/**
 * Добавить к готовой тяге (поле extra.bar) по петле на каждую ногу: концы петли надеты на гриф по обе стороны голени, середина прижата стопой.
 * inner и outer — места на грифе от середины; foot — как у стоп в расчёте { x, z, yaw }; heel — место ленты вдоль стопы от голеностопа, half — половина прохода под стопой,
 * gap — от середины до каждой из двух полос; tight — растяжение, когда штанга на полу.
 */
export function stepped(move, { inner, outer, foot, heel = 0.01, half = 0.05, gap = 0.016, width = 0.028, tight = 1.06 }, log) {
  const { bar } = move.extra, tracks = { ...move.extra.tracks }, a = (foot.yaw * Math.PI) / 180, add = [];
  for (const [s, side] of [[-1, 'R'], [1, 'L']]) {
    const on = (x) => bar.map(([y, z]) => [round(s * x), y, z, ...ALONG]), q = turned(0, 1, 0, s * foot.yaw);
    const under = (d) => ({ at: [round(s * (foot.x + (heel + d) * Math.sin(a))), 0.004, round((foot.z ?? 0) + (heel + d) * Math.cos(a)), ...q], half });
    tracks[`in${side}`] = on(inner); tracks[`out${side}`] = on(outer);
    add.push(strap(`loop${side}`, [{ track: `in${side}`, r: 0.0147 }, under(gap), { track: `out${side}`, r: 0.0147 }, under(-gap)], { width, thick: 0.0045, tight }).gear(tracks, s < 0 ? log : null));
  }
  move.extra.tracks = tracks;
  move.extra.gear = [...move.extra.gear, ...add];
  return move;
}
