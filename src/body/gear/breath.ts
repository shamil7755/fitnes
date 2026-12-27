import * as THREE from 'three';
import type { Kit } from './kit';

// Снаряды: дыхание, изометрия, повороты таза.

/**
 * Дыхание. Сам ничего не рисует: на вдохе раздвигает туловище фигуры, на выдохе возвращает — живот поднимается, рёбра расходятся, спина остаётся на месте.
 * У скелета нет ни рёбер, ни живота, поэтому растягивается кожа вокруг позвонков; руки, голова и ноги при этом не двигаются.
 * Путь air: [живот, рёбра]: 0 — спокойное положение, 1 — полный вдох, у живота −1 — втянут к позвоночнику.
 */
export interface Breathing { kind: 'breathing' }

/**
 * Позвонки, за которыми идёт кожа туловища (в покое, м): z — сустав, back — кожа спины на его высоте.
 * belly и ribs — на сколько передняя стенка уходит вперёд за полный вдох, м; wide — на какую долю туловище становится шире: [от живота, от рёбер].
 */
const TRUNK: [name: string, z: number, back: number, belly: number, ribs: number, wide: [number, number]][] = [
  ['pelvis', 0.0376, 0.015, 0.004, 0, [0, 0]],
  ['spine_01', 0.0724, 0, 0.04, 0, [0.03, 0]],
  ['spine_02', 0.0921, -0.004, 0.06, 0, [0.05, 0.01]],
  ['spine_03', 0.0916, 0.004, 0.088, 0.003, [0.08, 0.05]],
  ['spine_04', 0.0688, 0.02, 0.034, 0.012, [0.035, 0.09]],
  ['spine_05', 0.0468, 0.028, 0.004, 0.017, [0, 0.065]],
];
/** Передняя стенка туловища, м. */
const FRONT = 0.215;

/** Во сколько раз туловище шире (x) и глубже (z) у каждого позвонка и на сколько сдвинуто (dz), чтобы спина осталась на месте. Этим же считает руки на животе scripts/moves. */
export const swell = ([belly, ribs]: number[]) => TRUNK.map(([name, z, back, b, r, wide]) => {
  const k = 1 + (belly * b + ribs * r) / (FRONT - back);
  return { name, x: 1 + belly * wide[0] + ribs * wide[1], z: k, dz: (z - back) * (k - 1) };
});

export function breathing(k: Kit) {
  let mesh: THREE.SkinnedMesh | undefined, own: { bone: number; inverse: THREE.Matrix4 }[] = [];
  const s = new THREE.Matrix4();
  k.poses.push(({ at }) => {
    if (!mesh) {
      mesh = k.group.parent?.children.find((o): o is THREE.SkinnedMesh => (o as THREE.SkinnedMesh).isSkinnedMesh);
      if (!mesh) return; // фигура ещё грузится
      const { skeleton } = mesh;
      // эти матрицы общие на всё приложение: у дышащей фигуры они свои
      skeleton.boneInverses = skeleton.boneInverses.map((m) => m.clone());
      own = TRUNK.map(([name]) => { const bone = skeleton.bones.findIndex((b) => b.name === name); return { bone, inverse: skeleton.boneInverses[bone].clone() }; });
    }
    const { boneInverses } = mesh.skeleton;
    swell(at.air).forEach(({ x, z, dz }, i) => boneInverses[own[i].bone].multiplyMatrices(s.set(x, 0, 0, 0, 0, 1, 0, 0, 0, 0, z, dz, 0, 0, 0, 1), own[i].inverse));
  });
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type BreathGear = Breathing;
export const BREATH = { breathing };
