// Ягодицы, поясница и задняя поверхность бедра без больших тренажёров: мостики, гиперэкстензия, «супермен», тяга на одной ноге, нордические сгибания.
import { V, deg, lerp, rad, round, s5, tempo } from './lib/kit.mjs';
import { kneeling } from './lib/base.mjs';
import { Body, SIDES, X, Y, Z, along, at, cm, elbowTo, flip, flipQ, spin } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { dress, openHand, planted } from './lib/hands.mjs';
import { OVER, span } from './lib/hang.mjs';
import { press } from './lib/row.mjs';
import { LOOSE, crossArms } from './lib/posterior-arms.mjs';
import { minimize, root } from './lib/solve.mjs';

/** Коврик: толщина — как у отжиманий, длина — по росту лежащего. */
export const MAT = { width: 0.78, length: 1.74, thick: 0.012 };
const mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
const say = (p) => p.toArray().map(cm).join(' ');
/** Корень возрастающей функции между lo и hi: делением пополам, поэтому не срывается. */
const bisect = (f, lo, hi, n = 22) => { for (let i = 0; i < n; i++) { const m = (lo + hi) / 2; if (f(m) > 0) hi = m; else lo = m; } return (lo + hi) / 2; };

/**
 * Мостик лёжа: лопатки и затылок лежат на коврике, стопы стоят, таз поднимается, пока плечи, таз и колени не станут одной линией.
 * Плечевые суставы — в z = 0, голова — к −z. spine — [внизу, наверху]; hands(b, u) ставит руки и возвращает { tracks, at }.
 */
function bridge(fig, log, b, { feet, spine, sink = { back: 0.004, head: 0.003, hips: 0.004 }, girdle, hands, rhythm, levels, gear }) {
  const T = MAT.thick;
  const back = b.patch('upper', /^(spine_0[2345]|scapula|clavicle)/, (p, n) => n[2] < -0.2 && p[1] > 1.05);
  const nape = b.patch('nape', /^(head|neck)/, (p, n) => n[2] < -0.1), seat = b.patch('hips', /^(pelvis|thigh|spine_01)/, (p, n) => n[2] < -0.2 && p[1] > 0.74 && p[1] < 1.0);
  for (const s of SIDES) Object.assign(b.arm[s], girdle);
  let neck = 0, legs, low = 0, high = 22;
  const lay = (tilt, u) => { // таз выше плеч на tilt °
    b.pitch = -90 - tilt; b.spine = { flexion: mix(spine[0], spine[1], u) };
    b.shift.set(0, 0, 0);
    b.shift.y = T - sink.back - b.gap(back, Y, 0);
    neck = bisect((k) => { b.neck.flexion = k; return b.gap(nape, Y, T) + sink.head; }, -20, 25);
    b.shift.z -= b.joint('upper_arm_r').z;
    legs = b.steps({ ...feet, y: T });
  };
  const line = () => { const p = ['upper_arm_r', 'thigh_r', 'shin_r'].map((n) => b.joint(n)), a = p[1].clone().sub(p[0]), c = p[2].clone().sub(p[1]); return deg(Math.atan2(c.y, c.z) - Math.atan2(a.y, a.z)); };
  // лопатки идут за руками, поэтому сначала руки, потом ещё раз наклон корпуса
  for (let i = 0; i < 3; i++) {
    high = root((t) => { lay(t, 1); return line(); }, high, high + 2, 1e-3); hands(b, 1);
    low = root((t) => { lay(t, 0); return (b.gap(seat, Y, T) + sink.hips) * 100; }, low, low + 1, 1e-4); hands(b, 0);
  }
  for (const [name, tilt, u] of [['внизу', low, 0], ['наверху', high, 1]]) {
    lay(tilt, u); hands(b, u);
    log(`${name}: корпус ${tilt.toFixed(1)}°, шея ${neck.toFixed(1)}° на сустав, излом плечи — таз — колени ${line().toFixed(1)}°, колени согнуты на ${legs[0].knee.toFixed(0)}°, таз ${say(b.hips())}, колено ${say(b.joint('shin_r'))}, голеностоп ${say(b.joint('foot_r'))}, плечо ${say(b.joint('upper_arm_r'))}, ${b.text()}`);
  }
  return cycle(b, log, { rhythm, levels, gear, pose: (u) => { lay(lerp(low, high, u), u); return hands(b, u); } });
}

/** Ладони лежат на коврике, руки вдоль тела: кисть не двигается, локоть опирается на коврик. Возвращает hands для bridge. */
export function palms(b, H, { x, z, pole }) {
  const p = V(-x, MAT.thick + H.lift, z), q = H.turn(Y, V(0.06, 0, 1)), arm = b.patch('elbow', /^(forearm|radius)(_ease\d)?_r/);
  let first = true;
  const hands = () => {
    if (first) { b.aimAt('r', p, pole, -80); first = false; }
    const r = planted(b, 'r', { p, q, pole, rest: (h) => Math.min(0, b.gap(arm, Y, MAT.thick, h.world) + 0.003) * 1500 });
    b.mirror('r', ['arm']);
    hands.worst = Math.max(hands.worst, b.joint('hand_r').distanceTo(p) * 1000); hands.tilt = r.tilt;
    return {};
  };
  return Object.assign(hands, { worst: 0 });
}

/**
 * Штанга с мягкой накладкой лежит в сгибе бедра и поднимается вместе с тазом; кисти держат гриф по бокам от таза.
 * place — где накладка: на сколько ниже тазобедренных суставов по телу [внизу, наверху], м. Внизу бёдра согнуты и сдвигают её к животу.
 */
function barOnHips(b, { half, pad, sink, place, pole, wrist = 0 }) {
  const lap = b.patch('lap', /^(pelvis|spine_0[12]|thigh)/, (p, n) => n[2] > -0.1 && p[1] > 0.55);
  let first = true;
  const hands = (_, u) => {
    const q = b.turn(), front = Z.clone().applyQuaternion(q), down = Y.clone().negate().applyQuaternion(q);
    const c = press(b, lap, b.hips().addScaledVector(front, 0.3).addScaledVector(down, lerp(place[0], place[1], u)), front.clone().negate(), pad.r - sink, pad.length / 2), p = V(-half, c.y, c.z);
    if (first) { b.aimAt('r', p.clone().add(V(0, 0, -0.08)), pole, -60); first = false; }
    const r = b.reach('r', (h) => [at(h.hold, p), along(h.dir, OVER), elbowTo(h, pole, 160)], { wrist, lim: { hand: [-40, 40] } });
    b.mirror('r', ['arm']);
    hands.error = r.error;
    return { at: { r: p }, tracks: { bar: [round(c.y), round(c.z)] } };
  };
  return hands;
}

export const BRIDGE = [{ id: 'top', dur: 0.7 }, { id: 'down', dur: 1.9 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.3 }]; // начинается с поднятого таза

export const moves = {
  'glute-bridge': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 3 }, log), hands = palms(b, H, { x: 0.295, z: 0.482, pole: V(-1, -0.2, 0) });
    dress(b, H);
    const res = bridge(fig, log, b, {
      feet: { x: 0.12, z: 0.86, yaw: 6 }, spine: [[0, 0, 0, 0, 0], [0, 0, 0, 2, 3]], girdle: { protraction: -2, elevation: -4 }, hands,
      rhythm: tempo(BRIDGE), levels: { gluteal: 1, hamstring: 0.55, erector_spinae: 0.3 }, gear: () => [{ kind: 'mat', ...MAT, z: 0.39 }],
    });
    log(`ладони сдвигаются не больше чем на ${hands.worst.toFixed(2)} мм, кисть довёрнута на ${hands.tilt.toFixed(0)}°`);
    return res;
  },

  // Гриф с толстой мягкой накладкой лежит в сгибе бедра
  'barbell-glute-bridge': (fig, log) => {
    const b = new Body(fig, { slant: 10 }), pad = { r: 0.047, length: 0.4 }, hands = barOnHips(b, { half: 0.3, pad, sink: 0.01, place: [-0.034, -0.002], pole: V(-1, -1.35, 0) });
    return bridge(fig, log, b, {
      feet: { x: 0.14, z: 0.86, yaw: 8 }, spine: [[0, 0, 0, 0, 0], [0, 0, 0, 2, 3]], girdle: { protraction: -2, elevation: -4 }, hands,
      rhythm: tempo(BRIDGE), levels: { gluteal: 1, hamstring: 0.55, erector_spinae: 0.3 }, gear: () => [{ kind: 'barbell', plates: [20] }, { kind: 'barpad', ...pad }, { kind: 'mat', ...MAT, z: 0.39 }],
    });
  },

  // Бёдра на наклонных подушках, голени под валиками: двигается только корпус, до одной линии с ногами
  'back-extension': (fig, log) => {
    const b = new Body(fig), hip = V(0, 0.86, 0), tilt = 45, bend = 86, a = rad(tilt), down = V(0, -Math.cos(a), -Math.sin(a)), ahead = V(0, -Math.sin(a), Math.cos(a));
    b.spine = { flexion: [0, 0, 0, 0, 0] }; b.neck = { flexion: [-1, -1, -1] };
    crossArms(fig, b, {
      girdle: { protraction: 16, elevation: 0 },
      hands: { under: { wrist: [0.03, 1.23, 0.275], palm: [0.12, -0.25, -0.96], pole: [-0.5, -1, 0.5] }, over: { wrist: [0.05, 1.255, 0.322], palm: [-0.35, -0.38, -0.88], pole: [-0.5, -1, 0.7] } },
    }, log);
    // стопы стоят на подножке: её место — по голеностопу на линии ног, колени согнуты совсем чуть-чуть
    const feet = { x: 0.105, y: 0, z: 0, yaw: 6 }, ankle = hip.clone().addScaledVector(down, 0.8204).addScaledVector(ahead, -0.004), slope = 41;
    b.pitch = 0; b.hipsAt(V(0, 0.8, 0)); b.steps(feet);
    const h = b.joint('foot_r').y;
    Object.assign(feet, { tip: -slope, y: ankle.y - h * Math.cos(rad(slope)), z: ankle.z - h * Math.sin(rad(slope)) });
    let legs;
    const lay = (u) => { b.pitch = tilt + lerp(bend, 0, u); b.hipsAt(hip); return (legs = b.steps(feet)); };
    for (const [name, u] of [['внизу', 0], ['наверху', 1]]) { lay(u); log(`${name}: колени ${legs[0].knee.toFixed(1)}°, не достаёт ${legs[0].miss.toFixed(1)} мм, голеностоп ${say(b.joint('foot_r'))}, плечи ${say(b.joint('upper_arm_r'))}, макушка на ${cm(b.joint('head').y)} см`); }
    return cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: 0.5 }, { id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.4 }]), pose: (u) => { lay(u); return {}; },
      levels: { lower_back: 1, gluteal: 0.6, hamstring: 0.5 },
      gear: () => [{ kind: 'hyper', hip: [hip.y, hip.z], tilt, pad: [0.12, 0.385, 0.087], roller: [0.745, -0.079], r: 0.045, plate: [round(feet.y), round(feet.z), slope] }],
    });
  },

  // Лёжа на животе: руки, грудь и ноги поднимаются вместе, на коврике остаются живот и таз
  'superman': (fig, log) => {
    const b = new Body(fig), T = MAT.thick, H = openHand(fig, { spread: 0, curl: [6, 8, 6], thumb: LOOSE.thumb }), front = (y0, y1) => (p, n) => n[2] > 0.3 && p[1] > y0 && p[1] < y1;
    const part = {
      chest: b.patch('chest', /^(spine|clavicle|scapula)/, front(1.05, 1.3)), lap: b.patch('lap', /^(pelvis|thigh)/, front(0.7, 0.88)), thigh: b.patch('thigh', /^thigh/, front(0.45, 0.7)), knee: b.patch('knee', /^(thigh|shin)/, front(0.3, 0.45)),
      foot: b.patch('foot', /^(foot|toes)/), face: b.patch('face', /^head/, (p, n) => n[2] > 0.2), hand: b.patch('palm', /^(hand|thumb|index|middle|ring|little).*_r$/), all: b.patch('front', /^(pelvis|spine|thigh)/, front(0.45, 1.3)),
    };
    const gap = (k, w) => b.gap(part[k], Y, T, w) * 1000, toes = -5.5, arm = [-15, 10]; // arm — наклон рук к полу, °
    const legs = (thigh, shin, foot, apart) => { for (const s of SIDES) b.leg[s] = { thigh: { flexion: thigh, abduction: apart }, shin: { flexion: shin }, foot: { dorsiflexion: foot }, toes: { extension: toes } }; };
    dress(b, H);
    b.setArms({ flexion: 165, elbow: 8 });
    // внизу лежат грудь, бёдра и подъём стоп; наверху — только живот, таз и верх бёдер
    const low = { spine: [-3, -3, 1, 3, 3], apart: 3 }, high = { pitch: 89, spine: [-7, -7, -6, -5, -3], thigh: -12, shin: 2, foot: -54, neck: -1, apart: 5 };
    b.spine = { flexion: low.spine };
    const lie = minimize([88, 3, 5, -52, 0.18], ([pitch, thigh, shin, foot, y]) => {
      b.pitch = pitch; b.shift.set(0, y, 0); legs(thigh, shin, foot, low.apart);
      const w = b.world();
      return [gap('chest', w) + 5, (gap('lap', w) + 3) * 0.3, gap('thigh', w) + 6, (gap('knee', w) + 1) * 0.5, gap('foot', w) + 1, thigh * 0.3, (shin - 3) * 0.5, (foot + 45) * 0.1];
    }, [[75, 95], [-10, 10], [0, 15], [-60, -20], [-1, 1]], { h: 0.01 });
    [low.pitch, low.thigh, low.shin, low.foot] = lie.x;
    low.neck = bisect((k) => { b.neck.flexion = k; return 14 - gap('face'); }, -4, 7);
    const pole = V(-1, 0.2, 0);
    let bend = 0;
    const lay = (u) => {
      b.pitch = lerp(low.pitch, high.pitch, u); b.spine = { flexion: mix(low.spine, high.spine, u) }; b.neck = { flexion: lerp(low.neck, high.neck, u) };
      legs(...['thigh', 'shin', 'foot', 'apart'].map((k) => lerp(low[k], high[k], u)));
      for (const s of SIDES) Object.assign(b.arm[s], { protraction: 4, elevation: 13 });
      b.shift.set(0, 0, 0);
      b.rest(part.all, Y, T, 0.0065);
      b.shift.z -= b.hips().z;
      // руки вытянуты вперёд, локти почти прямые, ладони смотрят в пол
      const e = rad(lerp(arm[0], arm[1], u)), t = rad(lerp(0, arm[1] - 3, u)), sh = b.joint('upper_arm_r'), dx = -0.2 - sh.x, len = Math.sqrt(span(14) ** 2 - dx * dx);
      bend = planted(b, 'r', { p: V(-0.2, sh.y + len * Math.sin(e), sh.z + len * Math.cos(e)), q: H.turn(V(0, Math.cos(t), -Math.sin(t)), V(-0.04, Math.sin(t), Math.cos(t))), pole, wrist: 0 }).tilt;
      b.mirror('r', ['arm']);
    };
    b.aim('r', { u: V(-0.1, -0.2, 1), m: V(1, 0.2, 0), bend: 8, twist: 0 });
    for (let i = 0; i < 6; i++) lay(0);
    arm[0] = bisect((a) => { arm[0] = a; lay(0); return gap('hand') + 1; }, -30, 0, 14);
    for (const [name, u] of [['внизу', 0], ['наверху', 1]]) {
      for (let i = 0; i <= 8; i++) lay(u ? i / 8 : 0);
      log(`${name}: корпус ${b.pitch.toFixed(1)}°, бёдра ${lerp(low.thigh, high.thigh, u).toFixed(1)}°, голени ${lerp(low.shin, high.shin, u).toFixed(1)}°, стопы ${lerp(low.foot, high.foot, u).toFixed(0)}°, шея ${b.neck.flexion.toFixed(1)}° на сустав, руки ${lerp(...arm, u).toFixed(1)}° к полу, кисть довёрнута на ${bend.toFixed(0)}°; над ковриком, мм: ${['chest', 'lap', 'thigh', 'knee', 'foot', 'face', 'hand'].map((k) => `${k} ${gap(k).toFixed(0)}`).join(', ')}; ${b.text()}`);
    }
    return cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: 1.4 }, { id: 'down', dur: 1.5 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.2 }]), pose: (u) => { lay(u); return {}; },
      levels: { lower_back: 1, gluteal: 0.6, hamstring: 0.4, trapezius_lower: 0.25, trapezius_middle: 0.2 }, gear: () => [{ kind: 'mat', ...MAT, length: 2.22, z: 0.13 }],
    });
  },

  // Стойка на правой ноге: корпус и свободная нога наклоняются вместе, как качели; центр тяжести всё время над стопой
  'single-leg-rdl': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, LOOSE), feet = { x: 0.02, z: 0, yaw: 6 }, len = ['shin_r', 'foot_r'].map((n) => b.rig.joints[b.id(n)].offset.length());
    dress(b, H);
    b.shift.y = 0.06; b.step('r', feet);
    const ankle = b.joint('foot_r'), over = V(ankle.x - 0.006, 0, b.arch(feet)), reach = (knee) => Math.sqrt(len[0] ** 2 + len[1] ** 2 + 2 * len[0] * len[1] * Math.cos(rad(knee)));
    // [внизу, наверху]
    const T = { pitch: [80, 3], neck: [-4, 0], knee: [14, 9], thigh: [0, 16], shin: [5, 60], foot: [-6, -6], protraction: [8, 0], out: [-0.03, -0.13] };
    let leg;
    const lay = (u) => {
      const k = Object.fromEntries(Object.entries(T).map(([n, v]) => [n, lerp(...v, u)]));
      b.pitch = k.pitch; b.neck = { flexion: k.neck };
      b.leg.l = { thigh: { flexion: k.thigh, abduction: 1 }, shin: { flexion: k.shin }, foot: { dorsiflexion: k.foot }, toes: { extension: -4 } };
      for (const s of SIDES) { // руки висят отвесно
        const side = s === 'r' ? 1 : -1;
        Object.assign(b.arm[s], { protraction: k.protraction, elevation: 0 });
        b.aim(s, { u: V(side * k.out, -1, -0.09), m: V(-side * 0.25, 0, 1), bend: 11, twist: -14 });
      }
      for (let i = 0; i < 8; i++) {
        const c = b.com();
        b.shift.x += over.x - c.x; b.shift.z += over.z - c.z;
        const h = b.joint('thigh_r');
        b.shift.y += ankle.y + Math.sqrt(reach(k.knee) ** 2 - (h.x - ankle.x) ** 2 - (h.z - ankle.z) ** 2) - h.y;
        leg = b.step('r', feet);
      }
    };
    const foot = b.patch('free', /^(foot|toes)_l/), tips = b.patch('tips', /^(hand|thumb|index|middle|ring|little).*_r$/);
    for (const u of [0, 0.25, 0.5, 0.75, 1]) {
      lay(u);
      const c = b.com(), h = b.joint('thigh_r');
      log(`${u}: корпус ${b.pitch.toFixed(0)}°, колено опорной ${leg.knee.toFixed(1)}°, таз ${say(h)}, центр тяжести от середины стопы ${((c.x - over.x) * 1000).toFixed(1)} и ${((c.z - over.z) * 1000).toFixed(1)} мм; свободная стопа над полом ${cm(b.gap(foot, Y, 0))} см, кисти ${cm(b.gap(tips, Y, 0))} см`);
    }
    return cycle(b, log, {
      rhythm: tempo([{ id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.5 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.1 }]), pose: (u) => { lay(u); return {}; },
      levels: { 'hamstring@r': 1, 'gluteal@r': 0.75, lower_back: 0.4, 'gastrocnemius_medial@r': 0.2, 'gastrocnemius_lateral@r': 0.2, 'soleus@r': 0.2 },
      gear: () => [],
    });
  },

  // На коленях, голеностопы под валиком: тело от коленей до головы — одна линия и поворачивается вокруг коленей
  'nordic-curl': (fig, log) => {
    const b = new Body(fig), flat = openHand(fig, { spread: 3 }), soft = openHand(fig, LOOSE), T = MAT.thick, lean = [71, 2], [l1, l2] = ['shin_r', 'foot_r'].map((n) => b.rig.joints[b.id(n)].offset.length());
    const knee = b.patch('knee', /^(thigh|shin)_r/, (p, n) => n[2] > 0 && p[1] > 0.3 && p[1] < 0.5), shin = b.patch('shin', /^shin_r/, (p) => p[1] < 0.3), toe = b.patch('toe', /^(foot|toes)_r/);
    b.neck = { flexion: 0 };
    // голень и подъём стопы лежат на коврике; высота колена чуть меняется: вперёд перекатывается коленная чашечка
    const ankle = V(-0.1, T + 0.037, -0.4), low = { knee: T + 0.045, drop: 30 };
    let legs, foot = kneeling(fig, low.drop);
    const lay = (u, k = low.knee) => {
      const a = rad(lerp(...lean, u)), up = V(0, Math.cos(a), Math.sin(a)), at = V(0, k, ankle.z + Math.sqrt(l2 * l2 - (k - ankle.y) ** 2)).addScaledVector(up, l1), pole = V(0, -Math.sin(a), Math.cos(a));
      b.pitch = lerp(...lean, u);
      b.hipsAt(at);
      legs = SIDES.map((s) => b.legTo(s, s === 'r' ? { p: ankle, q: foot, pole } : { p: flip(ankle), q: flipQ(foot), pole }));
    };
    const rest = (u) => { const k = bisect((h) => { lay(u, h); return b.gap(knee, Y, T) + 0.004; }, T + 0.02, T + 0.1, 14); lay(u, k); return k; };
    for (let i = 0; i < 3; i++) {
      lay(0.5);
      ankle.y -= b.gap(shin, Y, T) + 0.003;
      low.drop = bisect((d) => { foot = kneeling(fig, d); lay(0.5); return -(b.gap(toe, Y, T) + 0.001); }, 0, 60, 14);
    }
    const K = Array.from({ length: 9 }, (_, i) => rest(i / 8)), height = (u) => { const i = Math.min(7, Math.floor(u * 8)); return lerp(K[i], K[i + 1], u * 8 - i); };
    log(`голеностоп ${say(ankle)}, носок вниз на ${low.drop.toFixed(0)}°, колено на высоте ${K.map(cm).join(' ')} см`);

    // руки наготове перед грудью; внизу ладони мягко ложатся на коврик и помогают оттолкнуться
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 5, elevation: 0 });
    const tilt = (u) => spin(X, lerp(...lean, u)), shoulder = (u) => { lay(u, height(u)); return b.joint('upper_arm_r'); };
    const S0 = shoulder(0), floor = V(-0.27, T + flat.lift, S0.z + 0.01), palm = flat.turn(Y, V(0.22, 0, 1)), elbow = V(-0.35, -1, -0.1);
    // место кисти от плеча в осях корпуса: у самого низа она стоит на коврике, пока корпус уже поднимается, потом плавно уходит к груди
    const own = (u) => floor.clone().sub(shoulder(u)).applyQuaternion(tilt(u).invert()), near = own(0), slope = own(0.01).sub(near).multiplyScalar(100), far = V(-0.03, -0.11, 0.25);
    let hold;
    const arms = (u) => {
      const u2 = u * u, u3 = u2 * u, w = 3 * u2 - 2 * u3, turn = tilt(u);
      const p = near.clone().multiplyScalar(1 - w).addScaledVector(far, w).addScaledVector(slope, u - 2 * u2 + u3).applyQuaternion(turn).add(b.joint('upper_arm_r')), q = spin(X, -52 * w).multiply(palm);
      for (const s of SIDES) b.fingers[s] = Object.fromEntries(Object.entries(flat.fingers).map(([n, v]) => [n, Object.fromEntries(Object.entries(v).map(([k, x]) => [k, lerp(x, soft.fingers[n]?.[k] ?? x, w)]))]));
      hold = planted(b, 'r', { p, q, pole: elbow.clone().applyQuaternion(turn), wrist: -50 });
      b.mirror('r', ['arm']);
      return p;
    };
    const pose = (u) => { lay(u, height(u)); return arms(u); };
    b.aimAt('r', floor, elbow.clone().applyQuaternion(tilt(0)), -80);
    for (let i = 0; i < 4; i++) pose(0);
    for (const u of [0, 0.1, 0.25, 0.5, 0.75, 1]) {
      const p = pose(u);
      log(`${u}: корпус ${b.pitch.toFixed(0)}°, колено ${legs[0].knee.toFixed(0)}°, плечи ${say(b.joint('upper_arm_r'))}, кисть ${say(p)} (мимо на ${(b.joint('hand_r').distanceTo(p) * 1000).toFixed(1)} мм), довёрнута на ${hold.tilt.toFixed(0)}°, ${b.text()}`);
    }
    // начинается с середины опускания: так упражнение узнаётся лучше всего; остаток опускания и касание — один отрезок
    const D = { down: 2.7, touch: 0.3, up: 1.7, top: 0.5 }, x0 = 0.52, rest1 = D.down * (1 - x0), ends = [rest1 + D.touch, rest1 + D.touch + D.up, rest1 + D.touch + D.up + D.top, rest1 + D.touch + D.up + D.top + D.down * x0].map((v) => round(v));
    const total = ends[3], rhythm = {
      total, phases: ['hold', 'up', 'top', 'down'].map((id, i) => ({ id, from: i ? ends[i - 1] : 0, to: ends[i] })),
      u(t) { const x = ((t % total) + total) % total; return x < rest1 ? 1 - s5(x0 + x / D.down) : x < ends[0] ? 0 : x < ends[1] ? s5((x - ends[0]) / D.up) : x < ends[2] ? 1 : 1 - s5((x - ends[2]) / D.down); },
    };
    // валик лежит на ахиллах, чуть выше пяток
    lay(0.5, height(0.5));
    const at = ankle.z + 0.075, P = b.surface(b.patch('calf', /^(shin|foot)_r/)), r = 0.045;
    let top = 0;
    for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i + 2] - at) < 0.02) top = Math.max(top, P[i + 1]);
    log(`верх голени под валиком ${cm(top)} см`);
    return cycle(b, log, {
      rhythm, pose: (u) => { pose(u); return {}; }, levels: { hamstring: 1, gluteal: 0.4, gastrocnemius_medial: 0.3, gastrocnemius_lateral: 0.3, lower_back: 0.3 },
      gear: () => [{ kind: 'anchor', roller: [round(top + r - 0.008), round(at)], r, half: 0.27 }, { kind: 'mat', width: 0.66, length: 1.74, thick: T, z: 0.26 }],
    });
  },
};
