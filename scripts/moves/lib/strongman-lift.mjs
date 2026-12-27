// Рычаг, который поднимают за ближний конец: рама с машиной лежит дальним концом на полу и поворачивается вокруг него, рукояти по бокам от ног идут по дуге.
import { V, deg, lerp, round } from './kit.mjs';
import { along, at, cm, elbowTo } from './body.mjs';
import { cycle } from './cycle.mjs';
import { onFeet } from './hinge-bar.mjs';
import { root } from './solve.mjs';

const POLE = V(-0.6, 0, -0.8);
/**
 * path(low) → (s) → { knee, lean }: s = 0 — рама на опоре, 1 — стоя; сгиб колена внизу подбирается так, чтобы рукояти были на высоте floor.
 * half — рукояти от середины, z — где они внизу от середины стопы, hinge — ось рычага: [высота, z] в мире. over — центр тяжести от середины стопы [внизу, стоя], share — вес в руках в долях тела.
 * Путь raise — на сколько рычаг повёрнут, рад.
 */
export function lever(b, log, { feet, half, floor, z, hinge: [hy, hz0], path, from = 90, over, share, spine, neck, girdle, straight = 5, rhythm, levels, gear }) {
  const stand = onFeet(b, feet), mid = b.arch(feet), z0 = mid + z, R = Math.hypot(floor - hy, hz0 - z0), a0 = Math.asin((floor - hy) / R), mix = (p, s) => lerp(p[0], p[1], s);
  const angle = (y) => Math.asin((y - hy) / R) - a0, ahead = (y) => hz0 - Math.sqrt(R * R - (y - hy) ** 2);
  let hip = -0.2, long = 0.6, way = path(from), y = floor;
  const place = (s, rounds = 3, iters = 30) => {
    const { knee, lean } = way(s);
    b.pitch = lean; b.spine = { flexion: spine.map((k) => (Array.isArray(k) ? mix(k, s) : k)) }; b.neck = { flexion: neck.map((n) => mix(n, s)) };
    for (const k of ['r', 'l']) b.arm[k] = { ...b.arm[k], protraction: mix(girdle[0], s), elevation: mix(girdle[1], s) };
    const reach = () => { const h = b.joint('upper_arm_r'); for (let i = 0; i < 6; i++) y = h.y - Math.sqrt(Math.max(0.01, long ** 2 - (h.z - ahead(y)) ** 2 - (half + h.x) ** 2)); };
    let h, r;
    for (let k = 0; k < rounds; k++) {
      for (let i = 0; i < 8; i++) { stand(knee, hip); reach(); hip += (mid + mix(over, s) - b.com([[share, V(0, y, ahead(y))]]).z) * 0.7; }
      stand(knee, hip); reach();
      const p = V(-half, y, ahead(y)), q = p.clone(), a = angle(y), axis = V(0, Math.sin(a), -Math.cos(a));
      r = b.reach('r', (m, [d]) => [at(m.hold, q.copy(p).setY(p.y + d)), along(m.dir, axis), elbowTo(m, POLE, 160), (m.a.elbow - straight) * 3], { extra: [[0, -0.3, 0.3]], iters, lim: { hand: [-32, 32] } });
      b.mirror('r', ['arm']);
      h = b.hand('r');
      long = h.hold.distanceTo(h.shoulder);
    }
    y = h.hold.y;
    return { y, z: ahead(y), a: angle(y), error: r.error };
  };
  b.setArms({ flexion: way(0).lean, abduction: 12, elbow: 12, supination: -80 });
  place(0, 6, 150);
  const low = root((k) => { way = path(k); return place(0).y - floor; }, from, from + 2, 2e-5, 14);
  way = path(low);
  log(`внизу рукояти на ${cm(floor)} см: колени согнуты на ${low.toFixed(1)}°`);
  for (const s of [0, 0.25, 0.5, 0.75, 1]) {
    const f = place(s), { knee, lean } = way(s), H = b.hips(), K = b.joint('shin_r'), A = b.joint('foot_r'), S = b.joint('upper_arm_r');
    log(`${s}: колено ${knee.toFixed(0)}°, наклон ${lean.toFixed(0)}°, рукояти ${cm(f.y)} ${cm(f.z)}, рычаг ${deg(f.a).toFixed(1)}°, плечо ${cm(S.y)} ${cm(S.z)}, таз ${cm(H.y)} ${cm(H.z)}, голень ${deg(Math.atan2(K.z - A.z, K.y - A.y)).toFixed(0)}°, ${b.text()}, ошибка ${f.error.toFixed(1)}`);
  }
  place(0, 6);
  return cycle(b, log, { rhythm, levels, gear: () => gear(z0), pose: (u) => { const f = place(u); return { at: { r: V(-half, f.y, f.z) }, tracks: { raise: [round(f.a, 1e5)] } }; } });
}
