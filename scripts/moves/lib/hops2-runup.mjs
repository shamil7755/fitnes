// Прыжок вверх с короткого разбега: три шага с нарастанием, на длинном шаге руки уходят назад, вторая нога приставляется, толчок двумя ногами,
// полёт, мягкое приземление и спокойные шаги спиной вперёд к началу. Шаги и перекат стоп считает player из balls.mjs.
import { V } from './kit.mjs';
import { cm } from './body.mjs';
import { G, player } from './balls.mjs';
import { curve } from './jumps-air.mjs';
import { LOOSE, hullOf, swingArm, tracks, trunk } from './plyo-body.mjs';
import { clamped } from './walks-drill.mjs';

export function runUp(fig, log, levels) {
  const T = 6, off = 1.5, air = 0.5, on = off + air, from = off + 0.2, HOME = -1.72, LAND = 0.23, y0 = 0.924, y1 = 0.902;
  const body = tracks({
    pitch: [[0.05, 2, 0], [0.55, 14], [0.9, 8], [1.1, 14], [1.27, 27, 0], [off, 6], [off + 0.16, 2, 0], [on, 12], [on + 0.26, 33, 0], [2.95, 3, 0], [3.3, 3, 0], [3.7, 5, 0], [5.2, 4, 0], [5.9, 2, 0]],
    spine: [[0.05, 0, 0], [1.27, 9, 0], [off + 0.12, -8, 0], [on, 5], [on + 0.26, 10, 0], [2.95, 0, 0], [5.8, 0, 0]],
    neck: [[0.05, 0, 0], [0.55, -8], [1.27, -26, 0], [off + 0.1, -8, 0], [on, -8], [on + 0.26, -22, 0], [2.95, -2, 0], [5.8, 0, 0]],
    turn: [[0.05, 0, 0], [0.5, 6], [0.86, -10, 0], [1.2, -14, 0], [off, 0], [on, 0, 0], [T, 0, 0]],
  }, T);
  // руки: шаг — чуть вперёд, на длинном шаге обе назад, толчок — вперёд и вверх; дома и на обратном пути — спокойно
  const both = [[0.08, 0, 0], [0.62, 26, 0], [1.08, -62, 0], [off - 0.02, 112], [off + 0.17, 163, 0], [on, 96], [on + 0.32, 32, 0], [2.95, -2, 0]], quiet = (k) => [[3.45, 9 * k], [3.9, -9 * k], [4.35, 9 * k], [4.8, -9 * k], [5.25, 6 * k], [5.7, 0, 0]];
  const more = { out: [[0.08, 8, 0], [1.08, 17, 0], [off + 0.17, 9, 0], [on + 0.3, 17, 0], [2.95, 8, 0]], bend: [[0.08, 13, 0], [0.62, 34, 0], [1.08, 20, 0], [off - 0.02, 42], [off + 0.17, 20, 0], [on, 38], [on + 0.32, 44, 0], [2.95, 13, 0]], inward: 0.2, twist: [[1.08, 0, 0], [off + 0.17, 24, 0], [on + 0.32, 8], [2.95, 0, 0]] };
  const arm = { r: tracks({ a: [...both, ...quiet(1)], ...more }, T), l: tracks({ a: [...both, ...quiet(-1)], ...more }, T) };
  // стопы: шаг левой, длинный шаг правой с пятки, левая приставляется чуть впереди носком внутрь, после прыжка — короткие шаги назад
  const step = (on_, off_, x, z, h, o = {}) => ({ on: on_, off: off_, x, z, h, land: -20, flat: 0.1, rise: 0.16, lift: 14, swing: [{ k: 0.5, up: 0.055 }], ...o });
  const fly = [{ k: 0.32, thigh: -8, knee: 26, pitch: -58 }, { k: 0.66, thigh: 0, knee: 40, pitch: -52 }, { k: 0.88, thigh: 13, knee: 29, pitch: -34 }], stride = [{ k: 0.3, thigh: 6, knee: 62, pitch: -42 }, { k: 0.66, thigh: 44, knee: 56, pitch: -4 }], close = [{ k: 0.36, thigh: 6, knee: 66, pitch: -44 }, { k: 0.7, thigh: 47, knee: 68, pitch: -14 }];
  const feet = {
    l: [step(0.68, 0.88, 0.09, -1.2, 2, { land: 12, lift: 36, swing: close }), step(1.17, off, 0.15, -0.2, -10, { land: -8, lift: 48, rise: 0.17, swing: fly }), step(on, 3.45, 0.13, LAND, 8, { land: -30, flat: 0.13 }), step(3.8, 4.25, 0.12, -0.42, 7), step(4.6, 5.05, 0.12, -1.12, 7), step(5.4, T + 0.3, 0.11, HOME, 7, { lift: 26, swing: [{ k: 0.5, up: 0.07, pitch: -14 }] })],
    r: [step(0.98, off, -0.14, -0.4, 2, { land: 20, lift: 48, rise: 0.17, swing: fly }), step(on, 3.05, -0.13, LAND, -8, { land: -30, flat: 0.13 }), step(3.4, 3.85, -0.12, -0.1, -7), step(4.2, 4.65, -0.12, -0.77, -7), step(5, 5.45, -0.12, -1.44, -7), step(5.76, T + 0.58, -0.11, HOME, -7, { lift: 36, swing: stride })],
  };
  let hips = (t) => V(0, 0.88, HOME);
  const spec = {
    total: T, from, reach: 0.003, body: { grip: LOOSE }, hips: (t) => hips(((t % T) + T) % T), feet, levels,
    posture: (t, b) => trunk(b, body(t)),
    arms: (t, b) => { for (const s of ['l', 'r']) { const keep = s === 'l' ? b.arm.r : null; swingArm(b, s, arm[s](t)); if (keep) b.arm.r = keep; } },
    gear: () => [], phases: [{ id: 'up', dur: on - from }, { id: 'down', dur: 0.95 }, { id: 'touch', dur: 0.1 }, { id: 'back', dur: T - on - 1.05 + 0.1 }, { id: 'run', dur: 1.1 }, { id: 'up', dur: from - 1.2 }],
  };
  // вбок и вдоль задан центр тяжести; высота на опоре — высота таза (от неё зависят колени), в полёте — парабола центра тяжести. rel — где он относительно таза: меряется на первом проходе
  const way = (rel) => {
    const D = 1 / 60, dy = (t) => (rel(t + D).y - rel(t - D).y) / (2 * D), r0 = rel(off).y, r1 = rel(on).y, vy = (y1 + r1 - y0 - r0) / air + (G * air) / 2, z0 = -0.17, z1 = LAND - 0.125, vz = (z1 - z0) / air;
    const up = clamped([[0, 0.878], [0.3, 0.87], [0.68, 0.84], [0.98, 0.812], [1.12, 0.765], [1.27, 0.715], [off, y0]], 0, vy - dy(off)), down = clamped([[on, y1], [on + 0.13, 0.765], [on + 0.27, 0.715], [on + 0.55, 0.79], [2.9, 0.876], [3.2, 0.87], [3.6, 0.86], [4, 0.866], [4.4, 0.86], [4.8, 0.866], [5.2, 0.862], [5.75, 0.878], [T, 0.878]], vy - G * air - dy(on), 0);
    const ahead = clamped([[0, HOME - 0.055], [0.3, HOME + 0.01], [0.5, HOME + 0.17], [0.68, -1.28], [0.98, -0.66], [1.12, -0.44], [1.27, -0.3], [off, z0]], 0, vz), back = clamped([[on, z1], [on + 0.13, LAND - 0.075], [on + 0.27, LAND - 0.058], [2.9, LAND - 0.055], [3.1, LAND - 0.07], [3.4, 0.03], [3.8, -0.28], [4.2, -0.63], [4.6, -0.98], [5, -1.32], [5.4, -1.62], [5.76, HOME - 0.05], [T, HOME - 0.055]], vz, 0);
    const side = curve([[0, 0, 0], [0.48, -0.03, 0], [0.8, 0.02, 0], [1.1, 0, 0], [3, 0, 0], [3.23, 0.035, 0], [3.63, -0.035, 0], [4.03, 0.035, 0], [4.43, -0.035, 0], [4.83, 0.035, 0], [5.23, -0.035, 0], [5.6, 0.025, 0], [5.9, 0, 0]], T);
    log(`взлёт ${vy.toFixed(2)} м/с, вверх на ${cm(vy * vy / (2 * G))} см, вперёд ${vz.toFixed(2)} м/с, касание ${(vy - G * air).toFixed(2)} м/с`);
    return (t) => { const u = t - off, r = rel(t); return V(side(t) - r.x, t <= off ? up(t) : t < on ? y0 + r0 + vy * u - (G * u * u) / 2 - r.y : down(t), (t <= off ? ahead(t) : t < on ? z0 + vz * u : back(t)) - r.z); };
  };
  hips = way(() => V(0, 0.05, 0.03));
  let res;
  for (const last of [false, false, true]) {
    res = player(fig, last ? log : () => {}, spec);
    if (last) break;
    const own = ['x', 'y', 'z'].map((k) => curve(res.frames.map((f, i) => [(i / 30 + from) % T, res.api.b.com([], f.world)[k] - (fig.joint(f.world, 'thigh_r')[k] + fig.joint(f.world, 'thigh_l')[k]) / 2]).sort((a, b) => a[0] - b[0]), T));
    hips = way((t) => V(...own.map((f) => f(((t % T) + T) % T))));
  }
  const b = res.api.b, bent = (f, s) => { const [a, m, e] = ['thigh_', 'shin_', 'foot_'].map((k) => fig.joint(f.world, k + s)); return 180 - (a.sub(m).angleTo(e.sub(m)) * 180) / Math.PI; };
  res.frames.forEach((f, i) => { if (i % 3) return; const c = b.com([], f.world), J = (k) => fig.joint(f.world, k); log(`${((from + i / 30) % T).toFixed(2)} (${(i / 30).toFixed(2)}) ц.т. ${cm(c.y)} ${cm(c.z)}, таз ${cm(J('pelvis').y)} ${cm(J('pelvis').z)}, колени ${bent(f, 'r').toFixed(0)} ${bent(f, 'l').toFixed(0)}, лодыжки ${cm(J('foot_r').y)} ${cm(J('foot_r').z)} | ${cm(J('foot_l').y)} ${cm(J('foot_l').z)}`); });
  res.extra.hull = hullOf(b, res.frames);
  return res;
}
