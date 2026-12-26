// Растяжка, вторая половина: на коврике — сидя, лёжа на спине, на четвереньках.
import * as THREE from 'three';
import { V, deg, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Body, SIDES, X, Y, Z, at, cm, elbowTo, facing, flip, flipQ, spin, xyz } from './lib/body.mjs';
import { kneeling } from './lib/base.mjs';
import { cycle } from './lib/cycle.mjs';
import { dress, openHand, planted } from './lib/hands.mjs';
import { Shell, drape, glide, into, keep, legShell } from './lib/stretch2-skin.mjs';

const MAT = { width: 0.7, length: 1.83, thick: 0.012 }, F = MAT.thick;
/** Удержание, плавный выход, короткая пауза, вход. */
const RHYTHM = tempo([{ id: 'hold', dur: 3 }, { id: 'down', dur: 1.6 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.6 }]);
/** Наклоны: внизу короткая пауза, потом выпрямиться и снова вниз. */
const BEND = tempo([{ id: 'hold', dur: 0.8 }, { id: 'down', dur: 1.9 }, { id: 'touch', dur: 0.5 }, { id: 'up', dur: 1.9 }]);
/** Дыхание во время удержания: на вдохе растяжение чуть отпускает; на концах отрезка ноль. */
const breath = (t) => (t < 3 ? 0.5 - 0.5 * Math.cos((2 * Math.PI * t) / 3) : 0);
/** Коврик под телом: середина — посередине между макушкой и пятками (или как задано). */
const matUnder = (b, z) => { const P = b.fig.surface(b.world()).P; let lo = Infinity, hi = -Infinity; for (let i = 2; i < P.length; i += 3) { lo = Math.min(lo, P[i]); hi = Math.max(hi, P[i]); } return { kind: 'mat', ...MAT, z: round(z ?? (lo + hi) / 2, 1e3) }; };
const bisect = (f, a, c, n = 22) => { let fa = f(a); for (let i = 0; i < n; i++) { const m = (a + c) / 2, fm = f(m); if (fa * fm <= 0) c = m; else { a = m; fa = fm; } } return (a + c) / 2; };
/** Величины, посчитанные в нескольких положениях, — плавно между ними (кривая через точки). */
function table(n, f) {
  const T = Array.from({ length: n + 1 }, (_, i) => f(i / n));
  return (u) => { const x = Math.min(n - 1e-6, Math.max(0, u * n)), i = Math.floor(x), t = x - i, [a, b, c, d] = [T[Math.max(0, i - 1)], T[i], T[i + 1], T[Math.min(n, i + 2)]]; return b.map((q, k) => q + 0.5 * t * (c[k] - a[k] + t * (2 * a[k] - 5 * q + 4 * c[k] - d[k] + t * (3 * (q - c[k]) + d[k] - a[k])))); };
}

/** Лечь на коврик: таз, лопатки и затылок касаются его; лопатки с места не съезжают. Возвращает [наклон, шея, сдвиг y, сдвиг z]. */
function lieDown(b, z, sink = { hips: 0.004, back: 0.004, head: 0.003 }) {
  const hips = b.patch('hips', /^(pelvis|thigh|spine_01)/, (p, n) => n[2] < -0.2 && p[1] > 0.74 && p[1] < 1.0), back = b.patch('back', /^(spine_0[2345]|scapula|clavicle)/, (p, n) => n[2] < -0.2 && p[1] > 1.08), head = b.patch('head', /^head/, (p, n) => n[2] < -0.1);
  b.shift.set(0, 0, 0);
  b.pitch = bisect((p) => { b.pitch = p; return b.gap(hips, Y, 0) + sink.hips - b.gap(back, Y, 0) - sink.back; }, -110, -75);
  const y = F - sink.back - b.gap(back, Y, 0);
  b.neck = { flexion: bisect((f) => { b.neck.flexion = f; return b.gap(head, Y, 0) + y - F + sink.head; }, -15, 12) };
  b.shift.set(0, y, z - b.joint('spine_04').z);
  return [b.pitch, b.neck.flexion, b.shift.y, b.shift.z];
}

/** Прямая нога лежит на коврике: пятка на месте, носок вверх и чуть наружу. */
function layLeg(b, s, { x, bend = 4, point = 20, roll = 12, z }) {
  const side = (v) => (s === 'r' ? v : flip(v)), sideQ = (q) => (s === 'r' ? q : flipQ(q)), w = b.fig.pose({}).world, a = b.fig.joint(w, 'foot_r'), t = b.fig.joint(w, 'toes_r');
  const q = spin(Z, roll).multiply(spin(X, -90 + point)).multiply(spin(Y, deg(Math.atan2(a.x - t.x, t.z - a.z)))), v = V(0, 0, 0);
  let low = Infinity;
  for (const i of b.patch('foot_r', /^(foot|toes)_r/).ids) low = Math.min(low, v.fromArray(b.fig.rest.P, i * 3).sub(a).applyQuaternion(q).y);
  const y = F - 0.003 - low;
  if (z === undefined) { const h = b.joint(`thigh_${s}`), L = Math.sqrt(0.4223 ** 2 + 0.3995 ** 2 + 2 * 0.4223 * 0.3995 * Math.cos(rad(bend))); z = h.z + Math.sqrt(L * L - (h.y - y) ** 2 - (Math.abs(h.x) - x) ** 2); }
  return { ...b.legTo(s, { p: side(V(-x, y, z)), q: sideQ(q), pole: side(V(-Math.sin(rad(roll)), Math.cos(rad(roll)), 0)) }), z };
}

/** Где тело касается коврика и насколько вдавлено: самая низкая точка каждой части, мм от верха коврика. */
function floorText(b, world = b.world()) {
  const parts = { таз: /^(pelvis|spine_01)/, спина: /^(spine_0[2345]|scapula|clavicle)/, голова: /^(head|neck)/, 'бедро пр': /^thigh.*_r$/, 'бедро лев': /^thigh.*_l$/, 'голень пр': /^shin.*_r$/, 'голень лев': /^shin.*_l$/, 'стопа пр': /^(foot|toes)_r$/, 'стопа лев': /^(foot|toes)_l$/, 'плечо пр': /^upper_arm.*_r$/, 'плечо лев': /^upper_arm.*_l$/, 'предпл. пр': /^(forearm|radius).*_r$/, 'предпл. лев': /^(forearm|radius).*_l$/ };
  return Object.entries(parts).map(([n, re]) => `${n} ${((b.gap(b.patch('low ' + n, re), Y, F, world)) * 1000).toFixed(0)}`).join(', ');
}

const HAND = (s) => new RegExp(`^(hand|index|middle|ring|little|thumb)(_0\\d)?_${s}$`);

/**
 * Обе руки держат бедро сзади, у колена: ладони по бокам, пальцы заходят друг на друга. Кисти стоят на коже в позе, в которой вызвана функция, и дальше ходят вместе с бедром.
 * hands — по порядку от кожи: { s — рука, k — место на бедре (доля от таза до колена), turn — на сколько ° ладонь сбоку от середины бедра сзади, tilt — наклон пальцев к колену, pole — куда смотрит локоть }.
 * Возвращает follow(): поставить обе руки в нынешней позе тела.
 */
function holdThigh(b, leg, hands, log) {
  const w = b.world(), hip = b.joint(`thigh_${leg}`, w), knee = b.joint(`shin_${leg}`, w), th = knee.clone().sub(hip), L = th.length(), foot = b.joint(`foot_${leg}`, w).sub(knee);
  th.normalize();
  const rear = foot.clone().addScaledVector(th, -foot.dot(th)).normalize(), left = th.clone().cross(rear).normalize(); // сзади — туда, куда сгибается голень
  if (left.x < 0) left.negate();
  let shell = legShell(b, leg, { face: rear, world: w });
  const list = hands.map(({ s, k, turn, tilt, pole, ...more }) => {
    const side = left.clone().multiplyScalar(s === 'l' ? 1 : -1), a = rad(turn), out = rear.clone().multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a)), dir = rear.clone().multiplyScalar(Math.sin(a)).addScaledVector(side, -Math.cos(a)).addScaledVector(th, tilt);
    const H = drape(b, s, shell, { at: { s: k * L, out }, dir, name: `кисть ${s} на бедре`, ...more }, log);
    b.fingers[s] = H.fingers;
    const arm = { s, pole, at: keep(b, `thigh_${leg}`, H, w) };
    b.aimAt(s, arm.at(w).p, pole, -20);
    place(arm);
    shell = shell.copy().add(b.fig, b.patch(`whole hand ${s}`, HAND(s)), b.world()).done(0);
    return arm;
  });
  function place({ s, pole, at: where }) {
    const { p, q } = where(), r = b.reach(s, (h) => [at(h.wrist, p), facing(h.m, q, 14), elbowTo(h, pole, 60)], { wrist: 0, lim: { hand: [-60, 50] } }), { hand, deviation, elbow } = b.arm[s];
    return { error: r.error, tilt: b.plant(s, q), hand, deviation, elbow, miss: b.joint(`hand_${s}`).distanceTo(p) * 1000 };
  }
  return () => list.map((a) => ({ s: a.s, ...place(a) }));
}
/** Не заходят ли части тела друг в друга: самое глубокое место, мм. */
const PART = {
  кисть: (s) => HAND(s), предплечье: (s) => new RegExp(`^(forearm|radius)(_ease\\d)?_${s}$`), плечо: (s) => new RegExp(`^upper_arm(_ease\\d)?_${s}$`), бедро: (s) => new RegExp(`^thigh(_ease\\d)?_${s}$`), голень: (s) => new RegExp(`^shin(_ease\\d)?_${s}$`), стопа: (s) => new RegExp(`^(foot|toes)_${s}$`),
  корпус: () => /^(pelvis|spine|scapula|clavicle)/, голова: () => /^(head|neck)/,
};
const part = (b, name) => { const [n, s = ''] = name.split(' '); return b.patch('part ' + name, PART[n](s)); };
const skinText = (b, pairs, world = b.world()) => pairs.map((p) => { const [a, c] = p.split('/'), r = into(b, part(b, a), part(b, c), world); return `${p} ${r.mm.toFixed(0)}${r.mm < -3 ? ` (${r.count} точек, ${xyz(V(...r.where))})` : ''}`; }).join(', ');
const armText = (r) => r.map((a) => `${a.s}: не достаёт ${a.miss.toFixed(1)} мм, запястье ${a.hand.toFixed(0)}/${a.deviation.toFixed(0)}°, довёрнута на ${a.tilt.toFixed(0)}°, локоть ${a.elbow.toFixed(0)}°`).join(' | ');

export const moves = {
  'knee-to-chest-stretch': (fig, log) => {
    const b = new Body(fig), relaxed = { thigh: 113, knee: 98 }, pulled = { thigh: 131, knee: 102 };
    const shape = (u) => {
      b.spine = { flexion: [lerp(1, 6, u), lerp(1, 6, u), lerp(0, 3, u), lerp(-2, -3, u), lerp(-2, -4, u)] };
      b.leg.r = { thigh: { flexion: lerp(relaxed.thigh, pulled.thigh, u), abduction: lerp(5, 9, u), rotation: 4 }, shin: { flexion: lerp(relaxed.knee, pulled.knee, u) }, foot: { dorsiflexion: -16 }, toes: {} };
      for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(18, 3, u), elevation: lerp(4, 0, u) });
    };
    const lying = table(6, (u) => { shape(u); return lieDown(b, -0.36); });
    let heel;
    const body = (u) => {
      shape(u);
      const [pitch, neck, y, z] = lying(u);
      b.pitch = pitch; b.neck = { flexion: neck }; b.shift.set(0, y, z);
      const l = layLeg(b, 'l', { x: 0.13, z: heel, bend: 8 });
      heel ??= l.z;
      return l;
    };
    body(0);
    const l = body(1);
    log(`таз ${xyz(b.hips())}, плечо ${xyz(b.joint('upper_arm_r'))}, колено ${xyz(b.joint('shin_r'))}, стопа ${xyz(b.joint('foot_r'))}, наклон ${b.pitch.toFixed(1)}, шея ${b.neck.flexion.toFixed(1)}, прямая нога: колено ${l.knee.toFixed(1)}`);
    const hold = holdThigh(b, 'r', [{ s: 'r', k: 0.61, turn: 60, tilt: 0.05, pole: V(-0.9, -0.45, 0) }, { s: 'l', k: 0.595, turn: 56, tilt: 0.25, pole: V(0.8, -0.5, 0) }], log);
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { body(u); log(`u ${u}: ${armText(hold())}`); log('   коврик, мм: ' + floorText(b)); log('   кожа, мм: ' + skinText(b, ['кисть r/голень r', 'кисть l/голень r', 'кисть l/кисть r', 'кисть r/бедро r', 'кисть l/бедро r', 'предплечье r/бедро r', 'предплечье l/бедро r', 'предплечье r/корпус', 'предплечье l/корпус', 'плечо l/корпус', 'бедро r/корпус', 'голень r/бедро r', 'предплечье l/голень r'])); }
    const res = cycle(b, log, { rhythm: RHYTHM, pose: (u, t) => { body(u - 0.03 * breath(t)); hold(); }, levels: { 'gluteus_maximus@r': 1, lower_back: 0.5, 'iliacus@l': 0.45, 'psoas_major@l': 0.45 }, gear: () => [matUnder(b)] });
    return res;
  },

  'figure-four-stretch': (fig, log) => {
    const b = new Body(fig), relaxed = { thigh: 101, knee: 96 }, pulled = { thigh: 109.5, knee: 98 };
    const shape = (u) => {
      b.spine = { flexion: [lerp(3, 9, u), lerp(3, 9, u), lerp(1, 4, u), lerp(-2, -3, u), lerp(-2, -5, u)] };
      b.leg.l = { thigh: { flexion: lerp(relaxed.thigh, pulled.thigh, u), abduction: 2, rotation: 0 }, shin: { flexion: lerp(relaxed.knee, pulled.knee, u) }, foot: { dorsiflexion: -12 }, toes: {} };
      for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(30, s === 'r' ? -5 : 6, u), elevation: lerp(-10, s === 'r' ? 3 : -2, u) }); // правая рука почти прямая — она проходит между бёдрами
    };
    // правая лодыжка лежит на левом бедре у колена и ходит вместе с ним
    let ankle = null;
    const cross = () => {
      const w = b.world(), m = w[b.id('thigh_l')], p = ankle.p.clone().applyMatrix4(m), pole = ankle.pole.clone().transformDirection(m);
      const l = b.legTo('r', { p, q: new THREE.Quaternion(), pole });
      b.leg.r.foot = { dorsiflexion: 6 }; b.leg.r.toes = {};
      return l;
    };
    b.leg.r = { thigh: { flexion: 95, abduction: 30, rotation: 40 }, shin: { flexion: 100 }, foot: {}, toes: {} };
    const settle = () => { // где лодыжка: поперёк бедра, кожа к коже
      const w = b.world(), hip = b.joint('thigh_l', w), knee = b.joint('shin_l', w), th = knee.clone().sub(hip), L = th.length(), inv = w[b.id('thigh_l')].clone().invert();
      th.normalize();
      const front = b.joint('foot_l', w).sub(knee).negate(); front.addScaledVector(th, -front.dot(th)).normalize();
      const out = X.clone().addScaledVector(th, -th.x).addScaledVector(front, -front.x).normalize(), shell = legShell(b, 'l', { face: front, world: w });
      const lower = b.patch('lower shin r', /^(shin_r|foot_r)$/, (p) => p[1] < 0.12), v = V(0, 0, 0);
      const put = (h) => { ankle = { p: hip.clone().addScaledVector(th, 0.87 * L).addScaledVector(front, h).applyMatrix4(inv), pole: out.clone().negate().addScaledVector(front, -0.1).transformDirection(inv) }; return cross(); };
      const g = (h) => { put(h); const P = b.surface(lower); let k = Infinity; for (let i = 0; i < P.length; i += 3) k = Math.min(k, shell.gap(v.set(P[i], P[i + 1], P[i + 2]))); return k + 0.003; };
      const h = bisect(g, 0.05, 0.16), l = put(h);
      log(`лодыжка на бедре: ${cm(h)} см от его оси, колено согнуто на ${l.knee.toFixed(0)}°, правое колено ${xyz(b.joint('shin_r'))}, левое ${xyz(knee)}`);
    };
    const place = ([pitch, neck, y, z]) => { b.pitch = pitch; b.neck = { flexion: neck }; b.shift.set(0, y, z); };
    shape(1); place(lieDown(b, -0.36)); settle();
    const lying = table(6, (u) => { shape(u); const f = lieDown(b, -0.36); cross(); return f; });
    const body = (u) => { shape(u); place(lying(u)); return cross(); };
    body(1);
    log(`таз ${xyz(b.hips())}, плечо ${xyz(b.joint('upper_arm_r'))}, наклон ${b.pitch.toFixed(1)}, шея ${b.neck.flexion.toFixed(1)}`);
    const hold = holdThigh(b, 'l', [{ s: 'l', k: 0.56, turn: 62, tilt: 0.05, pole: V(0.9, -0.45, 0) }, { s: 'r', k: 0.59, turn: 60, tilt: 0.1, pole: V(-0.77, -0.64, 0) }], log);
    for (const u of [1, 0.5, 0]) { body(u); log(`u ${u}: ${armText(hold())}`); log('   коврик, мм: ' + floorText(b)); log('   кожа, мм: ' + skinText(b, ['кисть r/голень l', 'кисть l/голень l', 'кисть r/кисть l', 'кисть r/бедро l', 'кисть l/бедро l', 'предплечье r/бедро r', 'предплечье r/голень r', 'кисть r/бедро r', 'кисть r/голень r', 'предплечье r/бедро l', 'предплечье l/бедро l', 'предплечье r/корпус', 'предплечье l/корпус', 'голень r/бедро l', 'стопа r/бедро l', 'голень r/голень l', 'голень r/корпус', 'бедро r/корпус', 'бедро r/бедро l'])); }
    return cycle(b, log, { rhythm: RHYTHM, pose: (u, t) => { body(u - 0.03 * breath(t)); hold(); }, levels: { 'gluteus_maximus@r': 1, 'piriformis@r': 1, 'deep_hip_rotators@r': 1, 'gluteus_medius@r': 0.45 }, gear: () => [matUnder(b)] });
  },
  'seated-hamstring-stretch': (fig, log) => {
    const b = new Body(fig), Q = new THREE.Quaternion();
    const butt = b.patch('butt', /^(pelvis|thigh(_ease\d)?_[rl])$/, (p) => p[1] > 0.68 && p[1] < 1.0 && p[2] < 0.08);
    const shape = (u) => {
      b.pitch = lerp(7, 39, u);
      b.spine = { flexion: [lerp(1, 4, u), lerp(1, 5, u), lerp(1, 5, u), lerp(1, 4, u), lerp(1, 4, u)], rotation: [-2, -2, -2, -2, -1] }; // чуть повёрнут к прямой ноге
      b.neck = { flexion: lerp(3, 6, u) };
      for (const s of SIDES) Object.assign(b.arm[s], { protraction: s === 'r' ? lerp(4, 14, u) : lerp(16, 18, u), elevation: lerp(-2, 2, u) });
    };
    // левая нога согнута: стопа стоит на наружном ребре, подошва прижата к правому бедру изнутри, колено лежит на коврике
    const w0 = b.fig.pose({}).world, a0 = b.fig.joint(w0, 'foot_l'), t0 = b.fig.joint(w0, 'toes_l'), yaw0 = deg(Math.atan2(t0.x - a0.x, t0.z - a0.z));
    const sole = b.patch('sole l', /^(foot|toes)_l$/), low = b.patch('low leg l', /^(shin(_ease\d)?_l|thigh_ease2_l|thigh_l)$/, (p) => p[1] < 0.6);
    const turn = spin(Y, 8).multiply(spin(Z, -84)).multiply(spin(Y, -yaw0));
    let heel, left = { x: 0.065, y: 0.055, z: 0.3, k: -0.1 };
    const calf = b.patch('calf r', /^(shin(_ease\d)?_r)$/);
    const legs = () => {
      const l = layLeg(b, 'r', { x: 0.1, bend: 5, point: 8, roll: 6, z: heel });
      heel ??= l.z;
      const put = () => b.legTo('l', { p: V(left.x, left.y, left.z), q: turn, pole: V(1, left.k, 0.15) });
      return { r: l, l: put(), put };
    };
    // подобрать место левой стопы: ребро на коврике, подошва на бедре, колено на коврике
    const settle = () => {
      for (let i = 0; i < 3; i++) {
        const { put } = legs(), shell = legShell(b, 'r', { face: Y }), v = V(0, 0, 0);
        left.y -= b.gap(sole, Y, F) + 0.003; put();
        left.x = bisect((x) => { left.x = x; put(); const P = b.surface(sole); let g = 1; for (let j = 0; j < P.length; j += 3) g = Math.min(g, shell.gap(v.set(P[j], P[j + 1], P[j + 2]))); return g + 0.002; }, -0.02, 0.16);
        left.k = bisect((k) => { left.k = k; put(); return b.gap(low, Y, F) + 0.003; }, 0.5, -0.9);
      }
      const { r, l } = legs();
      log(`левая стопа ${xyz(V(left.x, left.y, left.z))}, колено согнуто на ${l.knee.toFixed(0)}°, оно ${xyz(b.joint('shin_l'))}, прямая нога ${r.knee.toFixed(1)}, пятка z ${cm(heel)}`);
    };
    const seat = (u) => { shape(u); let y = 0.11; for (let i = 0; i < 4; i++) { b.hipsAt(V(0, y, 0)); legs(); y += F - 0.004 - b.gap(butt, Y, 0); } b.hipsAt(V(0, y, 0)); legs(); return [y]; };
    // пятка стоит так, чтобы икра в растяжке только касалась коврика
    const plantHeel = () => { heel = undefined; const h = b.joint('thigh_r'); heel = bisect((z) => { heel = z; legs(); return b.gap(calf, Y, F) + 0.004; }, h.z + 0.79, h.z + 0.821); legs(); };
    seat(1); plantHeel(); settle(); seat(1); plantHeel(); settle(); plantHeel();
    const sitting = table(6, seat), body = (u) => { shape(u); b.hipsAt(V(0, sitting(u)[0], 0)); return legs(); };
    // ладони скользят по ноге от бедра к щиколотке: сначала лежат сверху, потом обхватывают её с боков
    const leg = b.patch('leg shell', /^(thigh(_ease\d)?|shin(_ease\d)?|foot|toes)_r$/), s3 = (t) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };
    const ROAD = { r: { from: 0.35, to: 0.79, top: 58, side: 86, tilt: [24, 22] }, l: { from: 0.25, to: 0.665, top: 38, side: 12, tilt: [-45, -36] } };
    const knot = (s) => (u) => {
      body(u);
      const w = b.world(), hip = b.joint('thigh_r', w), ankle = b.joint('foot_r', w), d = ankle.clone().sub(hip), L = d.length(), R = ROAD[s]; d.normalize();
      const up = Y.clone().addScaledVector(d, -d.y).normalize(), side = X.clone().multiplyScalar(s === 'r' ? -1 : 1).addScaledVector(d, d.x * (s === 'r' ? 1 : -1)).normalize();
      const a = rad(R.top + 0.35 * (R.side - R.top) * u + 0.65 * (R.side - R.top) * s3((u - 0.6) / 0.4)), t = rad(lerp(...R.tilt, u)), out = up.clone().multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a)), round = up.clone().multiplyScalar(-Math.sin(a)).addScaledVector(side, Math.cos(a));
      return { shell: new Shell({ a: hip, d, e: up, from: 0.08, to: L + 0.09 }).add(b.fig, leg, w).done(), at: { s: lerp(R.from, R.to, u ** 1.3), out }, dir: d.clone().multiplyScalar(Math.cos(t)).addScaledVector(round, Math.sin(t)) };
    };
    const slide = Object.fromEntries(SIDES.map((s) => [s, glide(b, s, 12, knot(s), table, log)])), swing = { r: [0, -20], l: [-30, -10] };
    /** Куда смотрит локоть: угол вокруг линии «плечо — запястье», 0 — вниз, плюс — наружу. */
    const poleOf = (s, u, p) => { const d = p.clone().sub(b.joint(`upper_arm_${s}`)).normalize(), down = Y.clone().negate().addScaledVector(d, d.y).normalize(), out = d.clone().cross(down).normalize(), a = rad(lerp(...swing[s], u)); if (out.x * (s === 'r' ? -1 : 1) < 0) out.negate(); return down.multiplyScalar(Math.cos(a)).addScaledVector(out, Math.sin(a)); };
    const place = (u) => SIDES.map((s) => {
      const { p, q, fingers } = slide[s](u), pole = poleOf(s, u, p);
      b.fingers[s] = fingers;
      b.reach(s, (o) => [at(o.wrist, p), facing(o.m, q, 14), elbowTo(o, pole, 60)], { wrist: 0, lim: { hand: [-60, 50] } });
      const { hand, deviation, elbow } = b.arm[s];
      return { s, tilt: b.plant(s, q), hand, deviation, elbow, miss: b.joint(`hand_${s}`).distanceTo(p) * 1000 };
    });
    body(1); for (const s of SIDES) b.aimAt(s, slide[s](1).p, poleOf(s, 1, slide[s](1).p), -60);
    for (let u = 1; u > -0.01; u -= 0.125) { const l = body(u), r = place(u); log(`u ${u}: ${armText(r)}`); log(`   таз ${xyz(b.hips())}, плечо ${xyz(b.joint('upper_arm_r'))}, прямая нога ${l.r.knee.toFixed(1)}°, коврик: ` + floorText(b)); log('   кожа, мм: ' + skinText(b, ['кисть r/бедро r', 'кисть l/бедро r', 'кисть r/голень r', 'кисть l/голень r', 'кисть r/стопа r', 'кисть l/стопа r', 'кисть l/стопа l', 'кисть l/голень l', 'кисть r/кисть l', 'предплечье r/бедро r', 'предплечье l/бедро r', 'предплечье l/голень l', 'предплечье l/бедро l', 'бедро r/корпус', 'стопа l/бедро r', 'стопа l/голень r'])); }
    return cycle(b, log, { rhythm: RHYTHM, pose: (u, t) => { body(u - 0.03 * breath(t)); place(u); }, levels: { 'hamstring@r': 1, 'gastrocnemius_medial@r': 0.45, 'gastrocnemius_lateral@r': 0.45 }, gear: () => [matUnder(b)] });
  },
  'cat-stretch': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 4 }), FULL = 0.505; // от плеча до запястья: руки почти прямые
    dress(b, H);
    const flat = { spine: [0, 0, 0, 0, 0], neck: [-2, -2, -2], protraction: 6 }, round = { spine: [12, 14, 15, 14, 9], neck: [14, 12, 8], protraction: 20 };
    const shape = (u) => {
      const mix = (k) => flat[k].map((v, i) => lerp(v, round[k][i], u));
      b.spine = { flexion: mix('spine') }; b.neck = { flexion: mix('neck') };
      for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(flat.protraction, round.protraction, u), elevation: 0 });
    };
    // колени и подъёмы стоп на коврике, таз ходит по дуге вокруг колен
    const footQ = kneeling(fig, 6), instep = b.patch('instep', /^(foot|toes)_r$/), knee = b.patch('knee', /^(shin(_ease\d)?|thigh_ease2)_r$/), w0 = fig.pose({}).world, a0 = fig.joint(w0, 'foot_r'), v = V(0, 0, 0);
    let low = Infinity;
    for (const i of instep.ids) low = Math.min(low, v.fromArray(fig.rest.P, i * 3).sub(a0).applyQuaternion(footQ).y);
    const ankleY = F - 0.003 - low, X0 = 0.095;
    let kneeY = 0.065;
    const legs = (lean) => { // lean — на сколько ° бедро наклонено вперёд от отвеса
      const K = V(-X0, kneeY, 0), A = V(-X0, ankleY, -Math.sqrt(0.3995 ** 2 - (kneeY - ankleY) ** 2)), dx = X0 - 0.0869, L = Math.sqrt(0.4223 ** 2 - dx * dx);
      b.hipsAt(V(0, K.y + L * Math.cos(rad(lean)), L * Math.sin(rad(lean))));
      const h = b.joint('thigh_r'), l = b.legTo('r', { p: A, q: footQ, pole: K.clone().sub(h.add(A).multiplyScalar(0.5)) });
      b.mirror('r', ['leg']);
      return l;
    };
    shape(0); b.pitch = 84; for (let i = 0; i < 3; i++) { legs(0); kneeY -= b.gap(knee, Y, F) + 0.004; }
    // плечи остаются над ладонями: наклон таза даёт их высоту, наклон бёдер — место вдоль коврика
    const wristY = F + H.lift - 0.002, tall = () => { b.pitch = bisect((p) => { b.pitch = p; return b.joint('upper_arm_r').y - b.hips().y - (wristY + FULL - 0.002 - b.hips().y); }, 100, 20, 26); };
    legs(0); tall();
    const sh = b.joint('upper_arm_r'), palm = V(-0.215, wristY, sh.z + 0.02), q = H.turn(Y, V(-0.06, 0, 1)), pole = V(-0.2, 0, -1);
    log(`колено ${cm(kneeY)}, голеностоп ${cm(ankleY)}, плечо ${xyz(sh)}, до запястья ${cm(sh.distanceTo(palm))}`);
    const set = table(6, (u) => { shape(u); const lean = bisect((k) => { for (let i = 0; i < 3; i++) { legs(k); tall(); } return b.joint('upper_arm_r').z - sh.z; }, -25, 30, 16); return [lean, b.pitch]; });
    const body = (u) => { shape(u); const [lean, pitch] = set(u); b.pitch = pitch; return legs(lean); };
    body(0); b.aimAt('r', palm, pole, -130); b.arm.r.hand = -80;
    const place = () => { const r = planted(b, 'r', { p: palm, q, pole, wrist: -88 }); b.mirror('r', ['arm']); return r; };
    for (const u of [0, 0.25, 0.5, 0.75, 1]) { const l = body(u), r = place(), a = b.arm.r; log(`u ${u}: бедро ${set(u)[0].toFixed(1)}°, наклон таза ${b.pitch.toFixed(0)}, таз ${xyz(b.hips())}, плечо ${xyz(b.joint('upper_arm_r'))}, голова ${xyz(b.joint('head'))}, колено ${l.knee.toFixed(0)}° ${xyz(b.joint('shin_r'))}, локоть ${a.elbow.toFixed(0)}, запястье ${a.hand.toFixed(0)}/${a.deviation.toFixed(0)}, довёрнута ${r.tilt.toFixed(1)}, не достаёт ${(b.joint('hand_r').distanceTo(palm) * 1000).toFixed(1)}; коврик ${floorText(b)}, кисть ${(b.gap(b.patch('hand low', HAND('r')), Y, F) * 1000).toFixed(0)}`); }
    return cycle(b, log, { rhythm: RHYTHM, pose: (u, t) => { body(u - 0.03 * breath(t)); place(); }, levels: { lower_back: 1, trapezius: 0.45, rhomboids: 0.5 }, gear: () => [matUnder(b)] });
  },
  'butterfly-stretch': (fig, log) => {
    const b = new Body(fig), butt = b.patch('butt', /^(pelvis|thigh(_ease\d)?_[rl])$/, (p) => p[1] > 0.68 && p[1] < 1.0 && p[2] < 0.08);
    const DEEP = 12;
    const shape = (u) => {
      b.pitch = lerp(0, DEEP, u);
      b.spine = { flexion: [lerp(0, 12, u), lerp(0, 14, u), lerp(0, 15, u), lerp(0, 14, u), lerp(0, 11, u)] };
      b.neck = { flexion: [lerp(-1, 8, u), lerp(-1, 7, u), lerp(-1, 6, u)] };
      for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(-6, 14, u), elevation: lerp(6, 8, u) });
    };
    // подошвы сомкнуты посередине, стопы стоят на наружных рёбрах, колени разведены
    const w0 = fig.pose({}).world, a0 = fig.joint(w0, 'foot_r'), t0 = fig.joint(w0, 'toes_r'), foot = b.patch('foot r', /^(foot|toes)_r$/), v = V(0, 0, 0);
    const turn = spin(Z, 86).multiply(spin(Y, deg(Math.atan2(a0.x - t0.x, t0.z - a0.z))));
    let edge = Infinity, sole = -Infinity;
    for (const i of foot.ids) { v.fromArray(fig.rest.P, i * 3).sub(a0).applyQuaternion(turn); edge = Math.min(edge, v.y); sole = Math.max(sole, v.x); }
    const ankle = V(-sole + 0.001, F - 0.003 - edge, 0.6);
    const legs = () => { const l = b.legTo('r', { p: ankle, q: turn, pole: V(-1, 0.32, 0.1) }); b.mirror('r', ['leg']); return l; };
    const seat = (u) => { shape(u); let y = 0.11; for (let i = 0; i < 4; i++) { b.hipsAt(V(0, y, 0)); legs(); y += F - 0.004 - b.gap(butt, Y, 0); } return [y]; };
    const sitting = table(6, seat), body = (u) => { shape(u); b.hipsAt(V(0, sitting(u)[0], 0)); return legs(); };
    const show = (u) => { const l = body(u); log(`u ${u}: таз ${xyz(b.hips())}, плечо ${xyz(b.joint('upper_arm_r'))}, голова ${xyz(b.joint('head'))}, колено ${xyz(b.joint('shin_r'))} ${l.knee.toFixed(0)}°, стопа ${xyz(ankle)}; коврик ${floorText(b)}; ${skinText(b, ['стопа r/стопа l', 'голень r/бедро r', 'бедро r/корпус', 'голова /корпус'])}`); };
    show(1); show(0);
    // ладони на затылке, кончики пальцев встречаются посередине; голову руки не тянут — кисти ходят вместе с ней
    const w = b.world(), hj = b.joint('head', w), up = V(0, 1, 0).transformDirection(w[b.id('head')]), rear = V(0, 0, -1).transformDirection(w[b.id('head')]), a = rad(65), tilt = rad(4);
    const shell = new Shell({ a: hj, d: up, e: rear, from: -0.06, to: 0.24 }).add(fig, b.patch('head skin', /^(head|neck_0\d)$/), w).done();
    const out = rear.clone().multiplyScalar(Math.cos(a)).addScaledVector(X, -Math.sin(a)), along = rear.clone().multiplyScalar(Math.sin(a)).addScaledVector(X, Math.cos(a));
    const hold = drape(b, 'r', shell, { at: { s: 0.075, out }, dir: along.multiplyScalar(Math.cos(tilt)).addScaledVector(up, Math.sin(tilt)), name: 'кисть на затылке' }, log), grab = keep(b, 'head', hold, w);
    b.fingers.r = hold.fingers; b.fingers.l = hold.fingers;
    // локти: наверху разведены и смотрят вперёд, при наклоне опускаются между ног
    const arms = (u) => {
      const { p, q } = grab(), d = p.clone().sub(b.joint('upper_arm_r')).normalize(), e1 = X.clone().negate().addScaledVector(d, d.x).normalize(), g = rad(lerp(35, 50, u));
      const pole = e1.multiplyScalar(Math.cos(g)).addScaledVector(d.clone().cross(e1.clone().normalize()), Math.sin(g));
      const r = b.reach('r', (h) => [at(h.wrist, p), facing(h.m, q, 14), elbowTo(h, pole, 60)], { wrist: 0, lim: { hand: [-65, 50] } }), { hand, deviation, elbow } = b.arm.r;
      const miss = b.joint('hand_r').distanceTo(p) * 1000, tilt = b.plant('r', q);
      b.mirror('r', ['arm']);
      return { s: 'r', miss, tilt, hand, deviation, elbow, error: r.error };
    };
    for (const u of [0, 0.25, 0.5, 0.75, 1]) { body(u); if (u === 0) b.aimAt('r', grab().p, V(-1, 0, 1), -90); log(`u ${u}: ${armText([arms(u)])}, локоть ${xyz(b.joint('forearm_r'))}; ${skinText(b, ['предплечье r/бедро r', 'предплечье r/голень r', 'предплечье r/корпус', 'предплечье r/голова', 'предплечье r/плечо r', 'плечо r/корпус', 'кисть r/кисть l', 'кисть r/голова', 'кисть r/корпус', 'голова /корпус'])}`); }
    return cycle(b, log, { rhythm: BEND, pose: (u) => { body(u); arms(u); }, levels: { adductor_longus: 1, adductor_brevis: 1, adductor_magnus: 1, gracilis: 1, lower_back: 0.45 }, gear: () => [matUnder(b)] });
  },
};
/** Лежащее тело, прямая нога, руки под бедром и проверки — для других упражнений на коврике. */
export { armText, bisect, floorText, holdThigh, layLeg, lieDown, matUnder, skinText, table };
