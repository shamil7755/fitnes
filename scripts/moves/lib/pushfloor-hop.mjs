// Отжимания с отрывом ладоней от пола: полёт, приземление на согнутые руки, вниз, толчок. То же — с прыжком по кругу («часы»).
// Время идёт от верхней точки полёта: она на картинке. Тело летит по параболе (чуть медленнее настоящего), кисть отрывается, когда рука почти выпрямилась.
import { curve } from './jumps-air.mjs';
import { root } from './solve.mjs';
import { bones } from './flow-limbs.mjs';
import { ahead, aloft, cm, ease, elbow, film, level, lerp, rad, spin, turned, V, Prone } from './pushfloor.mjs';

const Y = V(0, 1, 0), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/** Плавный минимум: d, пока d меньше max, дальше — max. s — на каком участке, м, закругляется переход. */
const soft = (d, max, s) => max - s * Math.log(1 + Math.exp((max - d) / s));
/** Точка p, повёрнутая вокруг отвесной оси через c на a °. */
const around = (p, a, c) => p.clone().sub(c).applyQuaternion(spin(Y, a)).add(c);

/**
 * spot — место правой ладони, feet — стопы; frames — сколько кадров длятся падение, путь вниз, пауза, толчок и взлёт; rise — на сколько взлетают плечи после отрыва, м;
 * gap — от груди до коврика внизу. swing — на сколько ° тело за один прыжок обходит круг с серединой в [0, center] (минус — по часовой стрелке, если смотреть сверху): тогда повтор — весь круг,
 * стопа, от которой уходят руки, шагает во время толчка, другая — после приземления.
 */
export function hop(fig, log, { hand, spot, feet = { x: 0.1 }, fps = 30, frames: [fall, down, touch, push, fly], rise = 0.11, gap = 0.05, off = 28, swing = 0, center = 0.62, limp = [3, 7, 7], how, levels, gear, extra }) {
  const b = new Prone(fig, { hand, feet }), B = bones(fig, 'arm', 'r'), c = V(0, 0, center), at = [fall, down, touch, push, fly].reduce((l, n) => [...l, l.at(-1) + n / fps], [0]), [, land, low, press, leave, T] = at;
  const air = Object.fromEntries(Object.entries(hand.fingers).map(([n, v]) => { const k = /^thumb/.test(n) ? 0 : limp[n.at(-1) - 1]; return [n, k ? { ...v, flexion: (v.flexion ?? 0) + k } : v]; })), mix = (a, d, k) => Object.fromEntries(Object.entries(a).map(([n, v]) => [n, Object.fromEntries(Object.entries(v).map(([ax, x]) => [ax, lerp(x, d[n]?.[ax] ?? x, k)]))]));
  // высоты: внизу, в момент отрыва (локоть согнут на off), наверху и при касании
  const put = (y, u) => { b.lay({ at: V(0, y, 1.27), phi: lerp(52, 68, u) }); };
  b.blades(-13); const yLow = level(b, (p) => put(p.y, 0), { gap }).y;
  b.blades(10); const yOff = level(b, (p) => put(p.y, 1), { spot, bend: off }).y;
  const g = (2 * rise) / (fly / fps) ** 2, yTop = yOff + rise, yLand = yTop - (g * land ** 2) / 2, share = (y) => (y - yLow) / (yOff - yLow);
  const high = curve([[0, yTop, 0, -g], [land, yLand, -g * land, 0], [low, yLow, 0, 0], [press, yLow, 0, 0], [leave, yOff, (g * fly) / fps, -g]], T);
  const wings = curve([[0, 6, 0], [land, 2], [low, -13, 0], [press, -13, 0], [leave, 12]], T);
  const zs = [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5].map((u) => ahead(b, lerp(yLow, yOff, u), lerp(52, 68, u))), depth = (u) => { const k = clamp(u, 0, 1.499) * 4, i = Math.floor(k); return lerp(zs[i], zs[i + 1], k - i); };
  // локоть в воздухе: почти прямой сразу после отрыва, мягче наверху, согнут к приземлению
  b.lay({ at: V(0, yLand, depth(share(yLand))) }); b.blades(2); b.prop('r', spot, how);
  const bendLand = b.info.r.bend, loose = curve([[0, 24, 0], [land, bendLand], [leave - T, 11, 0]].sort((p, q) => p[0] - q[0]));
  const inAir = (t) => (t < land ? t : t > leave ? t - T : null);
  log(`плечи: внизу ${cm(yLow)}, отрыв ${cm(yOff)}, наверху ${cm(yTop)}, касание ${cm(yLand)} (локоть ${bendLand.toFixed(0)}°), скорость отрыва ${((g * fly) / fps).toFixed(2)} м/с, повтор ${T.toFixed(2)} с`);

  // где по кругу ладони, тело и стопы: 0 — откуда начался этот прыжок
  // стопы шагают: дальняя от рук — пока руки толкают, другая — после приземления; у обеих ладони в это время на полу
  const far = [press - 0.12, leave + 0.01], near = [land - 0.01, low + 0.04];
  const turnOf = swing ? {
    hands: (t) => swing * (ease(t, leave - T + 0.05, land - 0.04) + ease(t, leave + 0.05, T + land - 0.04)),
    body: (t) => swing * (ease(t, leave - T - 0.12, land + 0.16) + ease(t, leave - 0.12, T + land + 0.16)),
    l: (t) => swing * (1 + ease(t, ...far)), r: (t) => swing * ease(t, ...near),
  } : null;
  const step = (t, a, d) => { const k = clamp((t - a) / (d - a), 0, 1); return 16 * k * k * (1 - k) * (1 - k); };

  const rows = [];
  const pose = (t) => {
    const y = high(t), u = share(y), body = swing ? turnOf.body(t) : 0, wide = swing ? Math.abs(turnOf.l(t) - turnOf.r(t)) / Math.abs(swing) : 0;
    b.blades(wings(t));
    if (swing) for (const s of ['r', 'l']) b.feet = { ...b.feet, [s]: { ...feet, about: { a: turnOf[s](t), c } } };
    b.yaw = body;
    const raise = swing ? { l: step(t, ...far), r: step(t, ...near) } : {}, lie = (z) => b.lay({ at: around(V(0, y, z), body, c), raise, high: 0.035, point: 74 });
    // когда стопы разошлись, тело как бы короче: оно ложится так далеко, чтобы подошвы в среднем стояли под нужным углом
    if (swing) lie(root((z) => { lie(z); return (b.phi.r + b.phi.l) / 2 - lerp(52, 68, clamp(u, 0, 1.4)); }, depth(u) - 0.04 * wide, depth(u) - 0.04 * wide + 0.004, 0.02)); else lie(depth(u));
    const k = inAir(t), hands = swing ? turnOf.hands(t) : 0;
    let most = 0;
    for (const s of ['r', 'l']) {
      const own = s === 'r' ? { p: spot.p, q: spot.q, ahead: spot.ahead } : null;
      // ладонь на полу в своём месте круга; для левой всё считается отражённым
      const turnBy = s === 'r' ? hands : -hands, mc = c, place = { p: around(spot.p, turnBy, mc), q: spin(Y, turnBy).multiply(spot.q), ahead: spot.ahead.clone().applyQuaternion(spin(Y, turnBy)) };
      let r = b.prop(s, place, how), h = 0;
      if (k !== null) {
        for (let i = 0; i < 4; i++) {
          const S = r.S.clone(); if (s === 'l') S.x *= -1;
          const d = S.distanceTo(place.p), D = soft(d, B.span(loose(k)), 0.004), flat = (S.x - place.p.x) ** 2 + (S.z - place.p.z) ** 2;
          h = Math.max(0, S.y - Math.sqrt(Math.max(0, D * D - flat)) - place.p.y);
          if (h < 0.0004) { h = 0; break; }
          // пока кисть невысоко, кончики пальцев ещё у пола: ладонь наклоняется вокруг них
          const lean = Math.asin(0.42 * (1 - Math.exp(-h / 0.165 / 0.42)));
          r = b.prop(s, aloft(place, { tilt: (lean * 180) / Math.PI, up: h - 0.165 * Math.sin(lean) }), how);
        }
        if (h === 0) r = b.prop(s, place, how);
      }
      b.fingers[s] = mix(hand.fingers, air, ease(h, 0.01, 0.09)); // пальцы в воздухе чуть обмякают
      most = Math.max(most, h);
    }
    rows.push({ t, y, h: most });
  };
  const show = [0, land * 0.6, land, lerp(land, low, 0.3), low, lerp(press, leave, 0.6), leave, leave + 0.07, leave + 0.14];
  for (const t of show) { pose(t); log(`${t.toFixed(2)} с, ладони над полом ${cm(rows.at(-1).h)}: ${b.text()}`); }
  rows.length = 0;
  const laps = swing ? Math.round(360 / Math.abs(swing)) : 1, phases = [['fly', fall], ['down', down], ['touch', touch], ['up', push], ['top', fly]].map(([id, n]) => ({ id, dur: n / fps }));
  const res = film(b, log, {
    fps, dur: T, pose, levels, extra, phases: Array.from({ length: laps }, () => phases).flat().map((p) => ({ ...p })),
    rest: (list) => Array.from({ length: laps }, (_, n) => list.map((f) => (n ? turned(fig, f, swing * n, c) : f))).flat(),
    gear: () => { pose(low); return gear(b, c); },
  });
  log(`ладони выше всего на ${cm(Math.max(...rows.map((r) => r.h)))} см; ниже всего плечи на ${cm(Math.min(...rows.map((r) => r.y)))}`);
  return res;
}
