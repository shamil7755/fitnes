// Самомассаж на валике, часть вторая: на боку (валик под боком спины или под плечом), одна голень с поворотом носка, нога на ногу.
// Валик катится без скольжения, вдвое медленнее тела; ладони и стопы стоят на месте и двигают тело.
import * as THREE from 'three';
import { V, lerp, rad, round, s5 } from './kit.mjs';
import { Body, SIDES, X, Y, Z, at, cm, elbowTo, facing, flip, flipQ, sign, spin, xyz } from './body.mjs';
import { footTurn } from './asana-pose.mjs';
import { cycle } from './cycle.mjs';
import { dress, openHand, planted } from './hands.mjs';
import { LOOSE } from './posterior-arms.mjs';
import { footOnShin } from './quadruped.mjs';
import { F, ROLL, SHORT, SLOW, bisect, lift, mat, rolled, table, where } from './rollers.mjs';
import { stairs } from './rollers2.mjs';
import { touches } from './still-stretcha.mjs';
import { legSpan } from './stretch-pose.mjs';
import { Skin } from './stretch-touch.mjs';
import { drape, keep, legShell } from './stretch2-skin.mjs';
import { armSpan, elbowBack, palmDown } from './yoga-floor.mjs';

export { F, SHORT, stairs };
const THIGH = 0.4223, SHIN = 0.3995;
const shank = (s) => new RegExp(`^(shin(_ease\\d)?|foot|toes)_${s}$`);
/** Сколько мм между кожей двух участков (минус — один в другом). */
export const apart = (b, a, c, w = b.world()) => new Skin(b.fig.surface(w, a)).low(b.surface(c, w));

/**
 * Прямые ноги, левый голеностоп лежит на правом: side — на сколько м он дальше внутрь, back — ближе к колену. Высота находится по коже один раз: ноги едут вместе.
 * under(b, u) ставит правую ногу. Возвращает legs(b, u) для seatRoll.
 */
export function ankleOver(under, { side = 0.03, back = 0.09, point = [0.1, 0.95, 0.3], pole = V(0.1, 1, 0), press = 2 } = {}) {
  let up = null;
  return (b, u) => {
    const r = under(b, u), A = b.joint('foot_r'), q = footTurn(b, 'l', V(-point[2] * 0, point[2], -point[1]), V(point[0], point[1], point[2]));
    const put = () => b.legTo('l', { p: A.clone().add(V(-side, up, -back)), q, pole });
    if (up === null) { up = 0.09; const low = b.patch('под низом', shank('r')), top = b.patch('сверху', shank('l')); for (let i = 0; i < 10; i++) { put(); up -= (apart(b, low, top) + press) / 1000; } }
    return [r, put()];
  };
}

/** Ладонь стороны s лежит на своём бедре и ходит вместе с ним. palm — где она, доля бедра от таза; out(th, front) — с какой стороны бедра; dir — куда пальцы. Возвращает rest(iters). */
export function onThigh(b, s, log, { palm, out, dir, elbow, twist = -90 }) {
  const w = b.world(), top = b.joint('thigh_' + s, w), knee = b.joint('shin_' + s, w), th = knee.clone().sub(top), L = th.length(), front = knee.clone().sub(b.joint('foot_' + s, w));
  th.normalize(); front.addScaledVector(th, -front.dot(th)).normalize();
  const hold = drape(b, s, legShell(b, s, { face: front, world: w }), { at: { s: palm * L, out: out(th, front) }, dir: dir(th, front), name: 'ладонь на бедре' }, log), grab = keep(b, 'thigh_' + s, hold, w);
  b.fingers[s] = hold.fingers; b.aimAt(s, grab().p, elbow, twist);
  return (iters) => { const g = grab(); b.reach(s, (h) => [at(h.wrist, g.p), facing(h.m, g.q, 14), elbowTo(h, elbow, 40)], { iters, lim: { hand: [-65, 50] } }); return { miss: b.joint('hand_' + s).distanceTo(g.p) * 1000, tilt: b.plant(s, g.q) }; };
}

/**
 * На правом боку, лицом к +x, голова к +z; валик поперёк тела — под боком спины или под правым плечом. Таз чуть на весу: тело двигают левая стопа, правая стопа и (если есть palm) левая ладонь, они стоят на месте.
 * from — на сколько плечевой сустав дальше валика к голове, когда тело сдвинуто к стопам (минус — валик за плечом, под рукой), way — сколько проезжает валик (тело — вдвое больше);
 * part — что лежит на валике, turn — на сколько ° грудь повёрнута к полу (минус — вверх), hover — таз над ковриком, м; arm(b) ставит правую руку, головой вперёд — headUp: тело у головы при u = 1.
 * low и top — где голеностоп правой и левой ноги от правого тазобедренного сустава посередине пути [вперёд, к голове], м; palm — где левая ладонь от левого плечевого сустава.
 */
export function onFlank(fig, log, { from, way = 0.09, part, turn = 0, hover = 0.022, spine, neck, girdle, arm, rightHand = LOOSE, headUp = true, low = [-0.14, -0.665], top = [0.37, -0.22], topTurn = [1, 0, -0.35], palm = null, thigh = null, roll = { ...ROLL, length: SHORT }, x = 0.02, levels, rhythm = SLOW, mat: place = [-0.1, 1.9], width = 1, pairs = [] }) {
  const b = new Body(fig), H = openHand(fig, { spread: 3 }, log), n = 10;
  b.fingers.r = openHand(fig, rightHand).fingers; b.fingers.l = H.fingers;
  for (const s of SIDES) { footTurn(b, s, Y, Z); b.leg[s] = { thigh: { flexion: s === 'l' ? 60 : 10 }, shin: { flexion: 20 }, foot: {}, toes: {} }; }
  const skin = b.patch('на валике', part), hip = b.patch('таз сбоку', /^(pelvis|thigh(_ease\d)?_r)$/, (p) => p[1] > 0.72), leg = b.patch('низ ноги', /^(thigh|shin)(_ease\d)?_r$/, (p) => p[1] < 0.7), edge = b.patch('ребро стопы', /^(foot|toes)_r$/), sole = b.patch('подошва l', /^(foot|toes)_l$/);
  const k = (u) => (headUp ? u : 1 - u), roller = (u) => (k(u) - 0.5) * way, head = (u) => roller(u) + from + way * k(u);
  const shape = () => { b.yaw = 90; b.pitch = turn; b.spine = spine; b.neck = neck; for (const s of SIDES) Object.assign(b.arm[s], girdle[s]); };
  const put = (u) => { const S = b.joint('upper_arm_r'); b.shift.x -= S.x; b.shift.z += head(u) - S.z; };
  // при каждом наклоне тело заново ложится на валик: высота — по коже, наклон — чтобы таз был над самым ковриком
  const lay = (r, u) => { b.roll = r; put(u); arm(b); put(u); b.shift.y += lift(b, skin, roller(u)); };
  const lean = (u) => { lay(bisect((r) => { lay(r, u); return hover - b.gap(hip, Y, F); }, -112, -50, 18), u); };
  shape(); b.roll = -80; b.shift.set(0, 0.25, 0); arm(b);
  const rows = table(n, (t) => { const u = 1 - t; shape(); lean(u); lean(u); return [b.roll, b.shift.y]; });
  const trunk = (u) => { shape(); [b.roll, b.shift.y] = rows(1 - u); put(u); arm(b); put(u); };
  trunk(0.5);
  // стопы: правая лежит на наружном крае, левая стоит на полу впереди
  const h0 = b.joint('thigh_r'), low0 = { p: V(h0.x + low[0], 0.05, h0.z + low[1]), q: null }, top0 = { p: V(h0.x + top[0], 0.1, h0.z + top[1]), q: footTurn(b, 'l', Y, V(...topTurn)), pole: V(0.6, 1, 0.15) };
  { const e = low0.p.clone().sub(h0).setY(0).normalize(), knee = V(1, 0, 0.25).addScaledVector(e, 0).normalize(), shin = low0.p.clone().sub(h0.clone().lerp(low0.p, 0.5).addScaledVector(knee, 0.2)).setY(0).normalize(), ahead = V(-shin.z, 0, shin.x).multiplyScalar(-1); if (ahead.x < 0) ahead.negate(); const t = rad(32); low0.q = footTurn(b, 'r', shin.clone().multiplyScalar(-Math.cos(t)).addScaledVector(ahead, Math.sin(t)), ahead.clone().multiplyScalar(Math.cos(t)).addScaledVector(shin, Math.sin(t))); }
  const right = (tilt) => b.legTo('r', { p: low0.p, q: low0.q, pole: V(Math.cos(rad(tilt)), Math.sin(rad(tilt)), 0.2) }), left = () => b.legTo('l', top0);
  for (let i = 0; i < 4; i++) { right(5); low0.p.y -= b.gap(edge, Y, F) + 0.002; left(); top0.p.y -= b.gap(sole, Y, F) + 0.002; }
  // колено правой ноги скользит над самым ковриком
  const tilts = table(n, (t) => { const u = 1 - t; trunk(u); return [bisect((a) => { right(a); return b.gap(leg, Y, F) + 0.006; }, -50, 60, 16)]; });
  const body = (u) => { trunk(u); return { r: right(tilts(1 - u)[0]), l: left() }; };
  body(0.5);
  let rest;
  if (palm) {
    const L = b.joint('upper_arm_l'), p = V(L.x + palm.at[0], F + H.lift, L.z + palm.at[1]), a = rad(palm.yaw ?? 35), q = flipQ(H.turn(Y, V(-Math.sin(a), 0, Math.cos(a)))), pole = V(...(palm.pole ?? [0.5, 0.3, -1]));
    b.aimAt('l', p, pole, -60);
    rest = (iters) => { const r = planted(b, 'l', { p, q, pole, wrist: -60, rest: (h) => (h.a.supination + 150) * 0.3 }, { iters }); return { miss: b.joint('hand_l').distanceTo(p) * 1000, tilt: r.tilt }; };
  } else rest = onThigh(b, 'l', log, thigh);
  const pose = (u, iters) => { const l = body(u), o = rest(iters); return { l, o }; };
  pose(0.5, 200);
  for (const u of [0.5, 0, 0.5, 1]) {
    const { l, o } = pose(u, 80), z = roller(u);
    log(`u ${u}: крен ${b.roll.toFixed(1)}, плечи ${xyz(b.joint('upper_arm_r'))} | ${xyz(b.joint('upper_arm_l'))}, локоть ${xyz(b.joint('forearm_r'))}, кисть ${xyz(b.joint('hand_r'))}, голова ${xyz(b.joint('head'))}, таз ${xyz(b.joint('thigh_r'))}, валик ${z.toFixed(3)} (${cm(b.joint('upper_arm_r').z - z)} до плеча); колени ${xyz(b.joint('shin_r'))} ${l.r.knee.toFixed(0)}/${l.r.miss.toFixed(0)} | ${xyz(b.joint('shin_l'))} ${l.l.knee.toFixed(0)}/${l.l.miss.toFixed(0)}, стопы ${xyz(low0.p)} | ${xyz(top0.p)}; левая рука мимо ${o.miss.toFixed(1)}/${o.tilt.toFixed(0)}° ${b.text('l')}; правая ${b.text('r')}; ${where(b, z)}${pairs.length ? '; ' + touches(b, pairs) : ''}`);
  }
  return cycle(b, log, { rhythm, pose: (u) => { pose(u, 30); return { tracks: rolled(roller(u), 0, x) }; }, levels, gear: () => [roll, { ...mat(...place), width }] });
}

/** Нога уже поставлена: голень вместе со стопой повёрнута вокруг своей длины на a ° (плюс — носок внутрь). Стопа остаётся в повороте q с тем же доворотом. */
function twistShin(b, s, a) {
  const { rig } = b, foot = rig.joints[b.id('foot_' + s)], l = b.leg[s], d = foot.offset.clone().normalize(), turn = new THREE.Quaternion().setFromAxisAngle(d, rad(-a * -sign(s)));
  l.shin = { quat: rig.compose(b.id('shin_' + s), l.shin).multiply(turn) };
}

/**
 * Ладони на полу, правая голень на валике, левый голеностоп лежит на ней сверху. Два прохода: голень ровно, потом колено внутрь и носок внутрь — давит на наружную сторону голени.
 * way — где валик от колена по голени при u = 0 (колено сзади) и u = 1, м; side — на сколько м колено уходит внутрь и таз вправо, twist — поворот голени носком внутрь, °; over — где левый голеностоп на правой голени: [вдоль от колена, вбок], м.
 */
export function oneShin(fig, log, { hand = 0.19, way = [0.09, 0.25], front = -0.24, sway = [-0.03, 0.03], slope = 2, ankle = 50, side = [0.055, 0.03], twist = 16, over = [0.33, -0.03], ankleL = 40, poleL = V(0.95, -0.7, 0.9), form = {}, roll = { ...ROLL, length: 0.6 }, x = 0, times = [0.5, 2.4, 0.8, 2.4, 0.8], levels, mat: place = [-0.42, 1.7] }) {
  const b = new Body(fig), H = openHand(fig, { spread: 4 }, log), palm = palmDown(H, { x: hand, z: 0, yaw: 6 }), palms = { r: palm, l: { p: flip(palm.p), q: flipQ(palm.q) } }, far = armSpan(fig, 9), n = 4;
  dress(b, H); for (const s of SIDES) footTurn(b, s, Y, Z);
  const skin = b.patch('голень r', /^shin(_ease\d)?_r$/), lowR = b.patch('низ r', shank('r'), (p) => p[1] < 0.27), lowL = b.patch('низ l', shank('l'), (p) => p[1] < 0.27), travel = 2 * (way[1] - way[0]);
  const kneeZ = (u) => front - (1 - u) * travel, roller = (u) => kneeZ(u) - lerp(...way, u), kx = (w) => -0.0915 + side[0] * w;
  const e = (w) => V(-0.10 * w, -Math.sin(rad(slope)), -Math.cos(rad(slope))).normalize();
  const spine = form.spine ?? [[3, 3, 3, 2, 1], [6, 7, 7, 5, 3]], neck = form.neck ?? [-4, -5, -5];
  let ky = 0.21, up = 0.09;
  const trunk = (u, w) => {
    b.spine = { flexion: spine[0].map((v, i) => lerp(v, spine[1][i], u)) }; b.neck = { flexion: neck };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(6, 10, u), elevation: -2 });
    const K = V(kx(w), ky, kneeZ(u));
    b.pitch = bisect((k) => {
      b.pitch = k;
      const S = SIDES.map((s) => b.joint('upper_arm_' + s)), z = lerp(...sway, u), mid = (S[0].x + S[1].x) / 2, dx = side[1] * w, wide = Math.abs(S[0].x - S[1].x) / 2 - hand;
      b.shift.x += -dx - mid; b.shift.z += z - S[0].z;
      // дальняя от ладони рука выпрямлена, другая чуть согнута
      b.shift.y += palm.p.y + Math.sqrt(far ** 2 - z * z - (Math.abs(wide) + dx) ** 2) - S[0].y;
      return b.joint('thigh_r').distanceTo(K) - THIGH;
    }, 60, 135, 20);
    return K;
  };
  const right = (K, w) => {
    const h = b.joint('thigh_r'), A = K.clone().addScaledVector(e(w), SHIN), t = new THREE.Quaternion().setFromAxisAngle(e(w), rad(-twist * w)), pole = K.clone().sub(h.clone().add(A).multiplyScalar(0.5));
    const r = b.legTo('r', { p: A, q: footOnShin(fig, h, K, A, ankle), toes: footOnShin(fig, h, K, A, ankle - 12), pole });
    if (w) twistShin(b, 'r', twist * w);
    return { ...r, A, t };
  };
  const left = (K, w) => {
    const h = b.joint('thigh_l'), d = e(w), rise = Y.clone().addScaledVector(d, -d.y).normalize(), p = K.clone().addScaledVector(d, over[0]).addScaledVector(rise, up).add(V(over[1], 0, 0));
    b.legTo('l', { p, q: footTurn(b, 'l', Y, Z), pole: poleL });
    const k = b.joint('shin_l'), q = (a) => flipQ(footOnShin(fig, flip(h), flip(k), flip(p), a));
    return { ...b.legTo('l', { p, q: q(ankleL), toes: q(ankleL - 10), pole: poleL }), k };
  };
  const arms = (iters) => Object.fromEntries(SIDES.map((s) => { const pole = s === 'r' ? elbowBack(90) : flip(elbowBack(90)), r = planted(b, s, { ...palms[s], pole, lim: { elbow: [-6, 150] } }, { iters }); return [s, r]; }));
  b.pitch = 95; b.shift.set(0, 0.6, -0.4); trunk(0.5, 0); for (const s of SIDES) b.aimAt(s, palms[s].p, s === 'r' ? elbowBack(90) : flip(elbowBack(90)), -80); arms(200);
  const legs = (u, w) => { const K = trunk(u, w), r = right(K, w), l = left(K, w); return { r, l }; };
  const grid = [0, 0.5, 1].map((w) => table(n, (t) => {
    const u = 1 - t;
    for (let i = 0; i < 4; i++) { trunk(u, w); arms(30); legs(u, w); ky += lift(b, skin, roller(u)); legs(u, w); up -= (apart(b, lowR, lowL) + 2) / 1000; }
    return [ky, up];
  }));
  const rows = (u, w) => { const [a, m, c] = grid.map((g) => g(1 - u)); return a.map((v, i) => v * (1 - w) * (1 - 2 * w) + 4 * m[i] * w * (1 - w) + c[i] * w * (2 * w - 1)); };
  const pose = (u, w, iters) => { [ky, up] = rows(u, w); let r; for (let i = 0; i < 2; i++) { trunk(u, w); r = arms(iters); } return { r, ...{ l: legs(u, w) } }; };
  const kneeL = b.patch('колено l', /^(thigh|shin)(_ease\d)?_l$/), feet = b.patch('стопы', /^(foot|toes)_[rl]$/);
  for (const [u, w] of [[1, 0], [0.5, 0], [0, 0], [0, 0.5], [0, 1], [0.5, 1], [1, 1]]) {
    const { r, l } = pose(u, w, 80), z = roller(u), P = b.surface(kneeL); let near = Infinity; for (let i = 0; i < P.length; i += 3) near = Math.min(near, Math.hypot(P[i + 1] - F - ROLL.r, P[i + 2] - z) - ROLL.r);
    log(`u ${u} поворот ${w}: корпус ${b.pitch.toFixed(0)}°, плечи ${xyz(b.joint('upper_arm_r'))} | ${xyz(b.joint('upper_arm_l'))}, таз ${xyz(b.joint('thigh_r'))}, колено ${xyz(b.joint('shin_r'))} ${l.r.knee.toFixed(0)}/${l.r.miss.toFixed(0)}, голеностоп ${xyz(b.joint('foot_r'))}; левое колено ${xyz(l.l.k)} ${l.l.knee.toFixed(0)}/${l.l.miss.toFixed(0)}, до пола ${cm(b.gap(kneeL, Y, F))}, до валика ${cm(near)}, стопа ${xyz(b.joint('foot_l'))}; валик ${z.toFixed(3)}; ладони ${SIDES.map((s) => `${r[s].error.toFixed(1)}/${r[s].tilt.toFixed(0)}° мимо ${(b.joint('hand_' + s).distanceTo(palms[s].p) * 1000).toFixed(1)}`).join(' | ')}, ${b.text('r')} | ${b.text('l')}; стопы над ковриком ${cm(b.gap(feet, Y, F))}; ${touches(b, ['голень r/голень l', 'бедро r/бедро l', 'бедро r/голень l'])}; ${where(b, z)}`);
  }
  const rhythm = stairs([['top', times[0], 1], ['down', times[1], 0], ['turn', times[2], 0], ['up', times[3], 1], ['back', times[4], 1]]), [, , p, , q] = rhythm.phases, tail = times[4];
  const turned = (t) => (t < p.from ? 0 : t < p.to ? s5((t - p.from) / (p.to - p.from)) : t < q.from ? 1 : 1 - s5((t - q.from) / tail));
  return cycle(b, log, { rhythm, pose: (u, t) => { pose(u, turned(t), 30); return { tracks: rolled(roller(u), 0, x) }; }, levels, gear: () => [roll, mat(...place)] });
}
export { round, spin, X };
