import * as THREE from 'three';
import { corners, createKit, SIDES, weld, type Kit, type Sample } from './kit';
import { column, type Column } from './cable';
import { preacher, type Preacher } from './benches';
import { FREE, type FreeGear } from './free';
import { MACHINES, type MachineGear } from './machines';
import { PULL, type PullGear } from './pull';
import { HINGE, type HingeGear } from './hinge';
import { POSTERIOR, type PosteriorGear } from './posterior';
import { TRAPS, type TrapsGear } from './traps';
import { ABSFLOOR, type AbsfloorGear } from './absfloor';
import { CORE, type CoreGear } from './core';
import { DELTS, type DeltsGear } from './delts';
import { STATIONS, type StationsGear } from './stations';
import { SQUAT, type SquatGear } from './squat';
import { LUNGE, type LungeGear } from './lunge';
import { LEGS, type LegsGear } from './legs';
import { CALVES, type CalvesGear } from './calves';
import { WRISTS, type WristsGear } from './wrists';
import { NECK, type NeckGear } from './neck';
import { YOGA, type YogaGear } from './yoga';
import { ASANA, type AsanaGear } from './asana';
import { PILATES, type PilatesGear } from './pilates';
import { PILATES2, type Pilates2Gear } from './pilates2';
import { STRETCH, type StretchGear } from './stretch';
import { STRETCH2, type Stretch2Gear } from './stretch2';
import { CARDIO, type CardioGear } from './cardio';
import { CARDIO2, type Cardio2Gear } from './cardio2';
import { CURLS, type CurlsGear } from './curls';
import { THIGHS, type ThighsGear } from './thighs';
import { JUMPS, type JumpsGear } from './jumps';
import { FLOW, type FlowGear } from './flow';
import { ELLIPSE, type EllipseGear } from './ellipse';
import { KICK, type KickGear } from './kick';
import { BANDS, type BandsGear } from './bands';

export type { Sample } from './kit';

/** Снаряды для показа упражнений: собираются из простых форм в настоящих размерах (метры), цвета — из темы. Новый файл снарядов — три строки: импорт, вид, сборка. */
export type Gear =
  | Column
  | Preacher
  | FreeGear
  | MachineGear
  | PullGear
  | HingeGear
  | PosteriorGear
  | TrapsGear
  | AbsfloorGear
  | CoreGear
  | DeltsGear
  | StationsGear
  | SquatGear
  | LungeGear
  | LegsGear
  | CalvesGear
  | WristsGear
  | NeckGear
  | YogaGear
  | AsanaGear
  | PilatesGear
  | Pilates2Gear
  | StretchGear
  | Stretch2Gear
  | CardioGear
  | Cardio2Gear
  | CurlsGear
  | ThighsGear
  | JumpsGear
  | FlowGear
  | EllipseGear
  | KickGear
  | BandsGear;

const BUILD: { [K in Gear['kind']]: (k: Kit, g: Extract<Gear, { kind: K }>) => void } = {
  column,
  preacher,
  ...FREE,
  ...MACHINES,
  ...PULL,
  ...HINGE,
  ...POSTERIOR,
  ...TRAPS,
  ...ABSFLOOR,
  ...CORE,
  ...DELTS,
  ...STATIONS,
  ...SQUAT,
  ...LUNGE,
  ...LEGS,
  ...CALVES,
  ...WRISTS,
  ...NECK,
  ...YOGA,
  ...ASANA,
  ...PILATES,
  ...PILATES2,
  ...STRETCH,
  ...STRETCH2,
  ...CARDIO,
  ...CARDIO2,
  ...CURLS,
  ...THIGHS,
  ...JUMPS,
  ...FLOW,
  ...ELLIPSE,
  ...KICK,
  ...BANDS,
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
