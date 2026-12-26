// Боковые планки: на предплечье с согнутыми коленями и на прямой руке (переход из обычной планки).
import * as THREE from 'three';
import { V, lerp, rad } from './kit.mjs';
import { SIDES, Y, cm, flip, flipQ, spin, xyz } from './body.mjs';
import { dress, openHand, planted } from './hands.mjs';
import { FIST, armPart, forearm, handPart, lowest, profile } from './prone.mjs';
import { armTo } from './flow-limbs.mjs';
import { minimize, root } from './solve.mjs';
import { F, FORE, UPPER } from './deadbug-prone.mjs';
import { armSpan } from './yoga-floor.mjs';

/**
 * Боковая планка на левом предплечье, лицом к −x; ноги согнуты в коленях, нижняя голень лежит на коврике за спиной.
 * Возвращает pose(u, вдох): u = 1 — тело прямое от колен до головы, 0 — бедро на коврике.
 */
export function kneeSide(b, log, { knee = 90, stack = { r: -1.2, l: -2 }, turn = 5 } = {}) {
  const { fig } = b, H = openHand(fig, { spread: 1, curl: [16, 14, 10] });
  dress(b, { fingers: FIST }, ['l']); dress(b, H, ['r']);
  b.yaw = -90; b.roll = 68;
  Object.assign(b.arm.l, { protraction: 2, elevation: -6 }); Object.assign(b.arm.r, { protraction: 0, elevation: 0 });
  const joint = b.patch('нижнее колено', /^(shin|thigh)(_ease\d)?_l/, (p) => p[1] > 0.36 && p[1] < 0.56), end = b.patch('нижняя стопа', /^(shin|foot|toes)(_ease\d)?_l/, (p) => p[1] < 0.2);
  const hip = b.patch('бедро сбоку', /^(pelvis|thigh)(_ease\d)?(_l)?$/, (p) => p[0] > 0.1 && p[1] > 0.7);
  let air = 0, level = 0;
  const posture = (u, tilt) => {
    const k = tilt * (1 - u);
    b.spine = { flexion: [1, 1, -air / 2, -air, -air], side_bend: [-0.22 * k, -0.2 * k, -0.17 * k, -0.12 * k, -0.05 * k] };
    b.neck = { flexion: air * 0.8, side_bend: 0.05 * k };
    for (const s of SIDES) b.leg[s] = { thigh: { flexion: 0, abduction: stack[s] + (s === 'r' ? 0.225 : -0.24) * k, rotation: s === 'l' ? level : turn + 0.15 * k }, shin: { flexion: knee }, foot: { dorsiflexion: -38 }, toes: { extension: -6 } };
  };
  const E = V(-0.1, F + 0.043, 0), W = V(0, F + 0.036, 0), out = V(-Math.cos(rad(15)), 0, Math.sin(rad(15)));
  const lie = () => { const y = W.y; W.copy(E).addScaledVector(out, Math.sqrt(FORE ** 2 - (E.y - y) ** 2)).setY(y); };
  lie();
  const put = (roll, lean) => {
    b.roll = roll;
    const was = b.joint('upper_arm_l');
    b.shift.add(V(E.x, E.y + UPPER * Math.cos(rad(lean)), E.z - UPPER * Math.sin(rad(lean)))).sub(was);
  };
  let mark = null, z0 = 0, lean = 0;
  const low = () => { const P = b.surface(joint); let m = 0; for (let i = 0; i < P.length; i += 3) if (P[i + 1] < P[m + 1]) m = i; return { y: P[m + 1], m, P }; };
  const place = (u, tilt) => {
    const s = minimize([b.roll, lean, level], ([roll, a, c]) => { level = c; posture(u, tilt); put(roll, a); const { y, P } = low(); return [(y - F + 0.006) * 1000, (b.gap(end, Y, F) + 0.003) * 1000, mark === null ? a * 10 : (P[mark + 2] - z0) * 1000]; }, [[30, 100], [-20, 40], [-40, 40]], { h: 0.02, iters: 12 });
    [, lean, level] = s.x;
    posture(u, tilt); put(s.x[0], lean);
    return Math.sqrt(s.cost);
  };
  const prop = (iters) => forearm(b, 'l', { elbow: E, wrist: W, turn: -100 }, { iters });
  const rest = fig.joint(fig.pose({}).world, 'thigh_r'), n = V(-0.99, 0.08, 0.1).normalize(), down = V(0.03, -1, 0.12).normalize();
  const lay = (u, iters) => {
    const m = b.world()[b.id('thigh_r')], q0 = new THREE.Quaternion().setFromRotationMatrix(m), skin = V(-0.18, lerp(0.67, 0.755, u), 0.1);
    const p = skin.addScaledVector(n, H.lift + 0.002).addScaledVector(down, -0.075).sub(rest).applyMatrix4(m), q = q0.clone().multiply(H.turn(n, down));
    return planted(b, 'r', { p, q, pole: V(-0.7, 0.2, -1).applyQuaternion(q0), wrist: 0 }, { iters });
  };
  b.aimAt('l', W, V(1, -1, 0), -10);
  let r, err;
  posture(1, 0);
  for (let i = 0; i < 9; i++) { place(1, 0); r = prop(); E.y -= lowest(b, armPart(b, 'l')) - F + 0.005; W.y -= lowest(b, handPart(b, 'l')) - F + 0.002; lie(); }
  err = place(1, 0); r = prop();
  { const { m, P } = low(); mark = m; z0 = P[m + 2]; }
  log(`корпус поднят на ${(90 - b.roll).toFixed(1)}°, плечо ${xyz(b.joint('upper_arm_l'))}, локоть ${xyz(E)}, колени ${xyz(b.joint('shin_l'))} | ${xyz(b.joint('shin_r'))}, стопы ${xyz(b.joint('foot_l'))} | ${xyz(b.joint('foot_r'))}, поворот бедра ${level.toFixed(1)}°, ошибка ${err.toFixed(2)} и ${r.error.toFixed(2)}, ${b.text('l')}`);
  log(`предплечье над ковриком, мм: ${profile(b, armPart(b, 'l'), E, W, F)}`);
  const tilt = root((k) => { place(0, k); prop(20); place(0, k); return (lowest(b, hip) - F + 0.001) * 1000; }, 24, 27, 1e-2);
  err = place(0, tilt);
  log(`бедро на коврике: наклон ${tilt.toFixed(1)}°, корпус ${(90 - b.roll).toFixed(1)}°, плечо отклонено на ${lean.toFixed(1)}°, поворот бедра ${level.toFixed(1)}°, ошибка ${err.toFixed(2)}`);
  place(1, tilt);
  b.setArm('r', { flexion: 0, abduction: 8, rotation: 0, elbow: 14, supination: -90 });
  for (const u of [1, 0]) { place(u, tilt); prop(30); place(u, tilt); const a = lay(u); log(`свободная рука (${u}): ошибка ${a.error.toFixed(1)}, кисть довёрнута на ${a.tilt.toFixed(0)}°, ${b.text('r')}`); }
  place(1, tilt); lay(1);
  return (u, breathe) => { air = breathe; place(u, tilt); prop(25); place(u, tilt); lay(u, 30); };
}

/**
 * Из планки на прямых руках (P — от highPlank) — на левую руку: тело поворачивается вокруг своей оси грудью к −x, стопы ложатся одна на другую, правая рука идёт вверх.
 * Ладонь и наружный край левой стопы не сдвигаются. Возвращает pose(u, вдох): 1 — боковая планка, 0 — обычная.
 */
export function openSide(P, log, { stack = { r: -2.4, l: -2.2 }, turnIn = { r: 16.5, l: 35 }, spine, bend = 0 }) {
  const { b, hands, palm, pole } = P, { fig } = b, W = flip(palm.p), far = armSpan(fig, bend);
  const own = Object.fromEntries(SIDES.map((s) => [s, Object.fromEntries(['thigh', 'shin', 'foot', 'toes'].map((n) => [n, b.rig.compose(b.id(`${n}_${s}`), b.leg[s][n]).normalize()]))]));
  const goal = Object.fromEntries(SIDES.map((s) => [s, Object.fromEntries(Object.entries({ thigh: { flexion: 0, abduction: stack[s] }, shin: { flexion: 2 }, foot: { quat: s === 'r' ? spin(Y, turnIn.r) : flipQ(spin(Y, turnIn.l)) }, toes: {} }).map(([n, a]) => [n, b.rig.compose(b.id(`${n}_${s}`), a).normalize()]))]));
  const foot = b.patch('левая стопа', /^(foot|toes)_l/), S0 = b.joint('upper_arm_l').sub(W);
  let root3 = [90 - b.pitch, 0, 0], mark = null, m0 = null, Q = b.turn();
  b.turn = () => Q.clone();
  const turnTo = (tilt, head, roll) => {
    const a = V(Math.sin(rad(head)) * Math.cos(rad(tilt)), Math.sin(rad(tilt)), Math.cos(rad(head)) * Math.cos(rad(tilt))), c0 = V(0, -1, 0).addScaledVector(a, a.y).normalize(), left = a.clone().cross(c0), c = c0.clone().multiplyScalar(Math.cos(rad(roll))).addScaledVector(left, -Math.sin(rad(roll)));
    Q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(a.clone().cross(c), a, c));
  };
  const arms = (u) => {
    const l = armTo(b, 'l', { p: W, q: flipQ(palm.q), pole: flip(pole) }, { straight: -8 });
    b.fingers.l = hands.H.fingers; b.fingers.r = hands.between(u);
    // свободная рука: вниз — в сторону груди — вверх; ладонь смотрит туда же, куда грудь
    const q = palm.q.clone().slerp(hands.soft.turn(V(1, 0, 0.1).normalize(), V(0, 1, 0)), Math.min(1, u * 1.1)), rest = P0 && palm.p.clone().sub(P0), t = Math.PI * u;
    const r = armTo(b, 'r', {
      p: (S) => { if (!rest) return palm.p; const d = palm.p.clone().sub(S), n = d.length(), long = lerp(Math.min(n, armSpan(fig, 1)), armSpan(fig, 3), u) - 0.07 * (4 * u * (1 - u)) ** 0.6; return d.divideScalar(n).applyQuaternion(new THREE.Quaternion().setFromAxisAngle(V(0, 0, -1), t)).multiplyScalar(long).add(S); },
      q, pole: V(pole.x, pole.y, pole.z).lerp(V(0.35, -0.2, -0.9), u),
    }, { straight: -8 });
    return { l, r };
  };
  let P0 = null;
  const place = (u, air, times = 3) => {
    b.spine = { flexion: spine.map((v, i) => lerp(v, 0, u) + [0, 0, 0.5, 1, 1][i] * air) }; b.neck = { flexion: lerp(-3, -1, u) - air };
    for (const s of SIDES) { b.leg[s] = Object.fromEntries(['thigh', 'shin', 'foot', 'toes'].map((n) => [n, { quat: own[s][n].clone().slerp(goal[s][n], u) }])); Object.assign(b.arm[s], { protraction: lerp(9, s === 'l' ? 3 : 0, u), elevation: lerp(-4, -5, u) }); }
    let r, e;
    for (let i = 0; i < times; i++) {
      const s = minimize(root3, (x) => {
        turnTo(x[0], x[1], 90 * u);
        const lean = x[2] / 100, S = V(W.x + S0.x * (1 - u), 0, W.z + lean); S.y = W.y + Math.sqrt(far * far - (S.x - W.x) ** 2 - lean * lean);
        { const was = b.joint('upper_arm_l'); b.shift.add(S).sub(was); }
        const R = b.surface(foot);
        let m = Infinity; for (let k = 1; k < R.length; k += 3) m = Math.min(m, R[k]);
        return [(m - F + 0.003) * 1000, mark === null ? x[1] * 10 : (R[mark] - m0.x) * 1000, mark === null ? x[2] * 10 : (R[mark + 2] - m0.z) * 1000];
      }, [[0, 60], [-20, 20], [-25, 25]], { h: 0.01, iters: 15 });
      root3 = s.x; e = Math.sqrt(s.cost);
      r = arms(u);
    }
    return { ...r, e };
  };
  // точка, которой стопа стоит и в обычной планке, и в боковой: наружная сторона подушечки
  place(0, 0);
  P0 = V(0, 0, 0);
  {
    const R0 = b.surface(foot).slice(); place(1, 0); const R1 = b.surface(foot);
    let best = Infinity;
    for (let k = 0; k < R0.length; k += 3) { const v = R0[k + 1] + R1[k + 1]; if (v < best) { best = v; mark = k; } }
    m0 = V(R0[mark], 0, R0[mark + 2]);
    log(`опора стопы: точка ${xyz(m0)}, в обеих планках над ковриком ${cm(R0[mark + 1] - F)} и ${cm(R1[mark + 1] - F)} см`);
  }
  for (const u of [1, 0.75, 0.5, 0.25, 0]) { const r = place(u, 0, 5); log(`${u}: подъём тела ${root3[0].toFixed(1)}°, разворот ${root3[1].toFixed(1)}°, плечо от запястья ${root3[2].toFixed(1)} см, ошибка ${r.e.toFixed(2)}; локти ${r.l.bend.toFixed(1)}° ${r.r.bend.toFixed(1)}°, мимо ${r.l.miss.toFixed(1)} ${r.r.miss.toFixed(1)}; стопы ${xyz(b.joint('foot_l'))} | ${xyz(b.joint('foot_r'))}, таз ${xyz(b.hips())}, плечо ${xyz(b.joint('upper_arm_l'))}`); }
  for (const u of [0.25, 0.5, 0.75, 1]) place(u, 0);
  const edge = (n, keep) => ((b.gap(b.patch(n, /^(foot|toes)_l/, keep), Y, F)) * 1000).toFixed(0);
  log(`нижняя стопа над ковриком, мм: пятка ${edge('пятка л', (p) => p[2] < 0)}, середина ${edge('середина л', (p) => p[2] > 0.02 && p[2] < 0.06)}, подушечка ${edge('подушечка л', (p) => p[2] > 0.08)}`);
  return place;
}
