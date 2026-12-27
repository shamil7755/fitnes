// Отжимания с пола: со сдвигом в стороны, на одной руке, на трёх точках, узко и широко, на пальцах, с отрывом рук, «часы», русские, индийские, с поворотом, одними лопатками.
import { MAT, Prone, SPINE, V, ahead, clock, cm, ease, elbow, film, fingertips, inner, lerp, level, mirrored, palm, placed, press, rad, spin, stride, underHand, xyz } from './lib/pushfloor.mjs';
import { deg, round } from './lib/kit.mjs';
import { armTo, bones } from './lib/flow-limbs.mjs';
import { between, near, stand, tune, wave } from './lib/pushfloor-flow.mjs';
import { hop } from './lib/pushfloor-hop.mjs';
import { armPart, lowest } from './lib/prone.mjs';
import { mat } from './lib/pushups.mjs';
import { twoHands } from './lib/deadbug-prone.mjs';
import { openSide } from './lib/deadbug-side.mjs';
import { F } from './lib/yoga-floor.mjs';
import { backHand } from './lib/still-chest.mjs';

const WORK = { chest: 1, triceps: 0.5, deltoid_anterior: 0.5, abs: 0.25 }, BLADES = [-13, 8]; // лопатки сведены внизу и разведены вверху
const NARROW = [-12, 15]; // ладони ближе плеч: вверху лопатки разведены сильнее, иначе руки вдавливаются в грудь
const TOP = 1.273, LOW = 1.287; // насколько плечи впереди носков вверху и внизу
/** Вторая половина повтора — то же самое в другую сторону. */
const both = (fig) => (frames) => [...frames, ...frames.map((f) => mirrored(fig, f))];
/** Повтор, в котором после отрезка в seconds всё продолжается уже в другую сторону (дальше записано в отражённом виде), а потом повторяется наоборот. */
const swap = (fig, seconds, fps = 15) => (frames) => { const n = Math.round(seconds * fps), a = frames.slice(0, n), c = frames.slice(n), flip = (l) => l.map((f) => mirrored(fig, f)); return [...a, ...flip(c), ...flip(a), ...c]; };
/** Печатает позу под именем. */
const note = (log, b, name) => log(`${name}: ${b.text()}`);

export const moves = {
  // Из верхней точки по косой вниз к одной ладони, обратно вверх через середину и к другой
  'n364': (fig, log) => {
    const H = palm(fig, log, 12), b = new Prone(fig, { hand: H, feet: { x: 0.11 } }), spot = placed(H, 0.38, 1.115), far = 0.16;
    const how = { straight: elbow(40), bent: elbow(38, 0.75) }, body = (at, u, w) => { b.blades(lerp(...BLADES, u)); b.lay({ at, twist: -w * 4 }); };
    const top = level(b, (at) => body(at, 1, 0), { z: 1.262, spot, bend: 7 }), low = level(b, (at) => body(at, 0, -1), { x: -far, z: 1.292, gap: 0.045 });
    // e: 0 — вверху посередине, 1 — внизу сбоку; w — сторона: −1 — правая
    const pose = (e, w) => { const at = top.clone().lerp(low, e); at.x = low.x * -w * e; body(at, 1 - e, w * e); b.props(spot, how); };
    const time = clock([['touch', 0.25], ['up', 1.25], ['top', 0.2], ['down', 1.7]], { half: true });
    for (const e of [0, 0.25, 0.5, 0.75, 1]) { pose(e, -1); note(log, b, e); }
    return film(b, log, {
      dur: time.total, phases: time.phases, rest: both(fig), levels: { ...WORK, obliques: 0.25 },
      pose: (t) => { const k = time.k(t); pose(k.id === 'touch' ? 1 : k.id === 'top' ? 0 : k.id === 'up' ? 1 - ease(k.x, 0, 1) : ease(k.x, 0, 1), k.id === 'down' ? 1 : -1); },
      gear: () => { pose(0, -1); return [mat(b, { from: -0.12, width: 1.06 })]; },
    });
  },

  // Сначала тело уходит вбок, грудь — над ладонью, потом отжимание, возврат в середину и то же в другую сторону
  'n1032': (fig, log) => {
    const H = palm(fig, log, 8), b = new Prone(fig, { hand: H, feet: { x: 0.11 } }), spot = placed(H, 0.29, 1.095), far = 0.13;
    const how = { straight: elbow(26), bent: elbow(24, 0.75) }, body = (at, u, w) => { b.blades(lerp(...BLADES, u)); b.lay({ at, twist: -w * 3 }); };
    const top = level(b, (at) => body(at, 1, 0), { z: 1.255, spot, bend: 7 }), over = level(b, (at) => body(at, 0.9, -1), { x: -far, z: 1.255, s: 'l', spot, bend: 9 }), low = level(b, (at) => body(at, 0, -1), { x: -far, z: 1.29, gap: 0.04 });
    log(`вверху плечи на высоте ${cm(top.y)}, сбоку ${cm(over.y)}, внизу ${cm(low.y)}`);
    // e — насколько тело сбоку, u — насколько вверху
    const pose = (e, u, w) => { const y = lerp(low.y, lerp(top.y, over.y, e), u), at = V(w * far * e, y, lerp(low.z, top.z, u)); body(at, u, w * e); b.props(spot, how); };
    const time = clock([['touch', 0.2], ['up', 1.25], ['back', 0.6], ['top', 0.25], ['shift', 0.7], ['down', 1.6]], { half: true });
    for (const [e, u] of [[1, 0], [1, 0.5], [1, 1], [0.5, 1], [0, 1]]) { pose(e, u, -1); note(log, b, `${e} ${u}`); }
    return film(b, log, {
      dur: time.total, phases: time.phases, rest: both(fig), levels: { ...WORK, obliques: 0.25 },
      pose: (t) => { const T = time.k(t).t, back = ease(T, 1.25, 2.1), out = ease(T, 2.25, 3.15); pose(T < 2.2 ? 1 - back : out, ease(T, 0.2, 1.6) - ease(T, 2.95, 4.6), T < 2.2 ? -1 : 1); },
      gear: () => { pose(0, 1, -1); return [mat(b, { from: -0.12, width: 0.92 })]; },
    });
  },

  // Опора — правая ладонь под плечом и широко расставленные носки, левая рука за спиной
  'n682': (fig, log) => {
    const H = palm(fig, log, -4), b = new Prone(fig, { hand: H, feet: { x: 0.4, yaw: 2 } }), side = -0.055, zs = [ahead(b, 0.24, 52, side), ahead(b, 0.55, 66, side)], spot = placed(H, 0.17, zs[0] - 0.19);
    log(`плечи впереди носков: внизу ${cm(zs[0])}, вверху ${cm(zs[1])}`);
    const how = { straight: elbow(38), bent: elbow(30, 0.75) }, body = (at, u) => { b.arm.r.protraction = lerp(...NARROW, u); b.lay({ at, twist: lerp(1, 0, u), knee: 3 }); };
    const top = level(b, (at) => body(at, 1), { x: side, z: zs[1], spot, bend: 7 }), low = level(b, (at) => body(at, 0), { x: side, z: zs[0], gap: 0.06 });
    body(top, 1); b.arm.l.elevation = -4; b.arm.l.protraction = 0;
    backHand(b, 'l', log);
    const pose = (u) => { body(low.clone().lerp(top, u), u); b.prop('r', spot, how); };
    for (const u of [0, 0.5, 1]) { pose(u); note(log, b, u); log(`центр тяжести внутри опоры на ${b.balance(b.standing()).toFixed(1)} см`); }
    const time = clock([['touch', 0.2], ['up', 1.5], ['top', 0.5], ['down', 2.2]]);
    return film(b, log, {
      dur: time.total, phases: time.phases, levels: { 'chest@r': 1, 'triceps@r': 0.6, 'deltoid_anterior@r': 0.55, abs: 0.3, obliques: 0.3 },
      pose: (t) => { const k = time.k(t); pose(k.id === 'touch' ? 0 : k.id === 'top' ? 1 : k.id === 'up' ? ease(k.x, 0, 1) : 1 - ease(k.x, 0, 1)); },
      gear: () => { pose(1); return [mat(b, { from: -0.12 })]; },
    });
  },

  // Стопа поднята, носок смотрит вниз: опора — две ладони и одна стопа. Потом — другая нога
  'n1189': (fig, log) => {
    const H = palm(fig, log, 8), b = new Prone(fig, { hand: H, feet: { x: 0.125 } }), spot = placed(H, 0.29, 1.142);
    const body = (at, u, up) => { b.blades(lerp(...BLADES, u)); b.lay({ at, raise: { r: up }, high: 0.085, point: 80 }); };
    const top = level(b, (at) => body(at, 1, 0), { z: TOP, spot, bend: 7 }), low = level(b, (at) => body(at, 0, 1), { z: LOW, gap: 0.04 });
    const pose = (u, up) => { body(low.clone().lerp(top, u), u, up); b.props(spot); };
    for (const [u, up] of [[0, 1], [0.5, 1], [1, 1], [1, 0]]) { pose(u, up); note(log, b, `${u} ${up}`); }
    const time = clock([['touch', 0.2], ['up', 1.25], ['lower', 0.6], ['top', 0.2], ['lift', 0.6], ['down', 1.8]], { half: true });
    // после паузы вверху поднимается уже другая нога: её половина повтора — отражение этой, поэтому здесь её подъём пишется в отражённом виде
    return film(b, log, {
      dur: time.total, phases: time.phases, levels: { ...WORK, abs: 0.35, gluteus_maximus: 0.3 },
      pose: (t) => { const k = time.k(t); pose(k.id === 'touch' ? 0 : k.id === 'up' ? ease(k.x, 0, 1) : k.id === 'down' ? 1 - ease(k.x, 0, 1) : 1, k.id === 'lower' ? 1 - ease(k.x, 0, 1) : k.id === 'top' ? 0 : k.id === 'lift' ? ease(k.x, 0, 1) : 1); },
      rest: swap(fig, 0.2 + 1.25 + 0.6 + 0.2 / 2),
      gear: () => { pose(1, 0); return [mat(b, { from: -0.12 })]; },
    });
  },

  // Широкое отжимание, ладони по очереди переступают под грудь, узкое отжимание, ладони возвращаются
  'n574': (fig, log) => {
    const W = palm(fig, log, 20), N = palm(fig, log, 2), b = new Prone(fig, { hand: W, feet: { x: 0.12 } }), wide = placed(W, 0.44, 1.225), slim = placed(N, 0.17, 1.105);
    const how = { wide: { straight: elbow(52), bent: elbow(66, 0.75) }, slim: { straight: elbow(14), bent: elbow(16, 0.75) } };
    const body = (at, u) => { b.blades(lerp(...BLADES, u)); b.lay({ at }); };
    const lows = level(b, (at) => body(at, 0), { z: LOW, gap: 0.04 }), tops = { wide: level(b, (at) => body(at, 1), { z: TOP, spot: wide, bend: 8 }), slim: level(b, (at) => body(at, 1), { z: TOP, spot: slim, bend: 8 }) };
    log(`плечи вверху: широко ${cm(tops.wide.y)}, узко ${cm(tops.slim.y)}, внизу ${cm(lows.y)}`);
    const mixed = (a, c, k) => ({ straight: a.straight.clone().lerp(c.straight, k), bent: a.bent.clone().lerp(c.bent, k) });
    // r и l — где ладони: 0 — широко, 1 — узко; u — высота; m — вверху плечи на высоте широкой (0) или узкой (1) постановки; side — сдвиг тела к опорной руке
    const pose = ({ r, l }, u, m = r, side = 0) => {
      const at = lows.clone().lerp(tops.wide.clone().lerp(tops.slim, m), u);
      at.x = side;
      body(at, u);
      b.prop('r', stride(wide, slim, r, { high: 0.036 }), mixed(how.wide, how.slim, ease(r, 0, 1))); b.prop('l', stride(wide, slim, l, { high: 0.036 }), mixed(how.wide, how.slim, ease(l, 0, 1)));
    };
    const step = (x, a, c) => Math.min(1, Math.max(0, (x - a) / (c - a)));
    // первой шагает правая, тело — над левой, потом наоборот; пока одна ладонь стоит широко, плечи не поднимаются, а локти чуть согнуты: у прямой руки локоть дёргался бы
    const walk = (x) => pose({ r: step(x, 0.05, 0.48), l: step(x, 0.52, 0.95) }, 1 - 0.13 * (ease(x, 0, 0.22) - ease(x, 0.72, 1)), ease(x, 0.52, 1), 0.06 * (ease(x, 0, 0.26) - 2 * ease(x, 0.34, 0.7) + ease(x, 0.76, 1)));
    const time = clock([['touch', 0.2], ['up', 1.2], ['top', 0.25], ['in', 1.6], ['top', 0.25], ['down', 1.6], ['touch', 0.2], ['up', 1.2], ['top', 0.25], ['out', 1.6], ['top', 0.25], ['down', 1.6]]);
    for (const k of [0, 1]) { pose({ r: k, l: k }, 0); note(log, b, `${k ? 'узко' : 'широко'} внизу`); }
    for (const x of [0, 0.26, 0.5, 0.74, 1]) { walk(x); note(log, b, `шаги ${x}`); }
    return film(b, log, {
      dur: time.total, phases: time.phases, levels: { ...WORK, triceps: 0.6 },
      pose: (t) => {
        const k = time.k(t), slimNow = k.i > 3 && k.i < 9 ? 1 : 0, u = k.id === 'touch' ? 0 : k.id === 'up' ? ease(k.x, 0, 1) : k.id === 'down' ? 1 - ease(k.x, 0, 1) : 1;
        if (k.id === 'in') walk(k.x); else if (k.id === 'out') walk(1 - k.x); else pose({ r: slimNow, l: slimNow }, u);
      },
      gear: () => { pose({ r: 0, l: 0 }, 1); return [mat(b, { from: -0.12, width: 1.2 }), { kind: 'palmmarks', y: MAT, at: [[wide, 20], [slim, 2]].map(([s, yaw]) => { const c = s.p.clone().addScaledVector(s.ahead, 0.082); return [round(c.x), round(c.z), yaw]; }) }]; },
    });
  },

  // Ладони рядом, почти касаются друг друга; локти идут назад вдоль тела
  'n1141': (fig, log) => {
    const H = palm(fig, log, -16, { spread: 1 }), b = new Prone(fig, { hand: H }), half = inner(fig, H) + 0.003;
    log(`запястья в ${cm(half)} см от середины`);
    return press(b, log, {
      spot: placed(H, half, 1.087), gap: 0.055, how: { straight: elbow(42), bent: elbow(39, 0.75) }, blades: NARROW, levels: { triceps: 1, chest: 0.6, deltoid_anterior: 0.5, abs: 0.2 },
      time: [['down', 2.1], ['touch', 0.2], ['up', 1.1], ['top', 0.5]], gear: (o) => [mat(o, { from: -0.12 })],
    });
  },

  // Опора — кончики широко расставленных пальцев, ладони над полом
  'n1194': (fig, log) => {
    const H = fingertips(fig, log), b = new Prone(fig, { hand: H });
    return press(b, log, {
      spot: placed(H, 0.27, 1.14), gap: 0.045, how: { straight: elbow(34), bent: elbow(40, 0.75) }, levels: { ...WORK, forearm: 0.6 },
      time: [['down', 2.2], ['touch', 0.2], ['up', 1.4], ['top', 0.5]], gear: (o) => [mat(o, { from: -0.12 })],
    });
  },

  // Ладони у пояса, пальцы наружу: плечи всё время далеко впереди кистей
  'n1229': (fig, log) => {
    const H = palm(fig, log, 62, { spread: 5 }), b = new Prone(fig, { hand: H });
    return press(b, log, {
      spot: placed(H, 0.21, 1.012), z: [1.3, 1.295], how: { straight: elbow(20), bent: elbow(14, 0.75) }, blades: [-6, 14], lay: (u) => ({ line: lerp(1.5, 3, u) }),
      levels: { chest: 1, deltoid_anterior: 0.9, triceps: 0.5, abs: 0.3 }, time: [['down', 2.2], ['touch', 0.2], ['up', 1.4], ['top', 0.5]], gear: (o) => [mat(o, { from: -0.12 })],
    });
  },

  // Руки прямые, двигаются только лопатки: грудь опускается между плечами и поднимается обратно
  'n1681': (fig, log) => {
    const H = palm(fig, log, 6), b = new Prone(fig, { hand: H, feet: { x: 0.09 } }), spot = placed(H, 0.24, 1.165), how = { straight: elbow(35), bent: elbow(35) };
    const ends = [-16, 22], pose = (u) => { b.blades(lerp(...ends, u)); b.spine = { flexion: [-1, -2, lerp(-2, 1, u), lerp(-2.5, 3, u), lerp(-1.5, 3, u)] }; level(b, (at) => b.lay({ at }), { z: 1.25, spot, bend: 4 }); b.props(spot, how); };
    for (const u of [0, 0.5, 1]) { pose(u); note(log, b, u); }
    const time = clock([['touch', 0.4], ['up', 1.3], ['top', 0.5], ['down', 1.5]]);
    return film(b, log, {
      dur: time.total, phases: time.phases, levels: { chest: 1, deltoid_anterior: 0.45, serratus_anterior: 0.35, triceps: 0.2, abs: 0.2 },
      pose: (t) => { const k = time.k(t); pose(k.id === 'touch' ? 0 : k.id === 'top' ? 1 : k.id === 'up' ? ease(k.x, 0, 1) : 1 - ease(k.x, 0, 1)); },
      gear: () => { pose(1); return [mat(b, { from: -0.12 })]; },
    });
  },

  // Толчок такой сильный, что ладони отрываются от пола; приземление — на согнутые руки и сразу вниз
  'n1625': (fig, log) => {
    const H = palm(fig, log, 8);
    return hop(fig, log, {
      hand: H, spot: placed(H, 0.29, 1.142), fps: 30, frames: [10, 16, 3, 14, 8], how: { straight: elbow(38), bent: elbow(45, 0.75) },
      levels: { ...WORK, triceps: 0.6, deltoid_anterior: 0.6, abs: 0.3 }, gear: (b) => [mat(b, { from: -0.12 })],
    });
  },

  // То же, но в полёте тело поворачивается на один час: двенадцать прыжков — полный круг
  'n170': (fig, log) => {
    const H = palm(fig, log, 8), center = 0.62;
    return hop(fig, log, {
      hand: H, spot: placed(H, 0.27, 1.142), fps: 15, frames: [5, 9, 2, 8, 4], how: { straight: elbow(36), bent: elbow(45, 0.75) }, swing: -30, center, limp: [9, 0, 0],
      levels: { ...WORK, triceps: 0.6, deltoid_anterior: 0.6, abs: 0.3, obliques: 0.25 }, gear: () => [{ kind: 'clockmat', r: 1.06, thick: MAT, z: center }],
    });
  },

  // «Собака мордой вниз» → нырок грудью у пола → прогиб на прямых руках → планка → обычное отжимание → снова «собака»
  'n1137': (fig, log) => {
    const H = palm(fig, log, 8), b = new Prone(fig, { hand: H, feet: { x: 0.15 } }), spot = placed(H, 0.25, 1.142), how = { straight: elbow(30), bent: elbow(28, 0.45) };
    const dog = { line: 100, elbow: 6, phi: 44, spine: [1, 2, 2, 0, -2], neck: [6, 6, 4], blades: 4 }, plank = { line: 1.5, elbow: 7, phi: 68, spine: SPINE, neck: [-4, -4, -4], blades: 8 };
    return wave(b, log, {
      spot, how, levels: { chest: 1, deltoid_anterior: 0.9, triceps: 0.5, erector_spinae: 0.3, abs: 0.25 },
      phases: [['dog', 0.3], ['dive', 1.9], ['cobra', 0.6], ['plank', 0.8], ['down', 1.1], ['touch', 0.2], ['up', 0.9], ['back', 1.1], ['dog', 0.2]],
      keys: [
        { id: 'собака', t: 0, ...dog }, { t: 0.3, ...dog },
        { id: 'нырок', t: 0.95, line: 62, elbow: 78, phi: 50, neck: [0, 0, 0], blades: -4 },
        { id: 'низ', t: 1.45, line: 26, elbow: 108, phi: 58, spine: [-2, -3, -3, -3, -3], neck: [-9, -9, -8], blades: -10 },
        { id: 'прогиб', t: 2.3, line: -26, elbow: 8, phi: 74, spine: [-9, -9, -8, -6, -4], neck: [-9, -9, -8], blades: 0 }, { t: 2.65, line: -26, elbow: 8, phi: 74, spine: [-9, -9, -8, -6, -4], neck: [-9, -9, -8], blades: 0 },
        { id: 'планка', t: 3.6, ...plank }, { id: 'внизу', t: 4.75, line: 1.5, elbow: 102, phi: 52, spine: SPINE, neck: [-4, -4, -4], blades: -13 }, { t: 4.9, line: 1.5, elbow: 102, phi: 52, spine: SPINE, neck: [-4, -4, -4], blades: -13 },
        { id: 'вверху', t: 5.75, ...plank }, { id: 'снова собака', t: 6.95, ...dog },
      ],
      gear: () => [{ kind: 'mat', width: 0.9, length: 1.95, thick: MAT, z: 0.78 }],
    });
  },

  // Отжался вниз → тело ушло назад, предплечья легли на пол, колени чуть согнулись → вперёд у самого пола → вверх
  'n1626': (fig, log) => {
    const H = palm(fig, log, 8), b = new Prone(fig, { hand: H, feet: { x: 0.1 } }), spot = placed(H, 0.24, 1.29);
    const under = (o) => lowest(o, armPart(o, 'r')) - o.floor;
    const top = { line: 1.5, knee: 3, elbow: 7, tuck: 28, phi: 70, spine: SPINE, neck: [-4, -4, -4], blades: 8 };
    const low = tune(b, { ...top, id: 'внизу', elbow: 112, tuck: 16, phi: 61, blades: -13 }, ['elbow'], (o) => [(o.gapOf() - 0.05) * 100], spot);
    // предплечье лежит на коврике, локоть — за ладонью, колено — в 10 см от пола: по этим трём условиям находятся излом в тазу, сгиб коленей и направление локтей
    const rest = tune(b, { ...top, id: 'на предплечьях', line: 37, knee: 48, elbow: 106, tuck: 2, phi: 52, spine: [2, 2, 1, 0, 0], neck: [-9, -8, -7], blades: -2 }, ['line', 'knee', 'tuck'], (o) => [(under(o) + 0.004) * 100, (o.joint('shin_r').y - 0.1) * 100, (o.joint('forearm_r').x + 0.255) * 100], spot);
    log(`внизу локоть ${low.elbow.toFixed(0)}°; на предплечьях излом ${rest.line.toFixed(0)}°, колени ${rest.knee.toFixed(0)}°, локти на ${rest.tuck.toFixed(0)}°`);
    // по пути вперёд и назад локти поднимаются и опускаются ровно: без промежуточных поз предплечья сначала проваливались бы в пол
    const h = [rest, low].map((k) => { near(b, k, spot); return b.joint('forearm_r').y; }), way = [0.22, 0.5, 0.78].map((x) => ({ ...tune(b, { ...between(rest, low, x), id: `доля ${x}` }, ['elbow'], (o) => [(o.joint('forearm_r').y - lerp(...h, x)) * 100], spot), x }));
    return wave(b, log, {
      spot, levels: WORK, watch: (o) => `предплечье над ковриком ${cm(under(o))}`,
      phases: [['rest', 0.25], ['forward', 0.9], ['up', 1.2], ['top', 0.4], ['down', 1.7], ['touch', 0.2], ['back', 0.9], ['rest', 0.25]],
      keys: [{ ...rest, t: 0 }, { ...rest, t: 0.25 }, ...way.map(({ x, ...k }) => ({ ...k, t: 0.25 + 0.9 * x })), { ...low, t: 1.15 }, { ...top, id: 'вверху', t: 2.35 }, { ...top, t: 2.75 }, { ...low, t: 4.45 }, { ...low, t: 4.65 }, ...way.map(({ x, ...k }) => ({ ...k, t: 5.55 - 0.9 * x })).reverse(), { ...rest, t: 5.55 }],
      gear: (o) => [mat(o, { from: -0.12 })],
    });
  },

  // Подошвы упираются в стену: отжался вниз → откатился назад в низкий присед, колени над самым полом → бросок вперёд в упор
  'n1679': (fig, log) => {
    const H = palm(fig, log, 8), b = new Prone(fig, { hand: H, feet: { x: 0.1 } }), spot = placed(H, 0.24, 1.18), foot = /^(foot|toes)_r/, KNEE = 0.1;
    const behind = (from, to) => { const P = b.surface(b.patch('стопа r', foot)); let z = Infinity; for (let i = 0; i < P.length; i += 3) if (P[i + 1] > from && P[i + 1] < to) z = Math.min(z, P[i + 2]); return z; };
    const top = { line: 1.5, knee: 3, elbow: 7, tuck: 32, phi: 80, spine: SPINE, neck: [-4, -4, -4], blades: 8 };
    // подушечка стопы — у плинтуса, пятка — у самой стены: плинтус толще стены на 14 мм
    const { phi } = tune(b, { ...top, id: 'стопы у стены' }, ['phi'], () => [(behind(0.17, 0.4) - behind(0.02, 0.07) + 0.014) * 100], spot), wall = behind(0.17, 0.4);
    const plank = { ...top, phi }, low = tune(b, { ...plank, id: 'внизу', elbow: 102, tuck: 36, blades: -13 }, ['elbow'], (o) => [(o.gapOf() - 0.045) * 100], spot);
    const back = tune(b, { ...plank, id: 'присед', line: 76, knee: 121, elbow: 11, tuck: 24, spine: [3, 4, 4, 2, 1], neck: [-10, -9, -8], blades: 4 }, ['line'], (o) => [(o.joint('shin_r').y - KNEE) * 100], spot);
    log(`подошвы под углом ${phi.toFixed(1)}°, стена на ${cm(wall)}; внизу локоть ${low.elbow.toFixed(0)}°; в приседе излом ${back.line.toFixed(0)}°`);
    return wave(b, log, {
      spot, fps: 30, levels: { ...WORK, quadriceps: 0.35, abs: 0.35 }, watch: (o) => `голень над ковриком ${cm(o.gap(o.patch('голень r', /^(shin|patella)_r/), V(0, 1, 0), o.floor))}`,
      phases: [['low', 0.25], ['forward', 0.6], ['top', 0.3], ['down', 1.5], ['touch', 0.15], ['back', 1.2], ['low', 0.2]],
      keys: [{ ...back, t: 0 }, { ...back, t: 0.25 }, { ...plank, id: 'упор', t: 0.85 }, { ...plank, t: 1.15 }, { ...low, t: 2.65 }, { ...low, t: 2.8 }, { ...back, t: 4 }],
      gear: (o) => { stand(o, plank, spot); return [{ kind: 'wall', z: round(wall - 0.001), turn: 180, width: 1.05, height: 0.95 }, mat(o, { from: wall + 0.014 })]; },
    });
  },

  // Отжимание → вес на одну ладонь, тело целиком поворачивается боком, другая рука — вверх → обратно в упор; потом в другую сторону
  'n1107': (fig, log) => {
    const H = palm(fig, log, 6), hands = twoHands(fig, null), bend = 4, b = new Prone(fig, { hand: H, feet: { x: 0.055, yaw: 0 }, floor: F, neck: -3 }), how = { straight: elbow(30), bent: elbow(28, 0.75) };
    const body = (at, u) => { b.spine = { flexion: SPINE }; b.neck = { flexion: -3 }; b.blades(lerp(-13, 9, u), -4); b.fingers.r = b.fingers.l = H.fingers; b.lay({ at }); }, spot = placed(H, 0.22, 1.262, F), down = ahead(b, 0.23, 72);
    // вверху плечи ровно над ладонями: из такого упора тело и поворачивается; вниз оно идёт вокруг носков
    let top, z = 1.262;
    for (let i = 0; i < 3; i++) { top = level(b, (at) => body(at, 1), { z, spot, bend }); z += spot.p.z - b.joint('upper_arm_r').z; }
    const low = level(b, (at) => body(at, 0), { z: down, gap: 0.045 }), press = (u) => { delete b.turn; body(low.clone().lerp(top, u), u); b.props(spot, how); };
    for (const u of [0, 0.5, 1]) { press(u); note(log, b, u); }
    const place = openSide({ b, hands, palm: spot, pole: how.straight }, log, { spine: SPINE, bend }), rolled = b.turn, span = (e) => bones(fig, 'arm', 'r').span(e), above = hands.soft.turn(V(1, 0, 0.1).normalize(), V(0, 1, 0));
    // свободная рука почти прямая: сначала её поднимает само тело, потом она идёт через сторону груди отвесно вверх, в одну линию с опорной; кисть распрямляется, когда она уже высоко
    const side = (x) => {
      const u = Math.min(1, Math.max(0, x));
      b.turn = rolled; place(u, 0);
      const from = (S) => { const d = spot.p.clone().sub(S); return { d, a: Math.atan2(-d.x, -d.y) }; }, lift = (a) => deg(Math.PI - a) * u ** 1.6, ground = from(b.joint('upper_arm_r')).a, R = spin(V(0, 0, -1), lift(ground)), end = spin(V(0, 0, -1), lift(ground) - deg(Math.PI - ground)).multiply(above);
      armTo(b, 'r', {
        p: (S) => { const { d, a } = from(S), n = d.length(), t = a + rad(lift(a)), flat = lerp(Math.hypot(d.x, d.y) / n, 1, u); return V(-Math.sin(t) * flat, -Math.cos(t) * flat, (d.z / n) * (1 - u)).multiplyScalar(Math.min(n, span(bend + 14 * (4 * u * (1 - u)) ** 0.6))).add(S); },
        q: u > 0 ? R.multiply(spot.q.clone()).slerp(end, ease(u, 0.06, 0.6)) : spot.q, pole: how.straight.clone().lerp(V(0.35, -0.2, -0.9), u),
      }, { straight: -8 });
    };
    { press(1); const a = b.world().map((m) => m.clone()); side(0); const c = b.world(); log(`стык поворота с упором — ${(Math.max(...a.map((m, i) => Math.hypot(...[12, 13, 14].map((k) => m.elements[k] - c[i].elements[k])))) * 1000).toFixed(1)} мм`); }
    for (const u of [0.1, 0.2, 0.35, 0.6, 1]) { side(u); log(`поворот ${u}: свободная кисть ${xyz(b.joint('hand_r'))}, над ковриком ${cm(underHand(b, 'r'))} см, ${b.text().split('\n')[1].trim()}`); }
    const time = clock([['hold', 0.8], ['back', 1.6], ['top', 0.2], ['down', 1.6], ['touch', 0.2], ['up', 1.2], ['top', 0.2], ['turn', 1.6]], { first: 0.4, half: true });
    return film(b, log, {
      dur: time.total, phases: time.phases, rest: swap(fig, 0.4 + 1.6 + 0.2 + 1.6 + 0.2 + 1.2), levels: { ...WORK, abs: 0.45, obliques: 0.45 },
      pose: (t) => {
        const k = time.k(t), e = ease(k.x, 0, 1);
        if (['hold', 'back', 'turn'].includes(k.id)) side(k.id === 'hold' ? 1 : k.id === 'back' ? 1 - e : e); else press(k.id === 'touch' ? 0 : k.id === 'top' ? 1 : k.id === 'up' ? e : 1 - e);
      },
      gear: () => { press(1); return [{ ...mat(b, { from: -0.14, width: 0.9 }), thick: F }]; },
    });
  },
};
