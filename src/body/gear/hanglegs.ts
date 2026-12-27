import * as THREE from 'three';
import { creased, SIDES, type Kit } from './kit';

// Снаряды: пресс в висе и в упоре, уголки.

type P3 = [number, number, number];

/**
 * Гимнастические кольца на стропах, перекинутых через перекладину: bar — высота её оси, barR — радиус; R — радиус осевой линии кольца, r — радиус трубы.
 * at — середина трубы в правой ладони (низ кольца), yaw — на сколько плоскость кольца повёрнута вокруг отвеса, ° (0 — вдоль x); левое — отражение.
 * Кольца неподвижны: человек висит на них без раскачивания.
 */
export interface HangRings { kind: 'hangrings'; bar: number; barR: number; R: number; r: number; at: P3; yaw: number }

/** Подушки под предплечья и отвесные рукояти, надетые на брусья: числа — как у «капитанского стула» (captainschair), bar — ось бруса [высота, радиус]. */
export interface ElbowPads { kind: 'elbowpads'; top: number; half: number; from: number; to: number; grip: P3; lean: number; r: number; bar: [number, number] }

/** Две одинаковые скамьи по бокам: x — каждая от середины, z — середина вдоль. Ближняя сбоку становится прозрачной и не закрывает человека. */
export interface TwinBench { kind: 'twinbench'; top: number; width: number; length: number; thick: number; x: number; z: number }

/** Петля стропы: снизу обнимает трубу кольца, сверху — перекладину; по пути поворачивается от направления одной к направлению другой и сжимается пряжкой. */
function sling(k: Kit, a: THREE.Vector3, da: THREE.Vector3, ra: number, b: THREE.Vector3, db: THREE.Vector3, rb: number, w = 0.032, t = 0.0024) {
  const pts: { p: THREE.Vector3; x: THREE.Vector3; n: THREE.Vector3 }[] = [], Y = new THREE.Vector3(0, 1, 0), N = 14;
  const at = (f: number, dy: number, g: number, tilt: number) => { // f — доля высоты, g — на сколько лента впереди или позади середины, tilt — наклон её лицевой стороны
    const x = da.clone().lerp(db, f).normalize(), n = x.clone().cross(Y).normalize();
    pts.push({ p: a.clone().lerp(b, f).addScaledVector(Y, dy).addScaledVector(n, g), x, n: n.multiplyScalar(Math.cos(tilt)).addScaledVector(Y, Math.sin(tilt)) });
  };
  const gap = (f: number) => { const m = 0.0032, e = (u: number) => u * u * (3 - 2 * u); return f < 0.35 ? THREE.MathUtils.lerp(ra, m, e(f / 0.35)) : f > 0.6 ? THREE.MathUtils.lerp(m, rb, e((f - 0.6) / 0.4)) : m; };
  // вокруг трубы кольца снизу, вверх спереди, через перекладину, вниз сзади
  for (let i = 0; i <= N; i++) { const q = Math.PI + (i / N) * Math.PI; at(0, Math.sin(q) * ra, Math.cos(q) * ra, q); }
  for (let i = 1; i < 24; i++) at(i / 24, 0, gap(i / 24), 0);
  for (let i = 0; i <= N; i++) { const q = (i / N) * Math.PI; at(1, Math.sin(q) * rb, Math.cos(q) * rb, q); }
  for (let i = 23; i > 0; i--) at(i / 24, 0, -gap(i / 24), Math.PI);
  const v: number[] = [], idx: number[] = [], n = pts.length;
  for (const { p, x, n: o } of pts) for (const [e, d] of [[-1, 0], [1, 0], [1, t], [-1, t]]) { const c = p.clone().addScaledVector(x, (e * w) / 2).addScaledVector(o, d); v.push(c.x, c.y, c.z); }
  for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const p = i * 4 + j, q = i * 4 + ((j + 1) % 4), s = ((i + 1) % n) * 4 + j, u = ((i + 1) % n) * 4 + ((j + 1) % 4); idx.push(p, q, s, q, u, s); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.setIndex(idx);
  const flat = g.toNonIndexed();
  flat.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((flat.getAttribute('position').count) * 2), 2));
  flat.computeVertexNormals();
  k.add(k.group, creased(flat), k.mat('cord'));
  // пряжка на середине стропы и прошивка под ней
  const o = new THREE.Group(), f = 0.47, x = da.clone().lerp(db, f).normalize();
  o.position.copy(a).lerp(b, f);
  o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, Y, x.clone().cross(Y)));
  k.group.add(o);
  k.box(o, k.mat('steel'), w + 0.012, 0.03, 0.017, 0, 0, 0, 0.004);
  k.box(o, k.mat('rubber'), w * 0.7, 0.014, 0.02, 0, 0.002, 0, 0.003);
}

export function hangrings(k: Kit, g: HangRings) {
  for (const s of SIDES) {
    // правая сторона — x < 0; левая отражена, поэтому и поворот обратный
    const x = -s * g.at[0], yaw = -s * g.yaw * Math.PI / 180, c = new THREE.Vector3(x, g.at[1] + g.R, g.at[2]), d = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
    const o = k.add(k.group, new THREE.TorusGeometry(g.R, g.r, 22, 72), k.mat('frame'));
    o.position.copy(c);
    o.rotation.y = yaw;
    if (d.x < 0) d.negate();
    sling(k, new THREE.Vector3(x, c.y + g.R, g.at[2]), d, g.r + 0.0004, new THREE.Vector3(x, g.bar, 0), new THREE.Vector3(1, 0, 0), g.barR + 0.0004);
  }
}

export function elbowpads(k: Kit, g: ElbowPads) {
  const { group, box, bar, tube, mat } = k, [y, R] = g.bar, mid = (g.from + g.to) / 2, len = g.to - g.from, plate = g.top - 0.058;
  for (const s of SIDES) {
    const F = mat('frame', s), x = s * g.half, xg = s * Math.abs(g.grip[0]), front = g.grip[2];
    box(group, mat('pad', s), 0.125, 0.052, len, x, g.top - 0.026, mid, 0.024);
    box(group, F, 0.1, 0.01, len - 0.03, x, plate, mid, 0.004);
    // два хомута на брусе: седло, стяжка снизу и барашек сбоку
    for (const z of [g.from + 0.075, g.to - 0.07]) {
      box(group, F, 0.058, plate - y + R + 0.014, 0.046, x, (plate + y - R - 0.014) / 2, z, 0.008);
      bar(group, mat('rubber', s), [x + s * 0.028, y, z], [x + s * 0.05, y, z], 0.013, 6);
    }
    // рукоять: труба выходит из переднего хомута и поднимается через кулак
    const at = (h: number): P3 => [xg, g.grip[1] + h * Math.cos(g.lean), front + h * Math.sin(g.lean)], root = at(-0.1);
    box(group, F, 0.058, 0.06, 0.05, x, y, root[2], 0.008);
    tube(group, mat('steel', s), [[x, y + 0.01, root[2]], root, at(0.066)], g.r * 0.82, 0.02, 20);
    bar(group, mat('rubber', s), at(-0.06), at(0.068), g.r, 28);
    bar(group, mat('rubber', s), at(0.066), at(0.073), g.r * 1.28, 28);
  }
}

export function twinbench(k: Kit, g: TwinBench) {
  const { group, box, mat } = k, under = g.top - g.thick;
  for (const s of SIDES) {
    const F = mat('frame', s), x = s * g.x;
    box(group, mat('pad', s), g.width, g.thick, g.length, x, g.top - g.thick / 2, g.z, 0.024);
    box(group, F, g.width * 0.72, 0.012, g.length * 0.94, x, under - 0.006, g.z, 0.004);
    box(group, F, 0.06, 0.07, g.length - 0.06, x, under - 0.045, g.z);
    const ends = [g.z - g.length / 2 + 0.17, g.z + g.length / 2 - 0.17];
    for (const z of ends) {
      box(group, F, 0.06, under - 0.08, 0.06, x, (under - 0.08) / 2 + 0.03, z);
      box(group, F, 0.36, 0.05, 0.06, x + s * 0.02, 0.032, z);
      for (const e of SIDES) box(group, mat('rubber', s), 0.045, 0.056, 0.07, x + s * 0.02 + e * 0.17, 0.03, z, 0.012);
    }
    box(group, F, 0.05, 0.04, ends[1] - ends[0], x, 0.034, g.z);
  }
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type HanglegsGear = HangRings | ElbowPads | TwinBench;
export const HANGLEGS = { hangrings, elbowpads, twinbench };
