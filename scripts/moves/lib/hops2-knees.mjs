// Прыжок из положения на коленях сразу в присед: таз на пятках, корпус и таз распрямляются рывком, в полёте стопы пролетают под тело, приземление на полные стопы,
// подъём из приседа и спокойное опускание на колени по одной ноге. t = 0 — отрыв, круг кончается новым отрывом.
import { V, deg, lerp, rad, tempo } from './kit.mjs';
import { Body, cm, flip, flipQ } from './body.mjs';
import { G, balance, curve, foot, leap, loop, onBall } from './jumps-air.mjs';
import { LOOSE, ease, hullOf, swingArm, tracks, trunk, under } from './plyo-body.mjs';
import { knees, lowest } from './prone.mjs';
import { anglesOf, byAngles } from './hops2-jump.mjs';
import { clamped } from './walks-drill.mjs';

const L1 = 0.4223, SINK = 0.004;

export function kneesToSquat(fig, log, { levels }) {
  const T = 6, air = 0.3, from = 0.16, MAT = { width: 0.86, length: 1.36, thick: 0.016, z: 0.02 }, floor = MAT.thick, KNEEL = { x: 0.1, yaw: 4, lift: 62, lay: 151 }, HALF = 0.12, S = { x: 0.16, yaw: 15, z: 0.33 }, b = new Body(fig, { grip: LOOSE });
  const at = { low: 0.56, up: 1.22, stand: 1.75, go: 2.05, right: 2.62, kneel: 3.2, free: 3.28, left: 3.95, tall: 4.3, seat: 5, fire: T - 0.26 };
  // стоя на коленях: бедро поворачивается вокруг колена, голень лежит (подъём стопы на мате) или носок ещё упёрт — тогда она чуть приподнята
  const knee = V(-HALF, floor + 0.05, 0), part = knees(b), flat = onBall(b, { x: 0, z: 0, yaw: KNEEL.yaw, heel: 0 }), l2 = b.rig.joints[b.rig.index.get('foot_r')].offset.length();
  const side = (s, v) => (s === 'r' ? v : flip(v)), sideQ = (s, q) => (s === 'r' ? q : flipQ(q)), ANKLE = V(0.005 - HALF, floor + 0.036, 0);
  /** Голеностоп на высоте y: голень — отрезок от колена, поэтому, насколько он позади, получается само. */
  const behind = (y, x = ANKLE.x) => V(x, y, knee.z - Math.sqrt(l2 * l2 - (y - knee.y) ** 2 - (x - knee.x) ** 2));
  let tucked = 0, ball = 0; // высота голеностопа и место подушечки, когда носок упёрт
  const tuck = () => { const o = onBall(b, { x: KNEEL.x, z: 0, yaw: KNEEL.yaw, heel: KNEEL.lift, floor }); tucked = o.p.y; ball = behind(tucked, o.p.x).z - o.p.z; };
  tuck();
  /** Нога на колене: lay — от 0 (носок упёрт) до 1 (подъём стопы на мате), между ними стопа приподнята и вытягивается. */
  const down = (s, lay = 1) => {
    const m = ease(lay), p = behind(lerp(tucked, ANKLE.y, m) + 0.1 * 16 * (lay * (1 - lay)) ** 2 * 0.62, lerp(-KNEEL.x, ANKLE.x, m)), a = lerp(KNEEL.lift, KNEEL.lay, m), e = KNEEL.lift * (1 - ease(lay * 2.2));
    return b.legTo(s, { p: side(s, p), q: sideQ(s, flat.tip(a)), toes: sideQ(s, flat.tip(a - e)), pole: side(s, V(0, -0.2, 1)) });
  };
  const seat = b.patch('buttocks', /^(pelvis|thigh)/, (p, n) => n[2] < -0.2 && p[1] > 0.76 && p[1] < 1), heel = b.patch('heels', /^(shin|foot)/, (p, n) => n[2] < 0.3 && p[1] < 0.4);
  const near = () => { const w = b.world(), A = b.surface(seat, w), C = b.surface(heel, w); let m = Infinity; for (let i = 0; i < A.length; i += 3) for (let k = 0; k < C.length; k += 3) m = Math.min(m, (A[i] - C[k]) ** 2 + (A[i + 1] - C[k + 1]) ** 2 + (A[i + 2] - C[k + 2]) ** 2); return Math.sqrt(m) * 1000; };
  /** На коленях: бёдра под углом a ° к отвесу, таз позади коленей. */
  const sit = (a, lay = 1) => { b.hipsAt(V(0, knee.y + L1 * Math.cos(rad(a)), knee.z - L1 * Math.sin(rad(a)))); const r = down('r', lay); down('l', lay); return r; };

  const bend = { sit: 60, off: 26 };
  let body, arm, theta;
  const posture = (t) => { trunk(b, body(t)); swingArm(b, 'r', arm(t)); b.mirror('r', ['arm']); };
  const build = (rate, turn) => {
    body = tracks({
      pitch: [[0, 14, -turn], [0.11, -3, 0], [air, 33], [at.low, 42, 0], [at.stand, 3, 0], [at.go, 3, 0], [2.9, 13, 0], [at.kneel, 7], [at.tall, 3, 0], [at.seat, 33, 0], [at.fire - 0.08, 47, 0]],
      spine: [[0, 2, -120], [0.12, -8, 0], [air, 12], [at.low, 12, 0], [at.stand, 0, 0], [at.tall, 0, 0], [at.seat, 8, 0], [at.fire - 0.08, 14, 0]],
      neck: [[0, -8], [0.12, -2, 0], [air, -24], [at.low, -28, 0], [at.stand, 0, 0], [at.go, 0, 0], [2.7, 12, 0], [at.tall, 0, 0], [at.seat, -24, 0], [at.fire - 0.08, -34, 0]],
    }, T);
    arm = tracks({
      a: [[0, 66, 620], [0.14, 108, 0], [air, 88], [at.low, 74, 0], [at.stand, -2, 0], [at.go, -2, 0], [2.9, 18, 0], [at.tall, 2, 0], [at.seat, -52, 0], [at.fire - 0.04, -78, 0]],
      out: [[0, 14], [0.14, 14, 0], [at.low, 16, 0], [at.stand, 9, 0], [at.go, 9, 0], [2.9, 26, 0], [at.tall, 14, 0], [at.seat, 18, 0], [at.fire, 18, 0]],
      bend: [[0, 40], [0.14, 34, 0], [at.low, 26, 0], [at.stand, 13, 0], [at.go, 13, 0], [2.9, 28, 0], [at.tall, 14, 0], [at.seat, 14, 0], [at.fire, 24, 0]], inward: 0.22, twist: [[0.14, 0], [at.low, -10, 0], [at.stand, 0, 0], [at.tall, 0, 0]],
    }, T);
    theta = curve([[at.left, 3, 0], [at.tall, 6], [at.seat, bend.sit, 0], [at.fire, bend.sit, 0], [T, bend.off, -rate]]);
  };
  build(400, 320);
  // колено продавливает мат на SINK, ягодицы касаются пяток
  posture(at.tall); for (let i = 0; i < 4; i++) { sit(2); knee.y -= lowest(b, part) - floor + SINK; ANKLE.y = floor + 0.036; tuck(); }
  posture(at.seat); for (let a = 50; a < 72; a += 0.5) { bend.sit = a; if (sit(a).knee > 155 || near() < 6) break; }
  log(`на пятках: бёдра ${bend.sit}° от отвеса, до пяток ${near().toFixed(0)} мм; колено ${cm(knee.y)}, носок упёрт в ${cm(ball)}`);
  build(400, 320);

  // отрыв: скорости бёдер и корпуса такие, чтобы центр тяжести шёл ровно с той скоростью, с какой полетит
  const D = 1 / 240, C0 = () => { posture(T - 1e-6); sit(theta(T - 1e-6)); return b.com(); }, land = (t) => 9 * Math.max(0, 1 - (t - air) / 0.09) ** 2;
  let y = () => 1, z = () => 0;
  const stand = (t) => { posture(t); return balance(b, V(0, y(t), z(t)), () => { const r = foot(b, 'r', { ...S, floor, heel: land(t) }); b.mirror('r', ['leg']); return r; }); };
  const level = (t, k) => { let lo = 0.35, hi = 1.3; const was = y; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; y = () => m; if (stand(t).knee > k) lo = m; else hi = m; } y = was; return (lo + hi) / 2; };
  const c0 = C0(), mid = S.z - 0.052;
  z = curve([[air, mid - 0.075, 0.9], [air + 0.24, mid + 0.004, 0], [1.6, mid, 0]]);
  const h = Object.fromEntries([['land', air, 95], ['low', at.low, 118], ['up', at.up, 66], ['stand', at.stand, 7]].map(([n, t, k]) => [n, level(t, k)]));
  const vy = (h.land - c0.y) / air + (G * air) / 2, vz = (mid - 0.075 - c0.z) / air;
  let rate = 420, turn = 300;
  for (let i = 0; i < 8; i++) {
    const f = (r, u) => { build(r, u); const v = [T - 2 * D, T - D].map((t) => { posture(t); sit(theta(t)); return b.com(); }), d = v[1].clone().sub(v[0]).divideScalar(D); return [d.y - vy - G * 1.5 * D, d.z - vz]; };
    const e = f(rate, turn), a = f(rate + 20, turn), c = f(rate, turn + 20), m = [[(a[0] - e[0]) / 20, (c[0] - e[0]) / 20], [(a[1] - e[1]) / 20, (c[1] - e[1]) / 20]], det = m[0][0] * m[1][1] - m[0][1] * m[1][0];
    rate -= (e[0] * m[1][1] - e[1] * m[0][1]) / det; turn -= (m[0][0] * e[1] - m[1][0] * e[0]) / det;
    if (Math.hypot(...e) < 1e-3) break;
  }
  build(rate, turn);
  log(`отрыв: бёдра ${rate.toFixed(0)}°/с, корпус ${turn.toFixed(0)}°/с, центр тяжести ${cm(c0.y)} ${cm(c0.z)}, скорость вверх ${vy.toFixed(2)}, вперёд ${vz.toFixed(2)} м/с, вверх на ${cm(vy * vy / (2 * G))} см, касание ${(vy - G * air).toFixed(2)} м/с; высоты ${Object.entries(h).map(([k, v]) => `${k} ${cm(v)}`).join(', ')}`);
  y = curve([[air, h.land, vy - G * air, -G], [at.low, h.low, 0, 4], [at.up, h.up], [at.stand, h.stand, 0]]);
  z = curve([[air, mid - 0.075, vz * 0.9], [air + 0.24, mid + 0.004, 0], [1.6, mid, 0]]);

  // полёт: углы ног продолжают толчок и приходят к приседу; стопы высоко подтянуты, чтобы пройти над полом
  posture(T); sit(theta(T)); const A = { ...anglesOf(b, 'r'), a: KNEEL.lay, e: 0, yaw: KNEEL.yaw }, B = { ...(stand(air), anglesOf(b, 'r')), a: 9, e: 9, yaw: S.yaw };
  const way = { x: clamped([[0, A.x], [air, B.x]], 0, 0), yaw: clamped([[0, A.yaw], [air, B.yaw]], 0, 0) };
  way.thigh = clamped([[0, A.thigh], [0.05, A.thigh - 2], [0.12, 52], [0.2, 90], [0.26, 97], [air, B.thigh]], -rate * 0.45, 0);
  way.knee = clamped([[0, A.knee], [0.05, A.knee + 8], [0.13, 142], [0.2, 138], [0.26, 114], [air, B.knee]], -100, 60);
  way.a = clamped([[0, A.a], [0.05, 142], [0.1, 118], [0.15, 76], [0.2, 36], [0.26, 13], [air, B.a]], 0, -120); way.e = clamped([[0, A.e], [0.1, 14], [0.15, 28], [0.2, 14], [air, B.e]], 0, 40);
  const fly = (t) => { posture(t); const c = V(0, c0.y + vy * t - (G * t * t) / 2, c0.z + vz * t), k = Object.fromEntries(Object.entries(way).map(([n, f]) => [n, f(t)])); return balance(b, c, () => { const r = byAngles(b, 'r', k); b.mirror('r', ['leg']); return r; }); };

  // вниз на колени: правая стопа назад на носок, колено на пол, потом левая
  stand(at.go); const h0 = b.hips();
  const hy = curve([[at.go, h0.y, 0], [at.right, 0.74], [at.kneel, knee.y + L1 * Math.cos(rad(1)), 0], [at.left, knee.y + L1 * Math.cos(rad(3)), 0]]), hz = curve([[at.go, h0.z, 0], [at.right, 0.06], [at.kneel, -0.015, 0], [at.free, -0.012, 0], [at.left, -L1 * Math.sin(rad(3)), 0]]), hx = curve([[at.go, 0, 0], [at.go + 0.2, 0.055, 0], [at.kneel, 0.01, 0], [at.free + 0.2, -0.05, 0], [at.left - 0.15, -0.015], [at.left + 0.1, 0, 0]]);
  /** Стопа по дуге с места стойки на носок позади: k от 0 до 1, from — с какого подъёма пятки, up — насколько высоко проходит. */
  const step = (s, k, from, up) => {
    const m = ease(k), a = lerp(from, KNEEL.lift, ease(k * 1.15)), o = onBall(b, { x: lerp(S.x, KNEEL.x, m), z: lerp(S.z, ball, m), yaw: lerp(S.yaw, KNEEL.yaw, m), heel: a, floor });
    o.p.y += up * 16 * (k * (1 - k)) ** 2;
    return b.legTo(s, { p: side(s, o.p), q: sideQ(s, o.q), toes: sideQ(s, o.tip(Math.min(a * 0.35, deg(Math.asin(Math.min(1, (up * 16 * (k * (1 - k)) ** 2) / 0.09)))))), pole: side(s, V(-0.12 * (1 - m), 0.05, 1)) });
  };
  const back = (t) => {
    posture(t); b.hipsAt(V(hx(t), hy(t), hz(t)));
    const kr = Math.min(1, (t - at.go - 0.12) / (at.right - at.go - 0.12)), kl = (t - at.free) / (at.left - at.free), a0 = 14 * ease((t - at.right) / 0.5) + 18 * ease((t - at.free + 0.24) / 0.24);
    const r = kr <= 0 ? foot(b, 'r', { ...S, floor, heel: 0 }) : kr < 1 ? step('r', kr, 0, 0.045) : down('r', 0), l = kl <= 0 ? foot(b, 'l', { ...S, floor, heel: a0 }) : kl < 1 ? step('l', kl, 32, 0.03) : down('l', 0);
    return { knee: r.knee, miss: Math.max(r.miss, l.miss), left: l.knee };
  };
  const solve = (t) => {
    if (t < air) return { ...(t < 1e-9 ? (posture(T), sit(theta(T))) : fly(t)), mode: 'полёт' };
    if (t <= at.go) return { ...stand(t), mode: 'стопы' };
    if (t < at.left) return { ...back(t), mode: 'вниз' };
    posture(t); return { ...sit(theta(t), Math.min(1, (t - at.left) / 0.5)), mode: 'колени' };
  };
  const rows = [], res = loop(b, log, {
    rhythm: tempo([{ id: 'up', dur: air - from }, { id: 'down', dur: at.low - air + 0.05 }, { id: 'rise', dur: at.stand - at.low + 0.15 }, { id: 'back', dur: at.fire - at.stand - 0.2 }, { id: 'up', dur: T - at.fire + from }]), levels, gear: () => [{ kind: 'mat', ...MAT }],
    pose: (time) => {
      const t = (time + from) % T, r = solve(t), c = b.com();
      rows.push(`${time.toFixed(2)} (${t.toFixed(2)}) ${r.mode}: ц.т. ${cm(c.y)} ${cm(c.z)}, таз ${cm(b.hips().y)} ${cm(b.hips().z)}, корпус ${b.pitch.toFixed(0)}, колено ${r.knee.toFixed(0)}${r.left ? `/${r.left.toFixed(0)}` : ''}, колено_r ${b.joint('shin_r').toArray().map(cm).join(' ')}, колено_l ${cm(b.joint('shin_l').y)} ${cm(b.joint('shin_l').z)}, голеностопы ${cm(b.joint('foot_r').y)} ${cm(b.joint('foot_r').z)} | ${cm(b.joint('foot_l').y)} ${cm(b.joint('foot_l').z)}, пол ${under(b, floor).toFixed(0)}/${((lowest(b, part) - floor) * 1000).toFixed(0)} мм${r.miss > 0.5 ? ` НОГА НЕ ДОСТАЁТ ${r.miss.toFixed(0)} мм` : ''}`);
      return {};
    },
  });
  rows.slice(-res.frames.length).forEach((r, i) => { if (i % 2 === 0 || /НЕ ДОСТ/.test(r)) log(r); });
  res.extra.hull = hullOf(b, res.frames);
  return res;
}
