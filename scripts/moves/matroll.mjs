// Пакет matroll: вставания с пола без рук, перекаты, ползание и прыжки на четырёх, упоры и отжимания на полу.
import { V, round, tempo } from './lib/kit.mjs';
import { Body, Y, cm } from './lib/body.mjs';
import { under } from './lib/barsquat.mjs';
import { ahead, oneLeg, onRight, swing } from './lib/bodysquat.mjs';
import { cycle } from './lib/cycle.mjs';
import { getup } from './lib/dbpress-getup.mjs';
import { openHand } from './lib/hands.mjs';
import { gripFor } from './lib/grip.mjs';
import { mat } from './lib/deadbug-prone.mjs';
import { tell } from './lib/squat-body.mjs';
import { LOOSE, mix } from './lib/squats2.mjs';
import { bisect } from './lib/still-glutes.mjs';
import { advancedTuck, archer, lowSit, spiderPush } from './lib/matroll-hands.mjs';
import { forearmStand } from './lib/matroll-stand.mjs';
import { crabWalk, gorilla } from './lib/matroll-walk.mjs';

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

  // Турецкий подъём с пустой рукой: ладонь раскрыта, взгляд — на неё; на картинке — на колене и ладони
  'n100456': (fig, log) => getup(fig, log, {
    hold: { ...gripFor(fig, 0.02, 12, log), slant: 12, grip: openHand(fig, { spread: 3, curl: [4, 6, 6] }).fingers }, share: 0, first: 5, wrist: 0, bend: 5,
    levels: { gluteus_maximus: 1, gluteus_medius: 0.8, abs: 0.9, obliques: 0.8, deltoid_anterior: 0.5, 'deltoid_lateral@r': 0.6, quadriceps: 0.6, serratus_anterior: 0.35, triceps: 0.3 },
    gear: () => [mat(0.02, 1.9, 1.7)], // ладонь отставлена далеко в сторону: коврик широкий, как у подъёмов с весом
  }),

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
