// Мостик «позвонок за позвонком»: сначала подкручивается таз, потом спина отрывается от коврика снизу вверх; затылок, ладони и стопы стоят на месте.
// Голова — к −z, лицом вверх, ступни — к +z; в начале плечевые суставы — в z = 0.
import { cm } from './body.mjs';
import { bend, bisect } from './bridges-floor.mjs';
import { layText } from './pilates-supine.mjs';
import { cushion, glide } from './pilates2-mat.mjs';

const sum = (a) => a.reduce((s, v) => s + v, 0), UP = { x: 0, y: 1, z: 0 };

/**
 * keys — [{ at, spine: [5 сгибов, °], chest }, …] по доле пути at = 0…1: 0 — лежит, 1 — мостик; chest — наклон грудной клетки, ° (−90 — лежит ровно, меньше — таз выше плеч).
 * Между строками — плавно; спина лежит на коврике как на мягкой опоре. legs() — поставить ноги: стопы на полу. Возвращает put(w).
 */
export function peelUp(b, { top, keys, legs, knots = 50, volume = 2.2e-5 }, log) {
  const curve = [0, 1, 2, 3, 4].map((j) => glide(keys.map((k) => [k.at, k.spine[j]]))), chest = glide(keys.map((k) => [k.at, k.chest]));
  const bed = cushion(b, { part: b.patch('спина на коврике', /^(pelvis|spine|scapula|clavicle|thigh)/, (p, n) => n[2] < 0.6 && p[1] > 0.7 && p[1] < 1.45), top, volume }), nape = b.patch('затылок', /^head/, (p, n) => n[2] < -0.05);
  const form = (w) => { const s = curve.map((f) => f(w)); b.spine = { flexion: s }; b.pitch = chest(w) - sum(s); }, T = [];
  form(0); b.neck = { flexion: 0 };
  b.shift.set(0, 0, 0); b.shift.y = top + 0.1; b.shift.z = -b.joint('upper_arm_r').z;
  let head = null;
  for (let i = 0; i <= knots; i++) {
    const w = i / knots;
    form(w);
    for (let k = 0; k < 4; k++) {
      legs(); bed.settle();
      b.neck = { flexion: bisect((n) => { b.neck = { flexion: n }; return b.gap(nape, UP, top) + 0.003; }, -12, 32, 18) };
      if (head === null) b.shift.z -= b.joint('upper_arm_r').z; else b.shift.z -= b.joint('head').z - head;
    }
    legs();
    head ??= b.joint('head').z;
    T.push([b.shift.y, b.shift.z, b.neck.flexion]);
    if (log && i % (knots / 10) === 0) log(`  ${w.toFixed(2)}: таз ${(-90 - b.pitch).toFixed(0)}°, грудь ${(-90 - chest(w)).toFixed(0)}°, сгибы ${b.spine.flexion.map((v) => v.toFixed(0)).join(' ')}, шея ${b.neck.flexion.toFixed(1)}; над ковриком, мм: ${layText(b, top)}; таз ${b.hips().toArray().map(cm).join(':')}, излом ${bend(b).toFixed(1)}°, плечи z ${cm(b.joint('upper_arm_r').z)}, колено ${cm(b.joint('shin_r').z)}:${cm(b.joint('shin_r').y)}, сгиб ${b.leg.r.shin.flexion.toFixed(0)}°`);
  }
  const at = (w, k) => { const x = Math.min(knots - 1e-6, Math.max(0, w * knots)), i = Math.floor(x), t = x - i, P = (j) => T[Math.min(knots, Math.max(0, j))][k], [a, c, d, e] = [P(i - 1), P(i), P(i + 1), P(i + 2)]; return c + 0.5 * t * (d - a + t * (2 * a - 5 * c + 4 * d - e + t * (3 * (c - d) + e - a))); };
  return (w) => { form(w); b.shift.set(0, at(w, 0), at(w, 1)); b.neck = { flexion: at(w, 2) }; return legs(); };
}
