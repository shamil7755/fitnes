// Босу: упругая полусфера на жёсткой платформе (снаряд bosuback из src/body/gear/abscable.ts). Поясница выгнута вокруг неё, таз — у самого пола.
import { V } from './kit.mjs';
import { minimize } from './solve.mjs';

/** Купол — часть шара радиуса r с серединой на высоте y; sink — на сколько он продавлен посередине, base — толщина платформы, wide — её радиус. */
export const BOSU = { r: 0.325, y: -0.075, sink: 0.032, base: 0.05, wide: 0.315 };
/** На сколько продавлен купол под углом a (радианы) от вершины. */
export const dent = (a) => { const t = Math.min(1, Math.max(0, (a - 0.4) / 0.75)); return BOSU.sink * (1 - t * t * (3 - 2 * t)); };
/** Сколько от участка тела до продавленного купола, м (минус — внутри него): z — где стоит босу. */
export function toDome(b, part, z = 0, world) {
  const P = b.surface(part, world);
  let m = Infinity;
  for (let i = 0; i < P.length; i += 3) { const y = P[i + 1] - BOSU.y, h = Math.hypot(P[i], P[i + 2] - z); if (P[i + 1] > BOSU.base) m = Math.min(m, Math.hypot(h, y) - BOSU.r + dent(Math.atan2(h, y))); }
  return m;
}
/**
 * Лечь поясницей на купол: таз свисает к полу, спина обнимает мяч. B — участки спины (backOf), start — { pitch, spine }.
 * Возвращает { pitch, spine, hip }: как лежит тело внизу; дальше таз не двигается.
 */
export function overDome(b, B, { start = { pitch: -66, spine: [-9, -9, -8, -6, -4] }, low = 0.03, z = 0 } = {}, log) {
  const set = (x) => { b.pitch = x[2]; b.spine = { ...b.spine, flexion: x.slice(3) }; b.shift.y = x[0] / 100; b.shift.z = x[1] / 100; };
  b.pitch = start.pitch; b.spine = { ...b.spine, flexion: start.spine };
  b.hipsAt(V(0, 0.24, 0.27));
  const r = minimize([b.shift.y * 100, b.shift.z * 100, start.pitch, ...start.spine], (x) => {
    set(x);
    const w = b.world(), S = b.surface(B.seat, w), j = b.joint('spine_02', w), gap = (p) => toDome(b, p, z, w) * 1000;
    let bottom = Infinity;
    for (let i = 1; i < S.length; i += 3) bottom = Math.min(bottom, S[i]);
    return [gap(B.loin), gap(B.ribs) * 0.7, Math.max(0, -gap(B.seat)), Math.max(0, gap(B.blades) - 25) * 0.2, Math.min(0, gap(B.blades)), (j.z - z - 0.02) * 150, (bottom - low) * 250, x.slice(3).map((v, i) => (v - start.spine[i]) * 0.35), x.slice(4).map((v, k) => (v - x[k + 3]) * 0.25)].flat();
  }, [[-150, 150], [-150, 150], [-95, -35], ...Array(5).fill([-16, 2])], { h: 1e-2, iters: 60 });
  set(r.x);
  const w = b.world(), S = b.surface(B.seat, w);
  let bottom = Infinity;
  for (let i = 1; i < S.length; i += 3) bottom = Math.min(bottom, S[i]);
  log?.(`на босу: наклон таза ${b.pitch.toFixed(0)}°, прогиб ${b.spine.flexion.map((v) => v.toFixed(1)).join(' ')}, до купола ${Object.entries(B).map(([k, p]) => `${k} ${(toDome(b, p, z, w) * 1000).toFixed(0)}`).join(' ')} мм, ягодицы над полом ${(bottom * 100).toFixed(1)} см, таз ${b.hips(w).toArray().map((v) => (v * 100).toFixed(1)).join(' ')}`);
  return { pitch: b.pitch, spine: [...b.spine.flexion], hip: b.hips(w) };
}
