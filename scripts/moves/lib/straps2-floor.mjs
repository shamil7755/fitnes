// Планка на прямых руках, стопы вдеты в петли TRX: колени подтягиваются к груди или к локтю, петли качаются под креплением и не меняют длину.
// Голова — к +z, лицом вниз; правая сторона — x < 0. Углы — в градусах, длины — в метрах.
import * as THREE from 'three';
import { V, deg, lerp, rad, round } from './kit.mjs';
import { Body, SIDES, X, Y, cm, flip, spin, xyz } from './body.mjs';
import { kneeling } from './base.mjs';
import { cycle } from './cycle.mjs';
import { side, sideQ, twoHands } from './deadbug-prone.mjs';
import { armTo, wristOf } from './flow-limbs.mjs';
import { straight } from './prone.mjs';
import { root } from './solve.mjs';
import { armSpan, elbowBack, legSpan } from './yoga-floor.mjs';
import { turnOf } from './straps2.mjs';

const mix = (a, c, k) => Object.fromEntries(Object.keys(a).map((n) => [n, Array.isArray(a[n]) ? a[n].map((v, i) => lerp(v, c[n][i], k)) : lerp(a[n], c[n], k)]));

/** Нижняя часть выпуклой оболочки точек [x, y] от самой левой до самой правой. */
function lower(points) {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]), h = [];
  for (const q of p) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (q[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (q[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(q); }
  return h;
}

/**
 * Стопа лежит подъёмом на дне люльки: q и toes — повороты правой стопы и пальцев, когда пальцы на drop ° ниже пятки; off — голеностоп от дна люльки.
 * Подушечка стопы — на back позади дна, кожа вдавлена в ленту на sink.
 */
function cradle(b, { back = 0.06, half = 0.02, sink = 0.002, from = 15, to = 75, step = 5 } = {}) {
  const { fig, rig } = b, part = b.patch('loop', /^(foot|toes)_r/, undefined, 0.6), table = [], was = b.leg.r;
  const turn = (drop) => { const q = kneeling(fig, drop); return { q, toes: kneeling(fig, drop + 8), ball: rig.joints[b.id('toes_r')].offset.clone().applyQuaternion(q) }; };
  for (let drop = from; drop <= to; drop += step) {
    const { q, toes, ball } = turn(drop), A = b.hips().add(V(-0.09, -0.6, -0.4));
    b.legTo('r', { p: A, q, toes, pole: V(0, -1, 0.35) });
    const S = b.surface(part), z = A.z + ball.z + back;
    let low = Infinity;
    for (let i = 0; i < S.length; i += 3) if (Math.abs(S[i + 2] - z) < half) low = Math.min(low, S[i + 1]);
    table.push(A.y - low - sink); // голеностоп над дном
  }
  b.leg.r = was;
  return (drop) => {
    const { q, toes, ball } = turn(drop), k = Math.min(table.length - 1.001, Math.max(0, (drop - from) / step)), i = Math.floor(k);
    return { q, toes, off: V(-ball.x, lerp(table[i], table[i + 1], k - i), -back - ball.z) };
  };
}

/**
 * anchor — крепление [высота, z], main — общая стропа, low — дно люлек над полом, когда петли висят отвесно, half — стопы от середины.
 * plank и tuck — тело в начале и в конце: { spine, twist, bend — сгиб, поворот и боковой наклон позвоночника снизу вверх, neck, protraction, elevation, knee — сгиб коленей, drop — наклон стоп (см. cradle),
 * aside — на сколько стопы уходят вправо, yaw — поворот стоп в ту же сторону, °, out — куда колени смотрят вбок, lead — плечи впереди ладоней }; у tuck ещё chest — наклон грудной клетки, ° от отвеса
 * (в планке он подбирается: тело прямое). u = 1 — колени подтянуты.
 */
export function feetHung(fig, log, { anchor, main, low = 0.3, half = 0.09, mast, plank, tuck, hand = { x: 0.185, yaw: 5 }, bend = 3, rhythm, levels, fit }) {
  const b = new Body(fig), H = twoHands(fig, log).H, A = V(0, ...anchor), far = A.y - low, own = Math.hypot(far - main, half);
  const palm = { p: V(-hand.x, H.lift, 0), q: H.turn(Y, V(-Math.sin(rad(hand.yaw)), 0, Math.cos(rad(hand.yaw)))) }, reach = armSpan(fig, bend), seen = {};
  b.fingers.r = b.fingers.l = H.fingers;
  /** Грудь повёрнута как chest (наклон, ° от отвеса), таз — туда, куда его ставит позвоночник; прямые руки стоят, плечи — на lead впереди ладоней. */
  const trunk = (o, chest) => {
    b.spine = { flexion: o.spine, rotation: o.twist, side_bend: o.bend }; b.neck = { flexion: o.neck };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: o.protraction, elevation: o.elevation });
    b.turn = () => new THREE.Quaternion();
    const turn = spin(X, chest).multiply(turnOf(b.world()[b.id('spine_05')]).invert());
    b.turn = () => turn.clone();
    for (let i = 0; i < 3; i++) {
      const w = b.world(), R = b.joint('upper_arm_r', w), L = b.joint('upper_arm_l', w), dx = -(R.x + L.x) / 2, dz = o.lead - (R.z + L.z) / 2;
      const up = (S, p) => p.y + Math.sqrt(reach ** 2 - (S.x + dx - p.x) ** 2 - (S.z + dz - p.z) ** 2) - S.y;
      b.shift.add(V(dx, (up(R, palm.p) + up(L, flip(palm.p))) / 2, dz));
      for (const s of SIDES) seen[s] = armTo(b, s, { p: side(s, palm.p), q: sideQ(s, palm.q), pole: side(s, elbowBack(90, 25)) }, { straight: -6 });
    }
  };
  b.hipsAt(V(0, 0.8, 0));
  const foot = cradle(b);
  /** Середина между люльками, если петли отклонены на swing ° (плюс — вперёд, к голове), и на aside ушли вправо. */
  const mid = (swing, aside) => { const v = V(-aside, 0, 0), r = Math.sqrt(far ** 2 - aside ** 2), a = rad(swing); return v.set(-aside, A.y - r * Math.cos(a), A.z + r * Math.sin(a)); };
  /** Обе стопы: где дно люльки и голеностоп. */
  const feet = (o, swing) => {
    const M = mid(swing, o.aside), up = A.clone().sub(M).normalize(), w = V(Math.cos(rad(o.yaw)), 0, Math.sin(rad(o.yaw))), f = foot(o.drop), yaw = spin(Y, -o.yaw);
    w.addScaledVector(up, -w.dot(up)).normalize();
    return Object.fromEntries(SIDES.map((s) => { const P = M.clone().addScaledVector(w, s === 'r' ? -half : half); return [s, { P, p: P.clone().add(side(s, f.off).applyQuaternion(yaw)), q: yaw.clone().multiply(sideQ(s, f.q)), toes: yaw.clone().multiply(sideQ(s, f.toes)) }]; }));
  };
  const legs = (o, swing) => {
    const F = feet(o, swing), r = {};
    for (const s of SIDES) r[s] = { ...F[s], ...b.legTo(s, { ...F[s], pole: V(-o.out, -1, 0.45) }) };
    return r;
  };
  // планка: ноги продолжают корпус, стопы попадают на дугу петель
  let swing = -8;
  const L0 = legSpan(fig, plank.knee), lay = (pitch) => {
    trunk(plank, pitch);
    for (const s of SIDES) b.leg[s] = { thigh: { flexion: 0, abduction: 0 }, shin: { flexion: plank.knee }, foot: {}, toes: {} };
    const E = b.joint('foot_r').setX(0), P = E.sub(foot(plank.drop).off.clone().setX(0)), v = P.clone().sub(A);
    swing = deg(Math.atan2(v.z, -v.y));
    return (v.length() - far) * 100;
  };
  const chest0 = root(lay, 82, 83, 1e-6);
  lay(chest0);
  const swing0 = swing;
  let last = swing0;
  const pose = (u) => {
    const o = mix(plank, tuck, u), chest = lerp(chest0, tuck.chest, u);
    trunk(o, chest);
    // петли отклонены так, чтобы колени были согнуты ровно на столько, сколько задано
    const L = legSpan(fig, o.knee), w = b.world(), hip = { r: b.joint('thigh_r', w), l: b.joint('thigh_l', w) };
    const e = (a) => { const F = feet(o, a); return (F.r.p.distanceTo(hip.r) + F.l.p.distanceTo(hip.l) - 2 * L) * 50; };
    last = root(e, last, last + 0.5, 1e-7);
    const r = legs(o, last);
    return { r, o, chest, tracks: Object.fromEntries(SIDES.map((s) => ['loop' + s.toUpperCase(), [...r[s].P.toArray().map((v) => round(v, 1e4)), round(-o.yaw, 100)]])) };
  };
  const text = (v) => {
    const w = b.world(), up = (n) => V(0, 1, 0).transformDirection(w[b.id(n)]), J = (n) => b.joint(n, w), elbow = J('forearm_r');
    const leg = (s) => { const h = J('thigh_' + s), k = J('shin_' + s), a = J('foot_' + s), t = J('toes_' + s), th = k.clone().sub(h).normalize(), sh = a.clone().sub(k).normalize(); return `колено ${xyz(k)} сгиб ${v.r[s].knee.toFixed(0)}°${v.r[s].miss > 0.05 ? ` НОГА НЕ ДОСТАЁТ ${v.r[s].miss.toFixed(1)}` : ''}, бедро к тазу ${deg(Math.acos(-up('pelvis').dot(th))).toFixed(0)}°, носок вытянут на ${(90 - deg(sh.angleTo(t.clone().sub(a)))).toFixed(0)}°, до локтя ${cm(k.distanceTo(elbow))}`; };
    const knees = b.gap(b.patch('колени', /^(thigh|shin)(_ease\d)?_[rl]/), Y, 0, w), own2 = SIDES.map((s) => { const M = v.r.r.P.clone().add(v.r.l.P).multiplyScalar(0.5), K = A.clone().add(M.sub(A).normalize().multiplyScalar(main)); return cm(K.distanceTo(v.r[s].P)); });
    return `грудь ${v.chest.toFixed(1)}°, плечи ${xyz(J('upper_arm_r'))}, таз ${xyz(b.hips(w))}, тазобедренные ${cm(J('thigh_r').y)} | ${cm(J('thigh_l').y)}; ${SIDES.map(leg).join(' | ')}; ноги над полом ${cm(knees)}; петли отклонены на ${last.toFixed(1)}°, дно ${xyz(v.r.r.P)}, длина ${own2.join(' | ')} (${cm(own)}); локоть ${seen.r.bend.toFixed(1)}°, запястье ${wristOf(b, 'r').map((q) => q.toFixed(0)).join('/')}, не хватает ${seen.r.miss.toFixed(1)}`;
  };
  log(`планка: грудь ${chest0.toFixed(1)}°, петли ${swing0.toFixed(1)}°, от прямой, мм ${(pose(0), JSON.stringify(straight(b)))}, ноге нужно ${cm(L0)}`);
  // лента люльки облегает обе стопы во всех положениях и идёт к концам рукояти
  const rise = 0.15, pts = [], parts = { r: b.patch('loop'), l: b.patch('loop_l', /^(foot|toes)_l/, undefined, 0.6) };
  for (const u of [0, 0.25, 0.5, 0.75, 1]) {
    const v = pose(u);
    log(`${u}: ${text(v)}`);
    const M = v.r.r.P.clone().add(v.r.l.P).multiplyScalar(0.5), K = A.clone().add(M.sub(A).normalize().multiplyScalar(main));
    for (const s of SIDES) {
      const p = v.r[s].P, y = K.clone().sub(p).normalize(), x = V(Math.cos(rad(v.o.yaw)), 0, Math.sin(rad(v.o.yaw))), S = b.surface(parts[s]), q = V(0, 0, 0);
      x.addScaledVector(y, -x.dot(y)).normalize();
      const z = x.clone().cross(y);
      for (let i = 0; i < S.length; i += 3) { q.set(S[i], S[i + 1], S[i + 2]).sub(p); if (Math.abs(q.dot(z)) < 0.018) pts.push([q.dot(x), q.dot(y)]); }
    }
  }
  const wide = Math.max(...pts.map((p) => Math.abs(p[0])));
  log(`стопа в люльке: поперёк до ±${cm(wide)} см, от дна ${cm(Math.min(...pts.map((p) => p[1])))} до ${cm(Math.max(...pts.map((p) => p[1])))} см`);
  const path = lower([...pts, ...pts.map(([x, y]) => [-x, y]), [-0.069, rise], [0.069, rise]]).filter((p, i, all) => !i || i === all.length - 1 || Math.hypot(p[0] - all[i - 1][0], p[1] - all[i - 1][1]) > 0.004).map((p) => p.map((v) => round(v, 1e4)));
  let miss = 0;
  const res = cycle(b, log, {
    rhythm, levels, pose: (u) => { const v = pose(u); miss = Math.max(miss, v.r.r.miss, v.r.l.miss, seen.r.miss, seen.l.miss); return { tracks: v.tracks }; },
    gear: () => [{ kind: 'footloops', anchor, main, mast, path, rise }],
  });
  if (miss > 0.5) log(`НОГА НЕ ДОСТАЁТ ${miss.toFixed(1)} мм`);
  if (fit) res.extra.fit = fit;
  return res;
}
