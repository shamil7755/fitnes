// Сгибания и разгибания голени: стоя в тренажёре с почти отвесным корпусом, сидя с резиной, сидя без снаряда — нога против ноги.
import { V, deg, lerp, rad, round } from './kit.mjs';
import { Body, SIDES, Y, Z, cm, flip, flipQ, sign, spin } from './body.mjs';
import { cycle } from './cycle.mjs';
import { holdOn, kneeOf, legAt, leverOf, ray, rollerGap, rollerOn } from './curls-legs.mjs';
import { gripFor } from './grip.mjs';
import { dress, openHand, planted } from './hands.mjs';
import { ring } from './bands-ring.mjs';
import { handGap, handMesh, partnerHand, spot } from './legmach-partner.mjs';
import { nearest, skinOf } from './pilates2-mat.mjs';
import { root } from './solve.mjs';
import * as THREE from 'three';
import { lay } from '../../../src/body/gear/bands.ts';

const say = (p) => p.toArray().map(cm).join(' ');

/**
 * Сгибание ноги стоя: левая нога стоит на ступеньке, правая тянет валик к ягодице. Тренажёр — standcurl (legs2.ts), но корпус почти отвесный.
 * z — где тазобедренные суставы (стойка с грузом впереди, на z = 0.92), lean — наклон корпуса; bend и foot — [мышцы растянуты, конец усилия]; hand — рукояти: [от середины, ниже плеч, впереди плеч, наклон, °].
 */
export function standingCurl(fig, log, { z, lean, bend = [5, 108], foot = [0, 8], step = 0.075, soft = 9, hand, girdle = [6, 0], pole = V(-0.6, -1, -0.3), chestAt = 0.3, rhythm, levels }) {
  const R = 0.0155, slant = 8, b = new Body(fig, { ...gripFor(fig, R, slant, log), slant });
  b.pitch = lean; b.spine = { flexion: [0, 0, -1, -1, 0] }; b.neck = { flexion: -lean / 3.5 };
  for (const s of SIDES) Object.assign(b.arm[s], { protraction: girdle[0], elevation: girdle[1] });
  b.hipsAt(V(0, 0.95, z));
  let left;
  const stand = () => { left = b.step('l', { x: 0.15, z: z - 0.3995 * Math.sin(rad(soft)), y: step, yaw: 6 }); };
  const legs = (u) => { legAt(b, { thigh: -90, bend: lerp(...bend, u), foot: lerp(...foot, u), yaw: 6, toes: 2 }); stand(); };
  for (let i = 0; i < 6; i++) { legs(0); b.shift.y += b.joint('foot_l').y + 0.3995 * Math.cos(rad(soft)) + 0.416 - b.hips().y; }
  legs(0);
  const { k } = kneeOf(b), H = b.hips(), roller = { at: 0.315, r: 0.05, press: 0.01, front: false }, on = rollerOn(b, roller), lever = (u) => leverOf(on.phi + bend[0] - lerp(...bend, u));
  const sole = b.patch('sole_r', /^(foot|toes)_r/), low = (u) => { legs(u); return cm(b.gap(sole, Y, 0)); };
  log(`стоит: опорное колено ${left.knee.toFixed(1)}°, не достаёт ${left.miss.toFixed(1)} мм, таз ${say(H)}, рабочее колено ${say(k)}; рабочая стопа над полом ${[0, 0.2, 0.5, 1].map(low).join(' → ')} см; рычаг ${deg(lever(0)).toFixed(0)}° → ${deg(lever(1)).toFixed(0)}°`);
  legs(0);
  // подушка перед бёдрами: где у них передняя поверхность чуть выше колен
  const T = b.surface(b.patch('quads', /^thigh/)), front = (y) => { let m = -1; for (let i = 0; i < T.length; i += 3) if (Math.abs(T[i + 1] - y) < 0.015) m = Math.max(m, T[i + 2]); return m; }, y0 = k.y + 0.09, y1 = k.y + 0.25, zt = [front(y0), front((y0 + y1) / 2), front(y1)];
  const thigh = [round((y0 + y1) / 2), round(Math.max((zt[0] + zt[2]) / 2, zt[1]) - 0.012), round(deg(Math.atan2(zt[2] - zt[0], y1 - y0)), 10)];
  // подушка перед животом: плоскость вдоль корпуса
  const t = b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5).sub(H).setX(0).normalize(), n = V(0, -t.z, t.y), ribs = b.surface(b.patch('ribs', /^spine/)), v = V(0, 0, 0);
  let deep = -1;
  for (let i = 0; i < ribs.length; i += 3) { v.set(ribs[i], ribs[i + 1], ribs[i + 2]).sub(H); const l = v.dot(t); if (Math.abs(v.x) < 0.12 && Math.abs(l - chestAt) < 0.13) deep = Math.max(deep, v.dot(n)); }
  const c = H.clone().addScaledVector(t, chestAt).addScaledVector(n, deep - 0.012), chest = [round(c.y), round(c.z), round(deg(Math.atan2(t.z, t.y)), 10)];
  const S = b.joint('upper_arm_r'), p = V(-hand[0], round(S.y - hand[1], 1e3), round(S.z + hand[2], 1e3));
  log(`подушки: бёдра ${thigh.join(', ')}; живот ${chest.join(', ')}; рукоять ${say(p)}`);
  holdOn(b, { p, axis: ray(hand[3]).negate(), pole }, log);
  const res = cycle(b, log, {
    rhythm, levels, pose: (u) => { legs(u); return { at: { r: p }, tracks: { lever: lever(u) } }; },
    gear: () => [{ kind: 'standcurl', axle: [round(k.y), round(k.z)], arm: round(on.arm), roller: roller.r, from: lever(0), step, thigh, chest, hand: [hand[0], p.y, p.z, hand[3]], r: R }],
  });
  const gaps = res.frames.map((f, i) => { const a = res.extra.lever[i]; return -rollerGap(b, V(0, k.y - Math.cos(a) * on.arm, k.z + Math.sin(a) * on.arm), roller.r, f.world) * 1000; });
  log(`валик вдавлен в голень на ${Math.min(...gaps).toFixed(1)}…${Math.max(...gaps).toFixed(1)} мм`);
  return res;
}

// ---------- сидя на краю скамьи, руки держат её за бока ----------
/** Скамья стоит вдоль: верх, ширина, длина и толщина подушки. */
export const SEAT = { top: 0.45, width: 0.29, length: 1.15, thick: 0.06 };
export const bench = (front) => ({ kind: 'bench', ...SEAT, from: round(front - SEAT.length), alone: true });
/** Пальцы держат подушку толщиной 6 см сбоку: четыре лежат под ней, большой — сверху, запястье на 3,6 см выше неё. */
export const CLAMP = Object.fromEntries([['index', [30, 11, 5]], ['middle', [30, 11, 5]], ['ring', [20, 14, 7]], ['little', [-4, 54, 27]], ['thumb', [33, 12, 5]]].flatMap(([f, a]) => a.map((flexion, i) => [`${f}_0${i + 1}`, i ? { flexion } : f === 'thumb' ? { flexion, abduction: 64, rotation: 10 } : { flexion, spread: 0 }])));
/**
 * Сесть на край скамьи и взяться за её бока: тазобедренные суставы — в z = 0, край подушки — в z = front. Корпус отклонён назад ровно настолько, чтобы почти прямые руки (локоть — elbow °) достали до подушки.
 * Ладонь прижата к боку подушки, пальцы загнуты под неё, большой палец лежит сверху. legs() ставит ноги: посадка зависит от бёдер.
 */
export function onSides(b, log, { front, elbow = 9, spine, neck, girdle = [-3, -7], sink = 0.018, legs }) {
  const T = SEAT.top, H = { ...openHand(b.fig, { spread: 0 }), fingers: CLAMP }, sit = b.patch('sit', /^(pelvis|thigh)/, (p) => p[1] > 0.5 && p[1] < 1.0);
  dress(b, H);
  b.spine = { flexion: spine };
  for (const s of SIDES) Object.assign(b.arm[s], { protraction: girdle[0], elevation: girdle[1] });
  const q = H.turn(V(-1, 0, 0), V(0.06, -1, 0.06)), pole = V(-0.5, 0, -1), p = V(-SEAT.width / 2 - H.lift + 0.002, T + 0.036, -0.2), far = reachOf(b.fig, elbow);
  const seat = (tilt) => {
    b.pitch = -tilt; b.neck = { flexion: neck(tilt) };
    b.hipsAt(V(0, T + 0.09, 0));
    for (let i = 0; i < 5; i++) {
      legs();
      const P = b.surface(sit);
      let low = Infinity;
      for (let k = 0; k < P.length; k += 3) if (P[k + 2] < front && Math.abs(P[k]) < SEAT.width / 2) low = Math.min(low, P[k + 1]);
      b.shift.y += T - sink - low;
    }
    legs();
    p.z = b.joint('upper_arm_r').z + 0.01;
  };
  let r;
  const hands = () => { b.aimAt('r', p, pole, -80); for (let i = 0; i < 3; i++) r = planted(b, 'r', { p, q, pole, wrist: 0 }, { iters: 120 }); b.mirror('r', ['arm']); };
  let lean = 20;
  for (let i = 0; i < 3; i++) { lean = root((a) => { seat(a); return (b.joint('upper_arm_r').distanceTo(p) - far) * 100; }, lean, lean + 3, 1e-3, 12); hands(); }
  const h = b.hand('r');
  log(`сидит: корпус отклонён на ${lean.toFixed(1)}°, таз ${say(b.hips())}, плечо ${say(h.shoulder)}, локоть ${say(h.elbow)}, запястье ${say(h.wrist)}, ошибка ${r.error.toFixed(1)}, кисть довёрнута на ${r.tilt.toFixed(0)}°, ${b.text()}`);
  return { p, lean };
}
/** От плечевого сустава до запястья, если локоть согнут на e °. */
function reachOf(fig, e) { const J = (n) => fig.rig.joints[fig.rig.index.get(n)], f = J('forearm_r'); return J('radius_r').offset.clone().add(J('hand_r').offset).applyAxisAngle(f.dof[0][1], rad(e)).add(f.offset).length(); }

const between = (table, u) => { const x = u * (table.length - 1), i = Math.min(table.length - 2, Math.floor(x)); return lerp(table[i], table[i + 1], x - i); };
/**
 * Резина, обвязанная вокруг лодыжек: кольцо на каждой (above — от голеностопа до его середины), от наружной стороны колец две ветви идут к стойке post, к высоте high.
 * Пока ноги сгибаются, резина тянет голень то поперёк, то почти вдоль: петля за голенями перескочила бы вперёд, а ветвь прошла бы сквозь стопу. Поэтому
 * ветвь привязана к кольцу сбоку и поворачивается вокруг этого места, а стопу обходит снаружи: наружный край стопы отодвигает её, как настоящую ленту.
 * legs(u) ставит ноги. Возвращает { tracks(u) — после legs(u), gear(tracks) }.
 */
export function tiedBand(b, legs, { above, post, high, width, thick = 0.0045, tight }, log) {
  const X = V(1, 0, 0), W = width / Math.sqrt(1.2), part = b.patch('foot r', /^(shin|foot|toes)(_ease\d)?_r$/), at = new Map([...part.ids].map((v, i) => [v, i])), faces = [];
  for (let i = 0; i < b.fig.index.length; i += 3) { const t = [0, 1, 2].map((k) => at.get(b.fig.index[i + k])); if (t.every((v) => v !== undefined)) faces.push(t); }
  legs(0);
  const rings = SIDES.map((s) => ring(b, s, 'shin', { above, reach: 0.04 })), R = rings[0], out = R.skin.r[(R.skin.r.length - 1) / 2][18] / 1000; // наружу у правой ноги — против местной x
  const end = V(-post.r, high, post.z), v = () => V(0, 0, 0);
  /** Начало правой ветви, направление к стойке (без бокового), ребро ленты. */
  const start = () => {
    const [x, y, z, ...q] = R.pose(b.world()), a = V(-out - 0.0045, 0, 0).applyQuaternion(new THREE.Quaternion(...q)).add(V(x, y, z)), s = end.clone().sub(a).setX(0).normalize();
    return { a, s, r: s.clone().cross(X), far: end.clone().sub(a).dot(s) };
  };
  // точки стопы на пути ветви: [на каком расстоянии от начала, насколько наружу от прямой, расстояние до стойки]; самая дальняя от прямой — место, где ветвь огибает стопу
  const N = 40, foots = Array.from({ length: N + 1 }, (_, i) => {
    legs(i / N);
    const P = b.surface(part), { a, s, r, far } = start(), side = [], p = v(), q = v();
    for (const l of [-0.5, -0.25, 0, 0.25, 0.5]) for (const t of faces) for (let e = 0; e < 3; e++) {
      p.fromArray(P, t[e] * 3).sub(a); q.fromArray(P, t[(e + 1) % 3] * 3).sub(a);
      const h = p.dot(r) - l * W, d = q.dot(r) - l * W;
      if (h < 0 === d < 0) continue;
      p.lerp(q, h / (h - d));
      const k = p.dot(s);
      if (k > 0.03 && k < far) side.push([k, -p.x - ((-end.x + a.x) * k) / far + 0.006, far]);
    }
    return side;
  });
  const calm = (list) => list.map((_, i) => { let s = 0, n = 0; for (let d = -3; d <= 3; d++) { const w = 4 - Math.abs(d); s += list[Math.min(N, Math.max(0, i + d))] * w; n += w; } return s / n; });
  // ближе 11 см к началу место не ставим: там лента ещё расправляется
  const most = foots.map((f) => f.reduce((m, c) => (c[1] > m[1] ? c : m), [0, 0])), on = most.map((m, i) => (m[1] > 0 ? i : -1)).filter((i) => i >= 0), near = (i) => on.reduce((m, j) => (Math.abs(j - i) < Math.abs(m - i) ? j : m), on[0] ?? 0);
  const along = calm(most.map((m, i) => Math.max(0.11, m[1] > 0 ? m[0] : most[near(i)][0]))), aside = calm(foots.map((f, i) => f.reduce((m, [k, d, far]) => Math.max(m, d * (k < along[i] ? along[i] / k : (far - along[i]) / (far - k))), 0)));
  log(`ветвь обходит стопу: ${[0, 0.2, 0.4, 0.6, 0.8, 1].map((u) => `${cm(between(along, u))}/${cm(between(aside, u))}`).join(', ')} см от начала / наружу`);
  const pose = (p, x, r) => { const y = r.clone().cross(x).normalize(), z = x.clone().cross(y), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); return [...p.toArray(), ...q.toArray()].map((n) => round(n)); };
  const other = ([x, y, z, a, c, d, w]) => [-x, y, z, a, -c, -d, w].map((n) => round(n)); // отражение: местная x смотрит от стойки, как и нужно ветви, которая уходит от неё
  return {
    tracks(u) {
      const { a, s, r, far } = start(), k = between(along, u), g = a.clone().addScaledVector(s, k); g.x += ((end.x - a.x) * k) / far - between(aside, u);
      const to = g.clone().sub(a).normalize(), on = end.clone().sub(g).normalize(), tie = pose(a, to, r), side = pose(g, to.clone().add(on).normalize(), r);
      return { ankleA: R.pose(b.world()), ankleB: rings[1].pose(b.world()), tieA: tie, tieB: other(tie), sideA: side, sideB: other(side) };
    },
    gear(tracks) {
      const hoop = (i) => ({ over: [{ track: `ankle${'AB'[i]}`, skin: rings[i].skin }], loop: true, width, thick }), knot = (track) => ({ track, half: 0.007, squeeze: 0.4 }), foot = (track) => ({ track, half: 0.01 });
      const strand = { over: [knot('tieA'), foot('sideA'), { at: [0, high, post.z], r: post.r }, foot('sideB'), knot('tieB')], width, thick }, n = tracks.tieA.length;
      const long = Array.from({ length: n }, (_, i) => lay({ ...strand, rest: 9 }, { at: Object.fromEntries(Object.entries(tracks).map(([k, l]) => [k, l[i]])) }).length), min = Math.min(...long), max = Math.max(...long), rest = round(min / tight);
      log(`резина: ветви ${(min * 100).toFixed(0)}–${(max * 100).toFixed(0)} см, растянуты в ${tight}–${(max / rest).toFixed(2)} раза`);
      return [...[0, 1].map((i) => { const g = hoop(i); return { kind: 'band', ...g, rest: round(lay({ ...g, rest: 9 }, { at: { ankleA: tracks.ankleA[0], ankleB: tracks.ankleB[0] } }).length / 1.3) }; }), { kind: 'band', ...strand, rest }];
    },
  };
}

/**
 * Сгибание ног сидя с резиной: она обвязана вокруг лодыжек и уходит вперёд к стойке у пола.
 * bend, foot — [ноги прямые, стопы у скамьи]; thigh — на сколько ° бёдра приподняты; anchor — стойка: [высота ленты, z].
 */
export function bandCurl(fig, log, { bend, foot, thigh, yaw = 6, spine, front = 0.2, anchor, rhythm, levels }) {
  const b = new Body(fig), legs = (u) => legAt(b, { thigh, bend: lerp(...bend, u), foot: lerp(...foot, u), yaw, toes: 2 });
  onSides(b, log, { front, spine, neck: (a) => a * 0.2, legs: () => legs(0) });
  const post = { kind: 'post', x: 0, z: anchor[1], r: 0.026, height: 0.36 }, sole = b.patch('soles', /^(foot|toes)/), low = (u) => { legs(u); return cm(b.gap(sole, Y, 0)); };
  log(`стопы над полом ${[0, 0.25, 0.5, 0.75, 1].map(low).join(' → ')} см; колено ${say(b.joint('shin_r'))}, голеностоп в конце ${say(b.joint('foot_r'))}`);
  legs(0);
  const band = tiedBand(b, legs, { above: 0.075, post, high: anchor[0], width: 0.042, tight: 1.35 }, log);
  return cycle(b, log, { rhythm, levels, pose: (u) => { legs(u); return { tracks: band.tracks(u) }; }, gear: (_, tracks) => [bench(front), post, ...band.gear(tracks)] });
}

// ---------- лёжа на животе, рука партнёра на пятке ----------
/** Лечь на живот, голова — к +z, лоб — на кистях, положенных одна на другую; прямые ноги лежат на коврике. T — его толщина. Возвращает { thigh, shin } — углы лежащей ноги. */
export function proneRest(b, log, { T = 0.012, foot = -56 } = {}) {
  const { fig } = b, H = openHand(fig, { spread: 1 }), front = (a, c) => (p, n) => n[2] > 0.3 && p[1] > a && p[1] < c, half = (f, lo, hi) => { for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (f(m) > 0) hi = m; else lo = m; } return (lo + hi) / 2; };
  dress(b, H);
  const chest = b.patch('chest', /^(spine|clavicle|scapula)/, front(1.05, 1.32)), lap = b.patch('lap', /^(pelvis|thigh)/, front(0.7, 0.9)), knee = b.patch('knee l', /^(thigh|shin)(_ease\d)?_l/, front(0.3, 0.6)), sole = b.patch('foot l', /^(foot|toes)_l/), brow = b.patch('brow', /^head/, (p, n) => n[2] > 0.3 && p[1] > 1.6);
  b.spine = { flexion: [-1, -2, -2, -1, 0] };
  for (const s of SIDES) Object.assign(b.arm[s], { protraction: 6, elevation: 8 });
  b.setArms({ flexion: 120, abduction: 40, elbow: 90, protraction: 6, elevation: 8 });
  b.pitch = half((p) => { b.pitch = p; b.shift.set(0, 0, 0); return b.gap(lap, Y, 0) - b.gap(chest, Y, 0) + 0.01; }, 75, 115);
  b.shift.y -= b.gap(lap, Y, T) + 0.006;
  const L = (b.leg.l = { thigh: { flexion: 0, abduction: 3 }, shin: { flexion: 3 }, foot: { dorsiflexion: foot }, toes: { extension: -5 } });
  L.thigh.flexion = half((a) => { L.thigh.flexion = a; return b.gap(knee, Y, T) + 0.004 < 0 ? 1 : -1; }, -20, 20);
  L.shin.flexion = half((a) => { L.shin.flexion = a; return b.gap(sole, Y, T) + 0.003; }, -4, 25);
  b.mirror('l', ['leg']);
  const high = T + 0.05;
  half((k) => { b.neck.flexion = k; return -(b.gap(brow, Y, high) + 0.002); }, -14, 22);
  const F = b.surface(brow);
  let z = -9, y = 9;
  for (let i = 0; i < F.length; i += 3) if (F[i + 1] < y) { y = F[i + 1]; z = F[i + 2]; }
  for (const [s, up, dz] of [['l', 0, 0.012], ['r', 0.021, -0.006]]) {
    const k = sign(s), dir = V(-k, 0, 0.16).normalize(), p = V(k * 0.085, T + H.lift + up, z + dz - 0.01), pole = V(k, -0.2, 0.1), q = s === 'r' ? H.turn(Y, dir) : flipQ(H.turn(Y, flip(dir)));
    b.aimAt(s, p, pole, -80);
    const r = planted(b, s, { p, q, pole, wrist: 0, lim: { hand: [-60, 40], deviation: [-30, 35] } });
    log(`кисть ${s}: ошибка ${r.error.toFixed(1)}, доворот ${r.tilt.toFixed(0)}°, локоть ${say(b.joint('forearm_' + s))}, ${b.text(s)}`);
  }
  log(`лежит: наклон ${b.pitch.toFixed(1)}°, бедро ${L.thigh.flexion.toFixed(1)}, голень ${L.shin.flexion.toFixed(1)}, шея ${b.neck.flexion.toFixed(1)}, таз ${say(b.hips())}, колено ${say(b.joint('shin_r'))}`);
  return { thigh: L.thigh.flexion, shin: L.shin.flexion };
}

/** Сгибание правой ноги лёжа, рука партнёра лежит на пятке и давит навстречу. end — сгиб колена в конце, foot — стопа к голени [на коврике, в конце], °. */
export function partnerCurl(fig, log, { end, foot = [-56, -44], rhythm, levels }) {
  const b = new Body(fig), T = 0.012, low = proneRest(b, log, { T, foot: foot[0] });
  // начало: носок правой стопы ещё касается коврика
  const toe = b.patch('foot r', /^(foot|toes)_r/), leg = (bend, f) => { b.leg.r = { thigh: { flexion: low.thigh, abduction: 3 }, shin: { flexion: bend }, foot: { dorsiflexion: f }, toes: { extension: -5 } }; };
  const from = low.shin + 2, pose = (u) => leg(lerp(from, end, u), lerp(foot[0], foot[1], u));
  pose(0);
  log(`начало: колено ${from.toFixed(1)}°, стопа над ковриком ${cm(b.gap(toe, Y, T))} см`);
  // рука партнёра подбирается на середине пути: слева от человека, пальцы обхватывают пятку снаружи. Считается отражённо — правой рукой на левой пятке
  pose(0.5); b.mirror('r', ['leg']);
  const A = b.joint('foot_l'), d = A.clone().sub(b.joint('shin_l')).setX(0).normalize(), n = V(0, -d.z, d.y), w = b.world(), id = b.id('foot_r');
  if (n.dot(V(0, 0, 1)) < 0) n.negate();
  // ладонь повёрнута вокруг пятки наружу (over): так предплечье проходит над левой голенью
  const over = spin(d, 20), side = V(1, 0, 0).applyQuaternion(over);
  n.applyQuaternion(over);
  const c = A.clone().addScaledVector(n, 0.045).addScaledVector(d, 0.004), point = side.clone().addScaledVector(n, -0.18).addScaledVector(d, 0.1).normalize();
  const hand = partnerHand(b, b.patch('leg l', /^(shin|foot|toes)(_ease\d)?_l/), { c, n, point, wrist: 28 }, log), mesh = handMesh(hand, w[id], { mirror: true }, log);
  proneLeft(b, low, foot[0]);
  const rest = b.patch('всё, кроме рабочей ноги', /^(?!(shin|foot|toes).*_r)/);
  log(`рука партнёра до остального тела: ${[0, 0.1, 0.2, 0.35, 0.5, 0.75, 1].map((u) => { pose(u); const w = b.world(), g = handGap(mesh, w[id], skinOf(b, rest, w, 0.15)); return `${u}: ${(g.gap * 1000).toFixed(0)} мм у ${say(g.where)}`; }).join('; ')}`);
  return cycle(b, log, { rhythm, levels, pose: (u) => { pose(u); return { tracks: { hand: spot(b.world(), id) } }; }, gear: () => [{ kind: 'mat', width: 0.7, length: 1.95, thick: T, z: round(b.hips().z - 0.05) }, { kind: 'helperhand', track: 'hand', mesh }] });
}
const proneLeft = (b, low, foot) => { b.leg.l = { thigh: { flexion: low.thigh, abduction: 3 }, shin: { flexion: low.shin }, foot: { dorsiflexion: foot }, toes: { extension: -5 } }; };

// ---------- нога против ноги ----------
/** Правая стопа (левая — отражение): носок наружу на yaw и вниз на drop °. */
const footAt = (fig, yaw, drop) => { const w = fig.pose({}).world, a = fig.joint(w, 'foot_r'), t = fig.joint(w, 'toes_r'), out = deg(Math.atan2(a.x - t.x, t.z - a.z)); return spin(V(1, 0, 0), drop).multiply(spin(Y, out - yaw)); };
/**
 * Изометрическое разгибание сидя: голени скрещены, правая — позади и давит вперёд, левая её не пускает. u = 1 — усилие, 0 — стопы стоят на полу.
 * cross — на сколько голеностопы заходят за середину, out — колени наружу, °; slope — на сколько колени ниже таза, м; back — на сколько ° правая голень наклонена назад; drop — носки вниз, °. breathe(t) — едва заметное дыхание, 0…1.
 */
export function legsCrossed(fig, log, { cross = 0.05, out = 8, slope = 0.035, back = 10, drop = 14, front = 0.09, spine, press = 0.003, breathe, rhythm, levels }) {
  const b = new Body(fig), stand = { x: 0.13, yaw: 12, z: 0.43 };
  onSides(b, log, { front, spine, neck: (a) => a * 0.3, legs: () => b.steps(stand) });
  const w0 = b.world(), sole = b.joint('foot_r', w0), H = b.joint('thigh_r', w0), toes = V(-Math.sin(rad(stand.yaw)), 0, Math.cos(rad(stand.yaw)));
  const shin = { r: b.patch('shank r', /^(shin|foot|toes)(_ease\d)?_r/, (p) => p[1] < 0.43), l: b.patch('shank l', /^(shin|foot|toes)(_ease\d)?_l/, (p) => p[1] < 0.43) }, soles = b.patch('soles', /^(foot|toes)/);
  // бёдра почти ровные, правая голень уходит за середину и чуть назад
  const long = Math.sqrt(0.4223 ** 2 - slope ** 2), K = H.clone().add(V(-long * Math.sin(rad(out)), -slope, long * Math.cos(rad(out)))), reach = Math.sqrt(0.3995 ** 2 - (cross - K.x) ** 2), pole = K.clone().sub(H);
  const R = V(cross, K.y - reach * Math.cos(rad(back)), K.z - reach * Math.sin(rad(back))), L = V(-cross, R.y + 0.012, 0);
  const leg = (s, p, yaw, dip, k = 1) => { const q = footAt(fig, yaw, dip), to = toes.clone().lerp(pole, k); return b.legTo(s, { p, q: s === 'r' ? q : flipQ(q), pole: s === 'r' ? to : flip(to) }); };
  /** Зазор между голенями, м (минус — прижаты). */
  const gap = () => { const w = b.world(); return nearest(b, shin.r, skinOf(b, shin.l, w, 0.06), w).gap; };
  const put = (ahead) => { leg('r', R, -4, drop); leg('l', L.setZ(R.z + ahead), -4, drop); };
  let lo = 0.06, hi = 0.26;
  for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; put(m); if (gap() > 0) hi = m; else lo = m; }
  put(hi - press); // мягкие ткани чуть прижаты
  log(`скрещены: правое колено ${b.leg.r.shin.flexion.toFixed(0)}° у ${say(b.joint('shin_r'))}, левое ${b.leg.l.shin.flexion.toFixed(0)}° у ${say(b.joint('shin_l'))}, голеностопы ${say(R)} и ${say(L)}, между голенями ${(gap() * 1000).toFixed(1)} мм, стопы над полом ${cm(b.gap(soles, Y, 0))} см`);
  // путь на пол: левая сначала уходит вперёд, потом обе расходятся в стороны
  const floor = { r: V(-stand.x, sole.y, sole.z), l: V(stand.x, sole.y, sole.z) }, Lx = L.clone(), arc = (u) => Math.sin(Math.PI * u), late = (u) => { const k = Math.min(1, Math.max(0, (u - 0.06) / 0.88)); return k * k * (3 - 2 * k); };
  const pose = (u, t = 0) => {
    const k = late(u), a = arc(u), air = breathe ? breathe(t) : 0;
    leg('r', floor.r.clone().lerp(R, u).setX(lerp(-stand.x, cross, k)).add(V(0, 0.02 * a, -0.02 * a)), lerp(stand.yaw, -4, u), drop * u, u);
    leg('l', floor.l.clone().lerp(Lx, u).setX(lerp(stand.x, -cross, k)).add(V(0, 0.05 * a, 0.15 * a)), lerp(stand.yaw, -4, u), drop * u - 10 * a, u);
    b.spine = { flexion: spine.map((v, i) => v - [0, 0.1, 0.25, 0.35, 0.3][i] * air) };
  };
  for (const u of [0.85, 0.7, 0.5, 0.3, 0.15, 0]) { pose(u); log(`${u}: между ногами ${(gap() * 1000).toFixed(0)} мм, стопы над полом ${cm(b.gap(soles, Y, 0))} см`); }
  pose(1);
  return cycle(b, log, { rhythm, levels, pose, gear: () => [bench(front)] });
}
