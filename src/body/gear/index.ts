import * as THREE from 'three';
import { corners, createKit, SIDES, weld, type Kit, type Sample } from './kit';
import * as free from './free';
import * as machines from './machines';
import { column, type Column } from './cable';
import { preacher, type Preacher } from './benches';
import * as pull from './pull';
import type { Barbell, Bench, DipBars, Dumbbell, Dumbbells, EzBar, Incline, Mat, Rack } from './free';
import type { ChestPress, Crossover, PecDeck } from './machines';
import type { Gravitron, LatPull, PullUp, RowBench, TBar } from './pull';

export type { Sample } from './kit';

/** Снаряды для показа упражнений: собираются из простых форм в настоящих размерах (метры), цвета — из темы. */
export type Gear = Bench | Incline | Rack | Barbell | EzBar | Dumbbells | Dumbbell | DipBars | Mat | PecDeck | ChestPress | Crossover | Column | Preacher | PullUp | LatPull | RowBench | TBar | Gravitron;

const BUILD: { [K in Gear['kind']]: (k: Kit, g: Extract<Gear, { kind: K }>) => void } = {
  bench: free.bench, incline: free.incline, rack: free.rack, barbell: free.barbell, ezbar: free.ezbar, dumbbells: free.dumbbells, dumbbell: free.dumbbell, dipbars: free.dipbars, mat: free.floorMat,
  pecdeck: machines.pecdeck, chestpress: machines.chestpress, crossover: machines.crossover,
  column, preacher,
  pullup: pull.pullup, latpull: pull.latpull, rowbench: pull.rowbench, tbar: pull.tbar, gravitron: pull.gravitron,
};

export interface GearSet {
  group: THREE.Group;
  /** Поставить подвижные части по кадру движения. */
  pose: (s: Sample) => void;
  /** Крайние точки: неподвижные и подвижные в этих кадрах — чтобы вписать всё в кадр. */
  extent: (samples: Sample[]) => THREE.Vector3[];
  /** Склеить детали большого тренажёра, чтобы его было легче рисовать; после этого extent уже не вызывают. */
  weld: () => void;
  /** Сделать прозрачнее то, что закрывает человека: view — направление от сцены к камере. */
  veil: (view: THREE.Vector3) => void;
  paint: () => void;
  dispose: () => void;
}

export function buildGear(list: Gear[], env: THREE.Texture | null): GearSet {
  const k = createKit(env);
  for (const g of list) (BUILD[g.kind] as (k: Kit, g: Gear) => void)(k, g);
  const still = corners(k.group, (o) => o.userData.moving);
  return {
    group: k.group, paint: k.paint, dispose: k.dispose,
    weld: () => { let n = 0; k.group.traverse(() => { n++; }); if (n > 80) weld(k.group); },
    veil: ({ x }) => {
      const { from, to, min } = k.veil;
      for (const s of SIDES) { const t = Math.min(1, Math.max(0, (s * x - from) / (to - from))); k.fade(s, 1 - (1 - min) * t * t * (3 - 2 * t)); }
    },
    pose: (s) => k.poses.forEach((f) => f(s)),
    extent: (samples) => [...still, ...samples.flatMap((s) => k.reach.flatMap((f) => f(s)))],
  };
}
