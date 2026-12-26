import * as THREE from 'three';
import type { Kit, Pose, Sample } from './kit';

// Снаряды единоборств: мешок на цепях, который качается от ударов, перчатки, лапы в руках у манекена-партнёра.
// Из './kit' берутся только типы: форму перчатки читает и расчёт (scripts/moves/lib/boxing.mjs).

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
type P3 = [number, number, number];

const GLOVE = { c: [0.002, 0.004, 0.012] as P3, r: [0.066, 0.06, 0.074] as P3 };
/** Точка перчатки в осях рукояти правой руки (x — от большого пальца к мизинцу, y — к ладони, z — к костяшкам): направление u → место на её поверхности. */
export const glovePoint = (u: THREE.Vector3) => {
  const p = 2.7, m = (Math.abs(u.x) ** p + Math.abs(u.y) ** p + Math.abs(u.z) ** p) ** (-1 / p), [cx, cy, cz] = GLOVE.c, [a, b, c] = GLOVE.r;
  return V(cx + u.x * m * a, cy + u.y * m * b, cz + u.z * m * c);
};

const ell = (at: (u: THREE.Vector3) => THREE.Vector3) => {
  const g = new THREE.SphereGeometry(1, 48, 32), p = g.attributes.position, u = V();
  for (let i = 0; i < p.count; i++) at(u.fromBufferAttribute(p, i).normalize()).toArray(p.array, i * 3);
  g.computeVertexNormals();
  return g;
};

/** Перчатки на обеих кистях: путь кисти — grip и gripL. В картинках без движения такие же называются boxgloves. */
export interface FistGloves { kind: 'fistgloves' }
export function fistgloves(k: Kit, _: FistGloves) {
  const M = k.mat('frame'), R = k.mat('rubber'), mid = V(0.027, -0.018, -0.088), cuff = V(0.0395, -0.0185, -0.168);
  for (const side of [-1, 1] as const) {
    const o = new THREE.Group(), own = new THREE.Group();
    o.userData.moving = true;
    if (side > 0) own.scale.x = -1;
    k.add(own, ell(glovePoint), M);
    // большой палец лежит сбоку, вдоль кулака
    k.add(own, new THREE.CapsuleGeometry(0.0225, 0.05, 12, 24), M, -0.056, 0.036, 0.006).quaternion.setFromUnitVectors(V(0, 1), V(0.18, 0.1, 1).normalize());
    k.bar(own, M, V(0.01, -0.006, -0.02), mid, 0.053, 36, 0.05);
    k.add(own, new THREE.SphereGeometry(0.05, 36, 24), M, mid.x, mid.y, mid.z); // без щели на сгибе
    k.bar(own, M, mid, cuff, 0.05, 36, 0.0595);
    k.bar(own, R, mid.clone().lerp(cuff, 0.3), mid.clone().lerp(cuff, 0.75), 0.0545, 36, 0.0588);
    // мягкий валик по краю манжеты
    k.add(own, new THREE.TorusGeometry(0.056, 0.0045, 12, 40), M, cuff.x, cuff.y, cuff.z).quaternion.setFromUnitVectors(V(0, 0, 1), cuff.clone().sub(mid).normalize());
    o.add(own);
    k.group.add(o);
    const held = (s: Sample) => (side < 0 ? s.grip : s.gripL ?? s.grip) as Pose;
    k.poses.push((s) => { const { p, q } = held(s); o.position.set(-side * p.x, p.y, p.z); o.quaternion.set(q.x, -side * q.y, -side * q.z, q.w); });
    k.reach.push((s) => { const p = held(s).p; return [V(-side * p.x, p.y, p.z + 0.08)]; });
  }
}

/** Боксёрский мешок на цепях: at — где его ось, r — радиус, y — низ и верх, hook — высота крепления. Качается вокруг крепления: at.bag — наклон [вдоль x, вдоль z], радианы. */
export interface SwingBag { kind: 'swingbag'; at: [number, number]; r: number; y: [number, number]; hook: number }
export function swingbag(k: Kit, g: SwingBag) {
  const o = new THREE.Group(), [lo, hi] = [g.y[0] - g.hook, g.y[1] - g.hook], R = 0.05, S = k.mat('steel'), W = k.mat('rubber');
  o.position.set(g.at[0], g.hook, g.at[1]);
  o.userData.moving = true;
  k.group.add(o);
  const round = (top: boolean) => Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * Math.PI / 2, c = g.r - R + R * (top ? Math.cos(a) : Math.sin(a)); return new THREE.Vector2(c, top ? hi - R + R * Math.sin(a) : lo + R * (1 - Math.cos(a))); });
  k.add(o, new THREE.LatheGeometry([new THREE.Vector2(0, lo), ...round(false), ...round(true), new THREE.Vector2(0, hi)], 56), k.mat('pad'));
  for (const y of [lo + 0.13, hi - 0.13]) k.bar(o, W, [0, y - 0.022, 0], [0, y + 0.022, 0], g.r + 0.0025, 56);
  const top = hi * 0.45;
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2, d = V(Math.cos(a), 0, Math.sin(a)), eye = d.clone().multiplyScalar(g.r - 0.012).setY(hi + 0.02);
    k.bar(o, W, d.clone().multiplyScalar(g.r + 0.004).setY(hi - 0.13), eye, 0.011, 10);
    links(k, o, eye, V(0, top, 0), S);
  }
  k.add(o, new THREE.TorusGeometry(0.024, 0.006, 12, 28), S, 0, top + 0.016, 0);
  k.bar(o, S, [0, top + 0.03, 0], [0, top + 0.09, 0], 0.014, 18);
  links(k, o, V(0, top + 0.09, 0), V(0, -0.035, 0), S);
  // площадка на потолке стоит на месте
  k.box(k.group, k.mat('frame'), 0.24, 0.035, 0.24, g.at[0], g.hook, g.at[1], 0.006);
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.bar(k.group, S, [g.at[0] + x * 0.09, g.hook - 0.024, g.at[1] + z * 0.09], [g.at[0] + x * 0.09, g.hook - 0.016, g.at[1] + z * 0.09], 0.011, 6);
  k.poses.push(({ at }) => { const [x, z] = at.bag ?? [0, 0]; o.quaternion.setFromUnitVectors(V(0, -1, 0), V(Math.tan(x), -1, Math.tan(z)).normalize()); });
  k.reach.push(() => [lo, hi].flatMap((y) => [-1, 1].flatMap((x) => [-1, 1].map((z) => V(g.at[0] + x * (g.r + 0.03), g.hook + y, g.at[1] + z * (g.r + 0.05))))));
}
/** Цепь: звенья через одно повёрнуты на четверть оборота. */
function links(k: Kit, to: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, m: THREE.Material) {
  const d = b.clone().sub(a), len = d.length(), n = Math.max(2, Math.round(len / 0.03)), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1), d.clone().normalize());
  for (let i = 0; i < n; i++) {
    const t = k.add(to, new THREE.TorusGeometry(0.0115, 0.0032, 7, 16), m);
    t.scale.y = (len / n / 2 + 0.003) / 0.0115;
    t.position.copy(a).addScaledVector(d, (i + 0.5) / n);
    t.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1), (i % 2) * Math.PI / 2));
  }
}

/**
 * Партнёр-манекен с лапами: стоит лицом к человеку (к −z) в точке at. Лапы двигаются сами: at.pawR и at.pawL — [x, y, z] середины ударной стороны правой и левой лапы манекена
 * (его правая — со стороны x > 0), ударная сторона смотрит на человека; руки манекена дотягиваются до них.
 */
export interface PadMan { kind: 'padman'; at: [number, number] }
export function padman(k: Kit, g: PadMan) {
  const M = k.mat('pad'), F = k.mat('rubber'), [cx, cz] = g.at, P = (x: number, y: number, z: number) => V(cx + x, y, cz + z);
  const ball = (to: THREE.Object3D, r: number, p: THREE.Vector3) => k.add(to, new THREE.SphereGeometry(r, 32, 22), M, p.x, p.y, p.z);
  const limb = (a: THREE.Vector3, b: THREE.Vector3, r: number, q: number) => { k.bar(k.group, M, a, b, r, 32, q); ball(k.group, r, a); ball(k.group, q, b); };
  // корпус, шея, голова
  ball(k.group, 0.112, P(0, 0.9, 0)).scale.set(1.35, 0.95, 0.95);
  limb(P(0, 0.92, 0), P(0, 1.22, 0), 0.1, 0.122);
  ball(k.group, 0.122, P(0, 1.24, 0)).scale.set(1.25, 1, 0.92);
  limb(P(-0.115, 1.315, 0), P(0.115, 1.315, 0), 0.075, 0.075);
  limb(P(0, 1.35, 0), P(0, 1.47, -0.01), 0.054, 0.05);
  const head = ball(k.group, 0.094, P(0, 1.56, -0.02));
  head.scale.set(0.9, 1.22, 1.04);
  // ноги: шаг, колени чуть согнуты
  for (const [s, z, turn] of [[-1, -0.17, 0.06], [1, 0.2, 0.1]] as const) {
    const hip = P(s * 0.085, 0.86, 0), foot = P(s * 0.16, 0.075, z), knee = hip.clone().lerp(foot, 0.5).add(V(s * 0.02, 0.0, -0.085)), toe = foot.clone().add(V(s * turn, -0.04, -0.15));
    limb(hip, knee, 0.082, 0.055);
    limb(knee, foot, 0.056, 0.04);
    limb(foot.clone().setY(0.04), toe, 0.04, 0.032);
  }
  // руки и лапы двигаются
  const U = 0.28, L = 0.25, up = V(0, 1, 0);
  for (const s of [1, -1] as const) {
    const sh = P(s * 0.185, 1.315, -0.01), name = s > 0 ? 'pawR' : 'pawL', paw = new THREE.Group(), piece = (r: number, q: number, len: number) => { const o = new THREE.Group(); o.userData.moving = true; k.group.add(o); k.bar(o, M, V(), V(0, len, 0), r, 30, q); ball(o, r, V()); ball(o, q, V(0, len, 0)); return o; };
    const a = piece(0.056, 0.043, U), f = piece(0.043, 0.032, L);
    paw.userData.moving = true;
    k.group.add(paw);
    // ударная сторона смотрит вдоль −z: круглая толстая подушка, за ней карман для кисти и манжета
    const disc = (r: number, z0: number, z1: number, m: THREE.Material, bulge: number) => {
      const pts = [new THREE.Vector2(0, z0), ...Array.from({ length: 11 }, (_, i) => { const t = (i / 10) * Math.PI - Math.PI / 2; return new THREE.Vector2(r - bulge + bulge * Math.cos(t), (z0 + z1) / 2 + (Math.sin(t) * (z1 - z0)) / 2); }), new THREE.Vector2(0, z1)], e = k.add(paw, new THREE.LatheGeometry(pts, 48), m);
      e.rotation.x = Math.PI / 2;
      e.scale.x = 0.86;
    };
    disc(0.125, 0, 0.052, k.mat('frame'), 0.024);
    disc(0.05, -0.002, 0.004, k.mat('plate'), 0.002);
    k.add(paw, new THREE.SphereGeometry(1, 36, 24), F, 0, -0.004, 0.052).scale.set(0.072, 0.088, 0.036);
    k.bar(paw, F, [0, -0.05, 0.056], [0, -0.15, 0.075], 0.036, 30, 0.042);
    const wrist = V(0, -0.13, 0.071);
    k.poses.push(({ at }) => {
      const p = V(...(at[name] as P3)), w = p.clone().add(wrist), d = w.clone().sub(sh), l = Math.min(d.length(), U + L - 0.002), c = (U * U + l * l - L * L) / (2 * U * l);
      d.normalize();
      const pole = V(s * 0.5, -1, 0.2), out = pole.addScaledVector(d, -pole.dot(d)).normalize(), e = sh.clone().addScaledVector(d, U * c).addScaledVector(out, U * Math.sqrt(Math.max(0, 1 - c * c)));
      paw.position.copy(p);
      a.position.copy(sh); a.quaternion.setFromUnitVectors(up, e.clone().sub(sh).normalize());
      f.position.copy(e); f.quaternion.setFromUnitVectors(up, w.sub(e).normalize());
    });
    k.reach.push(({ at }) => [V(...(at[name] as P3)).add(V(s * 0.12, 0.12, 0))]);
  }
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type BoxingGear = FistGloves | SwingBag | PadMan;
export const BOXING = { fistgloves, swingbag, padman };
