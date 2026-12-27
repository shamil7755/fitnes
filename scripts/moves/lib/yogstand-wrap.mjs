// Йога стоя: поза орла и наклон в полулотосе — нога и руки заплетены.
import { Body } from './body.mjs';
import { dress, openHand } from './hands.mjs';
import { minimize } from './solve.mjs';
import { FORE, THIGH, UPPER, apart, between as gap, near, on as along, prayer } from './still-yogaa.mjs';
import { Skin } from './stretch-touch.mjs';
import { F, SIDES, THREE, V, Y, Z, ankle, arm, armSpan, armState, armTo, between, chest, course, cycle, fingersAt, footTurn, glide, inLine, leaving, lerp, longHand, pace, palmAt, palmOn, part, poise, posture, quads, rad, reachOut, report, say, turnOf, wristOf, yogaMat } from './yogstand.mjs';

const SHIN = 0.3995;

/** Ноги орла: правое бедро лежит поверх левого, голень уходит наружу и назад, стопа — за икрой. Перенесено из still-yogaa.mjs; o — на сколько сантиметров разведены оси. */
export function crossLegs(b, { thigh = 0.15, over = 0.14, under = 0.098, heel = 0.075, tipOff = 0.08, low = 0.52, toe = V(-0.8, -0.55, 0.05), kneeUp = V(0.05, 0.09, 0.04), back = V(0.045, 0, -0.125), up = V(0.1, 0.5, 0.8) } = {}, log) {
  const Hl = b.joint('thigh_l'), Hr = b.joint('thigh_r'), K = b.joint('shin_l'), A = b.joint('foot_l'), t = toe.clone().normalize(), want = { K: K.clone().add(kneeUp), A: along(K, A, low).add(back) };
  const shinZ = (y) => A.z + ((K.z - A.z) * (y - A.y)) / (K.y - A.y);
  const r = minimize([want.K, want.A].flatMap((p) => p.toArray().map((v) => v * 100)), (v) => {
    const k = V(v[0], v[1], v[2]).divideScalar(100), a = V(v[3], v[4], v[5]).divideScalar(100), tip = a.clone().addScaledVector(t, 0.13);
    return [(k.distanceTo(Hr) - THIGH) * 1000, (k.distanceTo(a) - SHIN) * 1000, apart(gap(along(Hr, k, 0.45), k, along(Hl, K, 0.5), K), thigh), apart(gap(k, a, K, A), under), apart(gap(k, along(k, a, 0.5), along(Hl, K, 0.45), K), over), apart(gap(along(Hr, k, 0.5), k, K, A), 0.1), apart(gap(a, tip, K, A), heel + 0.009), apart(shinZ(a.y) - a.z, heel), apart(shinZ(tip.y) - tip.z, tipOff),
      ...near(k, want.K, 50), ...near(a, want.A, 80)];
  }, [], { iters: 60, h: 1e-2 });
  const [k, a] = [V(...r.x.slice(0, 3)), V(...r.x.slice(3))].map((p) => p.divideScalar(100));
  log?.(`ноги: колено ${say(k)}, голеностоп ${say(a)}, ошибка ${Math.sqrt(r.cost).toFixed(1)}`);
  b.legTo('r', { p: a, q: footTurn(b, 'r', up, t), pole: k.clone().sub(along(Hr, a, 0.5)) });
  return { K: k, A: a, up, toe: t };
}
/** Руки орла: правая под левой, предплечья обвиты, ладони вместе. memo помнит прошлое решение. */
export function braidArms(b, H, memo, { wrist = 0, palm = 0 } = {}, log) {
  const C = chest(b), inv = C.q.clone().invert(), at = (p) => p.clone().sub(C.c).applyQuaternion(inv), S = { r: at(b.joint('upper_arm_r')), l: at(b.joint('upper_arm_l')) }, z = S.r.z, y = S.r.y;
  const nominal = [0.02, y - 0.05, z + 0.21, -0.02, y + 0.045, z + 0.2, 0, y + 0.2, z + 0.2, 0, 0.03].map((v) => v * 100), dir = V(0, 1, 0.08).normalize();
  const read = (v) => { const p = v.map((k) => k / 100), f = p[9], c = V(p[6], p[7], p[8]), ax = V(Math.cos(f), 0, -Math.sin(f)); return { Er: V(p[0], p[1], p[2]), El: V(p[3], p[4], p[5]), Wr: c.clone().addScaledVector(ax, -0.028).add(V(0, -p[10] / 2, 0)), Wl: c.clone().addScaledVector(ax, 0.028).add(V(0, p[10] / 2, 0)), c, ax, rise: p[10] }; };
  const r = minimize(memo.x ?? nominal, (v) => {
    const { Er, El, Wr, Wl } = read(v);
    return [(Er.distanceTo(S.r) - UPPER) * 1000, (El.distanceTo(S.l) - UPPER) * 1000, (Er.distanceTo(Wr) - FORE) * 1000, (El.distanceTo(Wl) - FORE) * 1000,
      apart(gap(S.r, Er, S.l, El), 0.088), apart(gap(S.l, El, Er, Wr), 0.078), apart(gap(S.r, Er, El, Wl), 0.078), apart(gap(Er, along(Er, Wr, 0.75), El, along(El, Wl, 0.75)), 0.08),
      apart(gap(Er, Wr, El, Wl), wrist), apart(gap(Wr, Wr.clone().addScaledVector(dir, 0.12), El, Wl), palm),
      ...v.map((x, i) => (x - nominal[i]) * [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.3, 0.5, 0.15, 0.6][i])];
  }, [], { iters: 80, h: 1e-2 });
  memo.x = r.x;
  const g = read(r.x), E = { r: C.point(g.Er), l: C.point(g.El) };
  prayer(b, H, { c: C.point(g.c), ax: C.dir(g.ax), dir: C.dir(dir), up: g.rise }, { r: (s) => E.r.clone().sub(s), l: (s) => E.l.clone().sub(s) }, log);
  log?.(`руки: ошибка ${Math.sqrt(r.cost).toFixed(1)}, плечи ${say(S.r)} и ${say(S.l)}, локти ${say(g.Er)} и ${say(g.El)}, запястья ${say(g.Wr)} и ${say(g.Wl)} (в осях груди), ладони повёрнуты на ${(r.x[9] * 0.573).toFixed(0)}°`);
}

// Поза орла: правая нога обвивает левую, правая рука под левой, ладони вместе
export const eagle = (fig, log) => {
  const b = new Body(fig), H = openHand(fig, { spread: -9 }), rhythm = pace({ hold: 3.2, out: 3.2, rest: 0.4, back: 3.4 }), foot = { x: 0.06, z: 0, y: F, yaw: 0, pole: V(-0.1, 0, 1) }, over = V(foot.x, 0, b.arch({ z: 0, yaw: 0 }));
  dress(b, H);
  const WRAP = { pitch: 16, hip: [0, 0, 24], flex: [0, 0, 1, 3, 4], turn: -4.6, nod: [-3, -4, -4], girdle: [27, 0] }, memo = {}, ARMS = { wrist: 0.07, palm: 0.065 };
  const LEGS = { thigh: 0.165, over: 0.16, under: 0.11, heel: 0.115, tipOff: 0.135, toe: V(-0.8, -0.5, -0.1), low: 0.42, back: V(0.075, 0, -0.17), kneeUp: V(0.08, 0.1, 0.02) };
  let knot;
  posture(b, WRAP); b.hipsAt(V(0.06, 0.78, -0.1));
  for (let i = 0; i < 12; i++) { posture(b, WRAP); poise(b, 'l', foot, 60, { x: over.x, z: over.z }, () => { knot = crossLegs(b, LEGS); }); braidArms(b, H, memo, ARMS); }
  knot = crossLegs(b, LEGS, log); braidArms(b, H, memo, ARMS, log);
  report(b, log, 'орёл', null, 'l');
  log(`тазобедренные ${say(b.joint('thigh_r'))} и ${say(b.joint('thigh_l'))}, левое колено ${say(b.joint('shin_l'))}, голеностоп ${say(b.joint('foot_l'))}`);

  // ---------- нога: отцепляется от икры, проходит впереди опорного колена и ставится рядом ----------
  const floor = { x: 0.06, z: 0, y: F, yaw: 3 }, land = ankle(b, 'r', floor), flat = footTurn(b, 'r', Y, V(-Math.sin(rad(3)), 0, Math.cos(rad(3))));
  const trail = course([[0, [knot.A, knot.K]], [0.19, [V(0.25, 0.415, -0.035), V(0.22, 0.755, 0.265)]], [0.35, [V(0.26, 0.43, 0.19), V(0.16, 0.775, 0.31)]], [0.5, [V(0.11, 0.44, 0.37), V(0.06, 0.79, 0.31)]], [0.67, [V(-0.07, 0.33, 0.25), V(-0.06, 0.68, 0.31)]], [0.94, [land, V(-0.08, 0.47, 0.2)]], [1, [land, V(-0.08, 0.47, 0.2)]]].map(([at, v]) => [at, v.flatMap((p) => p.toArray())]));
  let rel = null, free;
  const swing = (out) => {
    const v = trail(out), A = V(...v.slice(0, 3)), Hr = b.joint('thigh_r'), pole = V(...v.slice(3)).sub(along(Hr, A, 0.5));
    b.legTo('r', { p: A, q: flat, pole });
    const kn = b.joint('shin_r'), d = A.clone().sub(kn).normalize(), t = kn.clone().sub(Hr), front = t.addScaledVector(d, -t.dot(d)).normalize(), c = Math.cos(rad(18)), e = Math.sin(rad(18));
    const plain = footTurn(b, 'r', d.clone().multiplyScalar(-c).addScaledVector(front, e), front.clone().multiplyScalar(c).addScaledVector(d, e));
    rel ??= plain.clone().invert().multiply(footTurn(b, 'r', knot.up, knot.toe));
    const q = plain.multiply(rel.clone().slerp(new THREE.Quaternion(), part(out, 0, 0.36))).slerp(flat, part(out, 0.55, 0.88));
    free = b.legTo('r', { p: A, q, pole });
  };
  // ---------- руки: правая кисть уходит вперёд, предплечья расходятся, руки раскрываются в стороны ----------
  const HOLD = Object.fromEntries(SIDES.map((s) => [s, armState(b, s)]));
  const shape = (s, aim, m, o) => { b.fingers[s] = longHand.fingers; reachOut(b, s, aim, m, o); return armState(b, s); };
  const WAY = {
    r: [shape('r', V(0.36, 0.02, 1), V(0, 1, -0.3), { bend: 60, straight: 0.5 }), shape('r', V(0.4, -0.34, 1), V(0, 1, 0), { bend: 16 }), shape('r', V(-1, -0.12, 0.22), V(0, 0.2, 1), { bend: 10 })],
    l: [shape('l', V(0.2, 0.62, 0.8), V(0, 1, -0.3), { bend: 74, straight: 0.5 }), shape('l', V(0.4, 0.2, 1), V(0, 1, 0), { bend: 18 }), shape('l', V(-1, -0.12, 0.22), V(0, 0.2, 1), { bend: 10 })],
  };
  const TALL = { pitch: 4, flex: [-1, -1, -1.2, -1, -1], girdle: [0, -3] };
  const state = leaving(rhythm);
  const pose = (t) => {
    const { out, breath } = state(t), k = part(out, 0.1, 0.96);
    posture(b, WRAP, TALL, k, {}, breath);
    for (const s of SIDES) glide(b, s, [HOLD[s], ...WAY[s]], part(out, s === 'r' ? 0 : 0.05, s === 'r' ? 0.92 : 0.97));
    poise(b, 'l', foot, lerp(60, 12, k), { x: lerp(over.x, 0.042, part(out, 0.86, 1)), z: over.z }, () => swing(out), 16);
    return {};
  };
  const res = cycle(b, log, { rhythm, pose: (_, t) => pose(t), levels: { abductors: 0.9, back_deltoids: 0.9, front_deltoids: 0.5, ...quads('l', 0.6), 'gluteus_medius@l': 0.6, 'gluteus_maximus@l': 0.4, rhomboids: 0.6, trapezius: 0.4, 'calves@l': 0.35 }, gear: () => [yogaMat(0)] });
  for (const t of [0, 4, 4.8, 5.6, 6.6]) { pose(t); report(b, log, `${t}`, [free], 'l'); }
  return res;
};

/**
 * Полулотос: правая стопа лежит на левой паховой складке. A — голеностоп, pole — куда смотрит колено (в осях таза);
 * foot — стопа относительно голени, °: [носок вытянут, подошва повёрнута вверх, носок отведён наружу]. Стопа строится от голени, поэтому голеностоп не выкручен.
 */
export function halfLotus(b, { A, pole, foot: [point, roll, out] }) {
  const G = turnOf(b, 'pelvis'), p = A.clone().applyQuaternion(G).add(b.hips()), way = pole.clone().applyQuaternion(G), c = (v) => Math.cos(rad(v)), s = (v) => Math.sin(rad(v));
  b.legTo('r', { p, q: G, pole: way });
  const kn = b.joint('shin_r'), d = p.clone().sub(kn).normalize(), t = kn.sub(b.joint('thigh_r')), front = t.addScaledVector(d, -t.dot(d)).normalize();
  const toe = front.clone().multiplyScalar(c(point)).addScaledVector(d, s(point)), up = d.multiplyScalar(-c(point)).addScaledVector(front, s(point));
  up.multiplyScalar(c(roll)).addScaledVector(up.clone().cross(toe), -s(roll)).normalize();
  toe.multiplyScalar(c(out)).addScaledVector(up.clone().cross(toe).normalize(), -s(out)).normalize();
  return { ...b.legTo('r', { p, q: footTurn(b, 'r', up, toe), pole: way }), up, toe };
}

const FINGERS = ['index', 'middle', 'ring', 'little'];
/**
 * Кисть s берётся за часть тела host: пальцы закрываются, пока не лягут на кожу. avoid — какие суставы образуют кожу, в которую рука не должна входить.
 * flex — привычный сгиб пальцев [основание, середина], thumb — большой палец [сгиб, отведение, кончик], soft — на сколько мм кожа продавлена.
 * place(v) → { p, q, pole } — где стоит кисть при своих числах v (x0 — начальные, limits — границы): тогда место подбирается вместе с пальцами, без place кисть остаётся на месте.
 * Возвращает { fingers, v, cost }.
 */
export function takeHold(b, s, { host, avoid = null, flex = [35, 55], thumb = [10, 20, 20], soft = 1, weights = {}, place = null, x0 = [], limits = [], iters = 40 }, log) {
  const { fig } = b, w0 = b.world(), skinOf = (re) => new Skin(fig.surface(w0, fig.select(re))), skin = skinOf(host), wall = avoid && skinOf(avoid), flat = openHand(fig, { spread: 0 }).fingers, M = x0.length;
  const pick = (re, each) => { let k = 0; return fig.select(re, () => k++ % each === 0, 0.34); }, pull = { 1: 0.12, 2: 0.5, 3: 0.9, thumb1: 0.03, thumb2: 0.25, thumb3: 0.6, ...weights };
  const parts = Object.fromEntries([...FINGERS, 'thumb'].flatMap((f) => [1, 2, 3].map((i) => [f + i, pick(new RegExp(`^${f}_0${i}_${s}$`), 3)]))), palm = pick(new RegExp(`^hand_${s}$`), 6), fore = pick(new RegExp(`^(radius|forearm)(_\\w+)?_${s}$`), 8);
  const fingersOf = (v) => {
    const out = structuredClone(flat);
    FINGERS.forEach((f, i) => { out[f + '_01'].flexion = v[i * 2]; out[f + '_02'] = { flexion: v[i * 2 + 1] }; out[f + '_03'] = { flexion: v[i * 2 + 1] * 0.62 }; });
    return Object.assign(out, { thumb_01: { flexion: v[8], abduction: v[9], rotation: 0 }, thumb_02: { flexion: v[10] }, thumb_03: { flexion: v[10] * 0.8 } });
  };
  const put = (v) => { b.fingers[s] = fingersOf(v.slice(M)); if (!place) return null; const o = place(v.slice(0, M)); return armTo(b, s, o); };
  const gaps = (w, soften = 0) => Object.fromEntries(Object.entries(parts).map(([n, p]) => [n, skin.low(b.surface(p, w), soften)])), out = (d, k = 3) => Math.min(0, d + soft) * k, mean = [...FINGERS.flatMap(() => flex), ...thumb];
  /** Ближе всего к телу, мм: точки, которые «глубже» 25 мм, — ошибка знака вдали от кожи, их пропускаем. */
  const clear = (P, soften = 0) => { let m = Infinity; const g = []; for (let i = 0; i < P.length; i += 3) { const d = wall.gap(P[i], P[i + 1], P[i + 2]) * 1000; if (d > -25) { g.push(d); m = Math.min(m, d); } } return soften ? m - soften * Math.log(g.reduce((t, d) => t + Math.exp((m - d) / soften), 0) / 3) : m; };
  const cost = (v) => {
    const r = put(v), w = b.world(), P = b.surface(palm, w), e = Object.entries(gaps(w, 0.8)).map(([n, d]) => { const x = d + soft, k = pull[n] ?? pull[n.at(-1)]; return x > 0 ? (k * x) / (1 + x / 25) : x * 3; });
    e.push(out(skin.low(P, 0.8)));
    if (wall) e.push(out(clear(P, 0.8)), out(clear(b.surface(fore, w), 0.8), 2), ...FINGERS.map((f) => out(clear(b.surface(parts[f + 2], w), 0.8), 1.5)));
    if (r) { const [f, d] = wristOf(b, s); e.push(Math.max(0, Math.abs(f) - 30) * 0.8, Math.max(0, Math.abs(d) - 18) * 1.5, Math.max(0, r.supination - 4, -170 - r.supination) * 1.2, r.miss * 3, ...v.slice(0, M).map((x, i) => (x - x0[i]) * 0.02)); }
    for (let i = 0; i < 11; i++) e.push((v[M + i] - mean[i]) * 0.1);
    for (let i = 0; i < 6; i++) e.push((v[M + i] - v[M + i + 2]) * 0.12);
    return e;
  };
  const r = minimize([...x0, ...FINGERS.flatMap(() => [flex[0] - 20, flex[1] * 0.4]), ...thumb], cost, [...limits, ...FINGERS.flatMap(() => [[-25, 85], [0, 95]]), [-20, 45], [-10, 65], [-5, 50]], { h: 0.1, iters });
  put(r.x);
  const w = b.world(), [f, d] = wristOf(b, s);
  log?.(`хват ${s}: ошибка ${Math.sqrt(r.cost).toFixed(1)}, место ${r.x.slice(0, M).map((v) => v.toFixed(1)).join(' ')}, запястье ${f.toFixed(0)}/${d.toFixed(0)}, сгиб ${r.x.slice(M).map((v) => v.toFixed(0)).join(' ')}; до кожи, мм: ладонь ${skin.low(b.surface(palm, w)).toFixed(0)}, ${Object.entries(gaps(w)).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(', ')}${wall ? `; до тела: ладонь ${clear(b.surface(palm, w)).toFixed(0)}, предплечье ${clear(b.surface(fore, w)).toFixed(0)}` : ''}`);
  return { fingers: b.fingers[s], v: r.x.slice(0, M), cost: r.cost };
}

// Наклон в полулотосе: стоит на левой ноге, правая стопа лежит у паха на левом бедре, правая рука за спиной держит её за пальцы. Наклон вперёд, левая ладонь — на блоке
export const boundFold = (fig, log) => {
  const b = new Body(fig), H = openHand(fig, { spread: 2 }), rhythm = pace({ hold: 3, out: 2.7, rest: 0.4, back: 2.9 }), state = leaving(rhythm), foot = { x: 0.07, z: 0, y: F, yaw: 3 }, over = V(foot.x, 0, b.arch({ z: 0, yaw: 0 }));
  dress(b, longHand); b.fingers.l = H.fingers;
  const BLOCK = [0.1, 0.23, 0.15], top = F + BLOCK[1], GIRDLE = [-14, -6];
  const TALL = { pitch: 2, flex: -1, turn: -6, look: 7, r: GIRDLE, l: [0, 0] }, FOLD = { pitch: 86, flex: [1, 2, 2, 2, 2], turn: -5.6, look: 5, nod: 2, r: GIRDLE, l: [4, 0] };
  const mix = (P, Q, k) => (Array.isArray(P) ? P.map((v, i) => lerp(v, Q[i], k)) : P.clone().lerp(Q, k)), UP = { A: V(0.12, 0.09, 0.135), pole: V(-0.8, -1, 0.3), foot: [28, 28, 40] }, DOWN = { A: V(0.11, 0.17, 0.145), pole: V(-1, -0.3, 0.42), foot: [20, 70, 45] };
  let free, main, held = null;
  /** k: 0 — стоит прямо, 1 — наклон. */
  const stand = (k, breath = 0) => {
    posture(b, TALL, FOLD, k, {}, breath);
    main = poise(b, 'l', foot, 5, { x: over.x, z: over.z }, () => { free = halfLotus(b, Object.fromEntries(Object.keys(UP).map((n) => [n, mix(UP[n], DOWN[n], k)]))); }, 16);
  };
  // ---------- правая кисть снизу обхватывает пальцы стопы: место, поворот и сгиб пальцев подобраны стоя и в наклоне, между ними — плавно ----------
  const big = b.patch('bigtoe_r', /^toes_r/, (p) => p[0] > -0.085), POLE = V(0, 0.2, -1), pel = (v) => v.clone().applyQuaternion(turnOf(b, 'pelvis'));
  const hook = (name, x0) => {
    const P = b.surface(big), T = V(0, 0, 0), n = P.length / 3; for (let i = 0; i < P.length; i += 3) T.add(V(P[i], P[i + 1], P[i + 2]).divideScalar(n));
    const G = turnOf(b, 'pelvis'), D = (v) => v.applyQuaternion(G), pole = pel(POLE);
    // пальцы кисти: вбок на yaw ° от прямой «вперёд» и вверх на pitch °, ладонь вверх с креном roll °; far и low — на сколько см запястье позади и ниже большого пальца стопы
    const place = ([yaw, pitch, roll, far, low]) => {
      const c = Math.cos(rad(pitch)), f = V(Math.sin(rad(yaw)) * c, Math.sin(rad(pitch)), Math.cos(rad(yaw)) * c), palm = Y.clone().addScaledVector(f, -f.y).normalize().applyAxisAngle(f, rad(roll));
      return { p: T.clone().addScaledVector(D(f.clone()), -far / 100).addScaledVector(D(palm.clone()), -low / 100), q: palmOn(H, 'r', D(palm.clone()).negate(), D(f.clone())), pole };
    };
    const best = takeHold(b, 'r', { host: /^(foot|toes)_r/, avoid: /^(pelvis|spine_0[123]|thigh(_ease\d)?_l)$/, flex: [40, 55], thumb: [10, 15, 25], place, x0, limits: [[-20, 75], [-50, 40], [-20, 80], [6, 15], [0, 7]] }, log), o = place(best.v);
    b.fingers.r = best.fingers; arm(b, 'r', o, pole, log, name);
    const Q = new THREE.Quaternion().setFromRotationMatrix(b.world()[b.id('toes_r')]).invert();
    return { fingers: best.fingers, p: o.p.clone().sub(b.joint('toes_r')).applyQuaternion(Q), q: Q.clone().multiply(o.q) };
  };
  const clasp = (k, name) => {
    const q = new THREE.Quaternion().setFromRotationMatrix(b.world()[b.id('toes_r')]), p = b.joint('toes_r').add(held[0].p.clone().lerp(held[1].p, k).applyQuaternion(q));
    b.fingers.r = fingersAt(held[0].fingers, held[1].fingers, k);
    return arm(b, 'r', { p, q: q.multiply(held[0].q.clone().slerp(held[1].q, k)) }, pel(POLE), name && log, name);
  };
  b.hipsAt(V(0, 0.87, 0)); b.setArm('l', { flexion: 80 }); b.setArm('r', { flexion: -30, elbow: 40 });
  stand(1); stand(1); const down = hook('наклон', [30, -25, 65, 11, 5]);
  stand(0); stand(0); const tall = hook('стоя', [55, -25, 69, 10, 7]);
  held = [tall, down];
  // ---------- левая рука: в наклоне ладонь на блоке под плечом, при подъёме вытягивается вверх ----------
  const sky = () => { b.fingers.l = longHand.fingers; reachOut(b, 'l', V(-0.1, 1, 0.12), V(0, 0, 1), { bend: 6 }); };
  let palm;
  for (let i = 0; i < 14; i++) {
    stand(1); clasp(1);
    b.fingers.l = H.fingers; const S = b.joint('upper_arm_l');
    inLine(b, 'l', V(0, -1, 0), Z, { bend: 7, straight: 0 });
    const e = S.y - (top + H.lift) - armSpan(b, 6, 'l');
    FOLD.pitch += e * 90; // плечо выше, чем нужно, — наклон глубже
    palm = palmAt(H, 'l', { x: S.x + 0.005, z: S.z, yaw: 0, top });
    arm(b, 'l', palm, V(0.5, 0, -1));
  }
  arm(b, 'l', palm, V(0.5, 0, -1), log, 'на блоке'); clasp(1, 'за спиной, наклон'); report(b, log, `наклон ${FOLD.pitch.toFixed(1)}`, [main, free], 'l');
  const onBlock = armState(b, 'l');
  sky(); for (let i = 0; i < 4; i++) { stand(0); clasp(0); sky(); } clasp(0, 'за спиной, стоя'); report(b, log, 'стоя', [main, free], 'l');
  const high = armState(b, 'l');
  const pose = (t) => {
    const { out, breath } = state(t), k = 1 - part(out, 0, 1);
    for (let i = 0; i < 2; i++) {
      stand(k, breath); clasp(k);
      if (out > 0) { between(b, 'l', onBlock, high, part(out, 0.02, 0.98)); b.fingers.l = fingersAt(H.fingers, longHand.fingers, part(out, 0.02, 0.4)); } else { b.fingers.l = H.fingers; arm(b, 'l', palm, V(0.5, 0, -1)); }
    }
    return {};
  };
  const block = { kind: 'yogablock', at: [palm.p.x, F, palm.p.z + 0.055], size: BLOCK };
  const res = cycle(b, log, { rhythm, pose: (_, t) => pose(t), levels: { 'hamstring@l': 1, 'gluteal@l': 0.8, 'calves@l': 0.4, lower_back: 0.4, 'gluteus_medius@l': 0.5 }, gear: () => [yogaMat(0), block] });
  for (const t of [0, 3.6, 4.3, 5, 5.8]) { pose(t); const r = clasp(1 - part(state(t).out, 0, 1), `${t}`); report(b, log, `${t}`, [main, free], 'l'); log(`   колено r ${b.leg.r.shin.flexion.toFixed(0)}, рука мимо ${r.miss.toFixed(1)}, плечо l ${say(b.joint('upper_arm_l'))}, кисть l ${say(b.hand('l').wrist)}`); }
  return res;
};
