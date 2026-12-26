// Мостики лёжа на полу: опора на лопатки и затылок, таз поднимается; ноги и руки каждое упражнение ставит само.
// Плечевые суставы — в z = 0, голова — к −z, ступни — к +z.
import * as THREE from 'three';
import { V, deg, lerp, round } from './kit.mjs';
import { SIDES, X, Y, Z, along, at, cm, elbowTo, flip, flipQ, spin } from './body.mjs';
import { cycle } from './cycle.mjs';
import { gripFor } from './grip.mjs';
import { OVER } from './hang.mjs';
import { press } from './row.mjs';
import { root } from './solve.mjs';
import { footTurn } from './yoga-floor.mjs';
import { MAT } from '../posterior.mjs';

export const T = MAT.thick;
export const mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
export const say = (p) => p.toArray().map(cm).join(' ');
/** Корень возрастающей функции между lo и hi делением пополам. */
export const bisect = (f, lo, hi, n = 22) => { for (let i = 0; i < n; i++) { const m = (lo + hi) / 2; if (f(m) > 0) hi = m; else lo = m; } return (lo + hi) / 2; };
/** Излом линии плечи — таз — колени, °: 0 — прямая, минус — таз провисает. */
export const bend = (b, s = 'r') => { const p = ['upper_arm_', 'thigh_', 'shin_'].map((n) => b.joint(n + s)), a = p[1].clone().sub(p[0]), c = p[2].clone().sub(p[1]); return deg(Math.atan2(c.y, c.z) - Math.atan2(a.y, a.z)); };

/**
 * Лечь на лопатки и затылок: таз выше плеч на tilt °, spine — сгибы позвоночника. legs() ставит ноги.
 * Возвращает lay(tilt, spine, legs).
 */
export function onBlades(b, { sink = { back: 0.004, head: 0.003 }, girdle = { protraction: -2, elevation: -4 }, high = false } = {}) {
  // при высоком тазе (high) на полу лежит и основание шеи, а голова опирается одним затылком
  const back = b.patch(high ? 'плечи и шея' : 'upper', high ? /^(spine_0[2345]|scapula|clavicle|neck_01)/ : /^(spine_0[2345]|scapula|clavicle)/, (p, n) => n[2] < -0.2 && p[1] > 1.05), nape = b.patch(high ? 'затылок' : 'nape', high ? /^head/ : /^(head|neck)/, (p, n) => n[2] < -0.1);
  for (const s of SIDES) Object.assign(b.arm[s], girdle);
  return (tilt, spine, legs) => {
    b.pitch = -90 - tilt; b.spine = { flexion: spine };
    b.shift.set(0, 0, 0);
    b.shift.y = T - sink.back - b.gap(back, Y, 0);
    bisect((k) => { b.neck.flexion = k; return b.gap(nape, Y, T) + sink.head; }, -20, 32);
    b.shift.z -= b.joint('upper_arm_r').z;
    return legs?.();
  };
}
/** Сколько от ягодиц до коврика, м. */
export const seatGap = (b) => b.gap(b.patch('hips', /^(pelvis|thigh|spine_01)/, (p, n) => n[2] < -0.2 && p[1] > 0.74 && p[1] < 1.0), Y, T);

/**
 * Мостик от лёгкого касания пола до одной линии плечи — таз — колено (side — чьё).
 * spine — [внизу, наверху], roll — добавка к сгибам на середине пути (спина отлипает от пола по позвонку); legs(u), hands(b, u) → { tracks, at }; high — наклон корпуса наверху, если он задан;
 * bottom — зазор под ягодицами внизу, м.
 */
export function bridge(fig, log, b, { legs, spine = [[0, 0, 0, 0, 0], [0, 0, 0, 2, 3]], roll = null, sink, girdle, hands, side = 'r', steep = false, high = null, bottom = -0.004, after, ...rest }) {
  const put = onBlades(b, { sink, girdle, high: steep }), of = (u) => { const s = mix(spine[0], spine[1], u); return roll ? s.map((v, i) => v + roll[i] * 4 * u * (1 - u)) : s; };
  let low = 0, top = high ?? 22, last;
  const lay = (tilt, u) => (last = put(tilt, of(u), () => legs(u)));
  for (let i = 0; i < 3; i++) {
    if (high === null) top = root((t) => { lay(t, 1); return bend(b, side); }, top, top + 2, 1e-3); else lay(top, 1);
    hands(b, 1);
    low = bisect((t) => { lay(t, 0); return seatGap(b) - bottom; }, -14, 22); hands(b, 0);
  }
  for (const [name, tilt, u] of [['внизу', low, 0], ['наверху', top, 1]]) {
    lay(tilt, u); hands(b, u);
    log(`${name}: корпус ${tilt.toFixed(1)}°, шея ${b.neck.flexion.toFixed(1)}° на сустав, излом ${bend(b, side).toFixed(1)}°, ноги ${JSON.stringify(last, (k, v) => (typeof v === 'number' ? round(v, 10) : v))}, таз ${say(b.hips())}, колено ${say(b.joint('shin_r'))}, голеностоп ${say(b.joint('foot_r'))}, ${b.text()}`);
  }
  return cycle(b, log, { ...rest, pose: (u, t) => { lay(lerp(low, top, u), u); const h = hands(b, u) ?? {}, more = after?.(u, t) ?? {}; return { at: { ...h.at, ...more.at }, tracks: { ...h.tracks, ...more.tracks } }; } });
}

/** Подошвы вместе, наружные края стоп на коврике, колени разведены. z — голеностоп, tip — на сколько ° подошвы разворачиваются вверх, open — куда смотрит правое колено. */
export function soles(b, { z, tip = 0, open = V(-1, 0.45, 0) }) {
  const { fig } = b, a = Math.tan(tip * Math.PI / 180), q = footTurn(fig, Z, V(-1, -a, 0)), part = b.patch('foot', /^(foot|toes)_r/), o = fig.joint(fig.pose({}).world, 'foot_r'), v = V(0, 0, 0);
  let x = -Infinity, y = Infinity;
  for (const i of part.ids) { v.fromArray(fig.rest.P, i * 3).sub(o).applyQuaternion(q); x = Math.max(x, v.x); y = Math.min(y, v.y); }
  const p = V(-0.0005 - x, T - 0.002 - y, z);
  return () => { const r = b.legTo('r', { p, q, pole: open }); b.mirror('r', ['leg']); return r; };
}

/**
 * Где лежит груз в сгибе бедра: ось — вдоль x, r — от оси до кожи, half — какая часть длины касается тела. Он выталкивается из сгиба по направлению между
 * передом корпуса и верхом бедра (thigh — доля бедра), поэтому при согнутом тазе остаётся в складке и не скатывается по бёдрам. Возвращает середину c и это направление n.
 */
export function onLap(b, r, half, { thigh = 0.5, down = 0 } = {}) {
  const lap = b.patch('lap', /^(pelvis|spine_0[12]|thigh)/, (p, n) => n[2] > -0.1 && p[1] > 0.55), q = b.turn(), hip = b.hips(), leg = b.joint('shin_r').sub(b.joint('thigh_r')).setX(0).normalize();
  const n = Z.clone().applyQuaternion(q).multiplyScalar(1 - thigh).addScaledVector(V(0, leg.z, -leg.y), thigh).normalize();
  const from = hip.addScaledVector(Y.clone().negate().applyQuaternion(q), down).addScaledVector(n, 0.3);
  return { c: press(b, lap, from, n.clone().negate(), r, half), n };
}

/** Штанга с мягкой накладкой в сгибе бедра, кисти держат гриф по бокам: half — середина хвата от середины грифа, poles — куда смотрит локоть [внизу, наверху]. */
export function barOnLap(b, { half, pad, sink = 0.01, poles, lap = {} }) {
  let first = true;
  return (_, u) => {
    const pole = poles[0].clone().lerp(poles[1], u);
    const { c } = onLap(b, pad.r - sink, pad.length / 2, lap), p = V(-half, c.y, c.z);
    if (first) { b.aimAt('r', p.clone().add(V(0, 0, -0.08)), pole, -60); first = false; }
    b.reach('r', (h) => [at(h.hold, p), along(h.dir, OVER), elbowTo(h, pole, 160)], { lim: { hand: [-40, 40] } });
    b.mirror('r', ['arm']);
    return { at: { r: p }, tracks: { bar: [round(c.y), round(c.z)] } };
  };
}

const ALONG = { thumb_01: { flexion: -20, abduction: -8, rotation: 0 }, thumb_02: { flexion: 4 }, thumb_03: { flexion: 8 } };
/**
 * Гантель лежит поперёк в сгибе бедра, ладони лежат сверху на её головах и придерживают их. size — [радиус головы, половина длины] гантели;
 * lap — как в onLap, [внизу, наверху] — если down меняется; half — середина ладони от середины гантели, poles — куда смотрит локоть [внизу, наверху].
 */
export function bellOnLap(b, { size: [r, long], sink = 0.008, lap = {}, down = [0, 0], half = 0.12, poles, dir = OVER, slant = -8, wrist = 0, thumb = ALONG }, log) {
  // голова шестигранная: между гранью и ребром; большой палец лежит рядом с указательным, а не обхватывает её
  const { grip, offset } = gripFor(b.fig, r * 1.09, slant, log);
  Object.assign(grip, thumb);
  b.grasp({ grip, offset, slant });
  let first = true;
  return (_, u) => {
    const pole = poles[0].clone().lerp(poles[1], u);
    const { c, n } = onLap(b, r - sink, long, { ...lap, down: lerp(down[0], down[1], u) }), p = V(-half, c.y, c.z);
    if (first) { b.aimAt('r', p.clone().addScaledVector(n, 0.05).add(V(0, 0, -0.08)), pole, -60); first = false; }
    b.reach('r', (h) => [at(h.hold, p), along(h.dir, dir), elbowTo(h, pole, 160)], { wrist, lim: { hand: [-45, 45] } });
    b.mirror('r', ['arm']);
    const turn = spin(X, deg(Math.atan2(n.z, n.y))); // грань головы лежит на теле
    return { at: { r: p }, tracks: { bell: [0, round(c.y), round(c.z), ...turn.toArray().map((v) => round(v, 1e5))] } };
  };
}
export { THREE, flip, flipQ };
