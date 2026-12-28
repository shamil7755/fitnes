// Пакет matroll: вставания с пола без рук, перекаты, ползание и прыжки на четырёх, упоры и отжимания на полу.
import { V, round, tempo } from './lib/kit.mjs';
import { Body, Y, cm } from './lib/body.mjs';
import { under } from './lib/barsquat.mjs';
import { ahead, oneLeg, onRight, swing } from './lib/bodysquat.mjs';
import { cycle } from './lib/cycle.mjs';
import { getup } from './lib/dbpress-getup.mjs';
import { openHand } from './lib/hands.mjs';
import { gripFor } from './lib/grip.mjs';
import { stay as sitting } from './lib/hamstretch.mjs';
import { shinBox } from './lib/hipmob-floor.mjs';
import { mat } from './lib/deadbug-prone.mjs';
import { tell } from './lib/squat-body.mjs';
import { LOOSE, mix } from './lib/squats2.mjs';
import { bisect } from './lib/still-glutes.mjs';
import { advancedTuck, archer, lowSit, spiderPush } from './lib/matroll-hands.mjs';
import { crossRise, floorRise } from './lib/matroll-rise.mjs';
import { logRoll, squatRoll } from './lib/matroll-roll.mjs';
import { forearmStand } from './lib/matroll-stand.mjs';
import { untwist } from './lib/matroll-twist.mjs';
import { crabWalk, gorilla } from './lib/matroll-walk.mjs';

const RISE = { quadriceps: 1, gluteus_maximus: 1, gluteus_medius: 0.6, adductor_magnus: 0.5, adductor_longus: 0.5, hamstring: 0.35, abs: 0.35, erector_spinae: 0.35, calves: 0.3 };

export const moves = {
  'n100676': advancedTuck,
  'n100709': lowSit,
  'n100690': archer,
  'n100691': spiderPush,
  'n100723': forearmStand,

  // Ходьба «краб»: таз высоко, правая рука шагает вместе с левой ногой
  'n100698': (fig, log) => crabWalk(fig, log, { levels: { gluteus_maximus: 1, gluteus_medius: 0.6, hamstring: 0.6, triceps: 0.6, deltoid_anterior: 0.5, deltoid_posterior: 0.5, abs: 0.3, obliques: 0.3, quadriceps: 0.3, erector_spinae: 0.3, serratus_anterior: 0.3, trapezius_middle: 0.3 } }),

  // «Горилла»: ладони между коленями прыгают вперёд, за ними — стопы
  'n100700': (fig, log) => gorilla(fig, log, { levels: { quadriceps: 1, gluteus_maximus: 1, gluteus_medius: 0.6, deltoid_anterior: 0.6, deltoid_lateral: 0.4, triceps: 0.35, calves: 0.35, hamstring: 0.3, abs: 0.35, erector_spinae: 0.3, serratus_anterior: 0.35 } }),

  // Встать из положения «по-турецки», не касаясь руками ни пола, ни ног: голени остаются скрещёнными
  'n100458': (fig, log) => crossRise(fig, log, { grip: LOOSE, levels: RISE, gear: () => [mat(0.2, 1.3, 1)] }),

  // Встать из положения сидя с прямыми ногами: стопы ставятся к тазу, вес — на них, руки вытянуты вперёд
  'n100457': (fig, log) => floorRise(fig, log, { grip: LOOSE, levels: RISE, gear: () => [mat(0.35, 1.6, 0.9)] }),

  // «Бревно»: прямое тело переворачивается со спины на живот и обратно — через правый бок, потом через левый
  'n100455': (fig, log) => logRoll(fig, log, { levels: { obliques: 1, abs: 0.9, erector_spinae: 0.8, gluteus_maximus: 0.4, gluteus_medius: 0.4, latissimus_dorsi: 0.35, deltoid_anterior: 0.3 }, gear: () => [mat(0, 2.4, 1.8)] }),

  // Перекат из глубокого приседа на круглую спину и обратно; руки вытянуты вперёд и не помогают
  'n100472': (fig, log) => squatRoll(fig, log, { grip: LOOSE, levels: { abs: 1, quadriceps: 0.8, gluteus_maximus: 0.6, iliacus: 0.5, psoas_major: 0.5, obliques: 0.5, hamstring: 0.3 }, gear: () => [mat(-0.12, 1.75, 0.9)] }),

  // Сидя 90/90: правая нога согнута перед собой, левая — в стороне; спина вытягивается вверх, пальцы опираются о коврик по бокам
  'n100471': (fig, log) => {
    const M = shinBox(fig, {
      T: { pitch: [-7, 8], roll: [-9, -8], spine: [[6, 7, 7, 6, 4], [-1, -2, -2, -2, 0]], side: [[2, 2.5, 2.5, 1, 0], [2, 2.5, 2.5, 1, 0]], neck: [[2, 2, 2], [0, 0, 0]], protraction: [6, -5], elevation: [2, -1] },
      front: { thigh: 26, knee: 98, turn: -1, ankle: 62, sink: 0.009 }, back: { thigh: 74, knee: 96, turn: 1, ankle: 62, sink: 0.008 },
      tips: { r: [[0.35, 0.02, 30], [0.35, 0.02, 30]], l: [[0.25, -0.1, 60], [0.25, -0.1, 60]] }, rise: 72, bend: [34, 8], poles: [V(-0.7, 0, -0.7), V(-0.7, 0, -0.7)],
    }, log), { b } = M, rhythm = sitting({ hold: 4, out: 1.7, rest: 0.4, back: 2.1, more: 0.9, give: 0, near: 1 });
    M.show();
    return cycle(b, log, { rhythm, pose: (u, t) => { M.body(u, rhythm.breath(t)); M.hands(u); }, levels: { 'gluteus_maximus@r': 1, 'piriformis@r': 1, 'deep_hip_rotators@r': 0.8, 'gluteus_medius@r': 0.6, 'adductor_longus@l': 0.5, 'adductor_brevis@l': 0.5, 'adductor_magnus@l': 0.5, erector_spinae: 0.35 }, gear: () => [mat(0.12, 1.3, 1.38)] });
  },

  // Турецкий подъём с пустой рукой: ладонь раскрыта, взгляд — на неё; на картинке — на колене и ладони
  'n100456': (fig, log) => {
    const res = getup(fig, log, {
      hold: { ...gripFor(fig, 0.02, 12, log), slant: 12, grip: openHand(fig, { spread: 3, curl: [4, 6, 6] }).fingers }, share: 0, first: 5, wrist: 0, bend: 5,
      levels: { gluteus_maximus: 1, gluteus_medius: 0.8, abs: 0.9, obliques: 0.8, deltoid_anterior: 0.5, 'deltoid_lateral@r': 0.6, quadriceps: 0.6, serratus_anterior: 0.35, triceps: 0.3 },
      gear: () => [mat(0.02, 1.9, 1.7)], // ладонь отставлена далеко в сторону: коврик широкий, как у подъёмов с весом
    });
    return { ...res, frames: untwist(fig, res.frames, 'l', { log }) }; // лёжа и на локте левое предплечье было вывернуто за предел
  },

  // Присед на правой ноге до скамьи: левая вытянута вперёд и не касается пола, руки впереди для равновесия
  'n100694': (fig, log) => {
    const b = new Body(fig, { grip: LOOSE }), foot = { x: 0.055, z: 0, yaw: 7, pole: V(-0.12, 0, 1) }, mid = b.arch(foot), top = 0.45, wide = 0.29, front = round(-0.055 - 0.13);
    const T = { knee: [94, 7], lean: [38, 3], curl: [2, 0], neck: [-9, -1], leg: [72, 30], roll: [0, -1.5] };
    b.hipsAt(V(-0.05, 0.87, 0));
    const arms = (u) => swing(b, { up: mix([84, 74], u), side: 2, bend: 12, out: 0.5, twist: -58, protraction: 9 });
    const pose = onRight(b, { foot, T, over: { x: -foot.x - 0.006, z: [mid - 0.035, mid] }, free: ahead(b), arms });
    for (let i = 0; i < 4; i++) pose(1);
    pose(0.5);
    bisect((k) => { T.knee[0] = k; pose(0); return top - 0.006 - under(b, front - wide, front).low; }, 70, 120, 16);
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { const r = pose(u); tell(b, log, `u ${u}`, foot); log(`  не достаёт ${r.miss.toFixed(1)} мм, левая стопа над полом ${cm(b.gap(b.patch('sole', /^(foot|toes)_l/), Y, 0))}, до скамьи ${cm(under(b, front - wide, front).low - top)}, икра и пятка до скамьи ${cm(b.gap(b.patch('calf', /^(shin|foot)(_ease\d)?_r$/), V(0, 0, 1), front))}`); }
    return cycle(b, log, {
      rhythm: tempo([{ id: 'touch', dur: 0.8 }, { id: 'up', dur: 1.6 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.3 }]), levels: oneLeg({ glute: 0.9, hams: 0.5, inner: 0.5, medius: 0.8 }), pose: (u) => { pose(u); },
      gear: () => [{ kind: 'bench', top, width: wide, length: 1.1, thick: 0.075, from: -0.55, alone: true, at: [0, round(front - wide / 2), 90] }],
    });
  },
};
