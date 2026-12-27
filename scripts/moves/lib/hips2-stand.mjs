// Пакет hips2, стоя на левой ноге: согнутое колено в сторону, сгибание ноги с опорой, прямая нога назад на нижнем блоке.
import * as THREE from 'three';
import { V, deg, lerp, rad } from './kit.mjs';
import { Body, X, Y, Z, along, at, cm, elbowTo, flipQ, spin } from './body.mjs';
import { shortest } from './cable.mjs';
import { onBall } from './calves-raise.mjs';
import { onWaist } from './calves3-hold.mjs';
import { cycle } from './cycle.mjs';
import { gripFor } from './grip.mjs';
import { dress, openHand, planted } from './hands.mjs';
import { cuffOn } from './kick-cuff.mjs';
import { footOf, legOf, lowest, swing } from './kick-foot.mjs';
import { ankles, hipHeight, legSpan } from './stretch-pose.mjs';

const say = (p) => p.toArray().map(cm).join(' '), soft = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const turnOf = (b, name) => new THREE.Quaternion().setFromRotationMatrix(b.world()[b.id(name)]);

/** Стойка на левой ноге: колено согнуто на knee °, центр тяжести — над точкой over { x, z }; free() ставит правую ногу. */
export function onLeft(b, { foot, A, knee, over, free }) {
  let L;
  for (let i = 0; i < 6; i++) { hipHeight(b, 'l', A, knee); L = b.step('l', foot); free(); const c = b.com(); b.shift.x += over.x - c.x; b.shift.z += over.z - c.z; }
  hipHeight(b, 'l', A, knee);
  L = b.step('l', foot); L.free = free();
  return L;
}
/** Направление между a и b по кратчайшей дуге. */
const arc = (a, b, k) => { const w = a.angleTo(b); return w < 1e-4 ? a.clone() : a.clone().multiplyScalar(Math.sin((1 - k) * w)).addScaledVector(b, Math.sin(k * w)).divideScalar(Math.sin(w)); };
/**
 * Правая нога поднимается с пола: колено сгибается равномерно, линия «таз — голеностоп», направление колена и стопа плавно поворачиваются к концу движения.
 * Вызывать, когда тело стоит в начальной позе. rest — где стопа стоит (см. onBall); end — { line, bend, pole, q }: конец движения.
 * Носок не задевает пол: пока нога низко, стопа поворачивается ровно настолько, насколько хватает места. pace — как линия «таз — голеностоп» идёт к концу. Возвращает put(u) → { knee, miss }.
 */
export function rising(b, { rest, end, pace = (u) => u }) {
  const { fig } = b, on = onBall(fig, rest, 0), k0 = b.legTo('r', { p: on.p, q: on.q, pole: on.dir }).knee, line = on.p.clone().sub(b.joint('thigh_r')).normalize(), floor = lowest(b, 'r');
  return (u) => {
    const p = b.joint('thigh_r').addScaledVector(arc(line, end.line, pace(u)), legSpan(fig, lerp(k0, end.bend, u))), pole = arc(on.dir, end.pole, pace(u)), clear = floor + 0.004 * soft(u / 0.12);
    if (!u) p.copy(on.p);
    p.y = Math.max(p.y, on.p.y + clear - floor);
    const put = (w) => b.legTo('r', { p, q: on.q.clone().slerp(end.q, w), pole });
    const want = u ** 1.15;
    let lo = 0, hi = 1;
    put(1);
    if (lowest(b, 'r') < clear) { for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; put(m); if (lowest(b, 'r') < clear) hi = m; else lo = m; } } else lo = 9;
    return put((want * lo) / (want ** 5 + lo ** 5) ** 0.2 || 0);
  };
}

/** Нога на весу по направлениям бедра d и голени s: конец движения для rising. foot — сгиб стопы, ° (минус — носок вниз). */
function hang(b, d, s, foot) {
  const v = d.clone().multiplyScalar(0.4223).addScaledVector(s, 0.3995);
  const r = b.legTo('r', { p: b.joint('thigh_r').add(v), q: new THREE.Quaternion(), pole: d });
  b.leg.r.foot = { dorsiflexion: foot }; b.leg.r.toes = {};
  return { line: v.normalize(), bend: r.knee, pole: d.clone(), q: turnOf(b, 'foot_r') };
}
/** Место стопы, которая стоит рядом с другой: сустав пальцев впереди голеностопа, пятки на одной линии. */
const beside = (fig, more) => { const w = fig.pose({}).world; return { y: 0, yaw: 6, z: fig.joint(w, 'toes_r').z - fig.joint(w, 'foot_r').z + 0.015, ...more }; };
/** Правая кисть на поясе: место на теле ищется в спокойной стойке, дальше кисть едет вместе с тазом. */
function restHand(b, log) {
  b.pitch = 1; b.hipsAt(V(0, 0.87, 0));
  b.setArms({ flexion: 0, abduction: 8, elbow: 12, supination: -80 });
  return onWaist(b, 'r', { wrist: -20 }, log);
}

/**
 * Стоя лицом к стене: согнутое колено поднимается в сторону, бедро развёрнуто наружу; левая ладонь на стене, правая на поясе.
 * out — куда смотрит бедро наверху, ° от «вперёд», drop — на сколько ° колено ниже таза, bend — сгиб колена.
 */
export function kneeAside(fig, log, { out = 64, drop = 20, bend = 92, wall = 0.51, rhythm, levels }) {
  const b = new Body(fig), foot = { x: 0.095, z: 0, yaw: 6 }, H = openHand(fig, { spread: 4 }, log), A = ankles(b, { l: foot }).l, over = V(foot.x, 0, b.arch(foot)), waist = restHand(b, log);
  dress(b, H, ['l']);
  let leg = () => ({});
  const body = (u) => {
    b.pitch = 1; b.roll = 1.5 * u; b.spine = { flexion: [0, 0, -0.5, -0.5, 0], side_bend: [-0.4, -0.4, -0.3, -0.2, -0.2].map((v) => v * u) }; b.neck = { flexion: 0.5 };
    return onLeft(b, { foot, A, knee: 9, over: V(lerp(0.07, 0.083, soft(u * 1.6)), 0, over.z), free: () => leg(u) });
  };
  const e = rad(drop), f = rad(out), down = e + rad(bend), flat = V(-Math.sin(f), 0, Math.cos(f)); // голень — в той же отвесной плоскости, что и бедро
  body(0);
  const end = hang(b, flat.clone().multiplyScalar(Math.cos(e)).add(V(0, -Math.sin(e), 0)), flat.clone().multiplyScalar(Math.cos(down)).add(V(0, -Math.sin(down), 0)), -22);
  for (let i = 0; i < 3; i++) { leg = rising(b, { rest: beside(fig, { x: 0.105, yaw: 8 }), end, pace: soft }); body(0); } // стойка и начало движения сходятся друг к другу
  body(0);
  const S = b.joint('upper_arm_l'), p = V(S.x + 0.09, S.y + 0.07, wall - H.lift), q = flipQ(H.turn(Z.clone().negate(), V(-0.03, 1, 0))), pole = V(0.4, -1, 0), put = (iters) => planted(b, 'l', { p, q, pole }, { iters });
  b.aimAt('l', p, pole, -80); put(200);
  for (const u of [0, 0.1, 0.2, 0.35, 0.5, 0.75, 1]) { const l = body(u), w = waist(60), r = put(60); log(`u ${u}: таз ${say(b.hips())}, опорное колено ${l.knee.toFixed(0)}° мимо ${l.miss.toFixed(1)}; правое ${l.free.knee.toFixed(0)}° ${say(b.joint('shin_r'))}, голеностоп ${say(b.joint('foot_r'))}, стопа над полом ${cm(lowest(b, 'r'))} см; стена: ошибка ${r.error.toFixed(1)}, доворот ${r.tilt.toFixed(0)}°, ${b.text('l')}; пояс ${w.error.toFixed(1)}/${w.tilt.toFixed(0)}°`); }
  return cycle(b, log, { rhythm, levels, pose: (u) => { body(u); waist(30); put(30); }, gear: () => [{ kind: 'wall', z: wall, x: 0.08, width: 1.05, height: 1.85 }] });
}

/** Стоя, левая рука на спинке стула сбоку: пятка идёт к ягодице, бедро отвесно; правая кисть на поясе. bend — сгиб колена наверху. */
export function curlAtChair(fig, log, { bend = 102, rhythm, levels }) {
  const CHAIR = { kind: 'stretchchair', height: 0.94, half: 0.225, r: 0.016 }, slant = 8, b = new Body(fig), foot = { x: 0.11, z: 0, yaw: 6 }, rail = V(0.505, CHAIR.height, 0.11), A = ankles(b, { l: foot }).l, over = V(foot.x, 0, b.arch(foot)), waist = restHand(b, log);
  b.grasp({ ...gripFor(fig, CHAIR.r, slant, log), slant }, ['l']);
  let leg = () => ({});
  const body = (u) => {
    const k = soft(u * 1.4);
    b.pitch = 1.5; b.roll = 1.5 * k; b.spine = { flexion: [0, 0, -0.5, -0.5, -0.3], side_bend: [-0.4, -0.4, -0.3, -0.2, -0.2].map((v) => v * k) }; b.neck = { flexion: 0 };
    return onLeft(b, { foot, A, knee: 11, over: V(lerp(0.058, 0.092, k), 0, over.z), free: () => leg(u) });
  };
  body(0);
  const v = legOf(fig, { thigh: 1, knee: bend }).setX(-0.012), end = { line: v.clone().normalize(), bend, pole: V(-0.05, 0, 1).applyQuaternion(spin(X, deg(Math.atan2(-v.z, -v.y)))).normalize(), q: spin(X, bend + 9).multiply(spin(Y, footOf(fig).yaw - 6)) };
  for (let i = 0; i < 3; i++) { leg = rising(b, { rest: beside(fig, { x: 0.11 }), end }); body(0); }
  body(0.5);
  const pole = V(0.9, -0.3, -0.7), hold = (iters) => b.reach('l', (h) => [at(h.hold, rail), along(h.dir, Z.clone().negate()), elbowTo(h, pole, 60)], { iters, lim: { hand: [-40, 40] } });
  b.aimAt('l', rail.clone().add(V(-0.03, 0.08, -0.02)), pole, 0);
  hold(200);
  for (const u of [0, 0.1, 0.2, 0.35, 0.5, 0.75, 1]) { const l = body(u), w = waist(60), r = hold(60); log(`u ${u}: таз ${say(b.hips())}, опорное колено ${l.knee.toFixed(0)}° мимо ${l.miss.toFixed(1)}; правое ${l.free.knee.toFixed(0)}° ${say(b.joint('shin_r'))}, голеностоп ${say(b.joint('foot_r'))}, стопа над полом ${cm(lowest(b, 'r'))} см; рука на стуле: ошибка ${r.error.toFixed(1)}, ${b.text('l')}; пояс ${w.error.toFixed(1)}/${w.tilt.toFixed(0)}°`); }
  return cycle(b, log, { rhythm, levels, grips: '', pose: (u) => { body(u); waist(30); hold(30); return { at: { l: rail } }; }, gear: () => [{ ...CHAIR, x: rail.x, z: rail.z, turn: 90 }] });
}

/**
 * Прямая нога назад на нижнем блоке: корпус почти отвесный, манжета на правом голеностопе, руки на поручне стойки.
 * from, to — угол ноги от отвеса (назад — плюс), knee — сгиб колена, up — на сколько ° носок поднят к голени; tilt — правая сторона таза чуть выше, чтобы прямая нога прошла над полом.
 */
export function straightBack(fig, log, { lean = 8, from = -10, to = 28, knee = 4, up = 8, tilt = 4.5, stand = { x: 0.045, z: 0.02, yaw: 6 }, x = -0.1, bar = { y: 1.08, out: 0.17, half: 0.29, r: 0.0155 }, z = 0.66, hold = 0.19, rhythm, levels }) {
  const C = { kind: 'column', z, pulley: 0.2, hold: 'cuff', r: 0.0032 }, b = new Body(fig, { ...gripFor(fig, bar.r, 10, log), slant: 10 }), P = V(-hold, bar.y, z - bar.out), A = ankles(b, { l: stand }).l;
  b.pitch = lean; b.roll = tilt; b.spine = { flexion: [-0.5, -0.5, 0, 0, 0], side_bend: [-0.28, -0.26, -0.22, -0.14, -0.1].map((v) => v * tilt) }; b.neck = { flexion: [-1, -2, -2] };
  b.hipsAt(V(0, 0.88, 0));
  hipHeight(b, 'l', A, 6);
  const stood = b.step('l', stand), H = b.hips(), pole = V(-0.2, -1, 0);
  b.aimAt('r', P.clone().add(V(0, 0.02, -0.08)), pole, -90);
  const arms = {};
  for (const s of ['r', 'l']) { // таз и плечи чуть наклонены, поэтому руки ставятся каждая сама
    const p = s === 'r' ? P : V(hold, P.y, P.z), e = s === 'r' ? pole : V(0.2, -1, 0);
    if (s === 'l') b.mirror('r', ['arm']);
    for (let i = 0; i < 3; i++) arms[s] = b.reach(s, (h) => [at(h.hold, p), along(h.dir, s === 'r' ? X.clone().negate() : X), elbowTo(h, e, 160)], { wrist: 0, iters: 150, lim: { hand: [-40, 40] } });
  }
  const pose = (k) => {
    const thigh = lerp(from, to, k), pitch = thigh + knee - up, hip = b.joint('thigh_r');
    return { pitch, ...swing(b, 'r', { H: hip.clone().setX(0), p: legOf(fig, { thigh, knee }).add(hip).setX(x), pitch, yaw: 6 }) };
  };
  const cuff = cuffOn(fig, [0, 0.35, 0.7, 1].map((k) => { pose(k); return b.world(); }));
  log(`стоит: колено ${stood.knee.toFixed(0)}°, не хватает ${stood.miss.toFixed(0)} мм, таз ${say(H)}; руки: ошибка ${arms.r.error.toFixed(2)} и ${arms.l.error.toFixed(2)}, ${b.text()}`);
  for (const k of [0, 0.15, 0.25, 0.35, 0.5, 0.75, 1]) { const r = pose(k); log(`  ход ${k}: нога ${lerp(from, to, k).toFixed(0)}°, колено ${r.knee.toFixed(1)}°, голеностоп ${say(b.joint('foot_r'))}, до пола ${cm(lowest(b, 'r'))} см, центр тяжести ${say(b.com())}${r.miss ? `, НОГА НЕ ДОСТАЁТ ${r.miss.toFixed(1)} мм` : ''}`); }
  log(`манжета: форма голени под ней меняется на ${(cuff.spread * 1000).toFixed(1)} мм`);
  return cycle(b, log, {
    rhythm, levels, pose: (k) => { pose(k); return { at: { r: P, l: V(hold, P.y, P.z) }, tracks: { cuff: cuff.track(b.world()) } }; },
    gear: (_, tracks) => [{ ...C, rope: shortest(C, tracks.cuff.map((t) => cuff.end(C, t))), cuff: cuff.gear }, { kind: 'grabbar', z: C.z, ...bar }],
  });
}
