// Блин на голове: где он лежит, какое под ним полотенце и как его держат за края. Всё — в осях сустава головы.
import * as THREE from 'three';
import { V, deg, lerp, rad, round } from './kit.mjs';
import { minimize } from './solve.mjs';
import { openHand } from './hands.mjs';
import { fingersOf, handSkin, nearest, packFingers, pads } from './neck-hands.mjs';

/** Блины: радиус и толщина — как в src/body/gear/free.ts. */
const DISCS = { 2.5: [0.095, 0.018], 5: [0.115, 0.024], 10: [0.1625, 0.03] };
const FINGERS = ['index', 'middle', 'ring', 'little'];

/**
 * Положить блин на голову: az — 0 лоб, 180 затылок; y — где он касается (над суставом головы), slide — на сколько его середина сдвинута к макушке,
 * soft — сжатое полотенце под ним. Возвращает середину, ось (наружу) и расстояние до поверхности блина.
 */
export function onHead(S, { kg, az, y, slide = 0, soft = 0.012 }) {
  const [R, w] = DISCS[kg], { p, n } = S.at(az, y), a = n.setX(0).normalize(), up = V(0, 1, 0).addScaledVector(a, -a.y).normalize();
  const c = p.clone().addScaledVector(up, slide).addScaledVector(a, soft + w / 2), r0 = 0.005;
  // сторона блина: обод и ступица вровень, между ними выемка — как в plateGeometry (src/body/gear/free.ts)
  const mix = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, face = (k) => w / 2 - w * 0.2 * mix(R * 0.3, R * 0.35, k) * (1 - mix(R * 0.81, R * 0.87, k));
  /** Далеко ли до блина, если трогать его только с одной стороны (s = 1 — снаружи, −1 — изнутри): так палец не «проваливается» насквозь. */
  const half = (s) => (x, yy, z) => {
    const v = V(x, yy, z).sub(c), h = v.dot(a) * s, k = Math.sqrt(Math.max(0, v.lengthSq() - h * h)), e = k - (R - r0);
    if (e <= 0) return Math.max(h - face(k), k - R);
    return h > w / 2 - r0 ? Math.hypot(e, h - (w / 2 - r0)) - r0 : k - R;
  };
  const outer = half(1), inner = half(-1);
  return { kg, R, w, c, a, up, outer, inner, floor: c.clone().addScaledVector(a, -w / 2).dot(a) };
}

/**
 * Сложенное полотенце на голове: сетки наружной стороны и стороны у кожи (правая половина, от середины к краю), десятые доли мм.
 * width и height — размер по коже, thick — толщина там, где его не прижимает блин.
 */
export function towel(S, disc, { az, y, width = 0.17, height = 0.1, thick = 0.02, nu = 11, nv = 11, edge = 0.012 }) {
  const top = [], skin = [], R = 0.086, bend = (k, n) => 1 - (1 - k / n) ** 1.6; // к краям точки чаще: там полотенце скруглено
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const u = width / 2 * bend(i, nu - 1), h = (nv - 1) / 2, v = height / 2 * Math.sign(j - h) * bend(Math.abs(j - h), h), turn = deg(u / R), { p, n } = S.at(az > 90 ? 180 - turn : turn, y + v);
    // к краям полотенце сходит на нет скруглённо
    const e = Math.min(width / 2 - u, height / 2 - Math.abs(v)) / edge, t0 = 0.0008 + (thick - 0.0008) * (e >= 1 ? 1 : Math.sqrt(Math.max(0, 1 - (1 - e) ** 2)));
    const na = n.dot(disc.a), room = na > 0.05 ? (disc.floor - 0.0004 - p.dot(disc.a)) / na : Infinity;
    const lift = p.clone().addScaledVector(n, t0).sub(disc.c), flat = Math.sqrt(Math.max(0, lift.lengthSq() - lift.dot(disc.a) ** 2)); // далеко ли от оси блина
    const k = Math.min(1, Math.max(0, (flat - disc.R) / 0.012)), t = Math.min(t0, lerp(Math.max(0.002, room), t0, k)), put = (d) => p.clone().addScaledVector(n, d).toArray().map((q) => Math.round(q * 1e4));
    top.push(...put(t)); skin.push(...put(0.0002));
  }
  return { nu, nv, top, skin };
}
/** Блин для приложения. */
export const plateGear = (disc, cloth) => ({ kind: 'headplate', kg: disc.kg, at: [disc.c.y, disc.c.z].map((v) => round(v)), tilt: round(deg(Math.atan2(disc.a.y, disc.a.z)), 100), towel: cloth });

/**
 * Правая кисть держит блин за край: пальцы лежат на наружной стороне, ладонь огибает обод, большой палец — под внутренней стороной.
 * side — место на ободе: угол от верха (к макушке) вправо, °; aim — куда смотрят пальцы: 0 — к середине блина, + — к макушке, °;
 * tilt — на сколько ° ладонь отогнута вниз, за обод; deep — на сколько основания пальцев заходят за край, м; obstacle — ещё опора, в которую нельзя входить.
 */
export function holdPlate(fig, disc, { side, aim, tilt = 20, deep = 0, obstacle = null, bend = [16, 14], thumb = [15, 35, 14, 14, 14], spread = [-2, -0.5, 0.5, 2], start = null, name = 'на блине' }, log) {
  const { a, up, c, R } = disc, right = V(-1, 0, 0), e = up.clone().multiplyScalar(Math.cos(rad(side))).addScaledVector(right, Math.sin(rad(side))), tan = right.clone().multiplyScalar(Math.cos(rad(side))).addScaledVector(up, -Math.sin(rad(side)));
  // пальцы: внутрь блина, повёрнуты к макушке на aim; ладонь — ниже пальцев
  const f = e.clone().multiplyScalar(-Math.cos(rad(aim))).addScaledVector(tan, -Math.sin(rad(aim))).normalize(), across = f.clone().cross(a);
  const along = f.clone().multiplyScalar(Math.cos(rad(tilt))).addScaledVector(a, Math.sin(rad(tilt))), out = a.clone().multiplyScalar(Math.cos(rad(tilt))).addScaledVector(f, -Math.sin(rad(tilt)));
  const flat = openHand(fig, { spread: 3 }), q0 = flat.turn(out, along), rim = c.clone().addScaledVector(e, R), knuckle = fig.rig.joints[fig.rig.index.get('middle_01_r')].offset;
  const top = rim.clone().addScaledVector(f, deep).addScaledVector(a, disc.w / 2 + 0.013), p0 = top.clone().sub(knuckle.clone().applyQuaternion(q0)), one = new THREE.Quaternion();
  const own = start ?? [...FINGERS.flatMap((_, i) => [bend[0], bend[1], spread[i]]), ...thumb], x0 = [0, 0, 0, 0, 0, 0, ...own];
  const put = (x) => { const w = V(x[3], x[4], x[5]), l = w.length(); return { p: p0.clone().add(V(x[0], x[1], x[2]).multiplyScalar(0.001)), q: (l > 1e-9 ? new THREE.Quaternion().setFromAxisAngle(w.divideScalar(l), rad(l)) : one.clone()).multiply(q0), fingers: fingersOf(x.slice(6)) }; };
  const names = Object.keys(pads(fig)).filter((k) => k !== 'all'), isThumb = (k) => k.startsWith('thumb');
  const mean = (P, p, q) => { const v = V(0, 0, 0), s = V(0, 0, 0); for (let i = 0; i < P.length; i += 3) s.add(v.set(P[i], P[i + 1], P[i + 2])); return s.divideScalar(P.length / 3).applyQuaternion(q).add(p); };
  const look = (x) => { const s = put(x), skin = handSkin(fig, s.fingers, names); return { ...s, skin, gap: Object.fromEntries(names.map((k) => [k, nearest(skin[k], s.p, s.q, isThumb(k) ? disc.inner : disc.outer)])), far: obstacle ? Object.fromEntries(names.map((k) => [k, nearest(skin[k], s.p, s.q, obstacle)])) : null }; };
  const lim = [...Array(3).fill([-40, 40]), ...Array(3).fill([-35, 35]), ...FINGERS.flatMap(() => [[-10, 70], [0, 60], [-14, 16]]), [-20, 50], [-5, 65], [-25, 45], [-5, 60], [-5, 60]];
  const r = minimize(x0, (x) => {
    const { p, q, gap: g, far, skin } = look(x), err = [], d = V(0, -1, 0).applyQuaternion(q), k = q.clone().multiply(q0.clone().invert());
    for (const n of ['index', 'middle', 'ring']) err.push((g[n + 2] - 0.4) * 0.6, (g[n + 3] + 0.5) * 1, Math.min(0, g[n + 1] - 0.3) * 1.5);
    err.push((g.little3 + 0.3) * 0.6, Math.min(0, g.little2), Math.min(0, g.little1 - 0.3) * 1.5);
    for (const n of ['heel', 'palm', 'indexBase', 'littleBase']) err.push(Math.min(0, g[n] - 0.3) * 1.5);
    // большой палец подпирает блин изнутри
    const t3 = mean(skin.thumb3, p, q).sub(c);
    err.push((g.thumb3 + 0.6) * 1, Math.min(0, g.thumb2), Math.min(0, g.thumb1 - 0.5), Math.max(0, t3.dot(a) * 1000 + disc.w * 500 + 3) * 0.8);
    if (far) for (const n of names) err.push(Math.min(0, far[n] - 1) * 0.8);
    // основание среднего пальца — у обода, кисть не завалена набок и смотрит, куда просили
    const m = knuckle.clone().applyQuaternion(q).add(p).sub(top);
    err.push(m.dot(f) * 80, m.dot(across) * 120, d.dot(across) * 25, (d.dot(a) - Math.sin(rad(tilt))) * 15, across.clone().applyQuaternion(k).dot(a) * 25);
    for (let i = 0; i < 17; i++) err.push((x[6 + i] - own[i]) * (i % 3 === 2 && i < 12 ? 0.4 : 0.08));
    for (const j of [0, 1]) for (let n = 0; n < 3; n++) err.push((x[6 + n * 3 + j] - x[9 + n * 3 + j]) * 0.12);
    return err;
  }, lim, { h: 0.05, iters: 90 });
  const o = look(r.x);
  log?.(`кисть ${name}: ошибка ${Math.sqrt(r.cost).toFixed(1)}, мм до блина: ${Object.entries(o.gap).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ')}`);
  if (o.far) log?.(`   до головы: ${Object.entries(o.far).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(', ')}`);
  log?.(`   пальцы: ${FINGERS.map((n, i) => `${n} ${r.x.slice(6 + i * 3, 9 + i * 3).map((v) => v.toFixed(0)).join('/')}`).join(', ')}, большой ${r.x.slice(18).map((v) => v.toFixed(0)).join('/')}`);
  return { p: o.p, q: o.q, fingers: o.fingers, x: r.x.slice(6), cost: Math.sqrt(r.cost) };
}
