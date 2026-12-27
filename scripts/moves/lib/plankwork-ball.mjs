// Планка на прямых руках, голени на фитболе (снаряд ball из src/body/gear/absgear.ts). Мяч стоит на полу, катится без скольжения и по полу, и под голенями.
// Голова — к +z, лицом вниз; правая сторона — x < 0. n — от мяча к голени, t — вдоль голени к колену.
import { V, deg, lerp, rad, round } from './kit.mjs';
import { Body, SIDES, cm, flip, xyz } from './body.mjs';
import { armTo, wristOf } from './flow-limbs.mjs';
import { straight } from './prone.mjs';
import { minimize, root } from './solve.mjs';
import { SHIN, THIGH, armSpan, elbowBack, footTurn, legSpan, palmDown } from './yoga-floor.mjs';
import { side, sideQ, twoHands } from './deadbug-prone.mjs';
import { mixAll } from './plankwork.mjs';

/**
 * line — корпус в планке: { spine, neck, protraction, elevation }; r и flat — радиус мяча и насколько он сплющен; s0 — где мяч касается голени, м выше голеностопа; x — голени от середины; point — вытянутый носок, °;
 * press — на сколько голень вдавлена в мяч, м. Возвращает тело в планке и всё, чтобы вести его дальше.
 */
export function ballPlank(fig, log, { line, r = 0.275, flat = 0.012, s0 = 0.17, x = 0.06, point = 58, press = 0.004, hand = { x: 0.185, yaw: 5 }, lead = 0.01, bend = 3, knee = 4 }) {
  const b = new Body(fig), hands = twoHands(fig, log), palm = palmDown(hands.H, { ...hand, z: 0 }), far = armSpan(fig, bend), C = V(0, r - flat, -1.2), seen = { arm: null, leg: null };
  b.fingers.r = b.fingers.l = hands.H.fingers;
  const skin = { r: b.patch('голень r', /^shin(_ease\d)?_r$/), l: b.patch('голень l', /^shin(_ease\d)?_l$/) }, feet = { r: b.patch('стопа мяч r', /^(foot|toes)_r$/), l: b.patch('стопа мяч l', /^(foot|toes)_l$/) };
  /** Сколько от кожи до мяча, м: минус — вдавлена. */
  const gap = (part, w = b.world()) => { const P = b.surface(part, w); let m = Infinity; for (let i = 0; i < P.length; i += 3) m = Math.min(m, Math.hypot(P[i] - C.x, P[i + 1] - C.y, P[i + 2] - C.z)); return m - r; };
  /** Корпус с наклоном pitch: прямые руки стоят, плечи — на lead впереди ладоней, sx — на сколько плечи сдвинуты вбок. */
  const trunk = (o, pitch, { ahead = lead, sx = 0, hx = 0 } = {}) => {
    b.spine = { flexion: o.spine, side_bend: 0 }; b.neck = { flexion: o.neck }; b.pitch = pitch; b.yaw = 0;
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: o.protraction, elevation: o.elevation });
    for (let i = 0; i < 3; i++) {
      const w = b.world(), h = b.hips(w), c = b.joint('neck_01', w), R = b.joint('upper_arm_r', w), L = b.joint('upper_arm_l', w);
      b.yaw += deg(Math.atan2(sx - hx - (c.x - h.x), c.z - h.z) * (sx || hx ? 1 : 0));
      const reach = (S, p, dx) => p.y + Math.sqrt(far ** 2 - (S.x + dx - p.x) ** 2 - (S.z + dz - p.z) ** 2) - S.y, dz = palm.p.z + ahead - (R.z + L.z) / 2, dx = sx - c.x;
      b.shift.x += dx; b.shift.z += dz; b.shift.y += (reach(R, palm.p, dx) + reach(L, flip(palm.p), dx)) / 2;
      seen.arm = Object.fromEntries(SIDES.map((s) => [s, armTo(b, s, { p: side(s, palm.p), q: sideQ(s, palm.q), pole: side(s, elbowBack(90, 25)) }, { straight: -6 })]));
    }
  };
  /** Стопа продолжает голень: point — вытянутый носок, °; out — носок наружу. Всё для правой. */
  const sole = (n, t, p = point) => { const c = Math.cos(rad(p)), k = Math.sin(rad(p)); return footTurn(fig, n.clone().multiplyScalar(-c).addScaledVector(t, -k), t.clone().multiplyScalar(c).addScaledVector(n, -k)); };
  const axes = (th) => ({ n: V(0, Math.cos(th), Math.sin(th)), t: V(0, -Math.sin(th), Math.cos(th)) });
  let rho = 0.04;
  // прямое тело: ноги продолжают корпус, мяч стоит под голенями
  const lay = (p) => {
    trunk(line, p);
    for (const s of SIDES) b.leg[s] = { thigh: { flexion: 0, abduction: 0 }, shin: { flexion: knee }, foot: {}, toes: {} };
    const w = b.world(), K = b.joint('shin_r', w), A = b.joint('foot_r', w), th = Math.atan2(A.y - K.y, K.z - A.z), { n, t } = axes(th), Q = A.clone().addScaledVector(t, s0);
    C.z = Q.z - (rho + r) * n.z;
    return { th, A, K, e: (Q.y - (rho + r - press) * n.y - C.y) * 100 };
  };
  let p0 = 90, start;
  for (let i = 0; i < 5; i++) {
    p0 = root((p) => lay(p).e, p0, p0 + 0.5, 1e-6);
    start = lay(p0);
    const { n, t } = axes(start.th);
    for (const s of SIDES) b.legTo(s, { p: V(s === 'r' ? -x : x, start.A.y, start.A.z), q: sideQ(s, sole(n, t)), pole: V(0, -1, 0.1) });
    rho -= gap(skin.r) + press;
  }
  log(`планка на мяче: наклон ${p0.toFixed(1)}°, голени ${deg(start.th).toFixed(1)}°, мяч z ${cm(C.z)}, от прямой, мм ${JSON.stringify(straight(b))}, плечо ${xyz(b.joint('upper_arm_r'))}, таз ${xyz(b.hips())}, локоть ${seen.arm.r.bend.toFixed(1)}°, запястье ${wristOf(b, 'r').map((v) => v.toFixed(0)).join('/')}, от оси голени до мяча ${cm(rho)}, стопа до мяча ${cm(gap(feet.r))}`);
  return { b, C, r, s0, x, p0, th0: start.th, z0: C.z, A0: start.A, rho: () => rho, trunk, sole, axes, gap, skin, feet, seen, palm, press, point, hips0: b.hips() };
}

/**
 * Колени к груди: таз поднимается, мяч катится вперёд от голеней к голеностопам. tuck — корпус в конце; thigh — куда в конце смотрит бедро: 0 — назад, 90 — вниз, °; tilt — насколько колени ниже голеностопов, °.
 * Ведёт всё наклон бедра: по нему подбираются наклон корпуса и то, как далеко укатился мяч.
 */
export function ballTuck(fig, log, { line, tuck, thigh = 95, tilt = 31, point = 68, ahead = 0.015, ...more }) {
  const P = ballPlank(fig, log, { line, ...more }), { b, C, r, s0, x, z0, th0 } = P;
  let rho = P.rho(), last = [P.p0, 0];
  const from = (() => { P.trunk(line, P.p0); const H = b.joint('thigh_r'), K = b.joint('shin_r'); return Math.atan2(H.y - K.y, H.z - K.z); })();
  const pose = (u) => {
    const o = mixAll(line, tuck, u), th = lerp(th0, rad(tilt), u), psi = lerp(from, rad(thigh), u), { n, t } = P.axes(th), q = P.sole(n, t, lerp(P.point, point, u)), lead = lerp(0.01, ahead, u);
    const ankle = (d) => { C.z = z0 + d; return C.clone().addScaledVector(n, r + rho).addScaledVector(t, -(s0 - d + r * (th - th0))).setX(-x); };
    let leg, A, d, e;
    for (let i = 0; i < 4; i++) {
      const m = minimize(u > 0 ? last : [P.p0, 0], ([p, c]) => {
        P.trunk(o, p, { ahead: lead });
        const H = b.joint('thigh_r'), K = ankle(c / 100).addScaledVector(t, SHIN), l = Math.sqrt(THIGH ** 2 - (H.x - K.x) ** 2);
        return [(H.z - l * Math.cos(psi) - K.z) * 1000, (H.y - l * Math.sin(psi) - K.y) * 1000];
      }, [], { iters: 25, h: 1e-3 });
      last = m.x; e = Math.sqrt(m.cost); d = last[1] / 100;
      P.trunk(o, last[0], { ahead: lead });
      A = ankle(d);
      const pole = A.clone().addScaledVector(t, SHIN).sub(b.joint('thigh_r'));
      leg = b.legTo('r', { p: A, q, pole }); b.legTo('l', { p: flip(A), q: sideQ('l', q), pole: flip(pole) });
      const g = P.gap(P.skin.r) + P.press;
      rho -= g;
      if (Math.abs(g) < 1e-4) break;
    }
    return { d, leg, e, s: s0 - d + r * (th - th0), A, tracks: { ball: [0, round(C.y), round(C.z), round(d / r, 1e5)] } };
  };
  const text = (v) => { const w = b.world(), H = b.joint('thigh_r', w), K = b.joint('shin_r', w), up = V(0, 1, 0).transformDirection(w[b.id('pelvis')]), th = K.clone().sub(H).normalize(); return `ошибка ${v.e.toFixed(2)}, корпус ${b.pitch.toFixed(0)}°, таз ${xyz(b.hips(w))}, плечо ${xyz(b.joint('upper_arm_r', w))}, колено ${xyz(K)} сгиб ${v.leg.knee.toFixed(0)}°${v.leg.miss > 0.05 ? ` НЕ ДОСТАЁТ ${v.leg.miss.toFixed(1)}` : ''}, бедро к корпусу ${deg(Math.acos(-up.dot(th))).toFixed(0)}°, голеностоп ${xyz(v.A)}, мяч ${cm(C.z)} (укатился на ${cm(v.d)}), касание на ${cm(v.s)} см выше голеностопа, голень до мяча ${(P.gap(P.skin.r) * 1000).toFixed(1)} мм, стопа ${(P.gap(P.feet.r) * 1000).toFixed(0)} мм, локоть ${P.seen.arm.r.bend.toFixed(1)}°, запястье ${wristOf(b, 'r').map((q) => q.toFixed(0)).join('/')}`; };
  /** На сколько кожа проскользнула по мячу за шаг от u до v, мм. */
  const slip = (u, v) => {
    pose(u); const a = b.surface(P.skin.r), c0 = C.clone(); let m = 0, best = Infinity;
    for (let i = 0; i < a.length; i += 3) { const k = Math.hypot(a[i] - C.x, a[i + 1] - C.y, a[i + 2] - C.z); if (k < best) { best = k; m = i; } }
    const p = V(0, a[m + 1] - C.y, a[m + 2] - C.z), t = V(0, -p.z, p.y).normalize(); pose(v);
    const c = b.surface(P.skin.r); return (V(0, c[m + 1] - C.y - p.y, c[m + 2] - C.z - p.z).dot(t) - (C.z - c0.z)) * 1000;
  };
  return { ...P, pose, text, slip };
}

/**
 * Планка на мяче, одна прямая нога уходит вбок с мяча, касается пола носком и возвращается. Мяч и вторая голень стоят; таз заранее сдвигается к опорной ноге и не перекашивается.
 * wide — где носок касается пола, м от середины; shift — на сколько таз уходит к опорной ноге, м; toe — вытянутый носок у пола, °; out — насколько он развёрнут наружу, °.
 */
export function ballTap(fig, log, { line, s0 = 0.1, x = 0.05, wide = 0.34, shift = 0.026, toe = 46, out = 12, knee = 6, ...more }) {
  const P = ballPlank(fig, log, { line, s0, x, knee, ...more }), { b, C } = P, { n, t } = P.axes(P.th0), A0 = V(-x, P.A0.y, P.A0.z), LEG = legSpan(fig, knee), q0 = P.sole(n, t), tips = { r: b.patch('носок r', /^(foot|toes)_r$/), l: b.patch('носок l', /^(foot|toes)_l$/) };
  const from = [Math.atan2(x, A0.y - C.y), Math.hypot(x, A0.y - C.y)];
  let low = 0.17; // высота голеностопа, когда носок на полу
  const ball = [0, round(C.y), round(C.z), 0], lean = { ahead: 1 };
  const free = (s, k) => {
    const H = side(s, b.joint('thigh_' + s)), end = [Math.atan2(wide, low - C.y), Math.hypot(wide, low - C.y)], a = lerp(from[0], end[0], k), rr = lerp(from[1], end[1], k) + 0.012 * Math.sin(Math.PI * k) ** 2;
    const long = lerp(H.distanceTo(A0), LEG, Math.min(1, k * 3)), A = V(-rr * Math.sin(a), C.y + rr * Math.cos(a), 0); // колено с мяча и до пола согнуто одинаково
    A.z = H.z - Math.sqrt(long ** 2 - (A.x - H.x) ** 2 - (A.y - H.y) ** 2);
    // голень продолжает бедро; носок вытянут, к полу — меньше, и чуть развёрнут наружу
    const T = H.clone().sub(A).normalize(), N = V(-Math.sin(rad(out * k)), Math.cos(rad(out * k)), 0), q = k <= 0 ? q0 : q0.clone().slerp(P.sole(N.addScaledVector(T, -N.dot(T)).normalize(), T, lerp(P.point, toe, k)), Math.min(1, k * 4));
    return { ...b.legTo(s, { p: side(s, A), q: sideQ(s, q), pole: side(s, N.clone().negate()) }), A };
  };
  /** k — { r, l }: нога на полпути к полу; w — куда ушёл вес: 1 — влево. */
  const pose = (k, w) => {
    // таз сдвинут на shift; плечи — вбок и вперёд ровно на столько, чтобы оба тазобедренных сустава остались на одном расстоянии от своих мест на мяче
    const set = ([ahead, sx]) => P.trunk(line, P.p0, { ahead: ahead / 100, sx: sx / 100, hx: shift * w }), far = (s, W) => (b.joint('thigh_' + s, W).distanceTo(side(s, A0)) - LEG) * 1000;
    const m = minimize([lean.ahead, shift * w * 100], (v) => { set(v); const W = b.world(); return [far('r', W), far('l', W)]; }, [], { iters: 12, h: 1e-2 });
    set(m.x); lean.ahead = m.x[0];
    const legs = Object.fromEntries(SIDES.map((s) => [s, free(s, k[s])]));
    return { legs, tracks: { ball } };
  };
  for (let i = 0; i < 6; i++) { pose({ r: 1, l: 0 }, 1); let y = Infinity; const S = b.surface(tips.r); for (let j = 1; j < S.length; j += 3) y = Math.min(y, S[j]); low -= y + 0.002; }
  const text = (v) => { let y = { r: Infinity, l: Infinity }; for (const s of SIDES) { const S = b.surface(tips[s]); for (let j = 1; j < S.length; j += 3) y[s] = Math.min(y[s], S[j]); } const c = b.com(); return `таз ${xyz(b.joint('thigh_r'))} | ${xyz(b.joint('thigh_l'))}, центр тяжести ${xyz(c)}, локти ${SIDES.map((s) => P.seen.arm[s].bend.toFixed(1)).join(' | ')}; ноги ${SIDES.map((s) => `${v.legs[s].knee.toFixed(1)}°${v.legs[s].miss > 0.05 ? ` НЕ ДОСТАЁТ ${v.legs[s].miss.toFixed(1)}` : ''} голеностоп ${xyz(v.legs[s].A)} носок над полом ${cm(y[s])}, до мяча голень ${(P.gap(P.skin[s]) * 1000).toFixed(0)} стопа ${(P.gap(P.feet[s]) * 1000).toFixed(0)}`).join(' | ')}`; };
  return { ...P, pose, text };
}
