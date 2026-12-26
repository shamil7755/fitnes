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
import { PUSHUPS, type PushupsGear } from './pushups';
import { PRESSES, type PressesGear } from './presses';
import { CABLEFLY, type CableflyGear } from './cablefly';
import { PUSHDOWNS, type PushdownsGear } from './pushdowns';
import { SKULLS, type SkullsGear } from './skulls';
import { FREECURLS, type FreecurlsGear } from './freecurls';
import { CABLECURLS, type CablecurlsGear } from './cablecurls';
import { TRX, type TrxGear } from './trx';
import { HANGS, type HangsGear } from './hangs';
import { MUSCLEUP, type MuscleupGear } from './muscleup';
import { PULLDOWNS, type PulldownsGear } from './pulldowns';
import { ROWS, type RowsGear } from './rows';
import { SMITH, type SmithGear } from './smith';
import { OVERHEAD, type OverheadGear } from './overhead';
import { RAISES, type RaisesGear } from './raises';
import { ROTATORS, type RotatorsGear } from './rotators';
import { SITUPS, type SitupsGear } from './situps';
import { DEADBUG, type DeadbugGear } from './deadbug';
import { ABSGEAR, type AbsgearGear } from './absgear';
import { BRIDGES, type BridgesGear } from './bridges';
import { QUADRUPED, type QuadrupedGear } from './quadruped';
import { SIDELYING, type SidelyingGear } from './sidelying';
import { LUNGES2, type Lunges2Gear } from './lunges2';
import { LUNGES3, type Lunges3Gear } from './lunges3';
import { SQUATS2, type Squats2Gear } from './squats2';
import { DEADS2, type Deads2Gear } from './deads2';
import { DEADS3, type Deads3Gear } from './deads3';
import { SWINGS, type SwingsGear } from './swings';
import { LEGS2, type Legs2Gear } from './legs2';
import { POSTERIOR2, type Posterior2Gear } from './posterior2';
import { CALVES2, type Calves2Gear } from './calves2';
import { WRISTS2, type Wrists2Gear } from './wrists2';
import { GRIPS, type GripsGear } from './grips';
import { NECK2, type Neck2Gear } from './neck2';
import { NECK3, type Neck3Gear } from './neck3';
import { YOGA2, type Yoga2Gear } from './yoga2';
import { YOGA3, type Yoga3Gear } from './yoga3';
import { YOGA4, type Yoga4Gear } from './yoga4';
import { PILATES3, type Pilates3Gear } from './pilates3';
import { PILATES4, type Pilates4Gear } from './pilates4';
import { STRETCH3, type Stretch3Gear } from './stretch3';
import { STRETCH4, type Stretch4Gear } from './stretch4';
import { ROLLERS, type RollersGear } from './rollers';
import { WALKS, type WalksGear } from './walks';
import { CARDIO3, type Cardio3Gear } from './cardio3';
import { BOXING, type BoxingGear } from './boxing';
import { OUTDOOR, type OutdoorGear } from './outdoor';
import { BALLS, type BallsGear } from './balls';
import { PLYO, type PlyoGear } from './plyo';
import { DANCE, type DanceGear } from './dance';
import { SIDESTEPS, type SidestepsGear } from './sidesteps';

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
  | BandsGear
  | PushupsGear
  | PressesGear
  | CableflyGear
  | PushdownsGear
  | SkullsGear
  | FreecurlsGear
  | CablecurlsGear
  | TrxGear
  | HangsGear
  | MuscleupGear
  | PulldownsGear
  | RowsGear
  | SmithGear
  | OverheadGear
  | RaisesGear
  | RotatorsGear
  | SitupsGear
  | DeadbugGear
  | AbsgearGear
  | BridgesGear
  | QuadrupedGear
  | SidelyingGear
  | Lunges2Gear
  | Lunges3Gear
  | Squats2Gear
  | Deads2Gear
  | Deads3Gear
  | SwingsGear
  | Legs2Gear
  | Posterior2Gear
  | Calves2Gear
  | Wrists2Gear
  | GripsGear
  | Neck2Gear
  | Neck3Gear
  | Yoga2Gear
  | Yoga3Gear
  | Yoga4Gear
  | Pilates3Gear
  | Pilates4Gear
  | Stretch3Gear
  | Stretch4Gear
  | RollersGear
  | WalksGear
  | Cardio3Gear
  | BoxingGear
  | OutdoorGear
  | BallsGear
  | PlyoGear
  | DanceGear
  | SidestepsGear;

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
  ...PUSHUPS,
  ...PRESSES,
  ...CABLEFLY,
  ...PUSHDOWNS,
  ...SKULLS,
  ...FREECURLS,
  ...CABLECURLS,
  ...TRX,
  ...HANGS,
  ...MUSCLEUP,
  ...PULLDOWNS,
  ...ROWS,
  ...SMITH,
  ...OVERHEAD,
  ...RAISES,
  ...ROTATORS,
  ...SITUPS,
  ...DEADBUG,
  ...ABSGEAR,
  ...BRIDGES,
  ...QUADRUPED,
  ...SIDELYING,
  ...LUNGES2,
  ...LUNGES3,
  ...SQUATS2,
  ...DEADS2,
  ...DEADS3,
  ...SWINGS,
  ...LEGS2,
  ...POSTERIOR2,
  ...CALVES2,
  ...WRISTS2,
  ...GRIPS,
  ...NECK2,
  ...NECK3,
  ...YOGA2,
  ...YOGA3,
  ...YOGA4,
  ...PILATES3,
  ...PILATES4,
  ...STRETCH3,
  ...STRETCH4,
  ...ROLLERS,
  ...WALKS,
  ...CARDIO3,
  ...BOXING,
  ...OUTDOOR,
  ...BALLS,
  ...PLYO,
  ...DANCE,
  ...SIDESTEPS,
};

/** Снаряды, которые нужны только неподвижным картинкам: страница рисования добавляет их сюда (gear/stills.ts), в приложение они не входят. */
export const extend = (more: Record<string, unknown>) => { Object.assign(BUILD, more); };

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
