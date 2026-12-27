// Круги: стопой от голеностопа и тазом над неподвижными стопами.
import * as THREE from 'three';
import { V, rad, round } from './kit.mjs';
import { SIDES, Y, at, cm, elbowTo, facing, flip, flipQ } from './body.mjs';
import { glide as even } from './pilates-roll.mjs';
import { minimize } from './solve.mjs';
import { lay } from './stretch-touch.mjs';
import { into, legShell } from './stretch2-skin.mjs';

const about = (axis, a) => new THREE.Quaternion().setFromAxisAngle(axis, rad(a));

/** Ритм кругов: turns оборотов в одну сторону по each секунд, остановка на rest, столько же обратно. angle(t) — место на круге, °. Подсветка всё время ровная. */
export function bothWays({ turns, each, rest = 0.3, ramp = 0.12 }) {
  const go = turns * each, half = round(go + rest), total = round(half * 2), full = 360 * turns;
  return {
    rhythm: { total, u: () => 1, phases: [{ id: 'hold', from: 0, to: half }, { id: 'top', from: half, to: total }] },
    angle(t) { const x = ((t % total) + total) % total, there = x < half, a = full * even(Math.min(1, (there ? x : x - half) / go), ramp); return there ? a : full - a; },
  };
}

/**
 * Стопа рисует круг от голеностопа. a — место на круге, °: 0 — носок на себя, 90 — наружу, 180 — от себя, 270 — внутрь. size — раствор круга, °,
 * point и inward — где его середина (от себя, внутрь), tilt — насколько подошва поворачивается внутрь вместе с носком. Возвращает поворот правой стопы относительно голени.
 */
export function ankleCircle(b, { size = 21, point = 10, inward = 3, tilt = 12 }) {
  const w = b.fig.pose({}).world, a0 = b.fig.joint(w, 'foot_r'), toes = b.fig.joint(w, 'toes_r'), long = V(toes.x - a0.x, 0, toes.z - a0.z).normalize(), across = Y.clone().cross(long);
  return (a) => { const c = Math.cos(rad(a)), s = Math.sin(rad(a)); return about(across, point - size * c).multiply(about(Y, inward - size * s)).multiply(about(long, 2 - tilt * s)); };
}

/**
 * Сидя: правая голень лежит поперёк левого бедра у колена, стопа за бедром свободна. along — место на бедре (доля от таза до колена), out — на сколько голеностоп дальше оси бедра, м,
 * pole — куда смотрит правое колено. Возвращает { put(foot) — поставить правую ногу с такой стопой, settle(log) — положить голень на бедро: кожа к коже }.
 */
export function shinAcross(b, { along, out, pole, press = 0.004 }) {
  let height = 0.115;
  const put = (foot = new THREE.Quaternion()) => {
    const w = b.world(), hip = b.joint('thigh_l', w), th = b.joint('shin_l', w).sub(hip), up = Y.clone().addScaledVector(th, -th.y / th.lengthSq()).normalize(), side = up.clone().cross(th).normalize();
    const r = b.legTo('r', { p: hip.addScaledVector(th, along).addScaledVector(side, out).addScaledVector(up, height), q: new THREE.Quaternion(), pole });
    b.leg.r.foot = { quat: foot }; b.leg.r.toes = { extension: -4 };
    return r;
  };
  const settle = (log) => {
    const w = b.world(), shell = legShell(b, 'l', { face: Y, world: w }), low = b.patch('низ голени r', /^(shin(_ease\d)?_r|foot_r)$/, (p) => p[1] > 0.1 && p[1] < 0.3), v = V(0, 0, 0);
    const gap = (h) => { height = h; put(); const P = b.surface(low); let m = Infinity; for (let i = 0; i < P.length; i += 3) m = Math.min(m, shell.gap(v.set(P[i], P[i + 1], P[i + 2]))); return m + press; };
    let lo = 0.04, hi = 0.2;
    for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (gap(m) > 0) hi = m; else lo = m; }
    const r = put();
    log?.(`голень на бедре: голеностоп на ${cm(height)} см выше оси бедра, правое колено согнуто на ${r.knee.toFixed(0)}° и стоит в ${b.joint('shin_r').toArray().map(cm).join(':')}, голеностоп ${b.joint('foot_r').toArray().map(cm).join(':')}`);
  };
  return { put, settle };
}
/** Насколько стопа не достаёт до левой ноги, а правое бедро — до левого, мм (минус — заходит). */
export const footRoom = (b) => [['стопа r', /^(foot|toes)_r$/, 'левая нога', /^(thigh|shin|foot)(_ease\d)?_l$/], ['бедро r', /^thigh(_ease\d)?_r$/, 'левая нога', /^(thigh|shin|foot)(_ease\d)?_l$/], ['голень r', /^shin(_ease\d)?_r$/, 'левая нога', /^(thigh|shin|foot)(_ease\d)?_l$/]].map(([a, ra, c, rc]) => { const r = into(b, b.patch(a, ra), b.patch(c, rc)); return `${a}/${c} ${r.mm.toFixed(0)}${r.mm < -3 ? ` (${r.count} точек, ${r.where.map(cm).join(':')})` : ''}`; }).join(', ');

/**
 * Таз описывает круг над стоящими стопами, голова остаётся на месте: поясница изгибается в другую сторону. a — место на круге, °: 0 — таз справа, 90 — впереди, 180 — слева, 270 — сзади.
 * wide — [вбок, вперёд-назад], м; tip — наклоны таза [вбок, вперёд-назад], °; hip — высота тазобедренных суставов. Возвращает put(a).
 */
export function hipCircle(b, { feet, hip, wide, tip, neck = [2, 2, 2] }, log) {
  const BEND = [2.2, 1.8, 0.8, -0.4, -0.9], all = BEND.reduce((s, v) => s + v, 0); // поясница уходит за тазом, грудь возвращается под голову
  let head = null, x = [0, 0], back = 0;
  const set = (dx, dz, [e, s]) => {
    b.roll = -dx / wide[0] * tip[0]; b.pitch = -dz / wide[1] * tip[1];
    b.spine = { flexion: BEND.map((k) => k * e), side_bend: BEND.map((k) => k * s) };
    const lean = b.pitch + all * e, side = b.roll + all * s; // голова держится прямо
    b.neck = { flexion: neck.map((v) => v - lean / 3), side_bend: -side / 3 };
    b.hipsAt(V(dx, hip, back + dz));
  };
  const put = (a) => {
    const dx = -wide[0] * Math.cos(rad(a)), dz = wide[1] * Math.sin(rad(a));
    const r = minimize(x, (v) => { set(dx, dz, v); const h = b.joint('head'); return [(h.x - head.x) * 1000, (h.z - head.z) * 1000]; }, [[-14, 14], [-14, 14]], { h: 1e-2, iters: 20 });
    x = r.x;
    set(dx, dz, x);
    return { legs: b.steps(feet), off: Math.sqrt(r.cost) };
  };
  for (let i = 0; i < 3; i++) { set(0, 0, [0, 0]); b.steps(feet); back += b.arch(feet) - b.com().z; } // середина круга — над серединой стоп
  set(0, 0, [0, 0]); b.steps(feet);
  head = b.joint('head');
  for (const a of [0, 45, 90, 135, 180, 225, 270, 315, 360]) { const r = put(a), h = b.joint('head'); log?.(`${a}°: таз ${b.hips().toArray().map(cm).join(':')}, колени ${r.legs.map((l) => l.knee.toFixed(0)).join(' и ')}°${r.legs.some((l) => l.miss > 0.5) ? ' НОГА НЕ ДОСТАЁТ' : ''}, поясница ${x.map((v) => v.toFixed(1)).join(' / ')}° на позвонок, голова ${h.toArray().map(cm).join(':')}, мимо ${r.off.toFixed(1)} мм, центр тяжести ${cm(b.com().x)}:${cm(b.com().z)}`); }
  put.rest = () => { set(0, 0, [0, 0]); b.steps(feet); }; // ровно посередине круга
  return put;
}

/**
 * Ладони на поясе: лежат на боках таза и едут вместе с ним. Кладутся, когда тело стоит ровно. Когда таз уходит от плеч, кисть чуть поворачивается на нём
 * вокруг середины ладони, а локоть двигается свободно, — так запястье не выворачивается. Возвращает put(iters) → [правая, левая].
 */
export function onHips(b, { wrist = -30, up = 0.165, fore = 0, back = 0.25, flex = [12, 22], turn = 35 } = {}, log) {
  b.setArms({ flexion: 0, abduction: 8, elbow: 12, supination: -80 });
  const h = b.joint('thigh_r'), n0 = V(-1, 0.36, 0).normalize(), pole = V(-1, 0, -back);
  const held = lay(b, 'r', { host: /^(pelvis|spine|thigh)/, hold: 'pelvis', to: V(h.x - 0.065, h.y + up, h.z + fore), n: n0, dir: V(0.2, -0.35, 1), thumb: [-10, 50, 5], flex, pole, wrist }, log);
  b.fingers.l = held.fingers; b.mirror('r', ['arm']);
  const spin = (w = b.world()) => new THREE.Quaternion().setFromRotationMatrix(w[b.id('pelvis')]), where = (w = b.world()) => b.joint('pelvis', w), inv = spin().invert(), o = held.follow();
  const own = { p: o.p.sub(where()).applyQuaternion(inv), q: inv.clone().multiply(o.q), n: n0.clone().applyQuaternion(inv) }, mid = V(...b.fig.meta.anchors.palm_r.offset).applyQuaternion(own.q).add(own.p), last = { r: 0, l: 0 };
  /** Место кисти в осях таза, если она повёрнута на a. */
  const hand = (s, a) => { const r = new THREE.Quaternion().setFromAxisAngle(own.n, rad(a)), p = own.p.clone().sub(mid).applyQuaternion(r).add(mid), q = r.multiply(own.q); return s === 'r' ? { p, q } : { p: flip(p), q: flipQ(q) }; };
  return (iters = 40) => SIDES.map((s) => {
    const W = b.world(), Q = spin(W), P = where(W), goal = (a) => { const t = hand(s, a); return { p: t.p.applyQuaternion(Q).add(P), q: Q.clone().multiply(t.q) }; }, aim = s === 'r' ? pole : flip(pole);
    const r = b.reach(s, (g, [a]) => { const t = goal(a); return [at(g.wrist, t.p), facing(g.m, t.q, 10), elbowTo(g, aim, 40), a * 0.1]; }, { extra: [[last[s], -turn, turn]], iters, wrist, stiff: 0.2, lim: { hand: [-78, 70], deviation: [-28, 34] } });
    last[s] = r.extra[0];
    return { s, error: r.error, tilt: b.plant(s, goal(last[s]).q), turn: last[s] };
  });
}
