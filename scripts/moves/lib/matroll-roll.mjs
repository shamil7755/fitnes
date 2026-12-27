// Пакет matroll: перекаты по коврику — из приседа на круглую спину и обратно, «бревно» с боку на бок. Тело катится, а не скользит.
// Мир: y вверх, пол y = 0, верх коврика — F; правая сторона — x < 0. Углы — в градусах, длины — в метрах.
import { V, lerp, rad, s5 } from './kit.mjs';
import { Body, SIDES, X, Y, cm, spin, xyz } from './body.mjs';
import { swing } from './bodysquat.mjs';
import { bones, footing } from './flow-limbs.mjs';
import { openHand } from './hands.mjs';
import { OnHands } from './handstand.mjs';
import { curve } from './jumps-air.mjs';
import { ankleOf, track } from './matroll-rise.mjs';
import { cushion, rolling, stretch } from './pilates2-mat.mjs';
import { ease, film, mirrored } from './pushfloor.mjs';
import { root } from './solve.mjs';
import { floors, inside, table } from './yoga4.mjs';

const F = 0.012, deg = (a) => (a * 180) / Math.PI;

/**
 * Перекат из приседа. Путь — число s: LOW — глубокий присед, 0 — таз коснулся коврика у самых пяток, 1 — лежит на лопатках, колени у груди.
 * До нуля стопы стоят, дальше спина катится по коврику без скольжения, а стопы отрываются и к возвращению приходят ровно на своё место. Руки вытянуты вперёд и пола не касаются.
 */
export function squatRoll(fig, log, { levels, gear, grip }) {
  const LOW = -0.55, T = { squat: 146, sit: 142, x: 0.13, yaw: 14, over: 0.045, tip: [2, -36, -150], thigh: 116, knee: 126 };
  const b = new Body(fig, { grip }), bed = cushion(b, { part: b.patch('спина', /^(pelvis|spine|scapula|clavicle|thigh|neck|head|upper_arm)/, (p, n) => n[2] < 0.5 && p[1] > 0.6), top: F, volume: 1.2e-5 }), place = footing(fig).place, L = bones(fig, 'leg', 'r');
  const slope = T.tip[2] - T.tip[1], low = curve([[LOW, T.tip[0], 0], [0, T.tip[1], slope]]), five = (v) => Array(5).fill(v), three = (v) => Array(3).fill(v);
  const round = track([[LOW, 10, 0], [0, 15], [1, 17.6, 0]]), neck = track([[LOW, -5, 0], [0, 6], [1, 13, 0]]), up = track([[LOW, 86, 0], [0, 92], [1, 158, 0]]), blade = track([[LOW, 12, 0], [1, 6, 0]]), wide = track([[LOW, 4, 0], [-0.15, 10], [0.3, 19], [1, 21, 0]]), crook = track([[LOW, 12, 0], [0.3, 20], [1, 22, 0]]), knees = track([[LOW, -0.3, 0], [0, -0.24], [0.4, -0.05], [1, -0.02, 0]]);
  const trunk = (s) => { b.pitch = s <= 0 ? low(s) : T.tip[1] + slope * s; b.spine = { flexion: five(round(s)) }; b.neck = { flexion: three(neck(s)) }; swing(b, { up: up(s), side: wide(s), bend: crook(s), out: 0.5, twist: -58, protraction: blade(s) }); };
  const pole = (s) => V(knees(s), 0.6, 1).applyQuaternion(spin(X, b.pitch)), turnBack = () => spin(X, -b.pitch);
  // где голеностоп от тазобедренного сустава, в осях таза
  const local = (p) => { const d = p.clone().sub(b.joint('thigh_r')).applyQuaternion(turnBack()); return { f: deg(Math.atan2(d.z, -d.y)), len: Math.hypot(d.y, d.z), side: -d.x }; }, world = ({ f, len, side }) => V(-side, -len * Math.cos(rad(f)), len * Math.sin(rad(f))).applyQuaternion(spin(X, b.pitch)).add(b.joint('thigh_r'));
  // в воздухе у лопаток: колени у груди, голени свободны
  trunk(1); b.leg.r = { thigh: { flexion: T.thigh, abduction: 1 }, shin: { flexion: T.knee }, foot: { dorsiflexion: -18 }, toes: {} };
  const FAR = local(b.joint('foot_r')), REST = b.rig.compose(b.id('foot_r'), { dorsiflexion: -18 });
  let spot = null, path = null;
  const leg = (s) => {
    const o = spot, w = s <= 0 ? 0 : ease(s, 0, 0.42);
    let p = o.p.clone();
    if (w > 0) p.lerp(world({ f: path.f(s), len: path.len(s), side: path.side(s) }), w);
    const r = b.legTo('r', { p, q: o.q, toes: o.toes, pole: pole(s) });
    if (w > 0) { const l = b.leg.r; l.foot = { quat: l.foot.quat.clone().slerp(REST, w) }; l.toes = { quat: l.toes.quat.clone().slerp(spin(X, 0), w) }; }
    b.mirror('r', ['leg']);
    return r;
  };
  // место стоп: когда таз сидит в z = 0, колено согнуто на sit °
  const at = (z) => place('r', { x: T.x, z, yaw: T.yaw, floor: F });
  let H0 = 0.09, A = 0.25;
  for (let i = 0; i < 4; i++) {
    A = root((z) => { spot = at(z); trunk(0); b.hipsAt(V(0, H0, 0)); return (b.joint('thigh_r').distanceTo(spot.p) - L.span(T.sit)) * 100; }, A, A + 0.01, 1e-5);
    spot = at(A); trunk(0); b.hipsAt(V(0, H0, 0)); path = { f: () => 0 }; leg(0); H0 = b.hips().y + bed.press().up;
  }
  trunk(0); b.hipsAt(V(0, H0, 0));
  const NEAR = local(spot.p);
  path = Object.fromEntries(['f', 'len', 'side'].map((k) => [k, curve([[0, NEAR[k], (FAR[k] - NEAR[k]) * 0.8], [1, FAR[k], 0]])]));
  // глубокий присед: центр тяжести над стопами
  let zq = A - 0.08, yq = 0.3;
  const squat = (z) => { trunk(LOW); for (let i = 0; i < 6; i++) { b.hipsAt(V(0, yq, z)); const h = b.joint('thigh_r'), d2 = L.span(T.squat) ** 2 - (h.x - spot.p.x) ** 2 - (h.z - spot.p.z) ** 2; yq += spot.p.y + Math.sqrt(Math.max(1e-4, d2)) - h.y; } b.hipsAt(V(0, yq, z)); return leg(LOW); };
  zq = root((z) => { squat(z); return (b.com().z - A - T.over) * 100; }, zq, zq + 0.005, 1e-4); squat(zq);
  // перекат
  const N = 120, go = rolling(b, bed, (k) => { trunk(k); b.hipsAt(V(0, H0, go0(k))); leg(k); }, N);
  function go0(k) { return -0.2 * k; }
  const zs = (k) => go(k) + go0(k), dz = (zs(0.02) - zs(0)) / 0.02;
  const settle = (k) => { trunk(k); b.hipsAt(V(0, H0, zs(k))); leg(k); for (let i = 0; i < 2; i++) { bed.settle(); leg(k); } };
  settle(0); const y0 = b.hips().y; settle(0.02); const dy = (b.hips().y - y0) / 0.02;
  const Yq = curve([[LOW, yq, 0], [0, y0, dy]]), Zq = curve([[LOW, zq, 0], [0, 0, dz]]);
  const pose = (s) => { if (s > 0) settle(s); else { trunk(s); b.hipsAt(V(0, Yq(s), Zq(s))); leg(s); } };
  const say = (s) => { pose(s); const W = b.world(), a = ankleOf(b, 'r'); return `s ${s.toFixed(2)}: наклон ${b.pitch.toFixed(0)}°, таз ${xyz(b.hips(W))}, центр тяжести ${xyz(b.com([], W))}, колено ${b.leg.r.shin.flexion.toFixed(0)}° ${xyz(b.joint('shin_r', W))}, голеностоп ${xyz(b.joint('foot_r', W))} вперёд ${a.flex.toFixed(0)} вбок ${a.tilt.toFixed(0)}, кисть ${xyz(b.joint('hand_r', W))}, голова ${xyz(b.joint('head', W))}\n   коврик: ${floors(b)}\n   кожа: ${inside(b, ['корпус/бедро r', 'бедро r/голень r', 'предплечье r/голень r', 'предплечье r/бедро r', 'кисть r/голень r', 'плечо r/бедро r', 'голова/бедро r'])}`; };
  log(`стопы в z ${A.toFixed(3)}, присед: таз ${yq.toFixed(3)} ${zq.toFixed(3)}, перекат: таз уходит на ${cm(zs(1))} см, у нуля ${dz.toFixed(3)} и ${dy.toFixed(3)} м на единицу`);
  for (const s of [LOW, -0.4, -0.2, 0, 0.1, 0.2, 0.35, 0.5, 0.75, 1]) log(say(s));
  const D = { back: 0.95, sit: 0.6, stay: 0.5 }, v = 1.2, K = [[0, 1, 0, -2.4], [D.back, 0, -v], [D.back + D.sit, LOW, 0], [D.back + D.sit + D.stay, LOW, 0], [D.back + 2 * D.sit + D.stay, 0, v], [2 * D.back + 2 * D.sit + D.stay, 1, 0, -2.4]], sOf = curve(K), dur = K.at(-1)[0];
  return film(b, log, { dur, fps: 30, pose: (t) => { pose(sOf(t)); }, phases: [{ id: 'up', dur: D.back + D.sit }, { id: 'top', dur: D.stay }, { id: 'down', dur: D.sit + D.back }], levels, gear, extra: { fit: [0, D.back + D.sit] } });
}

/** Куда уходит тело вбок, если опора не скользит: set(i) ставит позу для i = 0…n, возвращается x[i], x[0] = 0. */
function sideways(b, bed, set, n) {
  const out = [0];
  let was = null;
  for (let i = 0; i <= n; i++) {
    set(i);
    const now = bed.press();
    if (was) {
      let sum = 0, move = 0;
      for (let v = 0; v < now.load.length; v++) { const w = was.load[v] + now.load[v]; if (w) { sum += w; move += w * (now.P[v * 3] - was.P[v * 3]); } }
      out.push(out[i - 1] - move / sum);
    }
    was = now;
  }
  return out;
}

/**
 * «Бревно»: тело с вытянутыми вверх руками и сомкнутыми ногами переворачивается вокруг своей длинной оси со спины на живот и обратно — сначала через правый бок, потом через левый.
 * Для каждого угла тело ложится на коврик: таз, плечевой пояс и стопы его касаются. Корпус катится без скольжения.
 */
export function logRoll(fig, log, { levels, gear }) {
  const H = openHand(fig, { spread: -3, curl: [4, 6, 6], thumb: { thumb_01: { flexion: 0, abduction: 2, rotation: 0 }, thumb_02: { flexion: 8 }, thumb_03: { flexion: 10 } } }), b = new OnHands(fig, { hand: H, floor: F }), part = (name, re, ...how) => cushion(b, { part: b.patch(name, re, ...how), top: F, volume: 6e-6 });
  const hip = part('таз и бёдра', /^(pelvis|spine_01|thigh(_ease\d)?_[rl])$/, (p) => p[1] > 0.7), girdle = part('плечевой пояс', /^(spine_0[2-5]|scapula|clavicle|upper_arm)/, (p) => p[1] > 1.05), trunk = part('корпус целиком', /^(pelvis|spine|scapula|clavicle|upper_arm|thigh)/, (p) => p[1] > 0.7), legs = b.patch('голени и стопы', /^(shin|foot|toes)/), arms = b.patch('руки', /^(forearm|radius|hand|index|middle|ring|little|thumb)/), face = b.patch('лицо', /^(head|neck)/);
  // руки: стоя, вытянуты вверх у головы, ладони смотрят друг на друга; дальше они поворачиваются вместе с телом
  Object.assign(b, { pitch: 0, yaw: 0, twist: 0 }); b.spine = { flexion: [0, 0, 0, 0, 0] }; b.neck = { flexion: 0 };
  b.blades(4, 12);
  // лёжа на спине руки уходят чуть за голову, на животе — чуть вперёд: и там и там кисти остаются близко к коврику
  const ARMS = [-0.02, 0.16].map((z) => { stretch(b, 'r', { line: V(0.1, 1, z), m: V(0.2, 0, -1), bend: 3, twist: 0 }); b.rebase('r'); return ({ ...b.arm.r, quat: b.arm.r.quat.clone() }); });
  const reach = (k) => { b.arm.r = { ...ARMS[0], quat: ARMS[0].quat.clone().slerp(ARMS[1].quat, k), elbow: lerp(ARMS[0].elbow, ARMS[1].elbow, k), supination: lerp(ARMS[0].supination, ARMS[1].supination, k) }; b.mirror('r', ['arm']); };
  const base = Object.fromEntries(SIDES.map((s) => [s, b.rig.compose(b.id('thigh_' + s), { flexion: 0, abduction: -2.6, rotation: 0 })]));
  const set = ({ a, x = 0, y, lift, drop, nod }) => {
    Object.assign(b, { pitch: 90 - lift, twist: 180 - a }); b.neck = { flexion: [nod, nod, nod] }; reach(ease(a, 60, 170));
    const T = b.turn(), R = T.clone().invert().multiply(spin(X, drop)).multiply(T); // ноги целиком опускаются к полу или поднимаются: поворот вокруг поперечной линии
    for (const s of SIDES) b.leg[s] = { thigh: { quat: R.clone().multiply(base[s]) }, shin: { flexion: 2 }, foot: { dorsiflexion: -38 }, toes: {} };
    b.shift.set(x, y, -1);
  };
  const solve = (a, from) => {
    const p = { ...from, a, nod: a < 90 ? lerp(-2.2, 0, ease(a, 0, 60)) : lerp(0, -3, ease(a, 100, 170)) };
    for (let i = 0; i < 40; i++) {
      set(p);
      const low = hip.press().up, up = girdle.press().up, leg = F - 0.002 - b.gap(legs, Y, 0);
      p.y += low; p.lift += deg((up - low) / 0.45) * 0.7; p.drop += deg((leg - low) / 0.78) * 0.7;
      if (Math.abs(low) + Math.abs(up - low) + Math.abs(leg - low) < 2e-5) break;
    }
    return p;
  };
  const N = 60, list = [];
  let p = { y: 0.1, lift: 0, drop: 0, nod: 0 };
  p = solve(0, p);
  for (let i = 0; i <= N; i++) list.push((p = solve((180 * i) / N, p)));
  const KEYS = 12, at = table(KEYS, (k) => { const i = Math.round(k * KEYS), j = Math.round((i * N) / KEYS); return ['y', 'lift', 'drop', 'nod'].map((n) => list[j][n]); });
  const shape = (a, x = 0) => { const [y, lift, drop, nod] = at(a / 180); set({ a, x, y, lift, drop, nod }); };
  const M = 180, xs = sideways(b, trunk, (i) => shape(i), M), mid = (xs[M] + xs[0]) / 2, X0 = (a) => { const i = Math.min(M - 1, Math.floor(a)), f = a - i; return xs[i] + (xs[i + 1] - xs[i]) * f; };
  for (let a = 0; a <= 180; a += 15) {
    shape(a, X0(a)); const W = b.world(), g = (q) => cm(b.gap(q, Y, F, W));
    log(`${a}°: ось на ${cm(b.shift.y)} см, корпус поднят на ${(90 - b.pitch).toFixed(1)}°, ноги ${at(a / 180)[2].toFixed(1)}°, сдвиг ${cm(X0(a))}; над ковриком: таз ${g(b.patch('таз и бёдра'))}, плечи ${g(b.patch('плечевой пояс'))}, стопы ${g(legs)}, руки ${g(arms)}, голова ${g(face)}; таз ${xyz(b.hips(W))}, кисти ${xyz(b.joint('hand_r', W))} | ${xyz(b.joint('hand_l', W))}, голеностопы ${xyz(b.joint('foot_r', W))} | ${xyz(b.joint('foot_l', W))}`);
  }
  // со спины через правый бок на живот, пауза, обратно, пауза; потом то же через левый
  const D = { over: 1.8, touch: 0.4, back: 1.8, top: 0.4 }, half = D.over + D.touch + D.back + D.top, fps = 30, angle = (t) => (t < D.over ? 180 * s5(t / D.over) : t < D.over + D.touch ? 180 : t < half - D.top ? 180 * (1 - s5((t - D.over - D.touch) / D.back)) : 0);
  const first = Math.round((D.over / 2) * fps); // показ начинается с середины первого переката: тело на боку
  const phases = [], ids = Object.keys(D), count = Math.round(half * fps), now = (i) => { let t = ((i + first) % count) / fps; for (const id of ids) { if (t < D[id] - 1e-6) return id; t -= D[id]; } return 'top'; };
  for (let i = 0; i < 2 * count; i++) { const id = now(i); if (phases.at(-1)?.id === id) phases.at(-1).dur += 1 / fps; else phases.push({ id, dur: 1 / fps }); }
  return film(b, log, {
    dur: half, fps, pose: (t) => { const a = angle(t); shape(a, X0(a)); }, phases, levels, gear, extra: { fit: [0, D.over / 2 + 0.2, half + D.over / 2 + 0.2] },
    rest: (f) => { const all = [...f, ...f.map((q) => mirrored(fig, q))]; return [...all.slice(first), ...all.slice(0, first)]; },
  });
}
