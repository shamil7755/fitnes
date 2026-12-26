// Одиночная рукоять и канат на нижнем блоке (src/body/gear/cablecurls.ts) и свободная кисть на поясе.
import { V } from './kit.mjs';
import { flip, flipQ, cm } from './body.mjs';
import { shortest, wheelOf } from './cable.mjs';
import { openHand, planted } from './hands.mjs';

const OFF = 0.009, HOOK = 0.262, LONG = 0.26; // те же размеры, что у рукояти кроссовера и у каната

/** Конец троса у скобы: рука держит её за накладку, скоба смотрит на ролик. Точка — в осях стойки (её x вычтен). */
function hookEnd(C, { hold, dir }) {
  const p = hold.clone().setX(hold.x - C.x), y = wheelOf(C).sub(p);
  y.addScaledVector(dir, -y.dot(dir)).normalize();
  return p.addScaledVector(dir, OFF).addScaledVector(y, HOOK);
}
/** Карабин каната: пряди выходят из кулаков со стороны мизинца. */
function knotEnd(C, { hold, dir }) {
  const out = hold.clone().addScaledVector(dir, 0.05), mid = V(0, out.y, out.z), d = wheelOf(C).sub(mid).normalize();
  return mid.addScaledVector(d, Math.sqrt(Math.max(0.0009, LONG ** 2 - out.x ** 2)) + 0.09);
}
/** Стойка для приложения: досчитать самую короткую длину троса. */
export const lowCable = (C) => (b, frames) => ({ ...C, rope: shortest(C, frames.map((f) => (C.hold === 'rope' ? knotEnd : hookEnd)(C, b.hand('r', f.world)))) });

/** Согнуть пальцы левой кисти так, чтобы каждая фаланга легла на кожу бока: сустав за суставом, пока она или следующие её не коснутся. */
function wrap(b, spread) {
  const { fig } = b, world = b.world(), skin = fig.surface(world, b.patch('waist_l', /^(pelvis|spine|thigh_l)/, (p) => p[0] > -0.02)), c = b.joint('hand_l', world), own = [];
  for (let i = 0; i < skin.P.length; i += 3) if (Math.hypot(skin.P[i] - c.x, skin.P[i + 1] - c.y, skin.P[i + 2] - c.z) < 0.24) own.push(i);
  const gap = (name) => { // самое маленькое расстояние от фаланги до кожи, минус — внутри, мм
    const { P } = b.fig.surface(b.world(), b.patch(name, new RegExp(`^${name}$`), undefined, 0.34));
    let low = Infinity;
    for (let i = 0; i < P.length; i += 3) {
      let best = Infinity, at = 0;
      for (const k of own) { const d = (P[i] - skin.P[k]) ** 2 + (P[i + 1] - skin.P[k + 1]) ** 2 + (P[i + 2] - skin.P[k + 2]) ** 2; if (d < best) { best = d; at = k; } }
      low = Math.min(low, (P[i] - skin.P[at]) * skin.N[at] + (P[i + 1] - skin.P[at + 1]) * skin.N[at + 1] + (P[i + 2] - skin.P[at + 2]) * skin.N[at + 2]);
    }
    return low * 1000;
  };
  const out = { ...b.fingers.l }, text = [];
  b.fingers.l = out;
  ['index', 'middle', 'ring', 'little'].forEach((f, n) => {
    const max = [40, 34, 22], from = [-24, 4, 3];
    [1, 2, 3].forEach((k) => { out[`${f}_0${k}`] = { ...out[`${f}_0${k}`], flexion: from[k - 1], ...(k === 1 ? { spread: spread * (n - 1.2) } : {}) }; });
    [1, 2, 3].forEach((k) => {
      const own = `${f}_0${k}`, parts = [1, 2, 3].filter((e) => e >= k).map((e) => `${f}_0${e}_l`);
      while (out[own].flexion < max[k - 1] && Math.min(...parts.map(gap)) > 0.5) out[own] = { ...out[own], flexion: out[own].flexion + 2 };
    });
    text.push(`${f} ${[1, 2, 3].map((k) => `${out[`${f}_0${k}`].flexion}° (${gap(`${f}_0${k}_l`).toFixed(1)})`).join(' ')}`);
  });
  // большой палец лежит рядом, поверх кожи: из положений, где он её касается, — самое спокойное
  let best = { cost: Infinity };
  for (let x = -20; x <= 24; x += 4) for (let y = 4; y <= 44; y += 8) {
    out.thumb_01 = { flexion: x, abduction: y, rotation: 0 };
    const g = Math.min(gap('thumb_02_l'), gap('thumb_03_l')), cost = Math.abs(g - 0.5) + Math.abs(x) * 0.05 + Math.abs(y - 22) * 0.04;
    if (cost < best.cost) best = { cost, thumb: out.thumb_01 };
  }
  out.thumb_01 = best.thumb;
  return `${text.join(', ')}; большой ${best.thumb.flexion}° и ${best.thumb.abduction}°, ${gap('thumb_03_l').toFixed(1)}, ладонь ${gap('hand_l').toFixed(1)} мм`;
}

/**
 * Левая кисть на поясе: ладонь лежит на боку таза, пальцы вперёд, локоть в сторону.
 * up — на сколько выше тазобедренного сустава, back — на сколько запястье позади него.
 */
export function onWaist(b, log, { up = 0.13, back = 0.02, tilt = 0.4, dir = V(0.25, -0.35, 1), spread = 1.5, press = 0.004, pole = V(-1, 0.05, -0.35) } = {}) {
  const hand = openHand(b.fig, { spread, thumb: { thumb_01: { flexion: 4, abduction: 34, rotation: 0 }, thumb_02: { flexion: 8 }, thumb_03: { flexion: 10 } } }), n = V(-1, tilt, -0.1).normalize(), h = flip(b.joint('thigh_l')), q = hand.turn(n, dir);
  b.fingers.l = hand.fingers;
  // запястье: по нормали от самого выступающего места бока под ладонью
  const P = b.surface(b.patch('side_l', /^(pelvis|spine|thigh).*/, (p) => p[0] > 0.02)), c = V(h.x, h.y + up, h.z + 0.03);
  let far = -Infinity;
  for (let i = 0; i < P.length; i += 3) { const v = V(-P[i], P[i + 1], P[i + 2]).sub(c), t = v.dot(n); if (v.addScaledVector(n, -t).length() < 0.045) far = Math.max(far, t); }
  const p = c.addScaledVector(n, far - press + hand.lift).add(V(0, 0, -back - 0.05));
  b.setArm('l', { flexion: -10, abduction: 45, rotation: 30, elbow: 85, supination: -90 });
  let r;
  for (let i = 0; i < 3; i++) r = planted(b, 'l', { p: flip(p), q: flipQ(q), pole: flip(pole), wrist: -35 });
  log?.(`кисть на поясе: ошибка ${r.error.toFixed(1)}, довёрнута на ${r.tilt.toFixed(0)}°, запястье ${b.hand('l').wrist.toArray().map(cm).join(' ')}, ${b.text('l')}`);
  const text = wrap(b, spread);
  log?.(`пальцы: ${text}`);
  return r;
}
