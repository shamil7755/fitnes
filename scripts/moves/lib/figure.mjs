// Фигура со скелетом для расчёта поз: вершины, веса, кости. Тот же файл, что показывает приложение.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import * as THREE from 'three';
import { Rig, deform } from '../../body/lib/rig.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.join(HERE, '../../..');

export async function loadFigure(file = path.join(ROOT, 'public/models/body-rig.glb')) {
  await MeshoptDecoder.ready;
  const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }).read(file);
  const meta = JSON.parse(fs.readFileSync(path.join(HERE, '../../body/rig.json'), 'utf8'));
  const rig = new Rig(meta), prim = doc.getRoot().listMeshes()[0].listPrimitives()[0], skin = doc.getRoot().listSkins()[0];
  skin.listJoints().forEach((n, i) => { if (n.getName() !== rig.joints[i].name) throw new Error('скелет в файле фигуры другой'); });
  const read = (s) => { const a = prim.getAttribute(s), n = a.getElementSize(), out = new Float32Array(a.getCount() * n), el = []; for (let i = 0; i < a.getCount(); i++) { a.getElement(i, el); for (let k = 0; k < n; k++) out[i * n + k] = el[k]; } return out; };
  const P = read('POSITION'), N = read('NORMAL'), J = Uint8Array.from(read('JOINTS_0')), W = read('WEIGHTS_0');
  for (let v = 0; v < W.length; v += 4) { const s = W[v] + W[v + 1] + W[v + 2] + W[v + 3] || 1; for (let k = 0; k < 4; k++) W[v + k] /= s; }
  const inv = skin.getInverseBindMatrices(), ibm = rig.joints.map((_, i) => new THREE.Matrix4().fromArray(inv.getElement(i, [])));
  return new Figure(rig, meta, { P, N, J, W, ibm, index: prim.getIndices().getArray() });
}

/** Суставы, за которые держится участок: матрицы нужны только им. */
const HELD = new WeakMap();
function holders(J, W) {
  let own = HELD.get(J);
  if (!own) { const s = new Set(); for (let k = 0; k < J.length; k++) if (W[k]) s.add(J[k]); HELD.set(J, own = [...s]); }
  return own;
}

export class Figure {
  constructor(rig, meta, mesh) {
    Object.assign(this, { rig, meta, ...mesh });
    this.count = mesh.P.length / 3;
    const rest = this.surface(rig.world(rig.joints.map(() => new THREE.Quaternion())));
    this.rest = rest; // точки и нормали в позе покоя — по ним удобно выбирать участки тела
  }

  /** Кости для углов: { q, world }. */
  pose(angles, root) { const q = this.rig.solve(angles); return { q, world: this.rig.world(q, root) }; }

  mats(world) { return world.map((m, i) => m.clone().multiply(this.ibm[i])); }

  /** Поверхность в позе; part — участок из select(). Нормали считаются, когда их спросят. */
  surface(world, part = this) {
    const { N, J, W } = part, m = new Array(world.length).fill(null);
    for (const i of holders(J, W)) m[i] = world[i].clone().multiply(this.ibm[i]);
    return {
      P: deform(part.P, J, W, m),
      get N() { const value = deform(N, J, W, m, true); Object.defineProperty(this, 'N', { value, writable: true, enumerable: true }); return value; },
    };
  }

  /** Участок тела: keep(точка, нормаль, доля веса на суставах re) в позе покоя. */
  select(re, keep = () => true, share = 0.5) {
    const own = this.rig.joints.map((j) => re.test(j.name)), ids = [];
    for (let v = 0; v < this.count; v++) {
      let s = 0;
      for (let k = 0; k < 4; k++) if (own[this.J[v * 4 + k]]) s += this.W[v * 4 + k];
      if (s >= share && keep(this.rest.P.subarray(v * 3, v * 3 + 3), this.rest.N.subarray(v * 3, v * 3 + 3))) ids.push(v);
    }
    const take = (a, n, C) => { const o = new C(ids.length * n); ids.forEach((v, i) => { for (let k = 0; k < n; k++) o[i * n + k] = a[v * n + k]; }); return o; };
    return { ids, P: take(this.P, 3, Float32Array), N: take(this.N, 3, Float32Array), J: take(this.J, 4, Uint8Array), W: take(this.W, 4, Float32Array) };
  }

  joint(world, name) { return new THREE.Vector3().setFromMatrixPosition(world[this.rig.index.get(name)]); }
  dir(world, name, v) { return v.clone().transformDirection(world[this.rig.index.get(name)]); }
  /** Точка касания из rig.json (ладонь на грифе, пятка, подушечка стопы). */
  anchor(world, name) {
    const a = this.meta.anchors[name], j = this.rig.joints[this.rig.index.get(a.joint)];
    return new THREE.Vector3(...a.offset).applyMatrix4(world[j.i]);
  }
}
