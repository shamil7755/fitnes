// Тяга шестигранного грифа: человек внутри рамы, прямые руки по бокам держат рукояти, направленные вдоль стоп.
import { V, deg, lerp, round } from './kit.mjs';
import { along, at, cm, elbowTo } from './body.mjs';
import { cycle } from './cycle.mjs';
import { onFeet } from './hinge-bar.mjs';
import { root } from './solve.mjs';

const AHEAD = V(0, 0, -1), POLE = V(-0.6, 0, -0.8);
/**
 * path(low) → (s) → { knee, lean }: s = 0 — рама на полу, 1 — стоя; low — сгиб колена внизу, подбирается так, чтобы блины легли на пол.
 * floor — ось рамы на полу, rise — рукояти выше неё, half — рукоять от середины, z — где ходит гриф от середины стопы, over — центр тяжести там же [внизу, стоя], share — вес грифа в долях тела.
 */
export function trap(b, log, { feet, half, rise, floor, path, from = 95, z = 0, over, share, spine, neck, girdle, straight = 5, rhythm, levels, gear }) {
  const stand = onFeet(b, feet), mid = b.arch(feet), bz = mid + z, mix = (p, s) => lerp(p[0], p[1], s);
  let hz = -0.2, long = 0.6, way = path(from);
  const barY = () => { const h = b.joint('upper_arm_r'); return h.y - Math.sqrt(long ** 2 - (h.z - bz) ** 2 - (half + h.x) ** 2); };
  const place = (s, rounds = 3, iters = 30) => {
    const { knee, lean } = way(s);
    b.pitch = lean; b.spine = { flexion: spine }; b.neck = { flexion: neck.map((n) => mix(n, s)) };
    Object.assign(b.arm.r, { protraction: mix(girdle[0], s), elevation: mix(girdle[1], s) });
    b.mirror('r', ['arm']);
    let h, r;
    for (let k = 0; k < rounds; k++) {
      for (let i = 0; i < 5; i++) { stand(knee, hz); hz += (mid + mix(over, s) - b.com([[share, V(0, barY() - rise, bz)]]).z) * 0.85; }
      stand(knee, hz);
      const p = V(-half, barY(), bz), q = p.clone();
      r = b.reach('r', (a, [d]) => [at(a.hold, q.copy(p).setY(p.y + d)), along(a.dir, AHEAD), elbowTo(a, POLE, 160), (a.a.elbow - straight) * 3], { extra: [[0, -0.3, 0.3]], iters, lim: { hand: [-32, 32] } });
      b.mirror('r', ['arm']);
      h = b.hand('r');
      long = h.hold.distanceTo(h.shoulder);
    }
    return { y: h.hold.y, error: r.error };
  };
  b.setArms({ flexion: way(0).lean, abduction: 12, elbow: 12, supination: -80 });
  place(0, 5, 150);
  const low = root((k) => { way = path(k); return place(0).y - rise - floor; }, from, from + 2, 2e-5, 12);
  way = path(low);
  log(`внизу рама на ${cm(floor)} см, рукояти на ${cm(floor + rise)}: колени согнуты на ${low.toFixed(1)}°`);
  for (const s of [0, 0.25, 0.5, 0.75, 1]) {
    const f = place(s), { knee, lean } = way(s), H = b.hips(), K = b.joint('shin_r'), A = b.joint('foot_r'), S = b.joint('upper_arm_r');
    log(`${s}: колено ${knee.toFixed(0)}°, наклон ${lean.toFixed(0)}°, рукояти ${cm(f.y)} ${cm(bz)}, плечо ${cm(S.y)} ${cm(S.z)}, таз ${cm(H.y)} ${cm(H.z)}, колено ${cm(K.y)} ${cm(K.z)}, голень ${deg(Math.atan2(K.z - A.z, K.y - A.y)).toFixed(0)}°, ${b.text()}, ошибка ${f.error.toFixed(1)}`);
  }
  place(0, 5);
  return cycle(b, log, { rhythm, levels, gear, pose: (u) => { const { y } = place(u); return { at: { r: V(-half, y, bz) }, tracks: { bar: [round(y - rise), round(bz)] } }; } });
}
