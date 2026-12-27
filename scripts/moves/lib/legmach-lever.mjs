// Становая тяга в рычажном тренажёре: человек стоит между двумя рычагами, их ось позади него. Рукояти идут по дуге, и наклон у них всё время почти как у кистей.
import { V, deg, lerp, round } from './kit.mjs';
import { along, at, cm, elbowTo } from './body.mjs';
import { cycle } from './cycle.mjs';
import { onFeet } from './hinge-bar.mjs';
import { root } from './solve.mjs';

const POLE = V(-0.6, 0, -0.8);

/**
 * path(low) → (s) → { knee, lean }: s = 0 — рукояти внизу, 1 — стоя; low — сгиб колена внизу, подбирается так, чтобы рукояти пришли на высоту from.
 * axle — [высота оси, на сколько рукояти при ровном рычаге впереди середины стопы], arm — от оси до рукоятей, drop — на сколько они ниже рычага, half — от середины тела.
 * over — центр тяжести от середины стопы [внизу, стоя], share — вес груза в долях тела; girdle — лопатки [внизу, стоя]: [вперёд, вверх].
 */
export function leverLift(b, log, { feet, half, axle: [ya, ahead], arm, drop, from, path, knee0 = 95, over, share, spine, neck, girdle, straight = 5, rhythm, levels, gear }) {
  const stand = onFeet(b, feet), mid = b.arch(feet), za = round(mid + ahead - arm), mix = (p, s) => lerp(p[0], p[1], s);
  const handle = (a, x = -half) => V(x, ya - drop * Math.cos(a) + arm * Math.sin(a), za + drop * Math.sin(a) + arm * Math.cos(a)), dir = (a) => V(0, -Math.sin(a), -Math.cos(a));
  const low = Math.asin((from - ya + drop) / arm); // начальная догадка: ниже она уточняется
  let hz = -0.2, long = 0.6, way = path(knee0), turn = low;
  /** Угол рычага, при котором рукоять в long от плеча: рука прямая. */
  const angle = () => { const S = b.joint('upper_arm_r'); let lo = -0.6, hi = 0.6; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (handle(m).distanceTo(S) > long) lo = m; else hi = m; } return (lo + hi) / 2; };
  const place = (s, rounds = 3, iters = 30) => {
    const { knee, lean } = way(s);
    b.pitch = lean; b.spine = { flexion: spine }; b.neck = { flexion: neck.map((n) => mix(n, s)) };
    Object.assign(b.arm.r, { protraction: mix(girdle[0], s), elevation: mix(girdle[1], s) });
    b.mirror('r', ['arm']);
    let r;
    for (let k = 0; k < rounds; k++) {
      for (let i = 0; i < 5; i++) { stand(knee, hz); turn = angle(); hz += (mid + mix(over, s) - b.com([[share, handle(turn, 0)]]).z) * 0.85; }
      stand(knee, hz);
      const a0 = angle();
      r = b.reach('r', (h, [d]) => [at(h.hold, handle(a0 + d)), along(h.dir, dir(a0 + d)), elbowTo(h, POLE, 160), (h.a.elbow - straight) * 3], { extra: [[0, -0.3, 0.3]], iters, lim: { hand: [-32, 32] } });
      turn = a0 + r.extra[0];
      b.mirror('r', ['arm']);
      const h = b.hand('r');
      long = h.hold.distanceTo(h.shoulder);
    }
    return { a: turn, p: handle(turn), error: r.error };
  };
  b.setArms({ flexion: way(0).lean, abduction: 12, elbow: 12, supination: -80 });
  place(0, 5, 150);
  const bent = root((k) => { way = path(k); return place(0).p.y - from; }, knee0, knee0 + 2, 2e-5, 12);
  way = path(bent);
  log(`внизу рукояти на ${cm(from)} см: колени согнуты на ${bent.toFixed(1)}°, ось рычагов ${cm(ya)} ${cm(za)}, середина стопы ${cm(mid)}`);
  for (const s of [0, 0.25, 0.5, 0.75, 1]) {
    const f = place(s), { knee, lean } = way(s), H = b.hips(), K = b.joint('shin_r'), A = b.joint('foot_r'), S = b.joint('upper_arm_r');
    log(`${s}: колено ${knee.toFixed(0)}°, наклон ${lean.toFixed(0)}°, рычаг ${deg(f.a).toFixed(1)}°, рукояти ${cm(f.p.y)} ${cm(f.p.z)}, плечо ${cm(S.y)} ${cm(S.z)}, таз ${cm(H.y)} ${cm(H.z)}, колено ${cm(K.y)} ${cm(K.z)}, голень ${deg(Math.atan2(K.z - A.z, K.y - A.y)).toFixed(0)}°, ${b.text()}, ошибка ${f.error.toFixed(1)}`);
  }
  place(0, 5);
  return cycle(b, log, { rhythm, levels, gear: (_, { lever }) => gear({ axle: [ya, za], from: round(Math.min(...lever) - 0.012, 1e5), mid }), pose: (u) => { const { a, p } = place(u); return { at: { r: p }, tracks: { lever: round(a, 1e5) } }; } });
}
