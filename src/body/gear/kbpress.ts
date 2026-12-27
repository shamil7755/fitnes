import * as THREE from 'three';
import { SIDES, type Kit } from './kit';

// Снаряды: жимы гирь, гало, лэндмайн.

/**
 * Насадка с двумя рукоятями на втулке грифа, закреплённого в шарнире (снаряд landmine): x, y, z — шарнир, hold — от него до середины кистей, half — от оси грифа до середины рукояти.
 * Рукояти параллельны грифу. Середина между кистями в каждом кадре — tracks.mine, как у самого грифа.
 */
export interface JamHandle { kind: 'jamhandle'; x: number; y: number; z: number; hold: number; half: number }

export function jamhandle(k: Kit, g: JamHandle) {
  const { group, bar, tube, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber');
  const base = new THREE.Group(), o = new THREE.Group(), cross = g.hold - 0.18, end = g.hold + 0.075;
  base.position.set(g.x, 0, g.z);
  base.userData.moving = true;
  group.add(base);
  o.position.y = g.y;
  base.add(o);
  // хомут на втулке с зажимным винтом
  bar(o, F, [0, 0, cross - 0.1], [0, 0, cross + 0.045], 0.035, 36);
  for (const z of [cross - 0.1, cross + 0.037]) bar(o, F, [0, 0, z], [0, 0, z + 0.008], 0.039, 36);
  bar(o, S, [0, 0.03, cross - 0.062], [0, 0.058, cross - 0.062], 0.007, 16);
  bar(o, R, [0, 0.056, cross - 0.062], [0, 0.074, cross - 0.062], 0.014, 20, 0.012);
  // дуга с рукоятями и косынки к хомуту
  tube(o, F, [[-g.half, 0, end - 0.004], [-g.half, 0, cross], [g.half, 0, cross], [g.half, 0, end - 0.004]], 0.0145, 0.05, 22);
  for (const s of SIDES) {
    bar(o, F, [s * 0.026, 0, cross - 0.088], [s * g.half * 0.52, 0, cross - 0.004], 0.009, 16);
    bar(o, R, [s * g.half, 0, g.hold - 0.068], [s * g.half, 0, end], 0.0165, 28);
    for (const z of [g.hold - 0.074, end - 0.002]) bar(o, S, [s * g.half, 0, z], [s * g.half, 0, z + 0.006], 0.0195, 28);
  }
  const turn = (m: number[]) => {
    const x = m[0] - g.x, y = m[1] - g.y, z = m[2] - g.z;
    base.rotation.y = Math.atan2(x, z);
    o.rotation.x = -Math.atan2(y, Math.hypot(x, z));
  };
  k.poses.push(({ at }) => turn(at.mine));
  k.reach.push(({ at }) => {
    turn(at.mine);
    base.updateMatrixWorld(true);
    return SIDES.flatMap((s) => [cross, end].map((z) => new THREE.Vector3(s * (g.half + 0.02), 0, z).applyMatrix4(o.matrixWorld)));
  });
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type KbpressGear = JamHandle;
export const KBPRESS = { jamhandle };
