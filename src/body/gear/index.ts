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
import { PUSHFLOOR, type PushfloorGear } from './pushfloor';
import { PUSHGEAR, type PushgearGear } from './pushgear';
import { PUSHRINGS, type PushringsGear } from './pushrings';
import { STRAPS2, type Straps2Gear } from './straps2';
import { HANDSTAND, type HandstandGear } from './handstand';
import { BARBENCH, type BarbenchGear } from './barbench';
import { CHAINBENCH, type ChainbenchGear } from './chainbench';
import { DBBENCH, type DbbenchGear } from './dbbench';
import { DBFLY, type DbflyGear } from './dbfly';
import { MACHPRESS, type MachpressGear } from './machpress';
import { CABPRESS, type CabpressGear } from './cabpress';
import { CABTRI, type CabtriGear } from './cabtri';
import { FREETRI, type FreetriGear } from './freetri';
import { DBCURLS1, type Dbcurls1Gear } from './dbcurls1';
import { DBCURLS2, type Dbcurls2Gear } from './dbcurls2';
import { CURLSMIX, type CurlsmixGear } from './curlsmix';
import { HANDWORK, type HandworkGear } from './handwork';
import { PULLUPS2, type Pullups2Gear } from './pullups2';
import { BARHOLDS, type BarholdsGear } from './barholds';
import { CLIMB, type ClimbGear } from './climb';
import { HANGLEGS, type HanglegsGear } from './hanglegs';
import { CABLATS1, type Cablats1Gear } from './cablats1';
import { CABLATS2, type Cablats2Gear } from './cablats2';
import { DBROWS, type DbrowsGear } from './dbrows';
import { BARROWS, type BarrowsGear } from './barrows';
import { DBPRESS, type DbpressGear } from './dbpress';
import { KBPRESS, type KbpressGear } from './kbpress';
import { BARPRESS, type BarpressGear } from './barpress';
import { SIDERAISE, type SideraiseGear } from './sideraise';
import { FRONTRAISE, type FrontraiseGear } from './frontraise';
import { REARDELT, type ReardeltGear } from './reardelt';
import { REARCABLE, type RearcableGear } from './rearcable';
import { ROTATORS2, type Rotators2Gear } from './rotators2';
import { SHRUGS2, type Shrugs2Gear } from './shrugs2';
import { CLEANS, type CleansGear } from './cleans';
import { SNATCHES, type SnatchesGear } from './snatches';
import { KBCLEANS, type KbcleansGear } from './kbcleans';
import { KBJERKS, type KbjerksGear } from './kbjerks';
import { STRONGMAN, type StrongmanGear } from './strongman';
import { BARSQUAT, type BarsquatGear } from './barsquat';
import { SQUATS3, type Squats3Gear } from './squats3';
import { BODYSQUAT, type BodysquatGear } from './bodysquat';
import { LUNGESB, type LungesbGear } from './lungesb';
import { LEGMACH, type LegmachGear } from './legmach';
import { DEADS4, type Deads4Gear } from './deads4';
import { HIPS2, type Hips2Gear } from './hips2';
import { HOPS2, type Hops2Gear } from './hops2';
import { CRUNCHES, type CrunchesGear } from './crunches';
import { LEGRAISES, type LegraisesGear } from './legraises';
import { PLANKWORK, type PlankworkGear } from './plankwork';
import { ABSCABLE, type AbscableGear } from './abscable';
import { SIDEBENDS, type SidebendsGear } from './sidebends';
import { BREATH, type BreathGear } from './breath';
import { MOBCHEST, type MobchestGear } from './mobchest';
import { MOBBACK, type MobbackGear } from './mobback';
import { MOBNECK, type MobneckGear } from './mobneck';
import { ROLLERS2, type Rollers2Gear } from './rollers2';
import { HIPMOB, type HipmobGear } from './hipmob';
import { HAMSTRETCH, type HamstretchGear } from './hamstretch';
import { QUADSTRETCH, type QuadstretchGear } from './quadstretch';
import { MATPLANK, type MatplankGear } from './matplank';
import { MATSLIDE, type MatslideGear } from './matslide';
import { MATSIDE, type MatsideGear } from './matside';
import { MATDEAD, type MatdeadGear } from './matdead';
import { MATLEGS, type MatlegsGear } from './matlegs';
import { MATQUAD, type MatquadGear } from './matquad';
import { MATCRAWL, type MatcrawlGear } from './matcrawl';
import { MATROLL, type MatrollGear } from './matroll';
import { CALPULL, type CalpullGear } from './calpull';
import { CALLEVER, type CalleverGear } from './callever';
import { CALDIPS, type CaldipsGear } from './caldips';
import { WOMBALL, type WomballGear } from './womball';
import { WOMBAND, type WombandGear } from './womband';
import { WOMFREE, type WomfreeGear } from './womfree';
import { PLYOBOX, type PlyoboxGear } from './plyobox';
import { PLYOCONE, type PlyoconeGear } from './plyocone';
import { PLYOBALL, type PlyoballGear } from './plyoball';
import { PLYOMIX, type PlyomixGear } from './plyomix';
import { SWIM, type SwimGear } from './swim';
import { SWIMDRY, type SwimdryGear } from './swimdry';
import { ERGS, type ErgsGear } from './ergs';
import { SKISKATE, type SkiskateGear } from './skiskate';
import { CIRCUITS, type CircuitsGear } from './circuits';
import { BOXSHADOW, type BoxshadowGear } from './boxshadow';
import { BOXBAG, type BoxbagGear } from './boxbag';
import { KICKS2, type Kicks2Gear } from './kicks2';
import { WRESTLE1, type Wrestle1Gear } from './wrestle1';
import { WRESTLE2, type Wrestle2Gear } from './wrestle2';
import { RUNDRILL, type RundrillGear } from './rundrill';
import { RUNS, type RunsGear } from './runs';
import { STARTS, type StartsGear } from './starts';
import { TRACKFIELD, type TrackfieldGear } from './trackfield';
import { BARRE1, type Barre1Gear } from './barre1';
import { BARRE2, type Barre2Gear } from './barre2';
import { STEPAERO, type StepaeroGear } from './stepaero';
import { DANCEFLOOR, type DancefloorGear } from './dancefloor';
import { LADDER, type LadderGear } from './ladder';
import { CONES, type ConesGear } from './cones';
import { BASKET, type BasketGear } from './basket';
import { SOCCER, type SoccerGear } from './soccer';
import { TENNIS, type TennisGear } from './tennis';
import { STRCIRC, type StrcircGear } from './strcirc';
import { STRDYN, type StrdynGear } from './strdyn';
import { STRROLL, type StrrollGear } from './strroll';
import { STRFLOOR, type StrfloorGear } from './strfloor';
import { STRPART, type StrpartGear } from './strpart';
import { STRHIP, type StrhipGear } from './strhip';
import { STRHAM, type StrhamGear } from './strham';
import { STRFEET, type StrfeetGear } from './strfeet';
import { STRUP1, type Strup1Gear } from './strup1';
import { STRUP2, type Strup2Gear } from './strup2';
import { STRCHAIR, type StrchairGear } from './strchair';
import { MOBBALL, type MobballGear } from './mobball';
import { MOBROLL, type MobrollGear } from './mobroll';
import { MOBSTAND, type MobstandGear } from './mobstand';
import { PILMAT1, type Pilmat1Gear } from './pilmat1';
import { PILMAT2, type Pilmat2Gear } from './pilmat2';
import { PILRING, type PilringGear } from './pilring';
import { PILBALL, type PilballGear } from './pilball';
import { PILROLL, type PilrollGear } from './pilroll';
import { PILFIT, type PilfitGear } from './pilfit';
import { PILREF1, type Pilref1Gear } from './pilref1';
import { PILREF2, type Pilref2Gear } from './pilref2';
import { YOGBREATH, type YogbreathGear } from './yogbreath';
import { YOGSEAT, type YogseatGear } from './yogseat';
import { YOGFOLD, type YogfoldGear } from './yogfold';
import { YOGSTAND, type YogstandGear } from './yogstand';
import { YOGBEND, type YogbendGear } from './yogbend';
import { YOGBACK, type YogbackGear } from './yogback';
import { YOGARM, type YogarmGear } from './yogarm';
import { YOGSUP, type YogsupGear } from './yogsup';
import { YOGCHAIR, type YogchairGear } from './yogchair';
import { YOGFLOW, type YogflowGear } from './yogflow';
import { CALVES3, type Calves3Gear } from './calves3';
import { CALVES4, type Calves4Gear } from './calves4';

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
  | SidestepsGear
  | PushfloorGear
  | PushgearGear
  | PushringsGear
  | Straps2Gear
  | HandstandGear
  | BarbenchGear
  | ChainbenchGear
  | DbbenchGear
  | DbflyGear
  | MachpressGear
  | CabpressGear
  | CabtriGear
  | FreetriGear
  | Dbcurls1Gear
  | Dbcurls2Gear
  | CurlsmixGear
  | HandworkGear
  | Pullups2Gear
  | BarholdsGear
  | ClimbGear
  | HanglegsGear
  | Cablats1Gear
  | Cablats2Gear
  | DbrowsGear
  | BarrowsGear
  | DbpressGear
  | KbpressGear
  | BarpressGear
  | SideraiseGear
  | FrontraiseGear
  | ReardeltGear
  | RearcableGear
  | Rotators2Gear
  | Shrugs2Gear
  | CleansGear
  | SnatchesGear
  | KbcleansGear
  | KbjerksGear
  | StrongmanGear
  | BarsquatGear
  | Squats3Gear
  | BodysquatGear
  | LungesbGear
  | LegmachGear
  | Deads4Gear
  | Hips2Gear
  | Hops2Gear
  | CrunchesGear
  | LegraisesGear
  | PlankworkGear
  | AbscableGear
  | SidebendsGear
  | BreathGear
  | MobchestGear
  | MobbackGear
  | MobneckGear
  | Rollers2Gear
  | HipmobGear
  | HamstretchGear
  | QuadstretchGear
  | MatplankGear
  | MatslideGear
  | MatsideGear
  | MatdeadGear
  | MatlegsGear
  | MatquadGear
  | MatcrawlGear
  | MatrollGear
  | CalpullGear
  | CalleverGear
  | CaldipsGear
  | WomballGear
  | WombandGear
  | WomfreeGear
  | PlyoboxGear
  | PlyoconeGear
  | PlyoballGear
  | PlyomixGear
  | SwimGear
  | SwimdryGear
  | ErgsGear
  | SkiskateGear
  | CircuitsGear
  | BoxshadowGear
  | BoxbagGear
  | Kicks2Gear
  | Wrestle1Gear
  | Wrestle2Gear
  | RundrillGear
  | RunsGear
  | StartsGear
  | TrackfieldGear
  | Barre1Gear
  | Barre2Gear
  | StepaeroGear
  | DancefloorGear
  | LadderGear
  | ConesGear
  | BasketGear
  | SoccerGear
  | TennisGear
  | StrcircGear
  | StrdynGear
  | StrrollGear
  | StrfloorGear
  | StrpartGear
  | StrhipGear
  | StrhamGear
  | StrfeetGear
  | Strup1Gear
  | Strup2Gear
  | StrchairGear
  | MobballGear
  | MobrollGear
  | MobstandGear
  | Pilmat1Gear
  | Pilmat2Gear
  | PilringGear
  | PilballGear
  | PilrollGear
  | PilfitGear
  | Pilref1Gear
  | Pilref2Gear
  | YogbreathGear
  | YogseatGear
  | YogfoldGear
  | YogstandGear
  | YogbendGear
  | YogbackGear
  | YogarmGear
  | YogsupGear
  | YogchairGear
  | YogflowGear
  | Calves3Gear
  | Calves4Gear;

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
  ...PUSHFLOOR,
  ...PUSHGEAR,
  ...PUSHRINGS,
  ...STRAPS2,
  ...HANDSTAND,
  ...BARBENCH,
  ...CHAINBENCH,
  ...DBBENCH,
  ...DBFLY,
  ...MACHPRESS,
  ...CABPRESS,
  ...CABTRI,
  ...FREETRI,
  ...DBCURLS1,
  ...DBCURLS2,
  ...CURLSMIX,
  ...HANDWORK,
  ...PULLUPS2,
  ...BARHOLDS,
  ...CLIMB,
  ...HANGLEGS,
  ...CABLATS1,
  ...CABLATS2,
  ...DBROWS,
  ...BARROWS,
  ...DBPRESS,
  ...KBPRESS,
  ...BARPRESS,
  ...SIDERAISE,
  ...FRONTRAISE,
  ...REARDELT,
  ...REARCABLE,
  ...ROTATORS2,
  ...SHRUGS2,
  ...CLEANS,
  ...SNATCHES,
  ...KBCLEANS,
  ...KBJERKS,
  ...STRONGMAN,
  ...BARSQUAT,
  ...SQUATS3,
  ...BODYSQUAT,
  ...LUNGESB,
  ...LEGMACH,
  ...DEADS4,
  ...HIPS2,
  ...HOPS2,
  ...CRUNCHES,
  ...LEGRAISES,
  ...PLANKWORK,
  ...ABSCABLE,
  ...SIDEBENDS,
  ...BREATH,
  ...MOBCHEST,
  ...MOBBACK,
  ...MOBNECK,
  ...ROLLERS2,
  ...HIPMOB,
  ...HAMSTRETCH,
  ...QUADSTRETCH,
  ...MATPLANK,
  ...MATSLIDE,
  ...MATSIDE,
  ...MATDEAD,
  ...MATLEGS,
  ...MATQUAD,
  ...MATCRAWL,
  ...MATROLL,
  ...CALPULL,
  ...CALLEVER,
  ...CALDIPS,
  ...WOMBALL,
  ...WOMBAND,
  ...WOMFREE,
  ...PLYOBOX,
  ...PLYOCONE,
  ...PLYOBALL,
  ...PLYOMIX,
  ...SWIM,
  ...SWIMDRY,
  ...ERGS,
  ...SKISKATE,
  ...CIRCUITS,
  ...BOXSHADOW,
  ...BOXBAG,
  ...KICKS2,
  ...WRESTLE1,
  ...WRESTLE2,
  ...RUNDRILL,
  ...RUNS,
  ...STARTS,
  ...TRACKFIELD,
  ...BARRE1,
  ...BARRE2,
  ...STEPAERO,
  ...DANCEFLOOR,
  ...LADDER,
  ...CONES,
  ...BASKET,
  ...SOCCER,
  ...TENNIS,
  ...STRCIRC,
  ...STRDYN,
  ...STRROLL,
  ...STRFLOOR,
  ...STRPART,
  ...STRHIP,
  ...STRHAM,
  ...STRFEET,
  ...STRUP1,
  ...STRUP2,
  ...STRCHAIR,
  ...MOBBALL,
  ...MOBROLL,
  ...MOBSTAND,
  ...PILMAT1,
  ...PILMAT2,
  ...PILRING,
  ...PILBALL,
  ...PILROLL,
  ...PILFIT,
  ...PILREF1,
  ...PILREF2,
  ...YOGBREATH,
  ...YOGSEAT,
  ...YOGFOLD,
  ...YOGSTAND,
  ...YOGBEND,
  ...YOGBACK,
  ...YOGARM,
  ...YOGSUP,
  ...YOGCHAIR,
  ...YOGFLOW,
  ...CALVES3,
  ...CALVES4,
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
