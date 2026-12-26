import * as THREE from 'three';
import { plateGeometry, PLATES } from '../free';
import { SIDES, type Kit, type P3 } from '../kit';
import { wall } from '../stretch';

// Снаряды неподвижных картинок раздела «Грудь». Поза одна, поэтому всё стоит на месте: точки — в мире, их находит scripts/moves/still-chest.mjs.

/** Гиря: p — середина рукояти, x — её ось, down — от рукояти к шару; R — радиус шара, D — до его середины, r — радиус рукояти. */
interface Kettle { p: P3; x: P3; down: P3; R: number; D: number; r: number }
/** Трубчатый эспандер: path — весь путь трубки, hands — рукояти: середина, ось, куда уходит стропа. */
interface Tubes { path: P3[]; hands: { p: P3; x: P3; to: P3 }[]; r: number }

/** Гимнастические кольца на стропах: у каждого — где его держат, направление рукояти и куда смотрит верх. R и r — радиусы кольца и трубы; рама: height — перекладина, half — стойка от середины, spread — стропа от середины. */
interface Rings { rings: { p: P3; x: P3; up: P3 }[]; R: number; r: number; height: number; half: number; spread: number; z: number }
/** Блин плашмя: p — середина нижней стороны, n — куда смотрит верхняя, up — верх надписи. */
interface FlatPlate { kg: number; p: P3; n: P3; up: P3 }
/** Большой мяч. */
interface Ball { p: P3; R: number }
/** Дверная коробка: z — сторона, к которой прижато предплечье, x — правый край проёма, width — проём. */
interface Door { z: number; x: number; width: number; height: number; thick: number }

const V = (p: P3) => new THREE.Vector3(p[0], p[1], p[2]);
/** Группа, у которой ось x вдоль x, а y — вдоль y (поперёк x). */
function placed(k: Kit, p: P3, x: P3, y: P3) {
  const o = new THREE.Group(), a = V(x).normalize(), b = V(y);
  b.addScaledVector(a, -b.dot(a)).normalize();
  o.position.copy(V(p));
  o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(a, b, a.clone().cross(b)));
  k.group.add(o);
  return o;
}

function chestkettle(k: Kit, g: Kettle) {
  const o = placed(k, g.p, g.x, [-g.down[0], -g.down[1], -g.down[2]]), P = k.mat('plate'), low = -g.D;
  k.add(o, new THREE.SphereGeometry(g.R, 48, 32), P, 0, low, 0);
  k.add(o, new THREE.CylinderGeometry(g.R * 0.62, g.R * 0.58, 0.02, 40), P, 0, low - g.R * 0.86, 0); // плоское дно
  k.tube(o, k.mat('steel'), [[-0.05, low + g.R * 0.6, 0], [-0.076, -0.052, 0], [-0.058, 0, 0], [0.058, 0, 0], [0.076, -0.052, 0], [0.05, low + g.R * 0.6, 0]], g.r, 0.03, 20);
}

function chesttubes(k: Kit, g: Tubes) {
  k.tube(k.group, k.mat('cord'), g.path, g.r, 0.04, 14);
  for (const h of g.hands) {
    const o = placed(k, h.p, h.x, V(h.to).sub(V(h.p)).toArray() as unknown as P3), S = k.mat('rubber');
    k.handle(o, [-0.058, 0, 0], [0.058, 0, 0], 0.0165);
    for (const s of SIDES) k.beam(o, S, [s * 0.068, -0.012, 0], [s * 0.012, 0.15, 0], 0.004, 0.022, 0.002);
    k.bar(o, S, [-0.072, 0, 0], [0.072, 0, 0], 0.006, 14);
    k.bar(o, k.mat('steel'), [0, 0.14, 0], [0, 0.175, 0], 0.011, 20);
  }
}

function chestrings(k: Kit, g: Rings) {
  const { group, box, bar, beam, feet, mat } = k, F = mat('frame'), wood = mat('steel');
  g.rings.forEach((it, i) => {
    const o = placed(k, it.p, it.x, it.up), s = i ? 1 : -1;
    k.add(o, new THREE.TorusGeometry(g.R, g.r, 20, 72), wood, 0, g.R, 0);
    // стропа: петля вокруг верха кольца, пряжка, дальше прямо к перекладине
    o.updateMatrixWorld(true);
    const top = o.localToWorld(new THREE.Vector3(0, 2 * g.R, 0)), to = new THREE.Vector3(s * g.spread, g.height, g.z), d = to.clone().sub(top).normalize(), a = top.clone().addScaledVector(d, -g.r - 0.003).toArray() as unknown as P3;
    beam(group, mat('rubber'), a, to.toArray() as unknown as P3, 0.028, 0.004, 0.001);
    const m = top.clone().addScaledVector(d, 0.13);
    beam(group, F, m.toArray() as unknown as P3, m.clone().addScaledVector(d, 0.045).toArray() as unknown as P3, 0.04, 0.014, 0.004);
    k.rod(group, mat('rubber'), 0.026, 0.034, s * g.spread, g.height, g.z);
  });
  bar(group, wood, [-g.half, g.height, g.z], [g.half, g.height, g.z], 0.019);
  for (const s of SIDES) {
    box(group, F, 0.06, g.height + 0.05, 0.06, s * g.half, (g.height + 0.05) / 2, g.z);
    box(group, F, 0.06, 0.05, 0.9, s * g.half, 0.034, g.z);
    feet(group, [[s * g.half, 0, g.z - 0.44], [s * g.half, 0, g.z + 0.44]], 0.075, 0.05);
    for (const e of SIDES) beam(group, F, [s * g.half, 0.05, g.z + e * 0.3], [s * g.half, 0.36, g.z + e * 0.02], 0.035, 0.035);
  }
}

function chestplate(k: Kit, g: FlatPlate) {
  const o = placed(k, g.p, g.n, g.up), [r, w] = PLATES[g.kg];
  k.add(o, plateGeometry(r, w), k.mat('plate'));
}

function chestball(k: Kit, g: Ball) {
  k.add(k.group, new THREE.SphereGeometry(g.R, 64, 48), k.mat('pad'), ...g.p);
  // круговые рёбра, чтобы мяч не скользил
  for (const a of [-0.5, -0.36, -0.22, 0.22, 0.36, 0.5]) k.add(k.group, new THREE.TorusGeometry(g.R * Math.cos(a), 0.003, 8, 96).rotateY(Math.PI / 2), k.mat('rubber'), g.p[0] + g.R * Math.sin(a), g.p[1], g.p[2]);
}

function chestdoor(k: Kit, g: Door) {
  // стены по бокам спереди почти прозрачные: руку за ними видно; проём обведён наличником
  const F = k.mat('frame'), { box, group } = k, z = g.z + g.thick / 2 + 0.0035, l = g.x + g.width, side = 0.42, t = 0.03, d = g.thick + 0.007;
  for (const [x, w] of [[g.x - side / 2, side], [l + side / 2, side]]) wall(k, { kind: 'wall', x, z: g.z, width: w, height: g.height, thick: g.thick });
  for (const x of [g.x + t / 2, l - t / 2]) box(group, F, t, g.height, d, x, g.height / 2, z, 0.004);
  box(group, F, g.width + 2 * side, 0.05, d, g.x + g.width / 2, g.height + 0.025, z, 0.004);
}

export const GEAR = { chestkettle, chesttubes, chestrings, chestplate, chestball, chestdoor };
