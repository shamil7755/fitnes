// Гоблет-присед: гантель стоит вертикально перед грудью, верхняя голова лежит на раскрытых ладонях, как чаша.
import * as THREE from 'three';
import { V, rad, round } from './kit.mjs';
import { X, Y, cm, spin } from './body.mjs';
import { openHand } from './hands.mjs';

const HALF = 0.064, HEAD = { 16: [0.065, 0.082], 20: [0.071, 0.09] }, BEVEL = 0.013; // размеры — как в src/body/gear/free.ts
const FINGERS = ['index', 'middle', 'ring', 'little'];

/** До поверхности гантели (минус — внутри): p — от её середины, ось — y; turn — поворот граней вокруг оси, °. */
function outside(p, kg, r, turn) {
  const [R, len] = HEAD[kg], c = Math.cos(rad(turn)), s = Math.sin(rad(turn));
  const hex = (y) => { // шестигранник со скруглёнными рёбрами, грани — вдоль ±z
    const k = [-0.8660254, 0.5, 0.57735027], a = R - BEVEL;
    let x = Math.abs(p.x * c - p.z * s), z = Math.abs(p.x * s + p.z * c);
    const d = 2 * Math.min(k[0] * x + k[1] * z, 0);
    x -= d * k[0]; z -= d * k[1];
    x -= Math.min(k[2] * a, Math.max(-k[2] * a, x)); z -= a;
    const u = Math.hypot(x, z) * Math.sign(z), v = Math.abs(y) - (len / 2 - BEVEL);
    return Math.min(Math.max(u, v), 0) + Math.hypot(Math.max(u, 0), Math.max(v, 0)) - BEVEL;
  };
  const rod = Math.abs(p.y) < HALF ? Math.hypot(p.x, p.z) - r : Infinity;
  return Math.min(hex(p.y - HALF - len / 2), hex(p.y + HALF + len / 2), rod);
}

/**
 * Чаша из ладоней: каждая держит свою сторону верхней головы снизу. out — пальцы наружу от прямой вперёд, °, rise — насколько они подняты, °,
 * roll — насколько ладонь повёрнута к другой ладони (0 — смотрит прямо вверх), °. Нижнее ребро головы лежит на ладони в along м от сустава кисти, round — с какой стороны головы (90 — точно сбоку), °; lat — сдвиг поперёк ладони.
 * Ладонь придвигается к голове до касания, пальцы сгибаются, пока не лягут на неё (не сильнее curl), большой палец идёт к положению thumb.
 * place(w) — ось гантели вверх → { q, from }: поворот правой кисти и её сустав от середины гантели; track(c, w) — гантель для приложения.
 */
export function bowl(fig, { kg = 16, r = 0.0165, out = 15, rise = 35, roll = 40, along = 0.06, round: side = 85, lat = 0, spread = 0, curl = [35, 45, 30], thumb = { thumb_01: { flexion: 8, abduction: 4, rotation: 0 }, thumb_02: { flexion: 12 }, thumb_03: { flexion: 18 } }, turn = 0, skin = 0.0015 } = {}, log) {
  const H = openHand(fig, { spread }, log), fingers = structuredClone(H.fingers), R = HEAD[kg][0];
  const f = V(-Math.sin(rad(out)), 0, Math.cos(rad(out))), z = f.clone().multiplyScalar(Math.cos(rad(rise))).addScaledVector(Y, Math.sin(rad(rise)));
  const m = Y.clone().multiplyScalar(Math.cos(rad(rise))).addScaledVector(f, -Math.sin(rad(rise))).applyAxisAngle(z, rad(-roll)), q = H.turn(m.clone().negate(), z);
  const hand = fig.rig.index.get('hand_r'), part = (re) => fig.select(re);
  const base = V(-R * Math.sin(rad(side)), HALF, R * Math.cos(rad(side))).addScaledVector(z, -along).addScaledVector(m.clone().cross(z), lat);
  /** Точки участка от середины гантели, когда сустав кисти отодвинут от головы на d. */
  const deep = (p, d) => {
    const { world } = fig.pose(fingers), inv = world[hand].clone().invert(), { P } = fig.surface(world, p), v = V(0, 0, 0);
    let worst = Infinity;
    for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(inv).applyQuaternion(q).add(base).addScaledVector(m, -d); worst = Math.min(worst, outside(v, kg, r, turn)); }
    return worst;
  };
  const palm = part(/^(hand|(index|middle|ring|little)_01)_r$/);
  let lo = -0.02, hi = 0.12;
  for (let i = 0; i < 24; i++) { const d = (lo + hi) / 2; if (deep(palm, d) > -skin) hi = d; else lo = d; }
  const was = structuredClone(fingers), bent = [];
  for (const n of FINGERS) {
    const p = part(new RegExp(`^${n}_0\\d_r$`)), set = (k) => curl.forEach((c, i) => { const j = `${n}_0${i + 1}`; fingers[j] = { ...was[j], flexion: (was[j].flexion ?? 0) + c * k }; });
    let k = 0;
    while (k < 1) { set(k + 0.02); if (deep(p, hi) < -skin) break; k += 0.02; }
    set(k); bent.push(`${n} ${k.toFixed(2)}`);
  }
  { // большой палец прижимается к голове сбоку: от раскрытого положения к thumb, тоже до касания
    const p = part(/^thumb_0\d_r$/), open = structuredClone(fingers), set = (k) => { for (const [j, a] of Object.entries(thumb)) fingers[j] = Object.fromEntries(Object.entries(a).map(([n, v]) => [n, (open[j]?.[n] ?? 0) * (1 - k) + v * k])); };
    let k = 0;
    while (k < 1) { set(k + 0.02); if (deep(p, hi) < -skin) break; k += 0.02; }
    set(k); bent.push(`thumb ${k.toFixed(2)}`);
  }
  const from = base.clone().addScaledVector(m, -hi), all = part(/^(hand|index|middle|ring|little|thumb)(_0\d)?_r$/);
  log?.(`чаша: ладонь смотрит ${m.toArray().map((v) => v.toFixed(2)).join(' ')}, сустав кисти от середины гантели ${from.toArray().map(cm).join(' ')} см, пальцы согнуты на ${bent.join(', ')}, кисть до гантели ${(deep(all, hi) * 1000).toFixed(1)} мм`);
  const tilt = (w) => new THREE.Quaternion().setFromUnitVectors(Y, w);
  return {
    fingers,
    /** До гантели от участка тела, м (минус — внутри): c — её середина, w — ось. */
    gap(P, c, w) { const T = tilt(w).invert(), v = V(0, 0, 0); let worst = Infinity, where = null; for (let i = 0; i < P.length; i += 3) { const d = outside(v.set(P[i], P[i + 1], P[i + 2]).sub(c).applyQuaternion(T), kg, r, turn); if (d < worst) { worst = d; where = V(P[i], P[i + 1], P[i + 2]); } } return { gap: worst, where }; },
    place: (w) => { const T = tilt(w); return { q: T.clone().multiply(q), from: from.clone().applyQuaternion(T) }; },
    track(c, w) { const Q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(w, X.clone().cross(w), X)).multiply(spin(X, turn)); return [...c.toArray().map((v) => round(v)), ...Q.toArray().map((v) => round(v, 1e5))]; },
  };
}
