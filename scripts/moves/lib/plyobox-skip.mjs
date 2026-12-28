// Бокс-скип: ряд тумб, на каждую — одной ногой, с неё — на пол на ту же ногу, с пола — на следующую тумбу другой ногой. Свободное колено всё время ведёт вперёд и вверх.
// Человек едет вместе с камерой, тумбы — навстречу. Шаги, перекат стоп и махи ног считает player из balls.mjs, полёты — параболы центра тяжести.
import { V } from './kit.mjs';
import { cm } from './body.mjs';
import { G, player, turned as gone } from './balls.mjs';
import { turned } from './calves3-skater.mjs';
import { curve } from './jumps-air.mjs';
import { LOOSE, hullOf, swingArm, tracks, trunk } from './plyo-body.mjs';
import { clamped } from './walks-drill.mjs';

/**
 * Полкруга — H секунд, step метров: опора на тумбе [0, box], полёт до land, опора на полу до off, полёт на следующую тумбу. heights — высота таза над опорой: на тумбе { on, low, off }, на полу { on, low, off };
 * floor — где между тумбами стопа встаёт на пол; behind — где стоит человек на полосе длиной length.
 */
export function boxSkip(fig, log, levels, { frames = 38, step = 2.5, top = 0.3, box = 0.25, land = 0.637, off = 0.927, floor = 1.274, on = { on: 0.868, low: 0.808, off: 0.902 }, down = { on: 0.874, low: 0.76, off: 0.898 }, TOP = 0.014, length = 3.6, behind = 0.4, from = 0.4 } = {}) {
  const fps = 30, H = frames / fps, T = 2 * H, v = step / H, mod = (t, p) => ((t % p) + p) % p;
  // корпус: узлы одной половины; повороты во второй — в другую сторону
  const even = tracks({
    pitch: [[0, 10], [0.1, 12, 0], [box, 6], [box + 0.2, 4, 0], [land, 10], [land + 0.12, 14, 0], [off, 6], [off + 0.17, 5, 0]],
    spine: [[0.1, 4, 0], [box + 0.1, -3, 0], [land + 0.12, 5, 0], [off + 0.08, -3, 0]], neck: [[0.1, -9, 0], [box + 0.2, -3, 0], [land + 0.12, -11, 0], [off + 0.15, -4, 0]],
  }, H), odd = tracks({ turn: turned([[0.02, -4], [0.32, 6, 0], [land + 0.1, 4], [off, 6, 0]], H), twist: turned([[0.02, 6], [0.32, -11, 0], [land + 0.12, -7], [off, -10, 0]], H), roll: turned([[0.12, 2.5, 0], [land + 0.12, 2.5, 0]], H) }, T);
  // правая рука — впереди, пока ведёт левое колено: опора на правой ноге, от тумбы до отрыва от пола
  const R = tracks({
    a: [[-0.04, -6], [0.24, 58, 0], [0.45, 44], [land + 0.12, 28, 0], [off + 0.02, 56, 0], [H - 0.12, 26], [H + 0.2, -44, 0], [H + 0.45, -36], [H + land + 0.12, -24, 0], [H + off, -44, 0], [T - 0.16, -30]],
    out: [[0.24, 6, 0], [H + 0.2, 14, 0]], bend: [[0.24, 88, 0], [land + 0.12, 78, 0], [off, 88, 0], [H + 0.2, 72, 0], [H + land + 0.12, 80, 0]], inward: [[0.24, 0.3, 0], [H + 0.2, 0.1, 0]], twist: 0,
  }, T), arm = { r: R, l: (t) => R(t - H) };
  // мах от отрыва с тумбы до пола (та же нога) и длинный мах от отрыва с пола до следующей тумбы: сначала сзади, потом колено вперёд и вверх, на опоре другой ноги чуть опускается и снова вверх
  const long = T - off, k = (t) => (t + H - off) / long;
  const hopKeys = [{ k: 0.14, thigh: -13, knee: 44, pitch: -60 }, { k: 0.32, thigh: -9, knee: 66, pitch: -48 }, { k: 0.56, thigh: 13, knee: 64, pitch: -32 }, { k: 0.83, thigh: 27, knee: 21, pitch: -22 }];
  const lead = [[off - H + 0.05, -22, 30, -64], [off - H + 0.16, -21, 52, -58], [-0.05, -8, 82, -50], [0.07, 24, 104, -36], [0.17, 58, 106, -20], [0.27, 76, 96, -10], [0.45, 72, 88, -10], [land, 56, 82, -12], [land + 0.12, 50, 86, -14], [off - 0.03, 66, 94, -10], [off + 0.12, 74, 84, -4], [off + 0.24, 62, 64, -2]].map(([t, thigh, knee, pitch]) => ({ k: k(t), thigh, knee, pitch }));
  const side = (s, d) => [{ on: d, off: box + d, x: s * 0.065, z: d ? step + 0.03 : 0.03, y: top, h: -s * 3, land: -18, flat: 0.09, rise: 0.14, lift: 46, swing: hopKeys }, { on: land + d, off: off + d, x: s * 0.06, z: floor + (d ? step : 0), y: 0, h: -s * 4, land: -28, flat: 0.1, rise: 0.15, lift: 50, swing: lead }];
  let hips = () => V(0, 1, 0);
  const spec = {
    total: T, fps, from, reach: 0.004, ground: TOP, advance: V(0, 0, 2 * step), cam: (t) => V(0, 0, v * t + behind), body: { grip: LOOSE }, levels,
    hips: (t) => hips(t), posture: (t, b) => trunk(b, { ...even(t), ...odd(t) }),
    arms: (t, b) => { swingArm(b, 'l', arm.l(t)); swingArm(b, 'r', arm.r(t)); },
    feet: { r: side(-1, 0), l: side(1, H) }, tracks: (t) => ({ way: gone(v * t + behind, 2 * step) }),
    gear: () => [{ kind: 'gamefield', axis: 'z', length, width: 0.95, top: TOP, loop: 2 * step, dash: 0.5 }, { kind: 'boxlane', top, width: 0.5, depth: 0.5, step, length, loop: 2 * step, at: 0, floor: TOP }],
    phases: [0, 1].flatMap(() => [{ id: 'fly', dur: land - from }, { id: 'floor', dur: off - land }, { id: 'up', dur: H - off }, { id: 'box', dur: box }, { id: 'fly', dur: from - box }]),
  };
  // rel — где центр тяжести относительно таза: меряется на прошлом проходе; на опоре задана высота таза, в полёте — парабола центра тяжести
  const way = (rel) => {
    const D = 1 / 60, dy = (t) => (rel(t + D).y - rel(t - D).y) / (2 * D), at = [0, box, land, off, H].map((t) => rel(t)), r = at.map((p) => p.y), F1 = land - box, F2 = H - off, y = { a: TOP + top + on.on, b: TOP + top + on.off, c: TOP + down.on, d: TOP + down.off };
    const v1 = (y.c + r[2] - y.b - r[1]) / F1 + (G * F1) / 2, v2 = (y.a + r[4] - y.d - r[3]) / F2 + (G * F2) / 2;
    const up = clamped([[0, y.a], [0.085, TOP + top + on.low], [box, y.b]], v2 - G * F2 - dy(0), v1 - dy(box)), low = clamped([[land, y.c], [land + 0.08, TOP + down.low + 0.02], [land + 0.15, TOP + down.low], [off, y.d]], v1 - G * F1 - dy(land), v2 - dy(off));
    // вдоль задан таз относительно подушечки стопы: при касании он позади неё, при отрыве — впереди
    const z = [-0.23, 0.23, floor - 0.24, floor + 0.27].map((p, i) => p + at[i].z), w1 = (z[2] - z[1]) / F1, w2 = (step + z[0] - z[3]) / F2, za = clamped([[0, z[0]], [box, z[1]]], w2, w1), zb = clamped([[land, z[2]], [off, z[3]]], w1, w2);
    log(`с тумбы ${v1.toFixed(2)} м/с вверх (на ${cm((v1 * v1) / (2 * G))} см) и ${w1.toFixed(2)} вперёд, на пол ${(v1 - G * F1).toFixed(2)}; с пола ${v2.toFixed(2)} вверх (на ${cm((v2 * v2) / (2 * G))} см) и ${w2.toFixed(2)} вперёд, на тумбу ${(v2 - G * F2).toFixed(2)}`);
    const x = curve(turned([[0.12, -0.028, 0], [off - 0.1, -0.028, 0]], H), T);
    return (time) => {
      const n = Math.floor(time / H + 1e-9), t = time - n * H, q = rel(time), u = t - box, w = t - off;
      const h = t <= box ? up(t) : t < land ? y.b + r[1] + v1 * u - (G * u * u) / 2 - rel(t).y : t <= off ? low(t) : y.d + r[3] + v2 * w - (G * w * w) / 2 - rel(t).y;
      return V(x(time) - q.x, h, (t <= box ? za(t) : t < land ? z[1] + w1 * u : t <= off ? zb(t) : z[3] + w2 * w) + n * step - q.z);
    };
  };
  hips = way(() => V(0, 0.06, 0.02));
  let res;
  for (const last of [false, false, true]) {
    res = player(fig, last ? log : () => {}, spec);
    if (last) break;
    const own = ['x', 'y', 'z'].map((c) => curve(res.frames.map((f, i) => [mod(i / fps + from, T), res.api.b.com([], f.world)[c] - (fig.joint(f.world, 'thigh_r')[c] + fig.joint(f.world, 'thigh_l')[c]) / 2]).sort((a, b) => a[0] - b[0]), T));
    hips = way((t) => V(...own.map((f) => f(mod(t, T)))));
  }
  const b = res.api.b, J = (f, n) => fig.joint(f.world, n), bent = (f, s) => { const [a, m, e] = ['thigh_', 'shin_', 'foot_'].map((n) => J(f, n + s)); return 180 - (a.sub(m).angleTo(e.sub(m)) * 180) / Math.PI; };
  res.frames.forEach((f, i) => { if (i % 2 && !process.env.EVERY) return; const t = mod(from + i / fps, T); if (t > H + 0.05) return; const c = b.com([], f.world); log(`${t.toFixed(2)} (${(i / fps).toFixed(2)}) ц.т. ${cm(c.y)} ${cm(c.z)}, таз ${cm(J(f, 'pelvis').y)}, колени ${bent(f, 'r').toFixed(0)} ${bent(f, 'l').toFixed(0)}, лодыжки ${cm(J(f, 'foot_r').y)} ${cm(J(f, 'foot_r').z)} | ${cm(J(f, 'foot_l').y)} ${cm(J(f, 'foot_l').z)}`); });
  res.extra.hull = hullOf(b, res.frames);
  return res;
}
