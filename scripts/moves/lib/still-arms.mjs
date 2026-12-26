// Неподвижные картинки на трицепс, предплечья и шею: общие расчёты.
import { V, rad } from './kit.mjs';
import { cm } from './body.mjs';
import { ezAxis } from './base.mjs';
import { root } from './solve.mjs';

/** Внутренние изгибы EZ-грифа, хват сверху. */
export const EZ = { x: 0.108, y: -0.026, slope: -0.4483 };
/** Направление рукояти на EZ-грифе хватом сверху: o — куда смотрит волна. */
export const ezOver = (o) => { const a = ezAxis(o, EZ.slope).multiplyScalar(-1); return a.setX(-Math.abs(a.x)); };
/** Рука с EZ-грифом: плечо вдоль u, предплечье сгибается к m на bend °. */
export function skull(u, m, bend, wrist = -8) {
  const a = rad(bend - 4), o = m.clone().multiplyScalar(Math.cos(a)).addScaledVector(u, -Math.sin(a)).setX(0).normalize();
  return { u, m, bend, twist: -65, axis: ezOver(o), half: EZ.x, wrist, o };
}

/** Лечь грудью на наклонную подушку, которая поднимается вперёд (как в freecurls.mjs): edge — её верхний край, slope — наклон, °; over — плечи выше края, м. */
export function chestOn(b, { edge, slope, width, length }, { over, sink = 0.014, spine = 0, neck = 0 }, log) {
  const a = rad(slope), n = V(0, Math.cos(a), -Math.sin(a)), d = V(0, Math.sin(a), Math.cos(a));
  const part = b.patch('front', /^(pelvis|spine|scapula|clavicle)/, (p, k) => k[2] > 0.2 && Math.abs(p[0]) < width / 2);
  const above = (from, to) => {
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
  const lean = root((v) => { lay(v); return (above(0, 0.27) - above(0.33, 0.5)) * 100; }, 0, 3, 1e-3, 12);
  lay(lean);
  log(`грудью на подушке: наклон ${b.pitch.toFixed(1)}°, плечи ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}, таз ${b.hips().toArray().map(cm).join(' ')}`);
  return { n, d };
}
