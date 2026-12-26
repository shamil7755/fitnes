// Резиновая лента в тягах и наклонах: от грифа под стопы.
import * as THREE from 'three';
import { round } from './kit.mjs';
import { strap } from './bands-ring.mjs';

/**
 * Добавить к готовой тяге (поле extra.bar) ленту-петлю: она перекинута через гриф снаружи от кистей и проходит под обеими стопами в две полосы.
 * x — где лента на грифе, foot — середина стопы от середины тела, z — середина стопы вдоль, gap — полосы от этой середины.
 */
export function banded(move, { x, foot, z, gap, width = 0.028 }, log) {
  const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -Math.PI / 2).toArray().map((v) => round(v, 1e5)); // ось опоры — вдоль грифа
  const on = (s) => move.extra.bar.map(([y, bz]) => [s * x, y, bz, ...q]), tracks = { ...move.extra.tracks, bandR: on(-1), bandL: on(1) };
  const under = (s, k) => ({ at: [s * foot, 0.004, z + k * gap], half: 0.05 }), over = [{ track: 'bandR', r: 0.0147 }, under(-1, 1), under(1, 1), { track: 'bandL', r: 0.0147 }, under(1, -1), under(-1, -1)];
  const band = strap('loop', over, { width, thick: 0.0045, tight: 1.06 }).gear(tracks, log);
  move.extra.tracks = tracks;
  move.extra.gear = [...move.extra.gear, band];
  return move;
}

/**
 * Кусок ленты от кулака до кулака вокруг основания шеи: нить укорачивается, пока не ляжет на кожу, сзади она не поднимается выше top.
 * fist — верх правого кулака, где лента в него входит, hold — середина ладони, где она кончается, width — её ширина; у кулаков она собрана. Относительно груди этот кусок не двигается.
 * gear — снаряд strip, tracks(world) — где он в кадре.
 */
export function overNape(b, { fist, hold, top, width, thick = 0.004, gap = 0.0015, count = 72 }, log) {
  const V3 = THREE.Vector3, { P, N } = b.fig.surface(b.world(), b.patch('nape band', /^(spine|scapula|clavicle|neck)/, (p) => p[1] > 1.2)), v = new V3(), M = 30, R = width / 2;
  /** Кожа у точки p: средняя нормаль и насколько плоская полоска в p выше самого высокого места под ней. */
  const skin = (p) => {
    const n = new V3(), near = [];
    let best = Infinity, k = 0;
    for (let i = 0; i < P.length; i += 3) { const d = (P[i] - p.x) ** 2 + (P[i + 1] - p.y) ** 2 + (P[i + 2] - p.z) ** 2; if (d < best) { best = d; k = i; } }
    const c = new V3(P[k], P[k + 1], P[k + 2]);
    for (let i = 0; i < P.length; i += 3) if ((P[i] - c.x) ** 2 + (P[i + 1] - c.y) ** 2 + (P[i + 2] - c.z) ** 2 < R * R) { n.x += N[i]; n.y += N[i + 1]; n.z += N[i + 2]; near.push(i); }
    n.normalize();
    return { n, up: Math.min(...near.map((i) => v.set(p.x - P[i], p.y - P[i + 1], p.z - P[i + 2]).dot(n))) - gap };
  };
  const out = (p) => { const s = skin(p); if (s.up < 0 && s.up > -0.08) p.addScaledVector(s.n, -s.up); return s; };
  // половина пути: от середины шеи сзади до правого кулака
  const back = top.clone().add(new V3(0, 0, -0.12));
  for (let i = 0; i < 20; i++) back.z += skin(back).up * 0.8;
  const side = top.clone().add(new V3(-0.09, 0, 0.02)), way = Array.from({ length: M + 1 }, (_, i) => { const t = i / M; return t < 0.5 ? back.clone().lerp(side, t * 2) : side.clone().lerp(fist, t * 2 - 1); });
  for (let it = 0; it < 500; it++) for (let i = 0; i < M; i++) {
    const p = way[i], q = way[i + 1];
    if (i) p.lerp(way[i - 1].clone().add(q).multiplyScalar(0.5), 0.9); else p.lerp(new V3(0, q.y, q.z), 0.5); // слева — отражение
    out(p);
    if (!i) { p.x = 0; p.y = Math.min(p.y, top.y); }
  }
  // ровный шаг от правого кулака к левому, потом поперечины: наружу — от кожи, повороты сглажены
  const full = new THREE.CatmullRomCurve3([hold, ...way.slice(1).reverse(), ...way.map((p) => p.clone().setX(-p.x)), hold.clone().setX(-hold.x)]), total = full.getLength(), mirror = (q) => new V3(-q.x, q.y, q.z);
  let pts = full.getSpacedPoints(count), up = pts.map((p) => skin(p).n);
  const soften = (list, k) => { for (let j = 0; j < k; j++) list = list.map((q, i) => (i && i < count ? q.clone().multiplyScalar(2).add(list[i - 1]).add(list[i + 1]).multiplyScalar(0.25) : q)); return list.map((q, i) => q.clone().add(mirror(list[count - i])).multiplyScalar(0.5)); };
  up = soften(up, 14).map((n) => n.normalize());
  for (let j = 0; j < 4; j++) { pts = soften(pts, 2); pts.forEach((p, i) => { if (i > 3 && i < count - 3) { const s = skin(p); if (s.up < 0) p.addScaledVector(up[i], -s.up); } }); }
  const turn = b.world()[b.id('spine_05')].clone(), inv = turn.clone().invert(), ease = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); }, mm = (q, k = 1000) => q.toArray().map((c) => round(c * k, 10));
  const ribs = pts.map((p, i) => {
    const t = pts[Math.min(count, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize(), e = up[i].clone().cross(t).normalize(), n = t.clone().cross(e), d = Math.min(i, count - i) / count * total;
    const half = R * (0.5 + 0.5 * ease((d - 0.06) / 0.07));
    return [...mm(p.clone().applyMatrix4(inv)), ...mm(e.transformDirection(inv), half * 1000), ...mm(n.transformDirection(inv))];
  });
  const gaps = pts.map((p) => skin(p).up * 1000);
  log?.(`лента за шеей: от кулака до кулака ${(total * 100).toFixed(0)} см, середина ${pts[count / 2].toArray().map((k) => (k * 100).toFixed(1)).join(' ')}; над кожей, мм: ${gaps.filter((_, i) => i % 4 === 0).map((k) => k.toFixed(0)).join(' ')}`);
  const pos = new V3(), quat = new THREE.Quaternion(), one = new V3();
  return {
    gear: { kind: 'strip', track: 'nape', ribs, thick },
    tracks: (world) => { world[b.id('spine_05')].decompose(pos, quat, one); return { nape: [...pos.toArray().map((k) => round(k)), ...quat.toArray().map((k) => round(k, 1e5))] }; },
  };
}
