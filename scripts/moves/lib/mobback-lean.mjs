// Растяжка широчайших и плеч с опорой для рук: локти на скамье, ладони на стене, ладони на полу за спиной, вис на перекладине с опорой на ноги; наклон вбок стоя.
import * as THREE from 'three';
import { V, lerp, rad } from './kit.mjs';
import { SIDES, X, Y, Z, cm, flip, flipQ } from './body.mjs';
import { armTo, bones, wristOf } from './flow-limbs.mjs';
import { openHand } from './hands.mjs';
import { into } from './stretch2-skin.mjs';
import { minimize } from './solve.mjs';
import { F, THIGH, armSpan, kneel, legSpan, shape, shinDown } from './yoga-floor.mjs';

const OVER = X.clone().negate();
export const mixAll = (a, b, k) => Object.fromEntries(Object.keys(a).map((n) => [n, Array.isArray(a[n]) ? a[n].map((v, i) => lerp(v, b[n][i], k)) : lerp(a[n], b[n], k)]));
/** Поза w между from (0) и to (1); всё, что сверх 1, доля by, ведёт дальше — к deep. */
export const beyond = (from, to, deep, by) => (w) => (w <= 1 ? mixAll(from, to, w) : mixAll(to, { ...to, ...deep }, (w - 1) / by));

/**
 * Удержание, которое с каждым выдохом становится чуть глубже: на вдохе тело немного приподнимается, на выдохе уходит ниже, чем было.
 * by — на сколько глубже к концу, lift — насколько приподнимается на вдохе (доли всего хода), breaths — вдохов за удержание.
 * Возвращает w(t, сторона): 0 — вне растяжки, 1 — вошёл, 1 + by — в самом конце удержания.
 */
export function deepening(rhythm, { by = 0.08, lift = 0.05, breaths = 1 } = {}) {
  return (t, side) => {
    const x = ((t % rhythm.total) + rhythm.total) % rhythm.total, p = rhythm.phases.find((q) => x < q.to) ?? rhythm.phases.at(-1), k = (x - p.from) / (p.to - p.from), n = 2 * Math.PI * breaths;
    const more = p.id === 'hold' ? by * (k - Math.sin(n * k) / n) - lift * (1 - Math.cos(n * k)) / 2 : p.id === 'up' ? 0 : by;
    return rhythm.u(t, side ?? 'r') * (1 + more);
  };
}

/**
 * На коленях, локти стоят на скамье, ладони сложены вместе, голова свободно висит между руками перед скамьёй. knee — { x, z, inward } колен, elbow — { x, z } локтей,
 * top — верх скамьи, edge — её ближний край (z). form(w) — { low — высота плечевых суставов, spine, neck, fold — предплечья назад от отвеса, °, blade — [protraction, elevation] }.
 * Наклон корпуса и место таза подбираются так, чтобы локти стояли на месте. Возвращает { put(w), report(w) }.
 */
export function elbowsUp(b, { knee, elbow, top, edge, form, press = 0.008 }, log) {
  const H = openHand(b.fig, { spread: -4 }), spot = shinDown(b.fig, knee), E = V(-elbow.x, top + 0.036, elbow.z), J = b.fig.joint(b.fig.pose({}).world, 'forearm_r');
  const tip = b.patch('локоть r', /^(forearm|upper_arm)(_ease\d)?_r$/, (p) => Math.hypot(p[0] - J.x, p[1] - J.y, p[2] - J.z) < 0.055), wx = H.lift - 0.0005;
  const B = bones(b.fig, 'arm', 'r'), UPPER = B.a.length(), FORE = B.c.length(), flat = Math.sqrt(FORE ** 2 - (elbow.x - wx) ** 2);
  for (const s of SIDES) b.fingers[s] = H.fingers;
  let back = 5, turn = 0;
  b.pitch = 80;
  const hips = () => b.hipsAt(V(0, spot.K.y + THIGH * Math.cos(rad(back)), spot.K.z - THIGH * Math.sin(rad(back))));
  const put = (w, times = 3) => {
    const f = form(w), a = rad(f.fold), W = V(-wx, E.y + flat * Math.cos(a), E.z - flat * Math.sin(a)), q = H.turn(OVER, V(0, Math.cos(a), -Math.sin(a)));
    let arm;
    shape(b, { spine: f.spine, neck: f.neck });
    Object.assign(b.arm.r, { protraction: f.blade[0], elevation: f.blade[1] });
    for (let i = 0; i < times; i++) {
      const s = minimize([b.pitch, back], ([p, k]) => { b.pitch = p; back = k; hips(); const S = b.joint('upper_arm_r'); return [(S.distanceTo(E) - UPPER) * 1000, (S.y - f.low) * 1000]; }, [[40, 130], [-30, 75]], { h: 1e-3, iters: 30 });
      [b.pitch, back] = s.x; hips();
      // локоть обязан встать точно в E: ось сустава чуть наискось, поэтому рука докручивается вокруг линии «плечо — кисть»
      for (let j = 0; j < 3; j++) {
        arm = armTo(b, 'r', { p: W, q, pole: (S) => { const d = W.clone().sub(S).normalize(); return E.clone().sub(S.clone().lerp(W, 0.5)).applyAxisAngle(d, turn); } });
        const S = b.joint('upper_arm_r'), d = W.clone().sub(S).normalize(), flatten = (v) => v.sub(S).addScaledVector(d, -v.dot(d)), x = flatten(b.joint('forearm_r')), y = flatten(E.clone());
        turn += Math.atan2(x.clone().cross(y).dot(d), x.dot(y));
      }
      b.mirror('r', ['arm']);
    }
    const legs = kneel(b, 'r', spot);
    b.mirror('r', ['leg']);
    return { arm, legs, off: b.joint('forearm_r').distanceTo(E) * 1000 };
  };
  const touch = () => b.gap(tip, Y, top);
  for (let i = 0; i < 3; i++) { const g = [0, 0.5, 1].map((w) => { put(w); return touch(); }); E.y -= Math.min(...g) + press; }
  const head = b.patch('голова', /^head/), hand = b.patch('кисть r', /^(hand|thumb|index|middle|ring|little).*_r$/), fore = b.patch('предплечье r', /^(forearm|radius|ulna)(_ease\d)?_r$/, (p) => Math.hypot(p[0] - J.x, p[1] - J.y, p[2] - J.z) > 0.05), upper = b.patch('плечо r', /^upper_arm(_ease\d)?_r$/), nape = b.patch('шея и спина', /^(neck|spine_05|spine_04|scapula)/);
  const near = (A, C, M) => { const r = into(b, A, C, M, 0.05).mm; return r > 90 ? '>50' : r.toFixed(0); };
  const report = (w) => {
    const r = put(w), M = b.world(), P = b.surface(head, M), S = b.joint('upper_arm_r', M);
    let far = -9, low = 9, inside = 0; for (let i = 0; i < P.length; i += 3) { far = Math.max(far, P[i + 2]); low = Math.min(low, P[i + 1]); inside = Math.max(inside, Math.min(P[i + 2] - edge, top - P[i + 1])); }
    log(`${w}: наклон ${b.pitch.toFixed(0)}°, таз позади коленей на ${back.toFixed(0)}° (${b.hips(M).toArray().map(cm).join(':')}), плечо ${S.toArray().map(cm).join(':')}, локоть мимо ${r.off.toFixed(1)} мм, вдавлен ${(-touch() * 1000).toFixed(1)} мм, сгиб ${r.arm.bend.toFixed(0)}°, предплечье ${r.arm.supination.toFixed(0)}°, запястье ${wristOf(b, 'r').map((v) => v.toFixed(0)).join('/')}°; голова: до скамьи ${cm(edge - far)} см, над полом ${cm(low)} см, в скамье ${(inside * 1000).toFixed(0)} мм, до кисти ${near(hand, head, M)}, до предплечья ${near(fore, head, M)}, до плеча ${near(upper, head, M)} мм; кисть до спины ${near(hand, nape, M)} мм`);
  };
  return { put, report };
}

/**
 * Стоя перед стеной, ладони на ней выше плеч, грудь уходит вниз между руками. feet — стопы, hand — { x, y } запястий, wall — z стены.
 * form(w) — { pitch, spine, neck, knee — сгиб колен, bend — сгиб локтей, blade }. Таз сам отходит назад, пока руки не вытянутся.
 */
export function chestToWall(b, { feet, hand, wall, form, out = 0.02, pole = V(-1, -0.5, 0) }, log) {
  const H = openHand(b.fig, { spread: 4 }), W = V(-hand.x, hand.y, wall - H.lift), q = H.turn(Z.clone().negate(), V(out, 1, 0));
  for (const s of SIDES) b.fingers[s] = H.fingers;
  let lean = 0, legs, r;
  const put = (w) => {
    const f = form(w), far = armSpan(b.fig, f.bend), l = legSpan(b.fig, f.knee);
    b.pitch = f.pitch; b.spine = { flexion: f.spine }; b.neck = { flexion: f.neck };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: f.blade[0], elevation: f.blade[1] });
    const hips = (k) => b.hipsAt(V(0, ANKLE + l * Math.cos(rad(k)), feet.z - l * Math.sin(rad(k))));
    for (let i = 0; i < 4; i++) {
      let lo = -25, hi = 35; for (let j = 0; j < 24; j++) { const m = (lo + hi) / 2; hips(m); if (b.joint('upper_arm_r').distanceTo(W) > far) hi = m; else lo = m; }
      lean = (lo + hi) / 2; hips(lean);
      legs = b.steps(feet);
      r = armTo(b, 'r', { p: W, q, pole }, { straight: -8 });
      b.mirror('r', ['arm']);
    }
    return { ...r, legs };
  };
  const report = (w) => {
    put(w);
    const M = b.world(), S = b.joint('upper_arm_r', M), up = V(0, W.y - S.y, W.z - S.z), T = b.joint('spine_05', M).sub(b.joint('spine_03', M));
    log(`${w}: таз ${b.hips(M).toArray().map(cm).join(':')} (ноги отклонены на ${lean.toFixed(1)}°), колени ${legs[0].knee.toFixed(0)}°, не достаёт ${legs[0].miss.toFixed(1)} мм, плечо ${S.toArray().map(cm).join(':')}, рука выше линии груди на ${((Math.atan2(up.y, up.z) - Math.atan2(T.y, T.z)) / rad(1)).toFixed(0)}°, локоть ${r.bend.toFixed(0)}°, предплечье ${r.supination.toFixed(0)}°, запястье ${wristOf(b, 'r').map((v) => v.toFixed(0)).join('/')}°; голова до стены ${cm(wall + b.gap(b.patch('голова', /^head/), Z.clone().negate(), 0, M))} см, центр тяжести z ${cm(b.com().z)}`);
  };
  return { put, report };
}
const DOWN = 8; // опущенная рука отведена от тела, °
const ANKLE = 0.0605; // голеностоп над полом, когда стопа стоит целиком

/**
 * Сидя, ладони на полу позади, локти прямые: таз и стопы скользят вперёд, плечи опускаются. hand — { x, z } запястий, turn — куда смотрят пальцы (вектор).
 * form(w) — { z — таз, spine, neck, blade, bend }, legs() ставит ноги. Наклон корпуса подбирается по длине рук.
 */
export function slideAway(b, { hand, turn, form, legs, sink = 0.008, pole = V(-0.25, 0.25, -1) }, log) {
  const H = openHand(b.fig, { spread: 6 }), seat = b.patch('сидя', /^(pelvis|thigh)(_ease\d)?(_[rl])?$/, (p) => p[1] > 0.7 && p[1] < 1), W = V(-hand.x, F + H.lift, hand.z), q = H.turn(Y, turn);
  for (const s of SIDES) b.fingers[s] = H.fingers;
  let lean = 25, r, l, high = 0.1;
  const put = (w, times = 4) => {
    const f = form(w), far = armSpan(b.fig, f.bend);
    b.spine = { flexion: f.spine }; b.neck = { flexion: f.neck };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: f.blade[0], elevation: f.blade[1] });
    const at = (k) => { b.pitch = -k; b.hipsAt(V(0, high, f.z)); };
    for (let i = 0; i < times; i++) {
      let lo = 5, hi = lean + 12; for (let j = 0; j < 24; j++) { const m = (lo + hi) / 2; at(m); if (b.joint('upper_arm_r').distanceTo(W) > far) lo = m; else hi = m; }
      lean = (lo + hi) / 2; at(lean);
      l = legs();
      high -= b.gap(seat, Y, F) + sink; at(lean);
      l = legs();
      r = armTo(b, 'r', { p: W, q, pole }, { straight: -8 });
      b.mirror('r', ['arm']);
    }
    return r;
  };
  put(0, 12);
  const report = (w) => {
    put(w, 8);
    const M = b.world(), S = b.joint('upper_arm_r', M), T = W.clone().sub(S).setX(0).normalize(), back = b.hips(M).sub(S).setX(0).normalize();
    log(`${w}: корпус отклонён на ${lean.toFixed(1)}°, таз ${b.hips(M).toArray().map(cm).join(':')}, плечо ${S.toArray().map(cm).join(':')}, руки за спину на ${(Math.acos(Math.min(1, T.dot(back))) / rad(1)).toFixed(0)}°, локоть ${r.bend.toFixed(0)}°, не хватило ${r.miss.toFixed(1)} мм, предплечье ${r.supination.toFixed(0)}°, запястье ${wristOf(b, 'r').map((v) => v.toFixed(0)).join('/')}°, колени ${l.map((k) => k.knee.toFixed(0)).join(' ')}°`);
  };
  return { put, report };
}

/** Кисть, которая висит на перекладине в точке P: ось рукояти along (от большого пальца к мизинцу), от запястья к костяшкам — вдоль up. Возвращает поворот правой кисти и место запястья. */
export function hooked(b, P, up, along = OVER) {
  const h = b.holds.r, z = up.clone().addScaledVector(along, -up.dot(along)).normalize(), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(along, z.clone().cross(along), z)).multiply(h.frame.clone().invert());
  return { q, p: P.clone().sub(h.at.clone().applyQuaternion(q)) };
}

/**
 * Руки держат перекладину P, стопы стоят, таз садится назад и вниз: вес тянет руки. feet — стопы, form(w) — { z — таз, pitch, spine, neck, blade, bend — сгиб локтей, wrist — насколько кисть отогнута к тылу, ° }.
 * Высота таза подбирается по длине рук.
 */
export function sitBack(b, { P, feet, form, pole = V(-1, -0.35, 0.1) }, log) {
  let r, legs, high = 0.8;
  const put = (w, times = 5) => {
    const f = form(w), far = armSpan(b.fig, f.bend);
    b.pitch = f.pitch; b.spine = { flexion: f.spine }; b.neck = { flexion: f.neck };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: f.blade[0], elevation: f.blade[1] });
    let grip = hooked(b, P, Y);
    for (let i = 0; i < times; i++) {
      let lo = 0.35, hi = 1; for (let j = 0; j < 24; j++) { const m = (lo + hi) / 2; b.hipsAt(V(0, m, f.z)); if (b.joint('upper_arm_r').distanceTo(grip.p) > far) lo = m; else hi = m; }
      high = (lo + hi) / 2; b.hipsAt(V(0, high, f.z));
      legs = b.steps(feet);
      r = armTo(b, 'r', { ...grip, pole }, { straight: -8 });
      // кисть продолжает предплечье, чуть отогнута к тылу
      grip = hooked(b, P, P.clone().sub(b.joint('forearm_r')).normalize().applyAxisAngle(X, rad(-f.wrist)));
      r = armTo(b, 'r', { ...grip, pole }, { straight: -8 });
      b.mirror('r', ['arm']);
    }
    return r;
  };
  const report = (w) => {
    put(w, 9); const M = b.world(), H = b.surface(b.patch('голова', /^head/), M); let near = 9; for (let i = 0; i < H.length; i += 3) near = Math.min(near, Math.hypot(H[i + 1] - P.y, H[i + 2] - P.z));
    log(`${w}: таз ${b.hips(M).toArray().map(cm).join(':')}, плечо ${b.joint('upper_arm_r', M).toArray().map(cm).join(':')}, колени ${legs[0].knee.toFixed(0)}°, не достаёт ${legs[0].miss.toFixed(1)} мм, локоть ${r.bend.toFixed(0)}°, не хватило ${r.miss.toFixed(1)} мм, предплечье ${r.supination.toFixed(0)}°, запястье ${wristOf(b, 'r').map((v) => v.toFixed(0)).join('/')}°, центр тяжести z ${cm(b.com().z)}, голова до перекладины ${cm(near)} см`);
  };
  return { put, report };
}

/**
 * Стоя, наклон вбок: рука этой стороны поднимается через сторону над головой, корпус уходит в другую. side 'r' — поднята правая рука, наклон влево.
 * tall — высота таза, bend — наклоны позвонков в конце, °, shift — таз в противоположную сторону, over — рука за головой: наклон от линии корпуса, °.
 * Возвращает put(lift, tilt, side): lift — рука (0 — внизу, 1 — над головой), tilt — наклон.
 */
export function sideReach(b, { feet, tall, bend, neck, shift, over, soft }, log) {
  for (const s of SIDES) b.fingers[s] = soft.fingers;
  const HANG = Array(6).fill(DOWN); // насколько опущенная рука отведена от отвеса при наклоне 0, 0,2, … 1
  const put = (lift, tilt, side = 'r') => {
    const m = side === 'r' ? 1 : -1, rest = side === 'r' ? 'l' : 'r';
    b.pitch = 0; b.roll = 0; b.spine = { flexion: [0, 0, 0, 0, 0], side_bend: bend.map((v) => v * tilt * m) }; b.neck = { flexion: 1, side_bend: neck * tilt * m };
    b.hipsAt(V(-shift * tilt * m, tall, feet.z ?? 0));
    let legs;
    for (let i = 0; i < 3; i++) { legs = b.steps(feet); b.shift.z += b.arch(feet) - b.com().z; }
    legs = b.steps(feet);
    // рабочая рука — в осях груди: от опущенной через сторону к голове; вторая свободно висит вдоль бедра
    const world = b.world(), chest = b.joint('spine_05', world).sub(b.joint('spine_03', world)).setZ(0).normalize(), out = X.clone().multiplyScalar(-m), beside = out.clone().addScaledVector(chest, -out.dot(chest)).normalize();
    const a = rad(lerp(HANG[0], 180 + over, lift)), dir = chest.clone().multiplyScalar(-Math.cos(a)).addScaledVector(beside, Math.sin(a)).addScaledVector(Z, 0.1 * lift), tw = rad(150 * lift);
    // ладонь от бедра разворачивается через «вперёд» и наверху смотрит к голове
    const palm = beside.clone().multiplyScalar(-Math.cos(a)).addScaledVector(chest, -Math.sin(a)).multiplyScalar(Math.cos(tw)).addScaledVector(Z, Math.sin(tw));
    Object.assign(b.arm[side], { protraction: lerp(2, 4, lift), elevation: lerp(0, 16, lift) + 3 * tilt }); Object.assign(b.arm[rest], { protraction: 2, elevation: -3 * tilt });
    const work = limb(b, side, soft, dir, palm, lerp(10, 6, lift), V(0, 0, -1).lerp(beside, lift * 0.8));
    const at = Math.min(1, tilt) * (HANG.length - 1), n = Math.min(HANG.length - 2, Math.floor(at)), hang = rad(lerp(HANG[n], HANG[n + 1], at - n)); // при наклоне опущенная рука остаётся у бедра
    limb(b, rest, soft, V(Math.sin(hang) * m, -Math.cos(hang), 0), V(-m * Math.cos(hang), -Math.sin(hang), 0), 10, Z.clone().negate());
    return { legs, work };
  };
  const hand = b.patch('кисть l', /^(hand|thumb|index|middle|ring|little).*_l$/), thigh = b.patch('бедро l', /^(thigh|pelvis)(_ease\d)?(_l)?$/), arm = b.patch('рука r', /^(upper_arm|forearm)(_ease\d)?_r$/), head = b.patch('голова', /^head/);
  const near = () => ({ hand: into(b, hand, thigh, b.world(), 0.05).mm, head: into(b, arm, head, b.world(), 0.05).mm });
  HANG.forEach((_, i) => { let lo = -12, hi = 14; for (let k = 0; k < 9; k++) { const m = (lo + hi) / 2; HANG[i] = m; if (i + 1 < HANG.length) HANG[i + 1] = m; put(1, i / (HANG.length - 1)); if (near().hand > 5) hi = m; else lo = m; } });
  log?.(`опущенная рука от отвеса: ${HANG.map((v) => v.toFixed(1)).join(' ')}°`);
  return { put, near };
}
/** Почти прямая рука вдоль dir, ладонь смотрит в сторону palm, локоть согнут на bend, ° и смотрит в сторону pole; всё — в мире. */
export function limb(b, s, hand, dir, palm, bend, pole) {
  const d = dir.clone().normalize(), n = palm.clone().negate(), q = s === 'r' ? hand.turn(n, d) : flipQ(hand.turn(flip(n), flip(d)));
  return armTo(b, s, { p: (S) => S.clone().addScaledVector(d, armSpan(b.fig, bend)), q, pole }, { straight: -8 });
}
export { F };
