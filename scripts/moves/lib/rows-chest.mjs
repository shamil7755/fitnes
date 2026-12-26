// Лёжа грудью на наклонной подушке, которая поднимается вперёд: корпус ложится на неё, носки упираются в пол позади.
import { V, deg, rad } from './kit.mjs';
import { cm } from './body.mjs';
import { root } from './solve.mjs';

/** Направления у подушки с наклоном slope °: n — от неё вверх, d — вдоль неё к верхнему краю. */
export const slopeOf = (slope) => { const a = rad(slope); return { n: V(0, Math.cos(a), -Math.sin(a)), d: V(0, Math.sin(a), Math.cos(a)) }; };

/**
 * Лечь грудью: edge — верхний край подушки, slope — её наклон к полу, °, length — длина, over — на сколько плечевые суставы выше края вдоль подушки.
 * Наклон таза подбирается: грудь и живот прижаты одинаково. (То же делает chestOn в freecurls.mjs, но там он не вынесен.)
 */
export function chestOn(b, { edge, slope, width, length }, { over, sink = 0.014, spine = 0, neck = 0 }, log) {
  const { n, d } = slopeOf(slope), part = b.patch('front', /^(pelvis|spine|scapula|clavicle)/, (p, k) => k[2] > 0.2 && Math.abs(p[0]) < width / 2);
  const above = (from, to) => { // насколько тело выше подушки на отрезке от from до to ниже плеч
    const P = b.surface(part), s = b.joint('upper_arm_r');
    let low = Infinity;
    for (let i = 0; i < P.length; i += 3) {
      const down = (s.y - P[i + 1]) * d.y + (s.z - P[i + 2]) * d.z;
      if (down > Math.max(from, over) && down < Math.min(to, over + length)) low = Math.min(low, (P[i + 1] - edge.y) * n.y + (P[i + 2] - edge.z) * n.z);
    }
    return low;
  };
  const lay = (lean) => {
    b.pitch = 90 - slope + lean;
    for (let i = 0; i < 3; i++) { b.shift.addScaledVector(d, over - b.joint('upper_arm_r').sub(edge).dot(d)); b.shift.addScaledVector(n, -sink - above(0, 1)); }
  };
  b.spine = { ...b.spine, flexion: spine }; b.neck = { ...b.neck, flexion: neck };
  lay(root((v) => { lay(v); return (above(0, 0.27) - above(0.33, 0.5)) * 100; }, 0, 3, 1e-3, 12));
  const s = b.joint('upper_arm_r');
  log(`грудью на подушке: наклон таза ${b.pitch.toFixed(1)}°, плечи ${s.toArray().map(cm).join(' ')}, над подушкой на ${cm(s.clone().sub(edge).dot(n))} см, таз ${b.hips().toArray().map(cm).join(' ')}`);
  return { n, d };
}

/** Носки упираются в пол позади таза (или, при heel = 0, вся стопа стоит на площадке с наклоном tip): стопы отодвигаются, пока колени не согнутся ровно на knee °. */
export function toesBehind(b, { x, y = 0, yaw = 7, heel = 40, tip = 0, knee }, log) {
  const set = (z) => b.steps({ x, y, z, yaw, heel, tip })[0];
  let far = b.hips().z - 0.85, near = b.hips().z - 0.1;
  for (let i = 0; i < 22; i++) { const z = (far + near) / 2; if (set(z).knee > knee) near = z; else far = z; }
  const leg = set(near), k = b.joint('shin_r'), a = b.joint('foot_r');
  log(`стопы на носках: z ${near.toFixed(3)}, колени ${leg.knee.toFixed(0)}°, голень ${deg(Math.atan2(k.z - a.z, k.y - a.y)).toFixed(0)}° от отвеса, не хватает ${leg.miss.toFixed(0)} мм`);
  return near;
}
