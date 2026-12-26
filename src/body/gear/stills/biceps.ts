import * as THREE from 'three';
import { clip, column, type Column } from '../cable';
import { EZ } from '../free';
import { SIDES, type Kit, type P3 } from '../kit';

// Снаряды неподвижных картинок на бицепс: гиря и EZ-рукоять на нижнем блоке.

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), WHEEL = 0.045, LINE = 0.062;

/** Гиря: r — радиус дужки, half — от середины до её боковин, drop — от верха дужки до шара, ball — радиус шара. Где она — в tracks.bell (середина дужки, x — вдоль неё, y — от шара к дужке). */
interface Kettle { kind: 'bicepsbell'; r: number; half: number; drop: number; ball: number }
function bicepsbell(k: Kit, g: Kettle) {
  const { mat, tube, add } = k, o = new THREE.Group(), c = -g.drop - g.ball, foot = g.ball * 0.62, low = c - Math.sqrt(g.ball ** 2 - foot ** 2);
  o.userData.moving = true;
  k.group.add(o);
  const S = (s: number): P3[] => [[s * g.half * 0.86, c + g.ball * 0.72, 0], [s * g.half, -g.drop * 0.55, 0], [s * g.half * 0.96, 0, 0]];
  tube(o, mat('steel'), [...S(-1), ...S(1).reverse()], g.r, 0.032, 26);
  add(o, new THREE.SphereGeometry(g.ball, 48, 32), mat('plate'), 0, c, 0);
  add(o, new THREE.CylinderGeometry(foot, foot * 0.97, 0.012, 40), mat('rubber'), 0, low, 0);
  add(o, new THREE.TorusGeometry(g.ball + 0.0004, 0.0035, 10, 60).rotateX(Math.PI / 2), mat('rubber'), 0, c, 0);
  k.poses.push(({ at }) => { const b = at.bell; if (b) { o.position.set(b[0], b[1], b[2]); o.quaternion.set(b[3], b[4], b[5], b[6]); } });
  k.reach.push(({ at }) => { const b = at.bell; if (!b) return []; const m = V(0, c, 0).applyQuaternion(new THREE.Quaternion(b[3], b[4], b[5], b[6])).add(V(b[0], b[1], b[2])); return [-1, 1].flatMap((e) => [V(m.x + e * g.ball, m.y, m.z), V(m.x, m.y + e * g.ball, m.z), V(m.x, m.y, m.z + e * g.ball)]); });
}

/** Нижний блок с EZ-рукоятью: гриф — в bar [высота, z, поворот], flip — волна вверх. */
interface CableEz extends Omit<Column, 'kind' | 'hold'> { kind: 'bicepsez'; flip?: boolean }
function bicepsez(k: Kit, g: CableEz) {
  const inner = new THREE.Group(), poses: Kit['poses'] = [], f = g.flip ? -1 : 1;
  k.group.add(inner);
  column({ ...k, group: inner, poses, reach: [] }, { ...g, kind: 'column', hold: 'bar', width: 0.4 });
  // от прямой рукояти остаются трос и груз
  const was = inner.children.find((c) => c.userData.moving)!;
  was.traverse((o) => { (o as THREE.Mesh).geometry?.dispose(); });
  was.removeFromParent();
  const { bar, box, tube, mat } = k, S = mat('steel'), o = new THREE.Group(), hook = new THREE.Group(), W = EZ.slice(1).map(([x, y], i, a) => [i === a.length - 1 ? 0.305 : x, f * y] as const);
  for (const h of [o, hook]) { h.userData.moving = true; k.group.add(h); }
  tube(o, S, [...[...W].reverse().map(([x, y]): P3 => [-x, y, 0]), ...W.map(([x, y]): P3 => [x, y, 0])], g.r, 0.022, 24);
  for (const s of SIDES) {
    bar(o, mat('knurl'), [s * 0.18, f * -0.0456, 0], [s * 0.262, f * -0.0066, 0], g.r + 0.0004, 24);
    bar(o, mat('rubber'), [s * 0.301, 0, 0], [s * 0.317, 0, 0], g.r * 1.45, 28);
  }
  bar(hook, S, [-0.024, 0, 0], [0.024, 0, 0], g.r * 1.35, 28);
  box(hook, S, 0.012, 0.05, 0.026, 0, 0.034, 0, 0.004);
  clip(k, hook, 0.052);
  const wheel = V(0, g.pulley, g.z - LINE - WHEEL), y = V(0, 0, 0);
  k.poses.push((s) => {
    if (!s.bar) return;
    const [h, z, turn = 0] = s.bar;
    o.position.set(0, h, z); o.rotation.x = turn;
    hook.position.set(0, h, z);
    y.copy(wheel).sub(hook.position).normalize();
    hook.rotation.x = Math.atan2(y.z, y.y);
    const p = V(-0.1, h, z), q = new THREE.Quaternion();
    poses.forEach((fn) => fn({ ...s, grip: { p, q }, gripL: { p, q } }));
  });
  k.reach.push(({ bar: b }) => (b ? SIDES.map((s) => V(s * 0.32, b[0], b[1])) : []));
}

export const GEAR = { bicepsbell, bicepsez };
