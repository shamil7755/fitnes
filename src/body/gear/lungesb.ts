import * as THREE from 'three';
import { creased, SIDES, type Kit } from './kit';

// Снаряды: выпады и зашагивания — петля TRX под одну стопу.

/**
 * Петли TRX, собранные под одну стопу: стропы сложены вместе, под рукоятью мягкая люлька, в ней лежит подъём стопы. Висят на такой же мачте, как straps (trx.ts).
 * anchor — крепление под выносом [высота, z], mast — z мачты, base — опора на полу вдоль z [от, до], half — полоз от середины; long — от крепления до дна люльки, м.
 * path — лента люльки поперёк стопы: точки [x, y] от её дна (x — поперёк стопы, y — к креплению), от одного конца рукояти до другого; rise — от дна до рукояти.
 * Где дно люльки — в tracks.loop [x, y, z]; вся петля смотрит на крепление. Стропа не тянется: дно надо вести ровно на расстоянии long.
 */
export interface TrxFoot { kind: 'trxfoot'; anchor: [number, number]; mast: number; base: [number, number]; half: number; long: number; path: [number, number][]; rise: number }

const POST = 0.07, MAIN = 0.42, YOKE = 0.18, HALF = 0.066;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/** Мачта с выносом и опорой на полу: размеры те же, что у straps. */
function mast(k: Kit, g: TrxFoot) {
  const { group, box, beam, bar, feet, mat } = k, F = mat('frame'), R = mat('rubber'), S = mat('steel');
  const [ay, az] = g.anchor, d = Math.sign(az - g.mast) || -1, y = ay + 0.085, tip = az + d * 0.09, tail = g.mast - d * 0.05, w = g.half;
  box(group, F, POST, y, POST, 0, y / 2 + 0.03, g.mast);
  box(group, F, 0.06, POST, Math.abs(tip - tail), 0, y, (tip + tail) / 2);
  for (const z of [tip, tail]) box(group, R, 0.066, POST + 0.006, 0.014, 0, y, z, 0.006);
  const out = Math.min(0.34, Math.abs(az - g.mast) * 0.7);
  beam(group, F, [0, y - out - 0.05, g.mast + d * 0.02], [0, y - 0.03, g.mast + d * out], 0.045, 0.05);
  box(group, F, w * 2, 0.055, POST, 0, 0.034, g.mast);
  for (const s of SIDES) {
    box(group, F, POST, 0.055, g.base[1] - g.base[0], s * w, 0.034, (g.base[0] + g.base[1]) / 2);
    feet(group, [[s * w, 0, g.base[0]], [s * w, 0, g.base[1]]], 0.084, 0.05);
    beam(group, F, [s * (w - 0.05), 0.06, g.mast], [s * 0.02, Math.min(0.62, w * 1.1), g.mast], 0.04, 0.045);
  }
  // проушина и карабин
  box(group, S, 0.034, 0.008, 0.07, 0, y - POST / 2 - 0.003, az, 0.003);
  const loop = (r: number, t: number, cy: number, turn: number) => { const o = k.add(group, new THREE.TorusGeometry(r, t, 12, 32), S, 0, cy, az); o.rotation.y = turn; };
  loop(0.016, 0.005, ay + 0.036, Math.PI / 2);
  loop(0.02, 0.0045, ay + 0.012, 0);
  bar(group, S, [0, ay + 0.052, az], [0, ay + 0.054, az], 0.012, 16);
}

/** Мягкая лента вдоль path: width — вдоль стопы, внутренняя сторона лежит на самих точках. */
function cradle(path: [number, number][], width: number, thick: number) {
  const n = path.length, out = path.map((_, i) => { // нормаль наружу, от стопы
    const a = path[Math.max(0, i - 1)], b = path[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
  });
  const pos: number[] = [], quad = (a: number[], b: number[], c: number[], d: number[]) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  const at = (i: number, o: number, e: number) => [path[i][0] + out[i][0] * thick * o, path[i][1] + out[i][1] * thick * o, e * width / 2];
  for (let i = 0; i + 1 < n; i++) {
    quad(at(i, 1, 1), at(i, 1, -1), at(i + 1, 1, -1), at(i + 1, 1, 1));
    quad(at(i, 0, -1), at(i, 0, 1), at(i + 1, 0, 1), at(i + 1, 0, -1));
    quad(at(i, 0, 1), at(i, 1, 1), at(i + 1, 1, 1), at(i + 1, 0, 1));
    quad(at(i, 1, -1), at(i, 0, -1), at(i + 1, 0, -1), at(i + 1, 1, -1));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return creased(g);
}

export function trxfoot(k: Kit, g: TrxFoot) {
  mast(k, g);
  const { mat, rod, box, beam, add } = k, M = mat('rubber'), S = mat('steel'), C = mat('cord'), o = new THREE.Group(), A = V(0, g.anchor[0], g.anchor[1]), knot = g.rise + YOKE, ring = g.long - MAIN;
  k.group.add(o);
  o.userData.moving = true;
  // люлька, рукоять с буртиками и лямки, которые сходятся над ней
  add(o, cradle(g.path, 0.046, 0.0035), C);
  rod(o, M, 0.016, HALF * 2 - 0.01, 0, g.rise);
  for (const e of SIDES) {
    rod(o, M, 0.021, 0.007, e * (HALF - 0.006), g.rise); rod(o, S, 0.0128, 0.012, e * (HALF + 0.003), g.rise);
    beam(o, C, [e * (HALF + 0.003), g.rise, 0], [e * 0.006, knot, 0], 0.026, 0.004, 0.0015);
  }
  box(o, M, 0.036, 0.036, 0.016, 0, knot, 0, 0.005);
  // две стропы вместе, чуть развёрнуты: ленту видно и спереди, и сбоку; на них пряжка и узел с кольцом
  const line = new THREE.Group();
  line.rotation.y = 0.68;
  o.add(line);
  box(line, C, 0.032, ring - knot, 0.009, 0, (ring + knot) / 2, 0, 0.002);
  const by = knot + (ring - knot) * 0.4;
  box(line, S, 0.042, 0.036, 0.018, 0, by, 0, 0.005);
  box(line, M, 0.028, 0.054, 0.014, 0, by - 0.04, 0, 0.004);
  box(o, M, 0.046, 0.05, 0.02, 0, ring + 0.012, 0, 0.008);
  add(o, new THREE.TorusGeometry(0.018, 0.0045, 12, 28), S, 0, ring - 0.016, 0);
  box(line, C, 0.036, MAIN - 0.03, 0.007, 0, ring + 0.03 + (MAIN - 0.03) / 2, 0, 0.002);

  const p = V(), x = V(), y = V(), m = new THREE.Matrix4();
  k.poses.push(({ at }) => {
    p.fromArray(at.loop);
    y.copy(A).sub(p).normalize();
    x.set(1, 0, 0).addScaledVector(y, -y.x).normalize();
    o.position.copy(p);
    o.quaternion.setFromRotationMatrix(m.makeBasis(x, y, x.clone().cross(y)));
  });
  k.reach.push(({ at }) => [V().fromArray(at.loop)]);
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type LungesbGear = TrxFoot;
export const LUNGESB = { trxfoot };
