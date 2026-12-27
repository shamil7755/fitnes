// Подвижность таза: растяжка на коврике и на скамье, раскачивания на четвереньках. t = 0 — самая узнаваемая поза.
import { Body } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { tempo } from './lib/kit.mjs';
import { floorText, layLeg, lieDown, matUnder, skinText } from './lib/hamstretch-floor.mjs';
import { SIDES, V, mix, round, say, stay, table, trunk } from './lib/hamstretch.mjs';
import { pancake, shinBox } from './lib/hipmob-floor.mjs';
import { frogRock, rockBack } from './lib/hipmob-fours.mjs';
import { pretzel } from './lib/hipmob-lying.mjs';
import { kneePress, seatFour } from './lib/hipmob-seat.mjs';
import { mat } from './lib/yoga4.mjs';
import { armText, holdThigh } from './stretch2.mjs';

export const moves = {
  // Лёжа: левая нога на коврике; правое бедро подтянуто к груди двумя руками, колено всё время согнуто одинаково, голень смотрит вверх
  'n1515': (fig, log) => {
    const b = new Body(fig), rhythm = stay({ out: 2.2, back: 2.4 }), KNEE = 58, L = { thigh: [103, 129], foot: [-12, -4] };
    const shape = (u, air = 0) => {
      b.spine = { flexion: [[1, 5], [1, 5], [0, 2], [-2, -3], [-2, -3.5]].map((v, i) => mix(v, u) - (i > 2 ? 0.4 * air : 0)) };
      b.leg.r = { thigh: { flexion: mix(L.thigh, u), abduction: mix([1, 5], u), rotation: 3 }, shin: { flexion: KNEE }, foot: { dorsiflexion: mix(L.foot, u) }, toes: {} };
      for (const s of SIDES) Object.assign(b.arm[s], { protraction: mix(s === 'l' ? [30, 8] : [16, 4], u), elevation: mix(s === 'l' ? [-8, -2] : [-3, 0], u) });
    };
    const lying = table(6, (u) => { shape(u); return lieDown(b, -0.36); });
    let heel, l;
    const body = (u, air = 0) => { shape(u, air); const [pitch, neck, y, z] = lying(u); b.pitch = pitch; b.neck = { flexion: neck }; b.shift.set(0, y, z); l = layLeg(b, 'l', { x: 0.12, z: heel, bend: 6 }); heel ??= l.z; };
    body(0); body(1);
    const hold = holdThigh(b, 'r', [{ s: 'r', k: 0.6, turn: 60, tilt: 0.05, pole: V(-0.9, -0.45, 0) }, { s: 'l', k: 0.55, turn: 60, tilt: 0.25, pole: V(0.8, -0.5, 0) }], log);
    const res = cycle(b, log, { rhythm, pose: (u, t) => { body(u, rhythm.breath(t)); hold(); }, levels: { 'hamstring@r': 1, 'gluteus_maximus@r': 0.6 }, gear: () => [matUnder(b)] });
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { body(u); const r = hold(); log(`u ${u}: таз ${say(b.hips())}, плечо ${say(b.joint('upper_arm_r'))}, колено ${say(b.joint('shin_r'))}, стопа ${say(b.joint('foot_r'))}, лежащая ${l.knee.toFixed(0)}°; ${armText(r)}; ${skinText(b, ['кисть r/голень r', 'кисть l/голень r', 'кисть l/кисть r', 'кисть r/бедро r', 'кисть l/бедро r', 'предплечье r/бедро r', 'предплечье l/бедро r', 'предплечье r/корпус', 'предплечье l/корпус', 'бедро r/корпус'])}`); }
    log('коврик: ' + (body(1), hold(), floorText(b)));
    return res;
  },

  // Лёжа: левая нога прямая, правая стопа стоит снаружи от её колена. Колено уходит влево к полу, левая ладонь мягко тянет его; правая рука в стороне, лопатки на коврике
  'n1379': (fig, log) => {
    const M = pretzel(fig, {
      turn: [13, 74], chest: [0, 9], look: [-4, -26], foot: { x: 0.28, z: 0.47, yaw: [8, 40], roll: [0, 64], late: 1.2 }, poles: [V(0.3, 1, -0.3), V(0.86, -0.13, -0.52)], straight: { x: [0.095, 0.09], roll: [-4, 28], bend: 10 },
      hand: { k: 0.72, side: 40, turn: 105, when: [0.18, 0.8], girdle: [2, 8], lift: 0.1 }, belly: { s: 0.2, x: 0.25, slope: 0.35 }, elbow: [V(1, -0.4, 0), V(0.8, -0.5, -0.3)],
    }, log), { b } = M, rhythm = stay({ out: 2.8, back: 3.2, rest: 0.5 });
    M.show();
    return cycle(b, log, { rhythm, pose: (u) => { M.body(u); M.right(u); M.left(u); }, levels: { 'gluteus_maximus@r': 1, 'gluteus_medius@r': 0.9, 'piriformis@r': 0.8, lower_back: 0.9, obliques: 0.5 }, gear: () => [mat(-0.02, 1.9, 1.52)] });
  },

  // Сидя на стуле: правая лодыжка на левом колене, корпус с прямой спиной наклоняется от таза; ладони лежат на колене и лодыжке
  'n1594': (fig, log) => {
    const chair = { kind: 'neckchair', top: 0.45, half: 0.21, from: -0.29, to: 0.13, thick: 0.034, back: 0.86 }, rhythm = stay({ out: 2.4, back: 2.6 });
    const T = { pitch: [13, 40], spine: [[0, 0, 0, 0, 0], [1, 2, 2, 2, 1]], neck: [[-1, -1, -1], [-3, -4, -4]], protraction: [14, 8], elevation: [-2, 0] };
    const M = seatFour(fig, {
      s: 'r', top: chair.top, seat: [chair.from, 0.07], feet: { x: 0.1, z: 0.43, yaw: 5 }, shape: (b, u, air) => trunk(b, T, u, air), rise: [0.12, 0.06],
      hands: [{ s: 'r', bone: 'thigh', k: 0.8, face: V(0, 1, 0.1), dir: V(0.95, 0, 0.35), pole: [V(-1, -0.35, -0.4), V(-1, -0.2, -0.35)] }, { s: 'l', bone: 'shin', k: 0.74, face: V(0, 1, 0.1), dir: V(-0.95, 0, 0.3), pole: [V(1, -0.4, -0.4), V(1, -0.45, -0.3)] }],
    }, log), { b } = M;
    M.show();
    return cycle(b, log, { rhythm, pose: (u, t) => { M.body(u, rhythm.breath(t)); M.arms(u); }, levels: { 'gluteus_maximus@r': 1, 'piriformis@r': 1, 'deep_hip_rotators@r': 1, 'gluteus_medius@r': 0.5 }, gear: () => [chair] });
  },

  // Сидя на скамье с прямой спиной: левая лодыжка на правом колене, левая ладонь мягко нажимает на левое колено вниз
  'n1428': (fig, log) => {
    const top = 0.44, rhythm = stay({ out: 1.8, back: 2, more: 1.4, near: 0.88, give: 0.06 }), T = { pitch: [9, 13], spine: [[-1, -1, 0, 0, 0], [-1, -1, 0, 0, 0]], neck: [[0, 0, 0], [-1, -1, -1]], protraction: [12, 12], elevation: [-2, -4] };
    const M = seatFour(fig, {
      s: 'l', top, seat: [-0.19, 0.07], sink: 0.012, feet: { x: 0.1, z: 0.4, yaw: 5 }, shape: (b, u, air) => trunk(b, T, u, air), rise: [0.52, 0.14],
      hands: [{ s: 'l', bone: 'thigh', k: 0.82, face: V(0, 1, 0.1), dir: V(-0.77, 0, 0.64), pole: [V(1, -0.1, -0.6), V(1, -0.1, -0.6)] }, { s: 'r', bone: 'shin', k: 0.78, face: V(0, 1, 0.1), dir: V(0.85, 0, 0.5), pole: [V(-1, -0.3, -0.4), V(-1, -0.3, -0.4)] }],
    }, log), { b } = M;
    M.show();
    return cycle(b, log, { rhythm, pose: (u, t) => { M.body(u, rhythm.breath(t)); M.arms(u); }, levels: { 'gluteus_maximus@l': 1, 'piriformis@l': 1, 'deep_hip_rotators@l': 1, 'gluteus_medius@l': 0.5, 'adductor_longus@l': 0.4 }, gear: () => [{ kind: 'bench', top, width: 0.32, length: 1.1, thick: 0.075, from: -0.55, alone: true, at: [0, -0.035, 90] }] });
  },

  // Сидя на краю стула: правая пятка на низкой подставке, колено на весу; обе ладони над коленной чашечкой мягко давят вниз, и нога выпрямляется
  'n1665': (fig, log) => {
    const chair = { kind: 'neckchair', top: 0.45, half: 0.21, from: -0.33, to: 0.09, thick: 0.034, back: 0.86 }, step = 0.26, rhythm = stay({ hold: 3, out: 1.2, rest: 0.6, back: 1.8, more: 0.8, near: 0.94, give: 0.03 });
    const T = { pitch: [14, 22], spine: [[2, 2, 1, 0, 0], [2, 2, 2, 1, 0]], turn: [[-1, -2, -3, -3, -2], [-1, -2, -3, -3, -2]], look: [3, 3], neck: [[3, 3, 3], [2, 2, 2]], protraction: [8, 12], elevation: [-1, 1] };
    const M = kneePress(fig, {
      top: chair.top, seat: [chair.from, 0.05], step, foot: { x: 0.11, z: 0.32, yaw: 6 }, x: 0.1, bend: [18, 3], up: [52, 57], shape: (b, u, air) => trunk(b, T, u, air),
      hands: [{ s: 'r', k: 0.7, face: V(-0.9, 1, 0.1), dir: V(0.12, -0.2, 1), pole: V(-0.7, 0, -0.8) }, { s: 'l', k: 0.7, face: V(0.9, 1, 0.1), dir: V(-0.1, -0.2, 1), pole: V(1, 0, -0.6) }],
    }, log), { b } = M;
    M.show();
    const at = M.b.joint('foot_r');
    return cycle(b, log, { rhythm, pose: (u, t) => { M.body(u, rhythm.breath(t)); M.arms(u); }, levels: { 'hamstring@r': 1, 'gastrocnemius_medial@r': 0.8, 'gastrocnemius_lateral@r': 0.8 }, gear: () => [chair, { kind: 'stepbox', top: step, width: 0.4, depth: 0.3, at: [-0.1, round(at.z + 0.045)] }] });
  },

  // Сидя: прямые ноги широко разведены, ладони на задней стороне шеи; корпус и голова наклоняются к полу от таза
  'n1520': (fig, log) => {
    const M = pancake(fig, {
      T: { pitch: [2, 60], spine: [[0, 0, 0, 0, 0], [3, 4, 5, 4, 3]], neck: [[1, 1, 1], [5, 5, 5]], protraction: [0, 6], elevation: [6, 6] }, open: 50, toe: 6,
      nape: { s: 0.004, side: 95, tilt: 5 }, pole: [V(-1, -0.4, 0.12), V(-1, -0.4, 0.2)],
    }, log), { b } = M, rhythm = stay({ hold: 2.4, out: 2.6, rest: 0.5, back: 2.8, more: 1.4 });
    M.show();
    return cycle(b, log, { rhythm, pose: (u, t) => { M.body(u, rhythm.breath(t)); M.arms(u); }, levels: { adductor_longus: 1, adductor_brevis: 1, adductor_magnus: 1, gracilis: 1, hamstring: 0.9, lower_back: 0.45 }, gear: () => [mat(0.35, 1.3, 1.7)] });
  },

  // Шинбокс: правая голень лежит поперёк перед собой, левая нога согнута сбоку и назад; корпус с ровной спиной наклоняется над передней голенью, таз не разворачивается
  'n1549': (fig, log) => {
    const M = shinBox(fig, {
      T: { pitch: [16, 45], roll: [-9, -8], spine: [[0, 0, 0, 0, 0], [2, 3, 3, 2, 1]], side: [[2, 2.5, 2.5, 2, 0], [2, 2.5, 2.5, 1, 0]], neck: [[-1, -1, -1], [-4, -4, -4]], protraction: [10, 8], elevation: [-2, 2] },
      front: { thigh: 26, knee: 104, turn: -1, ankle: 62, sink: 0.014 }, back: { thigh: 74, knee: 98, turn: 1, ankle: 62, sink: 0.008 },
      tips: { r: [[0.43, 0.37, 6], [0.4, 0.64, 10]], l: [[0.35, 0.39, 4], [0.35, 0.64, 8]] }, rise: 72, bend: [8, 62], poles: [V(-0.6, 0, -0.8), V(-0.8, 0, -0.6)],
    }, log), { b } = M, rhythm = stay({ out: 2.6, rest: 0.5, back: 2.8 });
    M.show();
    return cycle(b, log, { rhythm, pose: (u, t) => { M.body(u, rhythm.breath(t)); M.hands(u); }, levels: { 'gluteus_maximus@r': 1, 'piriformis@r': 1, 'deep_hip_rotators@r': 1, 'gluteus_medius@r': 0.6, 'iliacus@l': 0.5, 'psoas_major@l': 0.5, 'rectus_femoris@l': 0.5 }, gear: () => [mat(0.12, 1.3, 1.38)] });
  },

  // «Лягушка»: колени широко в стороны, предплечья на коврике; таз раскачивается вперёд и назад, к стопам
  'n1519': (fig, log) => {
    const M = frogRock(fig, { knee: 0.41, foot: { out: 0.02, toe: 0.1 }, swing: [-14, 52], elbow: { x: 0.19, z: 0.5 }, wrist: { in: 0.18, drop: -0.005, turn: 0.6 }, spine: [-1, -1, 0, 0, 0], neck: [-4, -5, -5], girdle: { protraction: 6, elevation: -2 }, curl: [5, 8, 5] }, log), { b } = M;
    M.show();
    const rhythm = tempo([{ id: 'hold', dur: 1 }, { id: 'down', dur: 2.1 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 2.3 }]);
    return cycle(b, log, { rhythm, pose: (u) => { M.body(u); }, levels: { adductor_longus: 1, adductor_brevis: 1, adductor_magnus: 1, gracilis: 1, gluteus_maximus: 0.4 }, gear: () => [mat(0.14, 1.6, 1.4)] });
  },

  // На четвереньках: правая нога вытянута в сторону, вся стопа на полу; таз с ровной спиной уходит назад к левой пятке и возвращается
  'n1643': (fig, log) => {
    const M = rockBack(fig, { swing: [0, 47], hand: 0.19, half: 0.1, base: 0.47, foot: { x: 0.784, z: -0.045, yaw: 4, roll: 12 }, x: [0.012, 0.03], arm: 8, spine: [0, 0, 0, 0, 0], neck: [-3, -4, -4], girdle: { protraction: 6, elevation: -2 } }, log), { b } = M;
    M.show();
    const rhythm = tempo([{ id: 'hold', dur: 1.4 }, { id: 'down', dur: 2.2 }, { id: 'touch', dur: 0.5 }, { id: 'up', dur: 2.4 }]);
    return cycle(b, log, { rhythm, pose: (u) => { M.body(u); }, levels: { 'adductor_longus@r': 1, 'adductor_brevis@r': 1, 'adductor_magnus@r': 1, 'gracilis@r': 1, 'hamstring@r': 0.4 }, gear: () => [mat(0.05, 1.6, 0.64)] });
  },
};
