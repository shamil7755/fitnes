// Перекат на плечи: спина отрывается от коврика снизу вверх, позвонок за позвонком, голова и плечи лежат, ладони прижаты.
import { V, rad } from './kit.mjs';
import { Y, cm } from './body.mjs';
import { planted } from './hands.mjs';
import { cushion, rolling } from './pilates2-mat.mjs';
import { leg, legDir } from './pilates-supine.mjs';

const bisect = (f, lo, hi, n = 18) => { for (let i = 0; i < n; i++) { const m = (lo + hi) / 2; if (f(m) > 0) hi = m; else lo = m; } return (lo + hi) / 2; };

/**
 * shape(w) → { spine: [5 сгибов], chest: наклон грудной клетки, °, legs: угол ног к полу, ° } — поза на доле пути w = 0…1 (0 — лёжа).
 * Возвращает put(w, inward): поставить корпус и ноги; inward — на сколько ° ноги сведены (минус — разведены).
 */
export function overhead(b, { top, shape, knots = 60, inward = 2.8, bend = 4 }, log) {
  const bed = cushion(b, { part: b.patch('torso', /^(pelvis|spine|scapula|clavicle|thigh)/, (p, n) => n[2] < 0.6 && p[1] > 0.7 && p[1] < 1.45), top, volume: 2.2e-5 }), head = b.patch('nape', /^head/, (p, n) => n[2] < -0.05);
  const legs = (angle, i) => { for (const s of ['r', 'l']) leg(b, s, { dir: legDir(s, angle, i), bend, pole: V((s === 'r' ? -1 : 1) * 0.08, Math.cos(rad(angle)), -Math.sin(rad(angle))) }); };
  const set = (w, i = inward) => {
    const g = shape(w);
    b.spine = { ...b.spine, flexion: g.spine }; b.pitch = g.chest - g.spine.reduce((s, v) => s + v, 0);
    b.neck = { flexion: 0 }; b.shift.set(0, 0, 0);
    legs(g.legs, i);
    return g;
  };
  const free = (w) => { set(w); }; // без опоры: только форма
  const roll = rolling(b, bed, free, 160), z0 = (free(0), b.hips().z), z = (w) => roll(w) - z0, T = []; // лёжа таз — в z = 0
  for (let i = 0; i <= knots; i++) {
    set(i / knots);
    const r = bed.settle(), neck = bisect((k) => { b.neck = { flexion: k }; return b.gap(head, Y, top) + 0.003; }, -12, 32);
    T.push([b.shift.y, z(i / knots), neck]);
    if (i % 10 === 0) { b.shift.z = z(i / knots); log?.(`  ${(i / knots).toFixed(2)}: таз ${b.pitch.toFixed(0)}°, грудь ${shape(i / knots).chest.toFixed(0)}°, шея ${neck.toFixed(1)}° на сустав, вдавлено ${(r.deep * 1000).toFixed(1)} мм, бёдра ${b.hips().toArray().map(cm).join(' ')}, плечо ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}, стопа ${b.joint('foot_r').toArray().map(cm).join(' ')}, центр тяжести ${cm(b.com().z)}, опора ${cm(r.z + z(i / knots))}`); }
  }
  const at = (w, k) => { const x = Math.min(knots - 1e-6, Math.max(0, w * knots)), i = Math.floor(x), t = x - i, P = (j) => T[Math.min(knots, Math.max(0, j))][k], [a, c, d, e] = [P(i - 1), P(i), P(i + 1), P(i + 2)]; return c + 0.5 * t * (d - a + t * (2 * a - 5 * c + 4 * d - e + t * (3 * (c - d) + e - a))); };
  return (w, i = inward) => { set(w, i); b.shift.set(0, at(w, 0), at(w, 1)); b.neck = { flexion: at(w, 2) }; };
}

/** Ладони лежат вдоль тела и не двигаются, локоть касается коврика. Возвращает put(). */
export function pressed(b, H, { top, x, z, toe = 4, pole = V(-1, -0.2, 0) }) {
  const p = V(-x, top + H.lift, z), q = H.turn(Y, V(-Math.sin(rad(toe)), 0, Math.cos(rad(toe)))), arm = b.patch('elbow', /^(upper_arm|forearm|radius)(_ease\d)?_r/);
  b.aimAt('r', p, pole, -80);
  return (iters) => {
    const r = planted(b, 'r', { p, q, pole, rest: (h) => Math.min(0, b.gap(arm, Y, top, h.world) + 0.004) * 1500 }, { iters });
    b.mirror('r', ['arm']);
    return { ...r, miss: b.joint('hand_r').distanceTo(p) * 1000, floor: b.gap(arm, Y, top) * 1000 };
  };
}
