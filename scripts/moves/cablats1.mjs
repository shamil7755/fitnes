// Тяги верхнего блока: ширина и вид хвата, наклон корпуса, опора на скамью, одна рука, канат, скрещённые тросы, руки по очереди.
import { V, tempo } from './lib/kit.mjs';
import { Body } from './lib/body.mjs';
import { onWaist } from './lib/cablecurls-hold.mjs';
import { OVER, UNDER } from './lib/hang.mjs';
import { onKnees } from './lib/prone.mjs';
import { breath } from './lib/stretch-pose.mjs';
import { ARMS, LATS, MAT, R, barDown, chestUp, clock, crossBody, floorPull, fromTop, halfKneel, held, neutralDown, onColumn, onIncline, onLeg, oneArm, toWheel } from './lib/cablats1.mjs';
import { crossDown, ropeDown } from './lib/cablats1-more.mjs';
import { takingTurns } from './lib/cablats1-swap.mjs';

/** Направление параллельных ручек: поперёк троса, конец у мизинца опущен на tilt. */
const parallel = (tilt) => (p, wheel) => { const d = toWheel(wheel, V(0, p.y, p.z)); return V(0, -d.z, d.y).addScaledVector(d, -tilt).normalize(); };

/** Хват снизу: предплечье доворачивается ладонью к себе чуть дальше обычного. */
const PALMS_UP = { supination: [-175, 30] };

export const moves = {
  // Гриф подтянут к груди и стоит на месте: три секунды удержания, потом медленно вверх и снова вниз
  'n1635': (fig, log) => {
    const rhythm = clock(tempo([{ id: 'hold', dur: 3 }, { id: 'down', dur: 1.8 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.4 }])), chest = chestUp();
    return barDown(fig, log, {
      half: 0.275, axis: OVER, lean: -13, rhythm, wrist: [0, -6], pole: [V(-1, 0, 0.3), V(-0.55, -1, -0.05)],
      body: (b, u) => { const k = breath(rhythm.t) * u * 0.7; chest(b, u); b.spine.flexion[2] -= k; b.spine.flexion[3] -= k; },
    });
  },

  // Корпус отклонён назад примерно на треть прямого угла: широкий гриф приходит к середине груди
  'n969': (fig, log) => barDown(fig, log, {
    half: 0.43, axis: OVER, lean: -31, spine: [2, 1, 0, 0, 0], neck: [6, 6, 6], place: 0.2, from: 0, mid: [0.5, 0.02], wrist: [0, -6], pole: [V(-1, 0, 0.2), V(-0.55, -1, -0.3)], body: chestUp(0.8, [2, 1, 0, 0, 0]),
    levels: { ...LATS, rhomboids: 0.6, trapezius_middle: 0.6, deltoid_posterior: 0.5 },
  }),

  // Кисти снизу почти рядом: гриф проходит у подбородка и касается верха груди, корпус неподвижен
  'n1169': (fig, log) => barDown(fig, log, {
    slant: 26, half: 0.09, axis: UNDER, twist: 85, lean: -14, spine: [0, -1, -2, -2, -1], place: 0.06, gap: R + 0.001, from: 0.05, mid: [0.6, 0.01], body: null, pole: [V(-0.12, 0, 1), V(-0.06, -1, 0.15)], lim: PALMS_UP,
    levels: { ...LATS, biceps_brachii_long: 0.6, biceps_brachii_short: 0.6 },
  }),

  // Хват сверху уже плеч: локти идут вниз вдоль боков, внизу лопатки сведены
  'n911': (fig, log) => barDown(fig, log, { slant: 0, half: 0.155, axis: OVER, lean: -19, place: 0.12, wrist: [0, -6], pole: [V(-0.7, 0, 0.7), V(-0.6, -1, 0.1)], protraction: [6, -16], elevation: [8, -10], lim: { supination: [-182, 10] } }),

  // Кисти снизу заметно шире плеч: гриф у подбородка и к верху груди, корпус неподвижен
  'n1168': (fig, log) => barDown(fig, log, {
    slant: 18, half: 0.26, axis: UNDER, twist: 85, lean: -14, spine: [0, -1, -2, -2, -1], place: 0.06, gap: R + 0.001, from: 0.05, mid: [0.6, 0.01], body: null, pole: [V(-0.4, 0, 0.9), V(-0.3, -1, 0.2)], lim: PALMS_UP,
    levels: { ...LATS, biceps_brachii_long: 0.6, biceps_brachii_short: 0.6 },
  }),

  // Корпус прямой, гриф идёт строго вниз перед лицом: локти остаются впереди, сгибает их бицепс
  'n1226': (fig, log) => barDown(fig, log, {
    slant: 24, half: 0.115, axis: UNDER, twist: 85, lim: PALMS_UP, lean: -3, spine: [1, 0, 0, 0, 0], neck: [0, 0, 0], place: 0.04, plumb: true, pulley: 0.165, body: null, pole: [V(-0.1, 0, 1), V(0.02, -1, 0.35)], protraction: [6, -4], elevation: [8, -4],
    levels: ARMS,
  }),

  // Хват снизу на ширине плеч, длинный путь: вверху плечи тянутся за грифом, внизу корпус чуть отклонён, гриф у низа груди, локти у таза
  'n1576': (fig, log) => barDown(fig, log, {
    slant: 22, half: 0.19, axis: UNDER, twist: 85, lim: PALMS_UP, lean: -20, rock: [14, 0], place: 0.3, pole: [V(-0.2, 0, 1), V(-0.3, -1, -0.35)], protraction: [8, -16], elevation: [15, -10],
    rhythm: fromTop({ up: 1.4, top: 0.6, down: 2.3, touch: 0.6 }), levels: { ...LATS, biceps_brachii_long: 0.6, biceps_brachii_short: 0.6 },
  }),

  // Ладони друг к другу на ширине плеч: рукоять почти касается груди и задерживается
  'n1172': (fig, log) => neutralDown(fig, log, { half: 0.195, lean: -13, tilt: 0.55, rhythm: fromTop({ top: 1.2, down: 2.2 }) }),

  // Спина прижата к наклонной скамье перед стойкой: корпус не помогает, узкая рукоять идёт к верху груди
  'n1407': (fig, log) => onIncline(fig, log, {
    hold: held(fig, log, R, 6), C: { kind: 'column', z: 0.82, pulley: 1.98, hold: 'v', r: R, half: 0.062 }, bench: { top: 0.41, width: 0.27, thick: 0.07, tilt: 64, back: 0.88, seat: 0.34, rise: 4 },
    feet: { x: 0.21, z: 0.52, yaw: 14 }, spine: [-1, -1, 0, 0, 0], half: 0.062, axis: parallel(0.2), place: 0.14, gap: 0.095, twist: 0, pole: [V(-0.5, 0, 1), V(-0.45, -1, 0)], rhythm: fromTop(), levels: LATS,
  }),

  // Почти отвесная спинка, узкий хват снизу, медленный темп: бицепс работает весь путь
  'n1604': (fig, log) => onIncline(fig, log, {
    hold: held(fig, log, R, 26), lim: PALMS_UP, C: { kind: 'column', z: 0.8, pulley: 1.98, hold: 'bar', r: R, width: 0.5 }, bench: { top: 0.42, width: 0.27, thick: 0.07, tilt: 74, back: 0.88, seat: 0.34, rise: 4 },
    feet: { x: 0.21, z: 0.5, yaw: 14 }, spine: [-1, -1, 0, 0, 0], half: 0.09, axis: () => UNDER, place: 0.08, gap: 0.02, twist: 85, pole: [V(-0.12, 0, 1), V(-0.02, -1, 0.2)],
    rhythm: fromTop({ up: 2.2, top: 1.0, down: 3.0, touch: 0.4 }), levels: ARMS,
  }),

  // Сидя боком под углом к блоку: под валиком левая нога, тянет правая рука, трос идёт поперёк тела
  'n1420': (fig, log) => crossBody(fig, log),

  // Сидя на полу: долгое растяжение вверху, плечо тянется за рукоятью
  'n1408': (fig, log) => floorPull(fig, log),

  // На обоих коленях: в начале ладонь вперёд, у плеча — к себе
  'n404': (fig, log) => {
    const b = new Body(fig, held(fig, log, R, 10)), K = onKnees(b, { floor: MAT.thick });
    b.pitch = -4; b.spine = { flexion: [0, -1, -1, -1, 0] }; b.neck = { flexion: 1 };
    K.set(0);
    onWaist(b, log);
    return oneArm(b, log, { S: onColumn({ z: 0.95, pulley: 1.98, r: R }), near: [-0.02, -0.03, 0.17], turn: [10, 150], pole: [V(-1, -0.6, 0.05), V(-0.3, -1, -0.1)], elevation: [10, -8], rhythm: fromTop({ up: 1.5 }), gear: [{ ...MAT, length: 0.84, z: -0.2 }] });
  },

  // На правом колене, левая стопа впереди: ладонь к середине тела, локоть идёт вниз и назад, к широчайшей
  'n1338': (fig, log) => {
    const b = new Body(fig, held(fig, log, R, 10));
    halfKneel(b, log, { lean: -3 })();
    onLeg(b, 0.55, log);
    return oneArm(b, log, { S: onColumn({ z: 0.95, pulley: 1.98, r: R }), near: [-0.05, -0.08, 0.13], turn: [65, 95], tilt: 0.25, pole: [V(-1, -0.4, 0.3), V(-0.25, -1, -0.45)], protraction: [8, -16], elevation: [10, -10], rhythm: fromTop({ up: 1.5 }), gear: [{ ...MAT, length: 1.36, z: -0.165 }] });
  },

  // Канат, оба колена на коврике: кулаки у верха груди, локти разведены в стороны
  'n401': (fig, log) => ropeDown(fig, log),

  // Между двумя башнями, тросы скрещены: из скрещённых рук вверху рукояти по дуге приходят к плечам
  'n299': (fig, log) => crossDown(fig, log),

  // Стоя, руки по очереди: взял рукоять, шаг назад, потянул с небольшим поворотом корпуса, вернул — и то же другой рукой
  'n1334': (fig, log) => takingTurns(fig, log),
};
