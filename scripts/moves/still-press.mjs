// Неподвижные картинки: жимы над головой и рядом.
import { V, round } from './lib/kit.mjs';
import { Body, SIDES, Y, cm, toLine } from './lib/body.mjs';
import { ezAxis, ezBar, inclineGear, onBench, stand } from './lib/base.mjs';
import { KNURL, dumbbells } from './lib/elbow.mjs';
import { gripFor } from './lib/grip.mjs';
import { OVER } from './lib/hang.mjs';
import { BENCH, seated } from './lib/delts-press.mjs';
import { dress, openHand, planted } from './lib/hands.mjs';
import { loose, palmOnThigh } from './lib/skulls.mjs';
import { lowest } from './lib/prone.mjs';
import { onToes } from './lib/pushups.mjs';
import { BELL, bellOn, both, girdle, palm, shot, take } from './lib/still-press.mjs';

const FRONT = { deltoid_anterior: 1, deltoid_lateral: 0.7, triceps: 0.6, trapezius_upper: 0.35, serratus_anterior: 0.35 };
const one = (levels) => Object.fromEntries(Object.entries(levels).map(([k, v]) => [k + '@r', v]));
const FEET = { x: 0.14, z: 0, yaw: 10 };
const benchOf = (b, more = {}) => ({ kind: 'upright', ...BENCH, ...more, z: round(b.hinge) });
const held = (fig, log, r = KNURL, slant = 10) => ({ ...gripFor(fig, r, slant, log), slant });
const barAt = (p) => ({ bar: [round(p.y), round(p.z)] });
/** Стоит прямо; load — груз над головой. */
const upright = (b, load, more = {}, log) => stand(b, { feet: FEET, hip: 0.872, lean: 0, spine: 0, neck: 0, load, ...more }, log);
/** От грифа до кожи головы и груди, см. */
const near = (b, p, log, r = 0.014) => { for (const [n, re] of [['лица', /^(head|neck)/], ['груди', /^(spine|scapula|clavicle|upper_arm)/]]) log(`гриф до ${n}: ${cm(toLine(b.surface(b.patch(n, re)), V(-0.25, p.y, p.z), V(0.25, p.y, p.z)).gap - r)} см`); };
const bar = (kg) => ({ kind: 'barbell', plates: [kg] });

/** Стойка на руках. lean — ноги наклонены к стене, °; back — стена за спиной (иначе перед лицом); bend — сгиб локтей. */
function handstand(fig, log, { lean, back, bend = null, half = 0.2, neck, spine, head = null, sole, knee = 0, ahead = 0, yaw = 0.1 }) {
  const H = openHand(fig, { spread: 5 }, log), b = dress(new Body(fig), H), dir = back ? 1 : -1; // куда смотрят пальцы и где стена
  b.pitch = 180 - lean; b.spine = { flexion: spine }; b.neck = { flexion: neck };
  girdle(b, 2, 12);
  for (const s of SIDES) b.leg[s] = { thigh: { flexion: 0, abduction: -1 }, shin: { flexion: knee }, foot: { dorsiflexion: sole }, toes: {} };
  b.shift.set(0, 0, 0);
  const sh = b.joint('upper_arm_r');
  b.shift.z -= sh.z;
  if (head !== null) b.shift.y -= lowest(b, b.patch('head', /^(head|neck)/)) - head;
  else b.shift.y += 0.6 - sh.y;
  const q = H.turn(Y, V(-yaw, 0, 1)), p = V(-half, H.lift, ahead), pole = head !== null ? V(-0.7, 0, -1) : V(-0.7, 0, -0.7);
  b.aimAt('r', p.clone().add(V(0, 0.03, 0)), pole, -60);
  let r;
  for (let i = 0; i < 6; i++) {
    r = planted(b, 'r', { p, q, pole, wrist: -80 }, { iters: 120 });
    b.mirror('r', ['arm']);
    if (bend !== null) b.shift.y += (b.arm.r.elbow - bend) * 0.0012;
  }
  const h = b.hand('r');
  log(`кисть ${h.wrist.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, плечо ${h.shoulder.toArray().map(cm).join(' ')}, ошибка ${r.error.toFixed(1)}, довёрнута ${r.tilt.toFixed(0)}°, ${b.text()}, голова над полом ${cm(lowest(b, b.patch('head', /^(head|neck)/)))}, центр тяжести ${cm(b.com().z)}`);
  // стена там, где её касается стопа; спереди — носок, сзади — пятка
  const P = b.surface(b.patch('feet', /^(foot|toes)/));
  let wall = back ? -Infinity : Infinity;
  for (let i = 2; i < P.length; i += 3) wall = back ? Math.max(wall, P[i]) : Math.min(wall, P[i]);
  const all = b.surface(b.patch('all', /./)); let far = back ? -Infinity : Infinity;
  for (let i = 2; i < all.length; i += 3) far = back ? Math.max(far, all[i]) : Math.min(far, all[i]);
  log(`стена z ${cm(wall)}, самая дальняя точка тела ${cm(far)}`);
  return shot(b, log, { levels: { ...FRONT, trapezius_upper: 0.5, abs: 0.35 }, gear: () => [{ kind: 'wall', z: round(wall - dir * 0.002), turn: back ? 0 : 180, width: 1.5, height: 2.3 }] });
}

export const moves = {
  // Сидя, штанга на прямых руках над головой
  's625': (fig, log) => {
    const b = seated(new Body(fig, { slant: 12 }), {}, log), S = b.joint('upper_arm_r');
    girdle(b, 8, 4);
    const p = both(b, { p: V(-0.31, S.y + 0.55, S.z + 0.03), axis: OVER, pole: V(-1, 0, 0.1), wrist: -14, bend: 8 }, log);
    return shot(b, log, { at: { r: p }, tracks: barAt(p), levels: FRONT, gear: () => [bar(15), benchOf(b)] });
  },
  // Сидя, гриф у верха груди, хват на ширине плеч
  's1021': (fig, log) => {
    const b = seated(new Body(fig, { slant: 14 }), { neck: [-3, -3, 0] }, log), S = b.joint('upper_arm_r');
    girdle(b, 4, -4);
    const p = both(b, { p: V(-0.235, S.y + 0.05, S.z + 0.145), axis: OVER, pole: V(-0.35, -1, 0.35), wrist: -18 }, log);
    near(b, p, log);
    return shot(b, log, { at: { r: p }, tracks: barAt(p), levels: FRONT, gear: () => [bar(10), benchOf(b)] });
  },
  // Стоя, EZ-гриф на полпути перед лбом
  's989': (fig, log) => {
    const b = upright(new Body(fig, { slant: 12 }), [[0.3, V(0, 1.6, 0.12)]], { lean: -3, neck: [-2, -2, 0] }, log), S = b.joint('upper_arm_r'), G = { x: 0.221, y: -0.026, slope: 0.4727 }, o = V(0, 1, 0);
    girdle(b, 4, 0);
    const p = both(b, { p: V(-G.x, S.y + 0.27, S.z + 0.15), axis: ezAxis(o, G.slope).negate(), pole: V(-0.7, -1, 0.3), wrist: -12 }, log);
    near(b, p, log);
    return shot(b, log, { at: { r: p }, tracks: { bar: ezBar(p, o, G.y).map((v) => round(v)) }, levels: FRONT, gear: () => [{ kind: 'ezbar', plates: [10] }] });
  },
  // Две гири над головой, шары лежат на предплечьях
  's839': (fig, log) => {
    const b = upright(new Body(fig, held(fig, log, BELL.r, 24)), [[0.45, V(0, 2, -0.02)]], {}, log), S = b.joint('upper_arm_r');
    girdle(b, 8, 6);
    const p = both(b, { p: V(-0.225, S.y + 0.55, S.z + 0.01), axis: palm(20), pole: V(-1, 0, 0.15), wrist: -2, bend: 7 }, log), to = bellOn(b, 'r', log);
    return shot(b, log, { at: { r: p }, grips: 'r', levels: { ...FRONT, abs: 0.25 }, gear: () => [{ kind: 'pressbells', ...BELL, to }] });
  },
  // Лента под стопами, кулаки у висков идут вверх
  's664': (fig, log) => {
    const b = upright(new Body(fig, held(fig, log, 0.012, 10)), [], { feet: { ...FEET, x: 0.16 } }, log), S = b.joint('upper_arm_r');
    girdle(b, 4, 2);
    const p = both(b, { p: V(-0.3, S.y + 0.36, S.z + 0.11), axis: OVER, pole: V(-1, -0.7, 0.25), wrist: -4 }, log), z = b.arch(FEET) + 0.03, flat = [Math.SQRT1_2, 0, 0, Math.SQRT1_2];
    const over = [{ fist: 'r' }, { at: [-0.165, 0.004, z, ...flat], half: 0.05 }, { at: [0.165, 0.004, z, ...flat], half: 0.05 }, { fist: 'l' }];
    return shot(b, log, { at: { r: p }, grips: 'rl', levels: FRONT, gear: () => [{ kind: 'band', over, width: 0.052, thick: 0.006, rest: 3.3 }] });
  },
  // Машина Смита: гриф перед лицом, скамья со спинкой
  's715': (fig, log) => {
    const b = seated(new Body(fig, { slant: 12 }), { neck: [-1, -1, 0] }, log), S = b.joint('upper_arm_r');
    girdle(b, 4, 0);
    const p = both(b, { p: V(-0.33, S.y + 0.25, S.z + 0.165), axis: OVER, pole: V(-0.7, -1, 0.3), wrist: -14 }, log);
    near(b, p, log);
    return shot(b, log, { at: { r: p }, tracks: barAt(p), levels: FRONT, gear: () => [{ kind: 'smith', z: round(p.z), half: 0.6, height: 1.98, plates: [15], stop: round(S.y - 0.08) }, benchOf(b)] });
  },
  // Одна гантель на прямой руке, другая рука свободна
  's1602': (fig, log) => {
    const b = upright(new Body(fig, held(fig, log)), [[0.2, V(-0.17, 1.95, 0)]], {}, log), S = b.joint('upper_arm_r');
    girdle(b, 8, 7, ['r']);
    const p = take(b, 'r', { p: V(-0.19, S.y + 0.55, S.z + 0.02), axis: palm(10), pole: V(-1, 0, 0.15), wrist: -10, bend: 7 }, log);
    loose(b, 'l');
    return shot(b, log, { at: { r: p }, grips: 'r', levels: { ...one(FRONT), abs: 0.4, 'pectoralis_major_clavicular@r': 0.35 }, gear: (f) => dumbbells(16, { only: 'r' })(b, f) });
  },
  // Сидя, гантель у плеча, свободная ладонь на бедре
  's235': (fig, log) => {
    const b = seated(new Body(fig, held(fig, log)), {}, log), S = b.joint('upper_arm_r');
    palmOnThigh(b, {}, log);
    girdle(b, 2, 0, ['r']);
    const p = take(b, 'r', { p: V(-0.375, S.y + 0.23, S.z + 0.08), axis: palm(20), pole: V(-0.5, -1, 0.1), wrist: -12 }, log);
    return shot(b, log, { at: { r: p }, grips: 'r', levels: one(FRONT), gear: (f) => [...dumbbells(12, { only: 'r' })(b, f), benchOf(b)] });
  },
  // Нейтральный хват, левая рука держится за верх наклонной скамьи
  's784': (fig, log) => {
    const b = upright(new Body(fig, held(fig, log, KNURL, 6)), [[0.18, V(-0.3, 1.7, 0.05)]], {}, log), S = b.joint('upper_arm_r'), H = openHand(fig, { spread: 3, curl: [18, 30, 20] });
    girdle(b, 4, 2, ['r']);
    const p = take(b, 'r', { p: V(-0.27, S.y + 0.3, S.z + 0.11), axis: palm(88), pole: V(-0.6, -1, 0.35), wrist: -4 }, log);
    // верхний край спинки — под ладонью; скамья стоит слева, спинкой к человеку
    const top = V(-0.46, 0.965, 0.2), arm = { ...b.arm.r }, q = H.turn(Y, V(-0.7, 0, 0.7));
    girdle(b, 2, -2, ['r']);
    b.aimAt('r', top.clone().add(V(0.05, H.lift, -0.05)), V(-0.4, -0.2, -1), -60);
    let r;
    for (let i = 0; i < 4; i++) r = planted(b, 'r', { p: top.clone().add(V(0.055, H.lift - 0.004, -0.055)), q, pole: V(-0.5, -0.1, -1), wrist: -45 });
    b.mirror('r', ['arm']); b.arm.r = arm; b.fingers.l = H.fingers;
    log(`рука на скамье: ошибка ${r.error.toFixed(1)}, довёрнута ${r.tilt.toFixed(0)}°, ${b.text('l')}`);
    return shot(b, log, { at: { r: p }, grips: 'r', levels: one(FRONT), gear: (f) => [...dumbbells(12, { only: 'r' })(b, f), { kind: 'presslean', at: [round(-top.x), round(top.z)], turn: 45, top: top.y }] });
  },
  // Две гантели, ладони друг к другу
  's785': (fig, log) => {
    const b = upright(new Body(fig, held(fig, log, KNURL, 6)), [[0.35, V(0, 1.7, 0.08)]], { lean: -1 }, log), S = b.joint('upper_arm_r');
    girdle(b, 4, 0);
    const p = both(b, { p: V(-0.235, S.y + 0.22, S.z + 0.14), axis: palm(88), pole: V(-0.45, -1, 0.45), wrist: -4 }, log);
    return shot(b, log, { at: { r: p }, grips: 'r', levels: FRONT, gear: (f) => dumbbells(12)(b, f) });
  },
  // На полу, ноги врозь, гиря над головой
  's385': (fig, log) => {
    const b = new Body(fig, held(fig, log, BELL.r, 24)), part = b.patch('sit', /^(pelvis|thigh|shin|foot)/);
    b.pitch = -3; b.spine = { flexion: [2, 2, 1, 0, 0] }; b.neck = { flexion: 0 };
    for (const s of SIDES) b.leg[s] = { thigh: { flexion: 80, abduction: 30, rotation: 8 }, shin: { flexion: 14 }, foot: { dorsiflexion: 0 }, toes: {} };
    b.shift.y -= lowest(b, part) - 0.0;
    // пятки стоят на полу
    const heel = b.patch('heel', /^foot_r/), seat = b.patch('seat', /^(pelvis|thigh)/);
    for (let i = 0; i < 8; i++) { b.shift.y -= lowest(b, seat) + 0.012; b.leg.r.thigh.flexion -= (lowest(b, heel) - 0.0 + 0.001) * 70; b.mirror('r', ['leg']); }
    log(`сидит: бедро ${b.leg.r.thigh.flexion.toFixed(1)}°, таз ${cm(b.hips().y)}, пятка ${cm(lowest(b, heel))}, ниже всего ${cm(lowest(b, part))}`);
    palmOnThigh(b, { k: 0.5, pole: V(-0.8, 0.1, -1) }, log);
    girdle(b, 8, 6, ['r']);
    const S = b.joint('upper_arm_r'), p = take(b, 'r', { p: V(-0.2, S.y + 0.55, S.z + 0.01), axis: palm(20), pole: V(-1, 0, 0.15), wrist: -2, bend: 7 }, log), to = bellOn(b, 'r', log);
    return shot(b, log, { at: { r: p }, grips: 'r', levels: { ...one(FRONT), abs: 0.35 }, gear: () => [{ kind: 'pressbells', ...BELL, to, only: 'r' }] });
  },
  // Гриф упёрт снизу в упоры рамы: рука давит, но не движется
  's1632': (fig, log) => {
    const b = upright(new Body(fig, { slant: 12 }), [], { neck: [-2, -2, 0] }, log), S = b.joint('upper_arm_r');
    girdle(b, 6, 3);
    const p = both(b, { p: V(-0.29, S.y + 0.4, S.z + 0.07), axis: OVER, pole: V(-0.9, -0.8, 0.35), wrist: -14 }, log), r = 0.0125;
    near(b, p, log);
    return shot(b, log, { at: { r: p }, tracks: barAt(p), levels: { ...FRONT, triceps: 0.8, abs: 0.25 }, gear: () => [bar(10), { kind: 'presscage', half: 0.55, z0: -0.5, z1: 0.5, height: 2.2, pin: round(p.y + 0.014 + r), low: 1.15, r }] });
  },
  // Сидя между нижними роликами: рукояти чуть выше головы
  's632': (fig, log) => {
    const b = seated(new Body(fig, held(fig, log, KNURL, 14)), {}, log), S = b.joint('upper_arm_r').clone(), hold = V(-0.3, S.y + 0.4, S.z + 0.07), wheel = V(-1.13, 0.32, round(hold.z)), c = wheel.clone().sub(hold).normalize();
    girdle(b, 4, 2);
    // рукоять стоит поперёк троса: наружный край выше
    const p = both(b, { p: hold, axis: V(c.y, -c.x, 0), pole: V(-1, -0.7, 0.15), wrist: -8 }, log);
    return shot(b, log, { at: { r: p }, grips: 'r', levels: FRONT, gear: () => [{ kind: 'pulleys', pulley: [1.13, 0.32, wheel.z], r: KNURL, rope: round(p.distanceTo(wheel) - 0.45) }, benchOf(b)] });
  },
  // Спинка 45°, плечи параллельны полу, предплечья отвесны
  's1296': (fig, log) => {
    const bench = { top: 0.43, width: 0.29, thick: 0.075, tilt: 45, back: 0.86, seat: 0.36, rise: 5 };
    const b = onBench(new Body(fig, held(fig, log)), { bench, sink: { hips: 0.012, back: 0.01, head: 0.004, seat: 0.018 }, spine: [-1, -1, 0, 1, 1], feet: { x: 0.25, z: 0.74, yaw: 18 } }, log), S = b.joint('upper_arm_r');
    girdle(b, -4, -2);
    const p = both(b, { p: V(-0.41, S.y + 0.3, S.z + 0.12), axis: palm(24), pole: V(-0.7, -1, 0.5), wrist: -12 }, log);
    return shot(b, log, { at: { r: p }, grips: 'r', levels: { ...FRONT, pectoralis_major_clavicular: 0.6 }, gear: (f) => [...dumbbells(16)(b, f), inclineGear(b, bench, { adjust: true })] });
  },
  // Гриф за головой у затылка
  's754': (fig, log) => {
    const b = upright(new Body(fig, { slant: 10 }), [[0.4, V(0, 1.55, -0.1)]], { lean: 3, spine: [0, 0, -1, -1, 0], neck: [3, 4, 2] }, log), S = b.joint('upper_arm_r');
    girdle(b, -14, 4);
    const p = both(b, { p: V(-0.4, S.y + 0.17, S.z - 0.095), axis: OVER, pole: V(-0.6, -1, -0.1), wrist: -10 }, log);
    near(b, p, log);
    return shot(b, log, { at: { r: p }, tracks: barAt(p), levels: { ...FRONT, deltoid_lateral: 0.9, trapezius_middle: 0.3 }, gear: () => [bar(10)] });
  },
  // Лицом к стене: носки касаются её
  's1062': (fig, log) => handstand(fig, log, { lean: 8, back: false, bend: 7, neck: [-3, -3, -3], spine: 0, sole: -30 }),
  // Спиной к стене: локти согнуты, голова почти у пола
  's314': (fig, log) => handstand(fig, log, { lean: -6, back: true, head: 0.05, half: 0.29, yaw: 0.3, neck: [-2, -2, -2], spine: [0, 0, -1, -1, 0], sole: -20, ahead: -0.17 }),
  // Низ бёрпи: грудь у пола, руки держат гантели
  's1373': (fig, log) => {
    const kg = 16, high = 0.065, b = new Body(fig, held(fig, log, KNURL, 6)), legs = onToes(b, { sole: [58, 66], x: 0.09 }), chest = b.patch('chest', /^(spine|scapula|clavicle|pelvis)/, (v, n) => n[2] > 0);
    b.spine = { flexion: [-1, -2, -1, 0, 0] }; b.neck = { flexion: -7 };
    girdle(b, -8, -4);
    let pitch = 84;
    for (let i = 0; i < 12; i++) { legs.put(0, pitch); pitch += (lowest(b, chest) - 0.1) * 40; }
    const S = b.joint('upper_arm_r');
    log(`наклон ${pitch.toFixed(1)}°, грудь ${cm(lowest(b, chest))} см, плечи ${S.toArray().map(cm).join(' ')}`);
    const p = both(b, { p: V(-0.29, high, S.z - 0.08), axis: V(0.12, 0, -1).normalize(), pole: V(-0.7, 0.6, -0.9), wrist: -6 }, log);
    return shot(b, log, { at: { r: p }, grips: 'r', levels: { deltoid_anterior: 1, chest: 0.8, triceps: 0.7, gluteus_maximus: 0.45, hamstring: 0.35, abs: 0.3 }, gear: (f) => [{ kind: 'dumbbells', kg, r: KNURL, spin: b.upright('r', f[0].world) }] });
  },
  // Бросок: тело вытянулось, мяч уходит с ладоней к мишени
  's1153': (fig, log) => {
    const R = 0.165, H = openHand(fig, { spread: 9, curl: [10, 10, 8] }, log), b = dress(new Body(fig), H);
    stand(b, { feet: { x: 0.15, z: 0, yaw: 10, heel: 24 }, hip: 0.912, lean: 2, spine: [-1, -1, -1, 0, 0], neck: [-6, -6, -5], over: 0.13 }, log);
    girdle(b, 14, 12);
    const S = b.joint('upper_arm_r'), c = V(0, S.y + 0.66, S.z + 0.24);
    // ладони снизу-сзади мяча, пальцы вверх
    const n = V(-0.62, -0.42, -0.6).normalize(), up = V(0.12, 1, 0), q = H.turn(n, up), z = up.clone().addScaledVector(n, -up.dot(n)).normalize(), p = c.clone().addScaledVector(n, R + H.lift - 0.002).addScaledVector(z, -0.075), pole = V(-1, -0.2, 0.2);
    b.aimAt('r', p, pole, -80);
    let r;
    for (let i = 0; i < 5; i++) r = planted(b, 'r', { p, q, pole, wrist: -45 });
    b.mirror('r', ['arm']);
    log(`бросок: ошибка ${r.error.toFixed(1)}, довёрнута ${r.tilt.toFixed(0)}°, ${b.text()}, плечо ${S.toArray().map(cm).join(' ')}, запястье ${p.toArray().map(cm).join(' ')}`);
    return shot(b, log, { levels: { deltoid_anterior: 1, deltoid_lateral: 0.5, triceps: 0.6, quadriceps: 0.8, gluteus_maximus: 0.7, gastrocnemius_medial: 0.4, gastrocnemius_lateral: 0.4, abs: 0.3 }, gear: () => [{ kind: 'pressball', at: c.toArray().map((v) => round(v)), r: R }, { kind: 'wall', z: 0.62, width: 1.3, height: 2.8 }, { kind: 'presstarget', y: 2.5, z: 0.619, r: 0.18 }] });
  },
};
