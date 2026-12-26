// Неподвижные картинки: турник, брусья, кольца, петли, канат и силовые элементы с весом тела. Вид и описание — src/body/stills/bars.ts.
import { lerp, tempo } from './lib/kit.mjs';
import { gripFor } from './lib/grip.mjs';
import { NEUTRAL, OVER, UNDER, legs, pullUp } from './lib/hang.mjs';
import { frameAt, freeze } from './lib/still.mjs';
import { root } from './lib/solve.mjs';
import { Y, flipQ, toLine } from './lib/body.mjs';
import { dress, openHand } from './lib/hands.mjs';
import { DOWN, forearm, lowest, tiptoe } from './lib/prone.mjs';
import { BARS as DIP, solveMove as dips } from './dips.mjs';
import { Body, SIDES, V, balanced, both, flip, grips, leg, one, palm, propped, rad, reachAll, reachOf, round, settle, shape, shouldersAt, still, xyz } from './lib/still-bars.mjs';

/** Перекладина на стойке. */
const BAR = { height: 2.32, r: 0.0155 };
const LATS = { latissimus_dorsi: 1, teres_major: 0.85, rhomboids: 0.45, trapezius_middle: 0.45, trapezius_lower: 0.5, deltoid_posterior: 0.4, biceps_brachii_long: 0.45, biceps_brachii_short: 0.45, brachialis: 0.45 };
const BICEPS = { biceps_brachii_long: 0.7, biceps_brachii_short: 0.7, brachialis: 0.6 };
const stand = (ahead) => ({ kind: 'pullup', ...BAR, ahead });
/** Рама с перекладиной любой высоты. */
const rig = (height, half = 0.62, deep = 0.5, z = 0) => ({ kind: 'barrig', height, half, r: BAR.r, deep, z });
const FLOOR = 0.012; // коврик
const floorMat = (from, to, width = 0.8) => ({ kind: 'mat', width, length: round(to - from), thick: FLOOR, z: round((from + to) / 2) });
/** Раскрытая ладонь: пальцы вперёд и на yaw ° наружу. */
const flat = (fig, yaw, how = {}) => { const H = openHand(fig, { spread: 5, ...how }); return { ...H, q: H.turn(Y, V(-Math.sin(rad(yaw)), 0, Math.cos(rad(yaw)))) }; };
const THUMB_UP = V(0, -1, 0);
const grip = (fig, r = BAR.r, slant = 15) => ({ ...gripFor(fig, r, slant), slant });
const UP = tempo([{ id: 'top', dur: 0.4 }, { id: 'down', dur: 1 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1 }]);
/** Обычное подтягивание с другими параметрами: одна поза из повтора. */
const pull = (fig, log, more, where = 'top') => {
  const res = pullUp(fig, log, {
    hold: grip(fig), bar: BAR.height, half: 0.31, axis: OVER, lean: [2, -16], spine: [[0, -2], [0, -3], [-1, -4], [-1, -4], [0, -2]], neck: [[-1, -3], [-1, -3], [-1, -3]],
    protraction: [4, -14], elevation: [6, -6], pole: [V(-1, 0, 0.25), V(-0.55, -1, 0.1)], top: 0.09,
    leg: (b, k) => legs(b, { thigh: lerp(2, -9, k), knee: lerp(8, 24, k) }), rhythm: UP, levels: LATS, gear: () => [stand(true)], ...more,
  });
  return freeze(res, frameAt(res, where));
};

export const moves = {
  // Тело перевёрнуто и собрано: таз под перекладиной, стопы уже прошли между рук
  's100666': (fig, log) => {
    const LOW = 1.62;
    const b = new Body(fig, grip(fig)), hold = { r: { p: V(-0.24, LOW, 0), axis: OVER, pole: V(-1, 0, -0.2) } };
    shape(b, { pitch: -238, spine: [10, 11, 11, 9, 6], neck: 8, scapula: [4, 4] });
    both(b, { thigh: 128, spread: 2, knee: 136, foot: -34 });
    shouldersAt(b, V(0, LOW - 0.55, -0.1));
    settle(b, hold, { straight: 6 }, log);
    return still(b, log, { abs: 1, latissimus_dorsi: 0.8, teres_major: 0.6, deltoid_posterior: 0.5, deltoid_anterior: 0.4, iliacus: 0.5, psoas_major: 0.5, forearm: 0.4 }, [rig(LOW)], hold);
  },
  // Задний вис: тело ровное, лицом вниз, руки за спиной
  's1475': (fig, log) => {
    const LOW = 1.5;
    const b = new Body(fig, grip(fig)), hold = { r: { p: V(-0.24, LOW, 0), axis: OVER, pole: V(-1, 0, 0) } };
    shape(b, { pitch: 88, spine: [0, 0, 0, 1, 1], neck: -5, scapula: [6, 0] });
    both(b, { thigh: -3, spread: 0.5, knee: 2, foot: -42 });
    shouldersAt(b, V(0, LOW - 0.45, 0.38));
    settle(b, hold, { straight: 4 }, log);
    return still(b, log, { latissimus_dorsi: 1, teres_major: 0.8, chest: 0.6, biceps: 0.6, deltoid_anterior: 0.6, erector_spinae: 0.5, gluteus_maximus: 0.5, abs: 0.3 }, [rig(LOW)], hold);
  },
  // Передний вис: тело ровное, лицом вверх
  's1211': (fig, log) => {
    const LOW = 1.5;
    const b = new Body(fig, grip(fig)), hold = { r: { p: V(-0.25, LOW, 0), axis: OVER, pole: V(-1, -0.2, 0) } };
    shape(b, { pitch: -90, spine: [1, 1, 1, 0, 0], neck: 5, scapula: [-2, -10] });
    both(b, { thigh: 2, spread: 0.5, knee: 2, foot: -42 });
    shouldersAt(b, V(0, LOW - 0.45, -0.38));
    settle(b, hold, { straight: 4 }, log);
    return still(b, log, { latissimus_dorsi: 1, teres_major: 0.85, abs: 0.9, obliques: 0.5, deltoid_posterior: 0.5, triceps: 0.35, rectus_femoris: 0.3 }, [rig(LOW)], hold);
  },
  // Вис на прямых руках, лопатки опущены: между плечами и ушами есть место
  's1688': (fig, log) => {
    const b = new Body(fig, grip(fig)), hold = { r: { p: V(-0.29, BAR.height, 0), axis: OVER, pole: V(-1, 0, 0.25) } };
    shape(b, { pitch: -4, spine: [-1, -1, -2, -2, -1], neck: 0, scapula: [-10, -12] });
    both(b, { thigh: 2, spread: 1, knee: 4 });
    shouldersAt(b, V(0, BAR.height - 0.55, 0));
    settle(b, hold, { straight: 3 }, log);
    return still(b, log, { latissimus_dorsi: 1, trapezius_lower: 0.9, teres_major: 0.7, rhomboids: 0.5, forearm: 0.6 }, [stand(true)], hold);
  },
  // Уголок: ноги прямые и всё время впереди
  's1474': (fig, log) => pull(fig, log, {
    lean: [-2, -14], neck: [[-1, 0], [-1, 0], [-1, 0]], top: 0.1, leg: (b, k) => legs(b, { thigh: lerp(88, 76, k), knee: 4, foot: -36 }),
    levels: { ...LATS, abs: 0.9, iliacus: 0.6, psoas_major: 0.6, rectus_femoris: 0.5 }, gear: () => [stand(false)],
  }),
  // Нейтральный узкий хват за рукоять, повешенную на перекладину; голова отклонена назад
  's849': (fig, log) => {
    const drop = 0.17, half = 0.085, r = 0.0165;
    return pull(fig, log, {
      hold: grip(fig, r, 10), bar: BAR.height - drop, half, axis: NEUTRAL, pole: [V(-1, 0, 0.6), V(-0.5, -1, 0.35)], lean: [0, -26], neck: [[-1, -7], [-1, -7], [-1, -7]], top: 0.17, keep: (b) => b.com().z,
      levels: { ...LATS, ...BICEPS }, gear: () => [stand(false), { kind: 'vgrip', height: BAR.height, bar: BAR.r, half, drop, r, long: 0.13 }],
    });
  },
  // Подбородок над перекладиной: статическое удержание, хват снизу
  's1154': (fig, log) => pull(fig, log, {
    half: 0.2, axis: UNDER, hold: grip(fig, BAR.r, 16), lean: [2, -12], neck: [[-1, -3], [-1, -3], [-1, -3]], protraction: [6, -8], pole: [V(-0.1, 0, 1), V(-0.1, -1, 0.35)], top: 0.075,
    leg: (b, k) => legs(b, { thigh: lerp(2, 2, k), knee: lerp(8, 6, k), spread: 0.5 }), levels: { ...LATS, ...BICEPS, forearm: 0.5 }, gear: () => [stand(false)],
  }),
  // Перекладина за шеей: голова наклонена вперёд, локти вниз
  's866': (fig, log) => {
    const b = new Body(fig, grip(fig)), hold = { r: { p: V(-0.42, BAR.height, 0), axis: OVER, pole: V(-0.5, -1, -0.1) } };
    shape(b, { pitch: 10, spine: [0, 0, 0, 0, 1], neck: 8, scapula: [-14, -2] });
    both(b, { thigh: -8, spread: 1, knee: 26 });
    shouldersAt(b, V(0, BAR.height - 0.125, 0.045));
    reachAll(b, hold, log);
    return still(b, log, { ...LATS, trapezius_middle: 0.6, rhomboids: 0.6 }, [stand(true)], hold);
  },

  // Правая ладонь к себе, левая от себя
  's471': (fig, log) => {
    const b = new Body(fig, grip(fig)), hold = { r: { p: V(-0.21, BAR.height, 0), axis: UNDER, pole: V(-0.1, -1, 0.35) }, l: { p: V(0.25, BAR.height, 0), axis: flip(OVER), pole: V(0.6, -1, 0.05) } };
    shape(b, { pitch: -15, spine: [-2, -3, -4, -4, -2], neck: -3, scapula: [-10, -6] });
    both(b, { thigh: -8, spread: 1, knee: 24 });
    shouldersAt(b, V(0, BAR.height - 0.1, -0.2));
    balanced(b, hold, {}, log);
    return still(b, log, { ...LATS, biceps_brachii_long: 0.6, biceps_brachii_short: 0.6 }, [stand(false)], hold);
  },
  // Вес на согнутой правой руке, левая прямая лежит вдоль перекладины
  's1368': (fig, log) => {
    const H = 2.3, b = new Body(fig, grip(fig)), hold = { r: { p: V(-0.44, H, 0), axis: OVER, pole: V(-0.35, -1, 0.05) }, l: null }, O = openHand(fig, { spread: 2, curl: [30, 34, 20], thumb: { thumb_01: { flexion: 8, abduction: 22, rotation: 6 } } }), dir = V(-0.8, 0, 0.6), lay = O.turn(Y, dir), wr = V(-0.46, H + BAR.r + O.lift - 0.004, -0.045);
    b.fingers.l = O.fingers;
    shape(b, { pitch: -13, roll: 5, spine: [-1, -2, -3, -3, -2], neck: -2, scapula: [-10, -4], left: [-4, 4] });
    leg(b, 'r', { thigh: -6, spread: 1, knee: 20 }); leg(b, 'l', { thigh: -6, spread: 1, knee: 20 });
    shouldersAt(b, V(-0.2, H - 0.1, -0.16));
    for (let i = 0; i < 8; i++) { one(b, 'r', hold.r); b.shift.z -= b.com().z * 0.7; }
    one(b, 'r', hold.r, log);
    // левая рука прямая: ладонь лежит на перекладине там, докуда достаёт
    const S = b.joint('upper_arm_l'), at = flip(wr); at.x = S.x - 0.013 + Math.sqrt(reachOf(5) ** 2 - (at.y - S.y) ** 2 - (at.z - S.z) ** 2);
    palm(b, 'l', { p: at, q: flipQ(lay), pole: V(0, -0.4, -1), wrist: -15 }, log);
    return still(b, log, Object.fromEntries(Object.entries({ ...LATS, ...BICEPS }).flatMap(([k, v]) => [[k + '@r', v], [k + '@l', v * 0.45]])), [rig(H, 0.8)]);
  },
  // Правая рука держит перекладину снизу, левая помогает за полотенце
  's512': (fig, log) => {
    const r = 0.018, T = grip(fig, r, 28), b = new Body(fig, grip(fig, BAR.r, 16)), top = BAR.height, hold = { r: { p: V(-0.13, top, 0), axis: UNDER, pole: V(-0.25, -1, 0.3) }, l: { p: V(0.23, top - 0.4, 0.06), axis: V(0.05, -1, 0), pole: V(0.5, -1, -0.5) } };
    b.grasp(T, ['l']);
    shape(b, { pitch: -18, spine: [-2, -3, -4, -4, -2], neck: -3, scapula: [-8, -6], left: [-8, -4] });
    both(b, { thigh: -4, spread: 1, knee: 22 });
    shouldersAt(b, V(0.0, top - 0.11, -0.2));
    balanced(b, hold, {}, log);
    return still(b, log, Object.fromEntries(Object.entries({ ...LATS, ...BICEPS, forearm: 0.6 }).flatMap(([k, v]) => [[k + '@r', v], [k + '@l', v * 0.5]])), [stand(false), { kind: 'towels', height: top, bar: BAR.r, r, tail: 0.15, items: [{ x: 0.23, hand: hold.l.p.toArray() }] }], hold);
  },
  // Кулаки сжимают полотенца у подбородка
  's1717': (fig, log) => {
    const r = 0.018, top = BAR.height, b = new Body(fig, grip(fig, r, -20)), hold = { r: { p: V(-0.2, top - 0.37, 0.05), axis: THUMB_UP, pole: V(-0.55, -1, -0.1) } };
    shape(b, { pitch: -14, spine: [-2, -3, -4, -4, -2], neck: -3, scapula: [-12, -6] });
    both(b, { thigh: -8, spread: 1, knee: 24 });
    shouldersAt(b, V(0, top - 0.5, -0.2));
    balanced(b, hold, {}, log);
    return still(b, log, { ...LATS, ...BICEPS, forearm: 1 }, [stand(false), { kind: 'towels', height: top, bar: BAR.r, r, tail: 0.15, items: SIDES.map((_, i) => ({ x: i ? 0.19 : -0.19, hand: (i ? flip(hold.r.p) : hold.r.p).toArray() })) }], hold);
  },
  // Миг полёта: руки оторвались от перекладины, ладони встретились над ней
  's100659': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 1, curl: [4, 6, 6] }), top = BAR.height;
    dress(b, H);
    shape(b, { pitch: -9, spine: [-1, -2, -2, -2, -1], neck: 1, scapula: [6, 2] });
    leg(b, 'r', { thigh: 12, spread: 2, knee: 48 }); leg(b, 'l', { thigh: 4, spread: 2, knee: 38 });
    shouldersAt(b, V(0, top + 0.02, -0.27));
    palm(b, 'r', { p: V(-H.lift + 0.001, top + 0.12, 0.05), q: H.turn(V(-1, 0, 0), V(0, 0.8, 0.6)), pole: V(-1, -0.2, 0.1), wrist: -20 }, log);
    b.mirror('r', ['arm']);
    return still(b, log, { ...LATS, chest: 0.4, forearm: 0.4 }, [stand(false)]);
  },
  // Таз у перекладины, ноги уже уходят через неё
  's100664': (fig, log) => {
    const LOW = 1.75, b = new Body(fig, grip(fig)), hold = { r: { p: V(-0.29, LOW, 0), axis: OVER, pole: V(-0.7, -0.2, -0.7) } };
    shape(b, { pitch: -194, spine: [3, 3, 2, 1, 0], neck: 7, scapula: [0, -8] });
    both(b, { thigh: 46, spread: 1, knee: 4, foot: -40 });
    b.hipsAt(V(0, LOW + 0.02, 0.13));
    const part = b.patch('lap', /^(pelvis|thigh|spine_0[12])/);
    // перекладина ложится в сгиб бёдер
    for (let i = 0; i < 40; i++) { const { gap, where } = toLine(b.surface(part), V(-0.12, LOW, 0), V(0.12, LOW, 0)), n = V(0, LOW - where.y, -where.z).normalize(); b.shift.addScaledVector(n, (gap - BAR.r - 0.001) * 0.7); }
    reachAll(b, hold, log);
    return still(b, log, { latissimus_dorsi: 1, abs: 1, teres_major: 0.7, biceps: 0.6, iliacus: 0.6, psoas_major: 0.6, rectus_femoris: 0.4, triceps: 0.4, forearm: 0.4 }, [rig(LOW)], hold);
  },
  // Прямое тело вместе с руками ушло вперёд от отвеса
  's100667': (fig, log) => {
    const a = 30, b = new Body(fig, grip(fig)), hold = { r: { p: V(-0.27, BAR.height, 0), axis: OVER, pole: V(-1, 0, 0.1) } }, up = V(0, Math.cos(rad(a)), -Math.sin(rad(a)));
    shape(b, { pitch: -a - 2, spine: [1, 1, 1, 1, 0], neck: 2, scapula: [2, 0] });
    both(b, { thigh: 9, spread: 0.5, knee: 4, foot: -38 });
    shouldersAt(b, V(0, BAR.height, 0).addScaledVector(up, -0.55));
    settle(b, hold, { straight: 4, up, over: null }, log);
    return still(b, log, { latissimus_dorsi: 1, forearm: 0.9, teres_major: 0.7, abs: 0.6, trapezius_lower: 0.4, deltoid_posterior: 0.35 }, [stand(false)], hold);
  },
  // Низкая перекладина, пятки на скамье: тело — прямая линия, грудь у перекладины
  's100693': (fig, log) => {
    const H = 0.97, top = 0.43, b = new Body(fig, grip(fig)), hold = { r: { p: V(-0.31, H, 0), axis: OVER, pole: V(-0.7, -1, 0) } }, heel = b.patch('heel', /^foot_r/, (p) => p[2] < 0.07);
    const chest = b.patch('front', /^(spine|scapula|clavicle|pelvis)/, (p, n) => n[2] > 0);
    let y = 0.8;
    const lie = () => { b.pitch = root((p) => { shape(b, { pitch: p, spine: [-1, -1, -1, -2, -1], neck: 2, scapula: [-14, -6] }); both(b, { thigh: -1, spread: 1, knee: 2, foot: -8 }); shouldersAt(b, V(0, y, -0.15)); return b.gap(heel, Y, top) + 0.012; }, -80, -79, 1e-5); };
    for (let i = 0; i < 6; i++) { lie(); y += toLine(b.surface(chest), V(-0.15, H, 0), V(0.15, H, 0)).gap - BAR.r - 0.012; }
    lie();
    reachAll(b, hold, log);
    const z = b.joint('foot_r').z;
    log(`наклон ${b.pitch.toFixed(1)}°, пятки ${xyz(b.joint('foot_r'))}`);
    return still(b, log, { ...LATS, latissimus_dorsi: 0.9, rhomboids: 1, trapezius_middle: 1, deltoid_posterior: 0.7, abs: 0.25, gluteus_maximus: 0.35 }, [rig(H, 0.6, 0.42), { kind: 'bench', top, width: 0.29, length: 1.0, thick: 0.075, from: -0.5, alone: true, at: [0, round(z + 0.02), 90] }], hold);
  },
  // Кольца у плеч, ладони друг к другу
  's100708': (fig, log) => {
    const H = 2.75, r = 0.0155, y = 1.98, b = new Body(fig, grip(fig, r, 10)), hold = { r: { p: V(-0.21, y, 0.02), axis: V(0.25, 0, 1).normalize(), pole: V(-0.5, -1, 0.15) } };
    shape(b, { pitch: -13, spine: [-2, -3, -4, -4, -2], neck: -3, scapula: [-12, -6] });
    both(b, { thigh: -8, spread: 1, knee: 26 });
    shouldersAt(b, V(0, y - 0.1, -0.18));
    balanced(b, hold, { over: 0.02 }, log);
    return still(b, log, { ...LATS, ...BICEPS, forearm: 0.4 }, [rig(H, 0.56, 0.55, 0.02), ringsOf(b, r, H, { x: 0.23, z: 0.02 })], hold);
  },
  // Переход: плечи уже над кольцами, локти высоко сзади — отсюда руки выпрямляются
  's476': (fig, log) => {
    const H = 2.55, r = 0.0155, y = 1.5, b = new Body(fig, grip(fig, r, 14)), hold = { r: { p: V(-0.25, y, 0), axis: V(0.3, 0, -1).normalize(), pole: V(-0.15, 0.3, -1), wrist: -25, lim: { hand: [-75, 30] } } };
    shape(b, { pitch: 34, spine: [2, 2, 2, 2, 1], neck: -9, scapula: [-6, 4] });
    leg(b, 'r', { thigh: 24, spread: 2, knee: 42 }); leg(b, 'l', { thigh: 16, spread: 2, knee: 34 });
    shouldersAt(b, V(0, y + 0.17, 0.2));
    balanced(b, hold, {}, log);
    return still(b, log, { latissimus_dorsi: 1, triceps: 0.9, chest: 0.9, deltoid_anterior: 0.6, biceps: 0.6, teres_major: 0.6, trapezius_lower: 0.5, abs: 0.5, forearm: 0.5 }, [rig(H, 0.62, 0.55), ringsOf(b, r, H, { x: 0.4, z: 0, up: V(-0.5, 1, 0) })], hold);
  },
  // Руки перехватывают канат, колени подтянуты, канат зажат стопами
  's611': (fig, log) => {
    const r = 0.019, H = 2.6, b = new Body(fig, grip(fig, r, -25)), hold = { r: { p: V(0, 2.02, 0), axis: THUMB_UP, pole: V(-1, -0.6, 0.1) }, l: { p: V(0, 1.77, 0), axis: THUMB_UP, pole: V(0.6, -1, 0) } };
    shape(b, { pitch: 4, spine: [3, 3, 2, 1, 0], neck: -7, scapula: [2, 10], left: [2, -2] });
    shouldersAt(b, V(0, 1.62, -0.25));
    reachAll(b, hold, log);
    const legs = SIDES.map((s) => b.step(s, { x: 0.062, z: -0.045, y: b.hips().y - 0.5, yaw: 6, heel: 24, pole: V(s === 'r' ? -0.45 : 0.45, 0.2, 1) }));
    log(`колени ${legs.map((l) => l.knee.toFixed(0))}, таз ${xyz(b.hips())}`);
    return still(b, log, { latissimus_dorsi: 1, biceps: 0.9, brachialis: 0.8, forearm: 0.9, teres_major: 0.7, deltoid_posterior: 0.4, abs: 0.4, 'abductors': 0.5 }, [rig(H, 0.62, 0.55), { kind: 'climbrope', x: 0, z: 0, r, top: H - 0.06, low: 0.12, bar: BAR.r }], hold);
  },
  // Тело отклонено назад прямой линией, рукояти подтянуты к рёбрам, ремни натянуты
  's815': (fig, log) => {
    const H = 2.15, r = 0.0165, b = new Body(fig, grip(fig, r, 8)), heel = b.patch('heel', /^foot_r/, (q) => q[2] < 0.07);
    shape(b, { pitch: -46, spine: [-1, -1, -1, -2, -1], neck: 3, scapula: [-16, -4] });
    both(b, { thigh: 0, spread: 3, knee: 2, foot: 2 });
    b.shift.y -= b.gap(heel, Y, 0) + 0.003;
    const S = b.joint('upper_arm_r'), t = rad(b.pitch), A = V(0, H, S.z + 1.75), up = V(0, Math.cos(t), Math.sin(t)), front = V(0, -Math.sin(t), Math.cos(t));
    // локоть уходит вдоль рёбер назад, предплечье продолжает ремень
    const elbow = S.clone().addScaledVector(up, -0.235).addScaledVector(front, -0.12).setX(-0.25), p = elbow.clone(), J = V(0, 0, 0);
    for (let i = 0; i < 8; i++) { J.copy(A).lerp(V(0, p.y, p.z), 0.45); p.copy(elbow).addScaledVector(J.clone().sub(p).setX(0.12).normalize(), 0.325); }
    const d = J.clone().sub(p).setX(0).normalize(), hold = { r: { p, axis: V(0.25, -d.z, d.y).normalize(), pole: elbow.clone().sub(S.clone().add(p).multiplyScalar(0.5)) } };
    reachAll(b, hold, log);
    return still(b, log, { ...LATS, rhomboids: 1, trapezius_middle: 1, deltoid_posterior: 0.7, abs: 0.25 }, [rig(H, 0.62, 0.5, round(A.z)), { kind: 'loops', r, bar: BAR.r, anchor: A.toArray(), join: J.toArray(), hands: grips(b) }], hold);
  },
  // Тело сбоку от шеста, грудью к зрителю: верхняя рука тянет, нижняя толкает, колени у груди
  's100674': (fig, log) => {
    const r = 0.021, y = 1.2, b = new Body(fig, grip(fig, r, 30)), hold = { r: { p: V(-0.5, y - 0.46, 0), axis: THUMB_UP, pole: V(0, -0.2, -1), k: 40 }, l: { p: V(-0.5, y + 0.5, 0), axis: THUMB_UP, pole: V(0, 0.2, -1), k: 40 } };
    b.grasp(grip(fig, r, -15), ['l']);
    shape(b, { roll: -90, spine: [6, 6, 5, 4, 2], neck: 1, scapula: [6, 2], left: [2, 8] });
    both(b, { thigh: 118, spread: 0, knee: 128, foot: -30 });
    shouldersAt(b, V(0, y, 0));
    reachAll(b, hold, log);
    return still(b, log, { obliques: 1, abs: 0.8, latissimus_dorsi: 0.9, deltoid_lateral: 0.8, deltoid_anterior: 0.5, triceps: 0.5, forearm: 0.6 }, [{ kind: 'flagpole', x: -0.5, z: 0, r, height: 2.0 }], hold);
  },
  // Середина медленного опускания; под стопами — ступень, с которой запрыгивают в упор
  's100681': (fig, log) => {
    const res = dips(fig, log);
    return freeze(res, frameAt(res, 0.45), { gear: [...res.extra.gear, { kind: 'stepbox', top: 0.3, width: 0.5, depth: 0.36, at: [0, -0.42] }], levels: { ...res.extra.levels, triceps: 0.8, latissimus_dorsi: 0.3 } });
  },
  // Упор на брусьях, прямые ноги подняты чуть выше горизонтали
  's100706': (fig, log) => {
    const p = V(-DIP.width / 2, DIP.height - DIP.r, 0), b = new Body(fig, grip(fig, DIP.r, 28)), hold = { r: { p, axis: V(0, 0, -1), pole: V(-0.3, 0, -1), wrist: -25, lim: { hand: [-75, 25] } } };
    shape(b, { pitch: -16, spine: [6, 6, 5, 3, 1], neck: 0, scapula: [2, -10] });
    both(b, { thigh: 88, spread: 1, knee: 3, foot: -38 });
    shouldersAt(b, V(0, DIP.height + 0.55, -0.1));
    settle(b, hold, { straight: 5 }, log);
    return still(b, log, { abs: 1, iliacus: 0.8, psoas_major: 0.8, rectus_femoris: 0.7, triceps: 0.5, trapezius_lower: 0.4, latissimus_dorsi: 0.3 }, [{ kind: 'dipbars', height: DIP.height, width: DIP.width, length: DIP.length, z: 0.06, r: DIP.r }], hold);
  },
  // Уголок на низких опорах: таз и ноги на весу
  's100709': (fig, log) => {
    const r = 0.018, y = 0.2, x = 0.235, b = new Body(fig, grip(fig, r, 26)), hold = { r: { p: V(-x, y, 0), axis: V(0, 0, -1), pole: V(-0.3, 0, -1), wrist: -25, lim: { hand: [-75, 25] } } };
    shape(b, { pitch: -8, spine: [4, 4, 3, 2, 1], neck: -1, scapula: [2, -10] });
    both(b, { thigh: 84, spread: 1, knee: 3, foot: -38 });
    shouldersAt(b, V(0, y + 0.55, -0.1));
    settle(b, hold, { straight: 4 }, log);
    return still(b, log, { abs: 1, iliacus: 0.8, psoas_major: 0.8, triceps: 0.7, rectus_femoris: 0.7, trapezius_lower: 0.4, latissimus_dorsi: 0.35 }, [{ kind: 'parallettes', at: x, height: y, long: 0.4, r, z: 0 }], hold);
  },
  // Руки прямые, плечи впереди кистей, таз на высоте плеч, колени у груди, стопы на весу
  's100675': (fig, log) => {
    const b = new Body(fig), H = flat(fig, 78), p = V(-0.21, FLOOR + H.lift, 0);
    dress(b, H);
    shape(b, { pitch: 68, spine: [9, 9, 8, 6, 4], neck: [-10, -10, -9], scapula: [18, -4] });
    both(b, { thigh: 118, spread: 3, knee: 132, foot: -38 });
    shouldersAt(b, V(0, 0.5, 0.2));
    propped(b, { p, q: H.q, pole: V(-0.5, 0, -1), wrist: -80 }, { over: 0.01 }, log);
    return still(b, log, { deltoid_anterior: 1, chest: 0.8, abs: 0.8, serratus_anterior: 0.8, triceps: 0.6, trapezius_lower: 0.4, biceps: 0.35 }, [floorMat(-0.6, 0.75)]);
  },
  // Одна рука согнута, грудь над ней; другая прямая в стороне
  's100690': (fig, log) => {
    const b = new Body(fig), R = flat(fig, -12), L = flat(fig, 72), x = -0.2, yaw = -8, chest = b.patch('chest', /^(spine|scapula|clavicle|pelvis)/, (v, n) => n[2] > 0);
    dress(b, R);
    let y = 0.2;
    const lay = (p) => { shape(b, { pitch: p, yaw, spine: [-1, -2, -1, 0, 1], neck: -5, scapula: [-12, -4], left: [-8, 2] }); both(b, { thigh: 0, spread: 7, knee: 2, foot: 0, toes: 0 }); shouldersAt(b, V(x, y, 0)); };
    for (let i = 0; i < 4; i++) { lay(root((p) => { lay(p); return b.hips().y - (y - 0.035); }, 84, 83, 1e-5)); y += FLOOR + 0.045 - lowest(b, chest); }
    lay(root((p) => { lay(p); return b.hips().y - (y - 0.035); }, 84, 83, 1e-5));
    // носки: на таком расстоянии, чтобы ноги были почти прямыми
    for (const s of SIDES) {
      const a = b.joint('foot_' + s), side = s === 'r' ? -a.x : a.x, put = (z) => { const t = tiptoe(fig, { x: side, z, floor: FLOOR }).on(56); return b.legTo(s, s === 'r' ? { ...t, pole: DOWN } : { p: flip(t.p), q: flipQ(t.q), toes: flipQ(t.toes), pole: DOWN }); };
      let z = a.z, k;
      for (let i = 0; i < 30; i++) { k = put(z); if (k.miss > 0) z += 0.004 + k.miss / 1000; else if (k.knee > 5) z -= 0.002; else break; }
      log(`нога ${s}: колено ${k.knee.toFixed(0)}, не достаёт ${k.miss.toFixed(1)}`);
    }
    const S = SIDES.map((s) => b.joint('upper_arm_' + s)), d = reachOf(5);
    palm(b, 'r', { p: V(S[0].x - 0.16, FLOOR + R.lift, S[0].z - 0.14), q: R.q, pole: V(-0.7, 0.6, -0.8), wrist: -70 }, log);
    const l = V(0, FLOOR + L.lift, S[1].z - 0.05); l.x = S[1].x - 0.014 + Math.sqrt(d * d - (S[1].y - l.y) ** 2 - 0.05 ** 2);
    palm(b, 'l', { p: l, q: flipQ(L.q), pole: V(0, 0.3, -1), wrist: -60 }, log);
    return still(b, log, { 'chest@r': 1, 'triceps@r': 0.8, 'deltoid_anterior@r': 0.6, 'chest@l': 0.55, 'deltoid_anterior@l': 0.4, abs: 0.35 }, [floorMat(b.joint('toes_r').z - 0.12, b.joint('head').z + 0.28, 1.35)]);
  },
  // Садится на скамью на одной ноге; вторая прямая впереди, руки вытянуты для равновесия
  's100694': (fig, log) => {
    const top = 0.43, b = new Body(fig), H = openHand(fig, { spread: 1, curl: [8, 12, 10] }), seat = b.patch('sit', /^(pelvis|thigh)/, (p) => p[1] > 0.5 && p[1] < 1.0);
    dress(b, H);
    const foot = { x: 0.055, z: 0, yaw: 7 }, low = 0.572;
    shape(b, { pitch: 36, spine: [1, 1, 1, 0, 0], neck: -7, scapula: [6, 0] });
    leg(b, 'l', { thigh: 104, spread: 0, knee: 4, foot: 4, toes: 0 });
    b.hipsAt(V(0.03, low, -0.35));
    let k;
    for (let i = 0; i < 12; i++) {
      k = b.step('r', foot);
      for (const s of SIDES) b.aim(s, { u: V(s === 'r' ? -0.06 : 0.06, 0.06, 1).normalize(), m: V(0, 1, 0), bend: 8, twist: -60 });
      const c = b.com(); b.shift.z += b.arch(foot) - c.z; b.shift.x += (-0.055 - c.x) * 0.9;
    }
    k = b.step('r', foot);
    const z = b.hips().z;
    log(`колено ${k.knee.toFixed(0)}, таз ${xyz(b.hips())}, ягодицы ${lowest(b, seat).toFixed(3)}`);
    return still(b, log, { 'quadriceps@r': 1, 'gluteal@r': 0.9, 'hamstring@r': 0.4, 'abductors@r': 0.4, 'calves@r': 0.3, 'rectus_femoris@l': 0.4, abs: 0.3 }, [{ kind: 'bench', top, width: 0.29, length: 1.0, thick: 0.075, from: -0.5, alone: true, at: [0, round(z - 0.1), 90] }]);
  },
  // Колени чуть над полом: правая рука и левая нога впереди
  's100699': (fig, log) => {
    const b = new Body(fig), H = flat(fig, 6);
    dress(b, H);
    shape(b, { pitch: 88, spine: [0, 1, 1, 1, 0], neck: [-8, -8, -7], scapula: [6, -2] });
    shouldersAt(b, V(0, 0.525, 0.5));
    const hip = b.hips();
    const step = { r: { z: hip.z - 0.5, x: 0.11 }, l: { z: hip.z - 0.12, x: 0.11 } };
    for (const s of SIDES) { const t = tiptoe(fig, { ...step[s], floor: FLOOR }).on(s === 'r' ? 62 : 50), k = b.legTo(s, s === 'r' ? { ...t, pole: V(-0.1, -0.7, 1) } : { p: flip(t.p), q: flipQ(t.q), toes: flipQ(t.toes), pole: V(0.1, -0.7, 1) }); log(`нога ${s}: колено ${k.knee.toFixed(0)}° на высоте ${b.joint('shin_' + s).y.toFixed(2)}`); }
    const S = b.joint('upper_arm_r').z;
    palm(b, 'r', { p: V(-0.18, FLOOR + H.lift, S + 0.1), q: H.q, pole: V(-0.7, 0, -0.7), wrist: -60 }, log);
    palm(b, 'l', { p: V(0.18, FLOOR + H.lift, S - 0.13), q: flipQ(H.q), pole: V(0.7, 0, -0.7), wrist: -60 }, log);
    return still(b, log, { deltoid_anterior: 1, triceps: 0.6, abs: 0.9, quadriceps: 0.8, serratus_anterior: 0.6, gluteus_maximus: 0.4, chest: 0.35 }, [floorMat(hip.z - 0.65, S + 0.6, 0.75)]);
  },
  // Предплечья на коврике, тело прямое вверх ногами, пятки у стены
  's100723': (fig, log) => {
    const b = new Body(fig), H = flat(fig, 0), W = 0.5, E = V(-0.17, FLOOR + 0.04, 0), P = V(-0.165, FLOOR + H.lift, 0), heel = b.patch('heels', /^foot_/), arm = b.patch('fore', /^(forearm|radius|upper_arm)(_ease\d)?_r/, (p) => p[1] < 1.1), head = b.patch('skull', /^head/);
    dress(b, H);
    let k;
    const lay = (p) => { shape(b, { pitch: p, spine: [0, 0, 0, 0, -1], neck: [-9, -9, -8], scapula: [2, 14] }); both(b, { thigh: 0, spread: 1, knee: 2, foot: -20 }); const S = b.joint('upper_arm_r'); b.shift.y += E.y + Math.sqrt(0.2708 ** 2 - (S.x - E.x) ** 2 - 0.02 ** 2) - S.y; b.shift.z += 0.02 - S.z; };
    P.z = Math.sqrt(0.2476 ** 2 - (P.y - E.y) ** 2);
    const fit = () => lay(root((p) => { lay(p); return b.gap(heel, V(0, 0, -1), -W) + 0.002; }, -168, -167, 1e-5));
    fit();
    b.aimAt('r', P, V(0, -1, -0.6), -80);
    for (let i = 0; i < 5; i++) { k = forearm(b, 'r', { elbow: E, wrist: P, q: H.q }, { iters: 80 }); b.mirror('r', ['arm']); E.y -= b.gap(arm, Y, FLOOR) + 0.004; P.z = Math.sqrt(0.2476 ** 2 - (P.y - E.y) ** 2); fit(); }
    k = forearm(b, 'r', { elbow: E, wrist: P, q: H.q }, { iters: 80 }); b.mirror('r', ['arm']);
    log(`наклон ${b.pitch.toFixed(1)}°, ошибка ${k.error.toFixed(1)}, кисть довёрнута ${k.tilt.toFixed(0)}, голова над полом ${(b.gap(head, Y, FLOOR) * 100).toFixed(1)} см, локоть ${xyz(b.joint('forearm_r'))} надо ${xyz(E)}, ${b.text()}`);
    return still(b, log, { deltoid_anterior: 1, deltoid_lateral: 0.7, trapezius_upper: 0.8, abs: 0.7, triceps: 0.6, serratus_anterior: 0.6, gluteus_maximus: 0.3 }, [floorMat(-0.45, 0.48, 0.8), { kind: 'wall', z: W, width: 1.3, height: 2.1 }]);
  },
};

/** Кольца по хватам: x, z — где ремни висят на перекладине высоты H; up — куда от правой кисти смотрит кольцо (по умолчанию — к ремню). */
function ringsOf(b, r, H, { x, z, up }) {
  return { kind: 'rings', r, size: 0.1, bar: BAR.r, rings: grips(b).map((g, i) => { const top = V(i ? x : -x, H, z); return { ...g, top: top.toArray(), up: (up ? (i ? flip(up) : up) : top.clone().sub(V(...g.at))).toArray() }; }) };
}
