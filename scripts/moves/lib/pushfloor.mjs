// Упор лёжа, в котором тело смещается вбок, поворачивается вокруг стоп, отрывается от пола или стоит на трёх точках.
// Задаётся, где середина плечевого пояса; тело остаётся прямой линией от неё до стоп, ладони и носки стоят точно — всё считается без подбора углов.
// Голова — к +z, лицом вниз; правая сторона — x < 0. Подушечки стоп — около z = 0. Углы — в градусах, длины — в метрах.
import * as THREE from 'three';
import { V, deg, lerp, rad, s5 } from './kit.mjs';
import { Body, SIDES, X, Y, at as miss, cm, flip, flipQ, spin, xyz } from './body.mjs';
import { armTo, bones, footing, legBy, wristOf } from './flow-limbs.mjs';
import { planted } from './hands.mjs';
import { lowest } from './prone.mjs';
import { MAT, openHand } from './pushups.mjs';
import { minimize, root } from './solve.mjs';

export const SPINE = [-1, -2, -1, 0, 1];
const FPS = 15, PALM = /^(hand|(index|middle|ring|little|thumb)_0\d)_/;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/** Плавно от 0 до 1, пока t идёт от a до b. */
export const ease = (t, a, b) => s5(clamp((t - a) / (b - a), 0, 1));
/** Раскрытая ладонь на полу: пальцы вперёд и на yaw ° наружу. q — поворот правой кисти. */
export const palm = (fig, log, yaw = 8, how = {}) => { const H = openHand(fig, { spread: 5, ...how }, log), ahead = V(-Math.sin(rad(yaw)), 0, Math.cos(rad(yaw))); return { ...H, ahead, q: H.turn(Y, ahead) }; };
/** Место правой ладони на полу: wrist — запястье в [x, z]. */
export const placed = (H, x, z, floor = MAT) => ({ p: V(-x, floor + H.lift, z), q: H.q, ahead: H.ahead });
/** Насколько кисть заходит к середине тела от своего сустава, м: у ладоней, стоящих вплотную, запястья — на этом расстоянии от середины. */
export function inner(fig, H) {
  const { world } = fig.pose(Object.fromEntries(Object.entries(H.fingers).map(([k, a]) => [k + '_r', a]))), inv = world[fig.rig.index.get('hand_r')].clone().invert(), { P } = fig.surface(world, fig.select(/^(hand|(index|middle|ring|little|thumb)_0\d)_r/)), v = V(0, 0, 0);
  let x = -Infinity;
  for (let i = 0; i < P.length; i += 3) x = Math.max(x, v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(inv).applyQuaternion(H.q).x);
  return x;
}
/**
 * Опора на кончики пальцев: ладонь оторвана от пола, пясть наклонена на tilt ° к пальцам, сустав кисти на высоте lift, пальцы разведены на spread. Каждый палец сам сгибается так,
 * чтобы подушечка коснулась пола. Возвращает то же, что palm.
 */
export function fingertips(fig, log, { yaw = 8, tilt = 9, lift = 0.093, spread = 11, round: arch = 5 } = {}) {
  const FOUR = ['index', 'middle', 'ring', 'little'], flat = palm(fig, null, yaw, { spread: 5 }), f = flat.ahead, q = spin(Y.clone().cross(f), tilt).multiply(flat.q), fan = { index: -spread, middle: -spread * 0.2, ring: spread * 0.6, little: spread * 1.4 };
  const angles = (x) => {
    const out = {};
    FOUR.forEach((n, i) => { out[n + '_01'] = { flexion: x[i * 2], spread: fan[n] }; out[n + '_02'] = { flexion: x[i * 2 + 1] }; out[n + '_03'] = { flexion: x[i * 2 + 1] * 0.45 }; });
    out.thumb_01 = { flexion: x[8], abduction: x[9], rotation: x[10] }; out.thumb_02 = { flexion: x[11] }; out.thumb_03 = { flexion: x[12] };
    return out;
  };
  const tips = Object.fromEntries([...FOUR, 'thumb'].map((n) => [n, fig.select(new RegExp(`^${n}_03_r$`), undefined, 0.34)])), hollow = fig.select(/^hand_r$/), v = V(0, 0, 0);
  // точки кисти при этих углах: относительно сустава, в мире
  const seen = (x, part) => {
    const { world } = fig.pose(Object.fromEntries(Object.entries(angles(x)).map(([k, a]) => [k + '_r', a]))), inv = world[fig.rig.index.get('hand_r')].clone().invert(), { P } = fig.surface(world, part), at = V(0, Infinity, 0);
    for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(inv).applyQuaternion(q); if (v.y < at.y) at.copy(v); }
    return at.setY(at.y + lift);
  };
  const start = [12, arch, 12, arch, 12, arch, 12, arch, 10, 25, 0, 12, 12], lim = [...Array(4).fill([[-28, 80], [2, 70]]).flat(), [-20, 50], [-10, 60], [-20, 45], [-8, 60], [-8, 60]];
  const s = minimize(start, (x) => [...FOUR.flatMap((n, i) => [(seen(x, tips[n]).y + 0.0008) * 1000, (x[i * 2 + 1] - arch) * 0.12]), (seen(x, tips.thumb).y + 0.0008) * 1000, ...[8, 9, 10, 11, 12].map((i) => (x[i] - start[i]) * 0.02)], lim, { h: 0.05, iters: 80 });
  const at = Object.fromEntries(Object.entries(tips).map(([n, part]) => [n, seen(s.x, part)]));
  log?.(`на пальцах: сгибы ${s.x.map((a) => a.toFixed(0)).join(' ')}; кончики, мм над полом: ${Object.entries(at).map(([n, a]) => `${n} ${(a.y * 1000).toFixed(1)}`).join(', ')}; ладонь над полом на ${cm(seen(s.x, hollow).y)} см; от запястья вперёд до среднего ${cm(at.middle.dot(f))}, до большого ${cm(at.thumb.dot(f))} см`);
  return { fingers: angles(s.x), lift, q, ahead: f };
}
/** Куда смотрит локоть правой руки: назад и на tuck ° в сторону; up — насколько ещё и вверх. */
export const elbow = (tuck, up = 0) => V(-Math.sin(rad(tuck)), up, -Math.cos(rad(tuck)));

/** Решить f(x) = 0 методом Ньютона с численными производными; h — шаги по неизвестным. */
export function newton(x, f, h, tol = 1e-6) {
  let r = f(x), size = Math.hypot(...r);
  const n = x.length;
  for (let it = 0; it < 30 && size > tol; it++) {
    const J = x.map((_, k) => { const y = [...x]; y[k] += h[k]; return f(y).map((v, i) => (v - r[i]) / h[k]); });
    const M = r.map((v, i) => [...J.map((c) => c[i]), v]);
    for (let c = 0; c < n; c++) {
      let p = c;
      for (let i = c + 1; i < n; i++) if (Math.abs(M[i][c]) > Math.abs(M[p][c])) p = i;
      [M[c], M[p]] = [M[p], M[c]];
      for (let i = 0; i < n; i++) if (i !== c) { const k = M[i][c] / (M[c][c] || 1e-12); for (let e = c; e <= n; e++) M[i][e] -= k * M[c][e]; }
    }
    const d = M.map((row, i) => row[n] / (row[i] || 1e-12));
    let t = 1, better = false;
    for (; t > 1e-3 && !better; t /= 2) { const y = x.map((v, k) => v - d[k] * t), q = f(y), s = Math.hypot(...q); if (s < size) { x = y; r = q; size = s; better = true; } }
    if (!better) break;
  }
  f(x);
  return { x, size };
}

export class Prone extends Body {
  /** hand — раскрытая ладонь (palm); feet — { x — подушечка стопы от середины наружу, z, yaw — носок наружу } на обе стороны или { r, l }. */
  constructor(fig, { hand, feet = { x: 0.085 }, floor = MAT, spine = SPINE, neck = -4, lift = -4 } = {}) {
    super(fig);
    const rest = fig.pose({}).world;
    this.crown = this.id('spine_05');
    this.middle = fig.joint(rest, 'upper_arm_r').setX(0).applyMatrix4(rest[this.crown].clone().invert());
    Object.assign(this, { twist: 0, floor, feet: feet.r ? feet : { r: feet, l: feet }, phi: { r: 62, l: 62 }, pitch: 78, info: {} });
    this.spine = { flexion: spine }; this.neck = { flexion: neck };
    for (const s of SIDES) { this.arm[s].elevation = lift; if (hand) this.fingers[s] = hand.fingers; }
  }
  /** yaw — куда смотрит голова в плоскости пола, pitch — наклон, twist — поворот вокруг длинной оси тела: плюс — правое плечо ниже левого. */
  turn() { return spin(Y, this.yaw).multiply(spin(X, this.pitch)).multiply(spin(Y, this.twist)); }
  /** Середина плечевого пояса: она не зависит от лопаток. */
  chest(W = this.world()) { return this.middle.clone().applyMatrix4(W[this.crown]); }

  /**
   * Стопа на подушечке в [x, z]: phi — угол подошвы к полу, lean — на сколько ° пятка ушла вокруг подушечки вслед за телом (плюс — голова левее),
   * up — насколько стопа над полом, loose — насколько расслаблены пальцы, about — { a, c }: место стопы повёрнуто на a ° вокруг точки c (тело обходит круг).
   */
  sole(s, { x, z = 0, yaw = 4, up = 0, loose = 0, about = null }, phi, lean = 0) {
    if (about) {
      const o = this.sole(s, { x, z, yaw, up, loose }, phi, lean - about.a), R = spin(Y, about.a), go = (v) => v.sub(about.c).applyQuaternion(R).add(about.c);
      return { p: go(o.p), q: R.clone().multiply(o.q), toes: R.clone().multiply(o.toes), ball: go(o.ball) };
    }
    const F = footing(this.fig), zero = F.place('r', { x: 0, z: 0, yaw, floor: this.floor }).ball, o = F.place('r', { x: 0, z: 0, yaw, phi, floor: this.floor, clear: up, loose });
    const d = V(-x - zero.x, 0, z - zero.z), ball = o.ball.clone().add(d), R = spin(Y, s === 'r' ? lean : -lean), p = o.p.clone().add(d).sub(ball).applyQuaternion(R).add(ball), q = R.multiply(o.q);
    return s === 'r' ? { p, q, toes: o.toes, ball } : { p: flip(p), q: flipQ(q), toes: flipQ(o.toes), ball: flip(ball) };
  }

  /**
   * Лечь прямой линией: at — середина плечевого пояса, line — излом в тазу (0 — корпус продолжает ноги, плюс — таз выше), side — излом вбок, knee — сгиб коленей.
   * phi — угол подошв: тогда at.z находится сам (носки стоят, тело ходит вокруг них). raise — { r, l }: 0 — стопа на полу, 1 — поднята на high.
   */
  lay({ at, twist = 0, line = 1.5, side = 0, knee = 3, phi = null, lean = 0.85, raise = {}, high = 0.07, point = 84 }) {
    const { fig } = this, goal = at.clone(), L = Object.fromEntries(SIDES.map((s) => [s, bones(fig, 'leg', s).span(knee[s] ?? knee)])), H = {}, A = {};
    this.twist = twist;
    const f = ([pitch, yaw, z = goal.z]) => {
      Object.assign(this, { pitch, yaw }); goal.z = z;
      const W = this.world(), d = goal.clone().sub(this.chest(W)), back = this.turn().invert();
      this.shift.add(d);
      for (const s of SIDES) {
        H[s] = this.joint('thigh_' + s, W).add(d);
        const foot = (a) => (A[s] = this.sole(s, this.feet[s], a, yaw * lean));
        if (phi === null) this.phi[s] = root((a) => (foot(a).p.distanceTo(H[s]) - L[s]) * 1000, this.phi[s], this.phi[s] + 1, 1e-5); else this.phi[s] = phi;
        foot(this.phi[s]);
      }
      const g = H.r.clone().add(H.l).sub(A.r.p).sub(A.l.p).applyQuaternion(back), out = [deg(Math.atan2(g.z, g.y)) + line, deg(Math.atan2(g.x, g.y)) - side];
      if (phi !== null) out.push((SIDES.reduce((k, s) => k + A[s].p.distanceTo(H[s]) - L[s], 0) / 2) * 200);
      return out;
    };
    const r = newton(phi === null ? [this.pitch, this.yaw] : [this.pitch, this.yaw, goal.z], f, [0.01, 0.01, 1e-4]), W = this.world(), axis = X.clone().applyQuaternion(this.turn());
    this.info = { off: r.size, legs: {} };
    for (const s of SIDES) {
      const k = raise[s] ?? 0;
      let foot = A[s];
      if (k > 0) { // свободная нога прямая: стопа над своим местом и чуть дальше — там, где нога как раз дотягивается
        foot = this.sole(s, { ...this.feet[s], up: high * k, loose: ease(k, 0, 0.7) }, lerp(this.phi[s], point, k), this.yaw * lean);
        const v = foot.p.clone().sub(H[s]);
        foot.p.z = H[s].z - Math.sqrt(Math.max(0, L[s] ** 2 - v.x ** 2 - v.y ** 2));
      }
      this.info.legs[s] = legBy(this, s, { ...foot, axis }, W[this.id('pelvis')]);
    }
    return this;
  }

  /**
   * Упереться рукой: spot — { p, q } сустава кисти для правой руки (у левой отражается, если own не задан); straight и bent — куда смотрит локоть у прямой и у согнутой руки
   * (для правой). Между ними направление меняется вместе со сгибом, поэтому локоть не прыгает.
   */
  prop(s, spot, { straight = elbow(30), bent = elbow(45, 0.75), full = 95 } = {}) {
    const right = s === 'r', B = bones(this.fig, 'arm', s), side = (v) => (right ? v.clone() : flip(v)), p = side(spot.p), q = right ? spot.q : flipQ(spot.q), heading = spin(Y, this.yaw);
    const a = straight.clone().normalize(), c = bent.clone().normalize();
    const pole = (S) => side(a.clone().lerp(c, ease(B.bend(p.distanceTo(S)), 5, full)).normalize()).applyQuaternion(heading);
    const r = armTo(this, s, { p, q, pole }, { straight: -7 });
    return (this.info[s] = r);
  }
  /** Обе ладони стоят одинаково. */
  props(spot, how) { for (const s of SIDES) this.prop(s, spot[s] ?? spot, how?.[s] ?? how); return this.info; }
  blades(protraction, elevation) { for (const s of SIDES) { this.arm[s].protraction = protraction[s] ?? protraction; if (elevation !== undefined) this.arm[s].elevation = elevation[s] ?? elevation; } return this; }

  /** Насколько грудь и живот над ковриком, м; face — лицо. */
  gapOf(name = 'chest') { return lowest(this, this.patch('над полом ' + name, name === 'face' ? /^(head|neck)/ : /^(spine|scapula|clavicle|pelvis)/)) - this.floor; }
  /** Всё о позе одной строкой: по ней видно, верно ли стоят руки и ноги. */
  text() {
    const W = this.world(), arm = (s) => {
      const S = this.joint('upper_arm_' + s, W), E = this.joint('forearm_' + s, W), H = this.joint('hand_' + s, W), u = E.clone().sub(S), k = s === 'r' ? -1 : 1, f = E.clone().sub(H), [w, dev] = wristOf(this, s);
      return `${s}: локоть ${(this.info[s]?.bend ?? this.arm[s].elbow).toFixed(0)}°${this.info[s]?.miss > 0.5 ? ` НЕ ДОСТАЁТ ${this.info[s].miss.toFixed(0)} мм` : ''}, к корпусу ${deg(Math.atan2(k * u.x, -u.z)).toFixed(0)}°, высота ${cm(E.y)}, предплечье от отвеса вбок ${deg(Math.atan2(k * f.x, f.y)).toFixed(0)}° и к ногам ${deg(Math.atan2(-f.z, f.y)).toFixed(0)}°, разворот ${this.arm[s].supination.toFixed(0)}, запястье ${w.toFixed(0)} (${dev.toFixed(0)})`;
    };
    const legs = SIDES.map((s) => this.info.legs?.[s]?.miss > 0.5 ? ` НОГА ${s} НЕ ДОСТАЁТ ${this.info.legs[s].miss.toFixed(0)} мм` : '').join('');
    return `плечи ${xyz(this.chest(W))}, наклон ${this.pitch.toFixed(1)}°, поворот ${this.yaw.toFixed(1)}°, подошвы ${this.phi.r.toFixed(0)} ${this.phi.l.toFixed(0)}, над ковриком грудь ${cm(this.gapOf())} лицо ${cm(this.gapOf('face'))}${legs}${this.info.off > 1e-3 ? ` НЕ СОШЛОСЬ ${this.info.off.toFixed(3)}` : ''}\n     ${SIDES.map(arm).join('\n     ')}`;
  }
  /** Все точки кистей и стоп, которые касаются пола. */
  standing() { const P = this.surface(this.patch('опора', /^(hand|index|middle|ring|little|thumb|foot|toes)/)), out = []; for (let i = 0; i < P.length; i += 3) if (P[i + 1] < this.floor + 0.003) out.push(V(P[i], 0, P[i + 2])); return out; }
  /** Где центр тяжести: на сколько см он внутри опоры (минус — снаружи). points — точки опоры на полу, берётся их выпуклый контур. */
  balance(points = this.standing()) {
    const c = this.com(), all = [...points].sort((a, b) => a.x - b.x || a.z - b.z), side = (a, b, p) => (b.x - a.x) * (p.z - a.z) - (b.z - a.z) * (p.x - a.x);
    const half = (list) => { const out = []; for (const p of list) { while (out.length > 1 && side(out.at(-2), out.at(-1), p) <= 0) out.pop(); out.push(p); } return out.slice(0, -1); };
    const ring = [...half(all), ...half([...all].reverse())];
    return Math.min(...ring.map((p, i) => { const q = ring[(i + 1) % ring.length]; return side(p, q, c) / Math.hypot(q.x - p.x, q.z - p.z); })) * 100;
  }
}

/**
 * Найти высоту плеч: или грудь на gap м над ковриком, или у руки s (стоит в spot) локоть согнут на bend °. pose(at) ставит тело, когда середина плечевого пояса — в at.
 * x и z известны. Возвращает готовую точку.
 */
export function level(b, pose, { x = 0, z, gap, s = 'r', spot, bend }, y = gap === undefined ? 0.5 : 0.27) {
  const at = V(x, y, z), full = bend === undefined ? 0 : bones(b.fig, 'arm', s).span(bend);
  const test = (h) => { at.y = h; pose(at); return gap === undefined ? ((b.prop(s, spot), b.info[s].S.distanceTo(s === 'r' ? spot.p : flip(spot.p))) - full) * 100 : (b.gapOf() - gap) * 100; };
  at.y = root(test, y, y - 0.01, 1e-5);
  test(at.y);
  return at;
}

/** Насколько плечи впереди носков, когда они на высоте y, а подошвы стоят под углом phi: у широко расставленных ног тело короче. */
export const ahead = (b, y, phi, x = 0) => { b.lay({ at: V(x, y, 1.27), phi }); return b.chest().z; };

/**
 * Обычное отжимание: ладони (или пальцы) стоят в spot, тело ходит вниз и вверх прямой линией.
 * z — плечи впереди носков внизу и вверху, gap — от груди до коврика внизу, bend — сгиб локтя вверху, how — куда смотрят локти, blades — лопатки внизу и вверху,
 * lay — остальное для Prone.lay от u (0 — внизу). start — с какого отрезка начинается показ.
 */
export function press(b, log, { spot, z = [1.287, 1.273], gap = 0.04, bend = 7, how, blades = [-13, 8], lay = () => ({}), time = [['down', 2], ['touch', 0.2], ['up', 1.3], ['top', 0.5]], points, ...rest }) {
  const body = (at, u) => { b.blades(lerp(...blades, u)); b.lay({ at, ...lay(u) }); };
  const top = level(b, (at) => body(at, 1), { z: z[1], spot, bend }), low = level(b, (at) => body(at, 0), { z: z[0], gap });
  const pose = (u) => { body(low.clone().lerp(top, u), u); b.props(spot, how); };
  for (const u of [0, 0.5, 1]) { pose(u); log(`${u}: ${b.text()}`); }
  const c = clock(time);
  return film(b, log, { dur: c.total, phases: c.phases, pose: (t) => { const k = c.k(t); pose(k.id === 'touch' ? 0 : k.id === 'top' ? 1 : k.id === 'up' ? ease(k.x, 0, 1) : 1 - ease(k.x, 0, 1)); }, ...rest, gear: () => { pose(1); return rest.gear(b); } });
}

/** Кадр, отражённый слева направо. */
export function mirrored(fig, f) {
  const { rig } = fig, q = rig.joints.map((j) => flipQ(f.q[rig.index.get(j.name.replace(/_(r|l)$/, (_, s) => (s === 'r' ? '_l' : '_r')))])), shift = flip(f.shift);
  return { q, shift, world: rig.world(q, shift) };
}
/** Кадр, повёрнутый вокруг отвесной оси, которая проходит через точку c, на a °. */
export function turned(fig, f, a, c) {
  const R = spin(Y, a), shift = f.shift.clone().sub(c).applyQuaternion(R).add(c), q = f.q.map((v, i) => (i === fig.rig.index.get('root') ? R.clone().multiply(v) : v));
  return { q, shift, world: fig.rig.world(q, shift) };
}

/**
 * Записать повтор: pose(t) ставит тело на момент t. rest(frames) — что делать дальше с кадрами: добавить отражённую половину, повернуть и повторить.
 * phases — отрезки всего повтора. Возвращает то же, что cycle(). Печатает, насколько резко движутся суставы.
 */
export function film(b, log, { dur, pose, phases, levels, gear, extra = {}, rest = (f) => f, tracks, fps = FPS }) {
  const { fig } = b, n = Math.round(dur * fps), rows = [], own = Array.from({ length: n }, (_, i) => {
    rows.push(tracks?.(i / fps) ?? {});
    pose(i / fps);
    const { q, world } = fig.pose(b.angles(), b.shift);
    return { q, world, shift: b.shift.clone() };
  }), frames = rest(own).map((f, i) => ({ ...f, t: i / fps })), N = frames.length;
  let jump = 0, where = '';
  frames.forEach((a, i) => { const c = frames[(i + 1) % N], d = frames[(i + 2) % N]; for (const j of fig.rig.joints) { const e = [12, 13, 14].reduce((s, k) => s + (a.world[j.i].elements[k] - 2 * c.world[j.i].elements[k] + d.world[j.i].elements[k]) ** 2, 0) ** 0.5 * 1000; if (e > jump) { jump = e; where = `${j.name} на ${(((i + 1) % N) / fps).toFixed(2)} с`; } } });
  let from = 0;
  const joined = phases.reduce((l, p) => { const z = l.at(-1); if (z?.id === p.id && z.side === p.side) z.dur += p.dur; else l.push({ ...p }); return l; }, []);
  const spans = joined.map(({ dur: d, ...p }) => ({ ...p, from: Math.round(from * 1e4) / 1e4, to: Math.round((from += d) * 1e4) / 1e4 })), total = N / fps;
  if (Math.abs(from - total) > 1e-3) throw new Error(`отрезки — ${from.toFixed(3)} с, а повтор — ${total.toFixed(3)} с`);
  log(`кадров ${N}, повтор ${total.toFixed(2)} с, самый резкий сдвиг ${jump.toFixed(1)} мм (${where})`);
  // пути грифа и рукоятей приложение знает по именам (как в cycle.mjs), остальные лежат в tracks
  const names = [...new Set(rows.flatMap((r) => Object.keys(r)))], known = names.filter((k) => ['bar', 'lever', 'grip', 'gripL'].includes(k)), more = names.filter((k) => !known.includes(k)), take = (l) => Object.fromEntries(l.map((k) => [k, frames.map((_, i) => rows[i % rows.length][k])])); // во второй половине повтора путь тот же: снаряд стоит посередине
  return { frames, tempo: { total, phases: spans }, extra: { ...(fps === FPS ? {} : { fps }), ...take(known), levels, ...(more.length ? { tracks: take(more) } : {}), gear: gear(frames), ...extra } };
}
/**
 * Отрезки времени по порядку [[id, длительность], …], каждый — целое число кадров. first — с какого момента начинается показ (он на картинке): отрезок, который он разрезает, делится надвое.
 * k(t) → { id, i, x, t }: номер отрезка, его пройденная доля и время от начала списка. half — вторая половина повтора отражает первую, phases тогда — на весь повтор.
 */
export function clock(list, { first = 0, fps = FPS, half = false } = {}) {
  let sum = 0;
  const all = list.map(([id, dur], i) => { const d = Math.round(dur * fps) / fps, from = sum; sum += d; return { id, i, from, to: sum, dur: d }; }), start = Math.round(first * fps) / fps, total = sum;
  const cut = all.flatMap((p) => (start > p.from + 1e-6 && start < p.to - 1e-6 ? [{ id: p.id, dur: start - p.from, from: p.from }, { id: p.id, dur: p.to - start, from: start }] : [{ id: p.id, dur: p.dur, from: p.from }]));
  const order = [...cut.filter((p) => p.from >= start - 1e-6), ...cut.filter((p) => p.from < start - 1e-6)].map(({ id, dur }) => ({ id, dur }));
  return {
    total, phases: half ? [...order, ...order] : order,
    k(t) {
      const T = (((t + start) % total) + total) % total, p = all.find((q) => T < q.to - 1e-9) ?? all.at(-1);
      return { id: p.id, i: p.i, x: clamp((T - p.from) / p.dur, 0, 1), t: T };
    },
  };
}

/** Рука за спиной и другие положения, которые держатся за корпус: ладонь — в точке p, пальцы — вдоль dir, тыл кисти — к n (в мире, для этой стороны). */
export function touchBack(b, s, { p, q, pole, wrist = 0, lim }, iters = 250) {
  let best = Infinity, arm = null;
  for (const t of [-90, -45, 0, 60]) {
    b.aimAt(s, p, pole, t);
    const r = b.reach(s, (h) => [miss(h.wrist, p)], { iters: 1 }) && planted(b, s, { p, q, pole, wrist, lim }, { iters });
    if (r.error < best) { best = r.error; arm = { ...b.arm[s], tilt: r.tilt }; }
  }
  b.arm[s] = arm;
  return { error: best, tilt: arm.tilt };
}
/**
 * Ладонь в воздухе: spot — { p, q } правой кисти на полу. Сначала поднимается основание ладони (tilt ° вокруг кончиков пальцев), потом вся кисть (up, м).
 */
export function aloft(spot, { tilt = 0, up = 0, reach = 0.165 }) {
  const f = spot.ahead.clone().normalize(), tip = spot.p.clone().addScaledVector(f, reach), R = spin(Y.clone().cross(f), tilt);
  return { ...spot, p: spot.p.clone().sub(tip).applyQuaternion(R).add(tip).add(V(0, up, 0)), q: R.multiply(spot.q) };
}
/** Переставить ладонь из a в c: k — доля шага. Ладонь сходит с пола и ложится на него плавно, вбок идёт, только когда она уже поднята. */
export function stride(a, c, k, { high = 0.045, tilt = 14 } = {}) {
  const e = ease(k, 0.12, 0.88), up = 16 * k * k * (1 - k) * (1 - k), spot = { p: a.p.clone().lerp(c.p, e), q: a.q.clone().slerp(c.q, e), ahead: a.ahead.clone().lerp(c.ahead, e) };
  return aloft(spot, { tilt: tilt * up, up: high * up });
}
/** Участок кисти этой стороны. */
export const handOf = (b, s) => b.patch('кисть ' + s, new RegExp(`${PALM.source}${s}`));
/** Сколько до пола у кисти, м. */
export const underHand = (b, s) => b.gap(handOf(b, s), Y, b.floor);
export { MAT, THREE, V, cm, flip, flipQ, lerp, rad, spin, xyz };
