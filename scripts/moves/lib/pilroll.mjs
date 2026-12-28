// Пилатес на ролле. Ролл лежит вдоль позвоночника: на нём голова, грудь и таз, по бокам — воздух, и тело едва заметно ловит равновесие.
// Голова — к −z, лицом вверх; правая сторона — x < 0; тазобедренные суставы — у z = 0; верх коврика — F.
import * as THREE from 'three';
import { V, lerp, rad, round, s5, tempo } from './kit.mjs';
import { SIDES, X, Y, cm, sign, spin } from './body.mjs';
import { twoHands, side, sideQ } from './deadbug-prone.mjs';
import { armTo } from './flow-limbs.mjs';
import { F, ROLL, bisect, lift, mix, table } from './rollers.mjs';
import { Plank, onElbows } from './matplank.mjs';
import { SPINE, newton } from './pushfloor.mjs';
import { minimize, root } from './solve.mjs';
import { backOf } from './supine.mjs';
import { armSpan } from './yoga-floor.mjs';

const R = ROLL.r, HIGH = F + R;
/** Ролл вдоль тела: от затылка до копчика; place — его середина. */
export const LONG = { kind: 'foamroll', r: R, length: 0.9, turn: 90 }, place = -0.36;

/** Насколько участок тела не достаёт до ролла, лежащего вдоль z (минус — вмят в него), м. */
export function onTop(b, part, world = b.world()) {
  const P = b.surface(part, world), x0 = b.shift.x;
  let m = Infinity;
  for (let i = 0; i < P.length; i += 3) { const x = P[i] - x0; if (Math.abs(x) < R) m = Math.min(m, Math.hypot(x, P[i + 1] - HIGH) - R); }
  return m;
}
/** Все участки спины на ролле, мм. */
export const touching = (b, world = b.world()) => Object.fromEntries(Object.entries(backOf(b)).map(([k, p]) => [k, onTop(b, p, world) * 1000]));
export const touchText = (b) => { const t = touching(b); return `на ролле, мм: ягодицы ${t.seat.toFixed(0)}, поясница ${t.loin.toFixed(0)}, рёбра ${t.ribs.toFixed(0)}, лопатки ${t.blades.toFixed(0)}, затылок ${t.nape.toFixed(0)}`; };

/** Насколько мягкие ткани и пена проминаются, мм. */
const GOAL = { seat: -9, loin: -3, ribs: -2, blades: -9, nape: -5 };
/**
 * Лечь вдоль ролла. legs() ставит ноги. want — как у GOAL, null — участок не лежит; spine и neck — желаемые сгибы, ° (голова и плечи подняты), stiff — насколько твёрдо они держатся.
 */
export function lieAlong(b, legs, { want = {}, spine, neck = [0, 0, 0], stiff = 0.12 } = {}, log) {
  const goal = { ...GOAL, ...want }, keys = Object.keys(goal).filter((k) => goal[k] !== null), soft = { ribs: 0.3 }, bent = spine ?? [0, 0, 0, 0, 0];
  const set = (x) => { b.pitch = -90 + x[0]; b.shift.y = x[1] / 100; b.spine = { ...b.spine, flexion: x.slice(2, 7) }; b.neck = { flexion: spine ? neck : [x[7], x[7], x[8]] }; };
  b.pitch = -96; b.hipsAt(V(0, HIGH + R + 0.1, 0)); legs();
  for (let i = 0, x = null; i < 2; i++) {
    x = minimize(x ?? [-8, b.shift.y * 100, ...(spine ?? [4, 4, 4, 0, 0]), 0, 0], (v) => {
      set(v);
      const g = touching(b), s = v.slice(2, 7), chest = v[0] + s.reduce((a, c) => a + c, 0);
      return [...keys.map((k) => (g[k] - goal[k]) * (soft[k] ?? 1)), ...s.map((a, k) => (a - bent[k]) * stiff), ...s.slice(1).map((a, k) => (a - bent[k + 1] - s[k] + bent[k]) * stiff), ...(spine ? [] : [v[7] * 0.1, v[8] * 0.1, chest * 0.4, (chest + 2 * v[7] + v[8]) * 0.4])];
    }, [[-60, 60], [-100, 100], ...bent.map((v) => [v - 14, v + 14]), [-15, 15], [-15, 15]], { h: 1e-2, iters: 40 }).x;
    set(x);
    b.hipsAt(V(0, b.hips().y, 0)); legs();
  }
  log?.(`лёжа вдоль ролла: таз ${(b.pitch + 90).toFixed(1)}°, спина ${b.spine.flexion.map((v) => v.toFixed(1)).join(' ')}, шея ${[b.neck.flexion].flat().map((v) => v.toFixed(1)).join(' ')}; ${touchText(b)}; плечо ${b.joint('upper_arm_r').toArray().map(cm).join(':')}, таз на высоте ${cm(b.hips().y)}`);
}

/**
 * Равновесие: середина ролла ходит на пару миллиметров, тело на нём — вдвое дальше, без скольжения. total — длина цикла, size — размах, м.
 * Возвращает { at(t) → смещение ролла, put(b, t) — сдвинуть тело, track(t) — путь ролла }.
 */
export function balance(total, { size = 0.0016, waves = [2, 5] } = {}) {
  const at = (t) => size * (Math.sin((2 * Math.PI * waves[0] * t) / total + 0.7) + 0.6 * Math.sin((2 * Math.PI * waves[1] * t) / total + 2.2));
  return { at, put: (b, t) => { b.shift.x = 2 * at(t); }, track: (t) => ({ roll: [round(at(t), 1e5), round(HIGH), place, round(at(t) / R, 1e5)] }) };
}

/** Прямые руки в воздухе: put(s, k) — 0: отвесно над плечом, 1: за головой, у уха. */
export function skyArms(b, { bend = 3, back = 86, wide = 0.05 } = {}) {
  const { soft } = twoHands(b.fig), l = armSpan(b.fig, bend);
  for (const s of SIDES) { b.fingers[s] = soft.fingers; b.aim(s, { u: V(0, 1, 0), m: V(0, 0, -1), bend: 4, twist: 0 }); }
  return (s, k = 0) => {
    Object.assign(b.arm[s], { protraction: lerp(2, -2, k), elevation: lerp(0, 9, k) });
    const turn = spin(X, -lerp(0, back, k)), dir = V(-wide, 1, 0).normalize().applyQuaternion(turn);
    return armTo(b, s, { p: (S) => S.clone().addScaledVector(side(s, dir), l), q: sideQ(s, soft.turn(V(-1, 0, 0).applyQuaternion(turn), dir)), pole: side(s, V(-0.6, 0, 0.8).applyQuaternion(turn)) }, { straight: -8 });
  };
}

// ---------- ролл поперёк, под стопами или голенями ----------
/** Насколько участок не достаёт до ролла, лежащего поперёк в z (минус — вмят), м. */
export function onBar(b, part, z, world = b.world()) {
  const P = b.surface(part, world);
  let m = Infinity;
  for (let i = 0; i < P.length; i += 3) m = Math.min(m, Math.hypot(P[i + 1] - HIGH, P[i + 2] - z) - R);
  return m;
}
/**
 * Подошва стоит на верху ролла: x, z, yaw — как в Body.step (z — голеностоп), along — где под стопой середина ролла: 0 — под сводом, плюс — ближе к пальцам, м; sink — насколько подошва вмята, м.
 * Возвращает { z — середина ролла, foot — готовое описание для Body.step }.
 */
export function soleOn(b, { x, z, yaw = 4, along = 0, sink = 0.008 }) {
  const bar = b.arch({ z, yaw }) + along, sole = b.patch('стопа r', /^(foot|toes)_r/), foot = { x, z, yaw, sink: 0 };
  b.pitch = -100; b.hipsAt(V(0, 0.3, z - 0.42)); // откуда нога точно достаёт
  const y = bisect((h) => { b.step('r', { ...foot, y: h }); return onBar(b, sole, bar) + sink; }, F + 2 * R - 0.03, F + 2 * R + 0.03);
  return { z: bar, foot: { ...foot, y } };
}

/**
 * Планка на предплечьях, голени лежат на поперечном ролле. Плечи стоят над локтями; line — излом в тазу и knee — сгиб коленей у прямой планки, sit — излом, когда колени опущены на коврик
 * (сгиб коленей тогда находится сам), along — где под голенью ролл: от колена, м; back — плечи позади локтей, м; sink — насколько голени вмяты.
 * Ролл катится под голенями без скольжения. Возвращает { b, pose(u, breath) → путь ролла, bar }: u = 1 — планка, 0 — колени на коврике.
 */
export function shinPlank(fig, log, { half = 0.185, x = 0.085, line = 2, knee = 3, sit = 12, along = 0.24, back = 0.005, sink = 0.01, point = -48 } = {}) {
  const A = onElbows(fig, log, { half }), b = new Plank(fig, { hand: A.hand, feet: { x } }), shins = b.patch('голени', /^(shin|foot)(_ease\d)?_[rl]$/), spot = A.at(0), { E } = spot, L = spot.long;
  const open = root((a) => { b.leg.r = { thigh: { abduction: a }, shin: {}, foot: {}, toes: {} }; b.pitch = 90; return (b.joint('foot_r').x + x) * 100; }, 0, 1, 1e-4);
  let base = null, bent = 30;
  const side = (w) => { const K = b.joint('shin_r', w), d = b.joint('foot_r', w).sub(K).setX(0).normalize(); return { K, d, tilt: Math.atan2(d.y, -d.z) }; };
  // где ролл: голень и коврик катятся по нему без скольжения
  const under = ({ K, d, tilt }) => (base ? (base.s - base.z - R * (tilt - base.tilt) - (HIGH - K.y) * d.y + K.z * d.z) / (d.z - 1) : K.z + d.z * along);
  const put = (hip, fold, breath = 0) => {
    b.spine = { flexion: SPINE.map((v, i) => v - [0, 0.1, 0.4, 0.6, 0.5][i] * breath) }; b.neck = { flexion: [-2, -2, -2].map((v) => v + 0.3 * breath) }; b.blades(8 - 1.2 * breath, -4);
    for (const s of SIDES) b.leg[s] = { thigh: { flexion: hip, abduction: open, rotation: 0 }, shin: { flexion: fold }, foot: { dorsiflexion: point }, toes: { extension: -10 } };
    let z = 0;
    const r = newton([b.pitch, b.shift.y, b.shift.z], ([pitch, y, sz]) => {
      b.pitch = pitch; b.shift.set(0, y, sz);
      const S = b.prop('r', spot).S, w = b.world();
      z = under(side(w));
      return [(S.distanceTo(E) - L) * 200, (S.z - E.z + back) * 200, (onBar(b, shins, z, w) + sink) * 200];
    }, [0.02, 1e-4, 1e-4], 1e-4);
    b.props(spot);
    return { z, off: r.size };
  };
  b.pitch = 86; b.shift.set(0, 0, 0);
  { const c = b.chest(); b.shift.add(V(0, E.y + L + 0.02, E.z)).sub(c); }
  const on = put(line, knee), o = side(b.world());
  base = { z: on.z, tilt: o.tilt, s: (HIGH - o.K.y) * o.d.y + (on.z - o.K.z) * o.d.z };
  log?.(`планка: наклон ${b.pitch.toFixed(1)}°, голень под ${((o.tilt * 180) / Math.PI).toFixed(1)}°, ролл в z ${cm(on.z)}, от колена ${cm(base.s)} см, не сошлось ${on.off.toFixed(4)}; ${b.text()}`);
  const kneesAt = (k) => { put(lerp(line, sit, Math.min(1, k / 40)), k); return (b.under() + 0.004) * 100; };
  for (let k = 3; k < 30; k += 3) kneesAt(k);
  bent = root(kneesAt, 30, 33, 1e-3);
  const low = put(sit, bent);
  log?.(`колени на коврике: сгиб ${bent.toFixed(1)}°, наклон ${b.pitch.toFixed(1)}°, таз ${b.hips().toArray().map(cm).join(':')}, колено ${b.joint('shin_r').toArray().map(cm).join(':')}, ролл в z ${cm(low.z)}, над ковриком ${(b.under() * 1000).toFixed(0)} мм, стопы ${(b.gap(b.patch('стопы', /^(foot|toes)_[rl]/), Y, F) * 1000).toFixed(0)} мм, не сошлось ${low.off.toFixed(4)}`);
  const pose = (u, breath = 0) => { const { z } = put(lerp(sit, line, u), lerp(bent, knee, u), breath); return { roll: [0, round(HIGH), round(z), round((z - base.z) / R)] }; };
  return { b, pose, bar: base.z, spot };
}

// ---------- перекат спиной по ролле ----------
const SPINE_LINE = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'spine_04', 'spine_05', 'neck_01'];
/** Каким местом спина лежит на ролле с серединой в z: s — высота этого места у стоящего человека, м; tilt — наклон спины здесь, радианы (0 — лежит ровно, плюс — голова выше). По линии позвонков: точки кожи скачут. */
function contact(b, z) {
  const w = b.world(), rest = (b.part.spineRest ??= SPINE_LINE.map((n) => b.fig.joint(b.fig.pose({}).world, n).y)), curve = new THREE.CatmullRomCurve3(SPINE_LINE.map((n) => b.joint(n, w).setX(0)), false, 'centripetal'), C = V(0, HIGH, z), last = SPINE_LINE.length - 1;
  const far = (t) => curve.getPoint(t).distanceTo(C);
  let lo = 0, hi = 1;
  { let m = Infinity; for (let i = 0; i <= 60; i++) { const d = far(i / 60); if (d < m) { m = d; lo = Math.max(0, (i - 1) / 60); hi = Math.min(1, (i + 1) / 60); } } }
  for (let i = 0; i < 40; i++) { const p = lo + (hi - lo) * 0.382, q = lo + (hi - lo) * 0.618; if (far(p) < far(q)) hi = q; else lo = p; }
  const t = (lo + hi) / 2, d = curve.getTangent(t), k = Math.min(last - 1, Math.floor(t * last));
  return { s: lerp(rest[k], rest[k + 1], t * last - k), tilt: Math.atan2(d.y, -d.z) };
}
/**
 * Из седа с роллом за поясницей — назад по роллу, пока он не окажется под лопатками. Ролл катится по коврику и под спиной без скольжения, стопы стоят, таз в седе лежит на коврике, дальше — чуть над ним.
 * ahead — насколько таз впереди середины ролла [в седе, лёжа], м; spine и neck — сгибы [в седе, лёжа], ° (позвонки выпрямляются по очереди, снизу вверх); up — на сколько таз приподнят, м;
 * foot — стопы (как в Body.step), start — где ролл в седе, arms(w) — поставить руки: они двигают лопатки, на которых лежит спина.
 * Возвращает { pose(w) → { legs, arms, roll }, text(w) }: w = 0 — сед, 1 — ролл под лопатками.
 */
export function spineRoll(b, { ahead, spine, neck, up = 0.035, foot, arms, start = -0.17, knots = 16 }, log) {
  const back = b.patch('спина на ролле', /^(spine|scapula|clavicle|pelvis)/, (p, n) => n[2] < 0.2), seat = b.patch('таз снизу', /^(pelvis|thigh)/, (p) => p[1] > 0.6 && p[1] < 1.0), part = (w, a, c) => s5(Math.min(1, Math.max(0, (w - a) / (c - a))));
  const shape = (w) => { b.spine = { flexion: spine[0].map((v, i) => lerp(v, spine[1][i], part(w, 0.1 * i, 0.55 + 0.11 * i))) }; b.neck = { flexion: mix(neck[0], neck[1], part(w, 0.2, 1)) }; };
  const over = (w) => lerp(-0.006, up, part(w, 0, 0.4)), gapTo = (w) => lerp(ahead[0], ahead[1], w);
  let at = (w) => start + 0.16 * w, rows;
  const settle = (w) => {
    const c = at(w), y = () => { b.hipsAt(V(0, 0.13, c + gapTo(w))); for (let i = 0; i < 2; i++) { b.steps(foot); b.shift.y -= b.gap(seat, Y, F) - over(w); } };
    shape(w); arms(w, 80);
    b.pitch = bisect((a) => { b.pitch = a; y(); return -lift(b, back, c); }, -96, -25); y();
    return { w, pitch: b.pitch, y: b.hips().y, ...contact(b, c) };
  };
  b.pitch = -70; b.shift.set(0, 0.2, 0);
  for (let i = 0; i < 2; i++) {
    rows = Array.from({ length: knots + 1 }, (_, k) => settle(k / knots));
    const go = rows.map((r) => r.s - rows[0].s + R * (r.tilt - rows[0].tilt)), way = table(knots, (w) => [go[Math.round(w * knots)]], 2);
    at = (w) => start + way(w)[0] - way(0)[0];
  }
  for (const r of rows.filter((_, i) => i % 2 === 0)) log?.(`w ${r.w.toFixed(2)}: корпус ${r.pitch.toFixed(1)}°, таз на высоте ${cm(r.y)}, спина на ролле местом ${(r.s * 100).toFixed(1)} см под углом ${((r.tilt * 180) / Math.PI).toFixed(0)}°, ролл в z ${cm(at(r.w))}`);
  const body = table(knots, (w) => { const r = rows[Math.round(w * knots)]; return [r.pitch, r.y]; }, 2);
  return {
    pose(w) { const [pitch, y] = body(w), z = at(w); shape(w); b.pitch = pitch; b.hipsAt(V(0, y, z + gapTo(w))); const legs = b.steps(foot); return { legs, arms: arms(w, 40), roll: [0, round(HIGH), round(z), round((z - start) / R)] }; },
    text: (w) => `таз над ковриком ${(b.gap(seat, Y, F) * 1000).toFixed(0)} мм, спина над роллом ${(-lift(b, back, at(w)) * 1000).toFixed(1)} мм`,
  };
}
export { F, HIGH, R, SIDES, V, X, Y, cm, lerp, rad, round, sign, tempo };
