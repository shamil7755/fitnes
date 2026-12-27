// Раскатка голени: валик под одной икрой и под наружной стороной голени, ручной ролик, мяч под передней стороной.
import * as THREE from 'three';
import { V, lerp, rad, round } from './kit.mjs';
import { Body, SIDES, X, Y, Z, along, at, cm, elbowTo, facing, xyz } from './body.mjs';
import { footTurn } from './asana-pose.mjs';
import { cycle } from './cycle.mjs';
import { gripFor } from './grip.mjs';
import { dress, openHand, planted } from './hands.mjs';
import { forearm } from './prone.mjs';
import { FLAT, footOnShin, onFours } from './quadruped.mjs';
import { ROLL, SHORT, SLOW, SOFT, bisect, lift, mat, rolled, table, where } from './rollers.mjs';
import { stacked } from './sidelying.mjs';
import { sitter } from './calves4-strap.mjs';
import { touches } from './still-stretcha.mjs';
import { legSpan } from './stretch-pose.mjs';
import { drape, keep, legShell } from './stretch2-skin.mjs';

const F = 0.012, UPPER = 0.2708, FORE = 0.2476, THIGH = 0.4223, SHIN = 0.3995;
/** Кулак, в котором ничего не зажато. */
const FIST = Object.fromEntries([...['index', 'middle', 'ring', 'little'].flatMap((n, i) => [[`${n}_01`, { flexion: 60 + i * 3 }], [`${n}_02`, { flexion: 86 }], [`${n}_03`, { flexion: 43 }]]), ['thumb_01', { flexion: -10, abduction: 13.6, rotation: 4.6 }], ['thumb_02', { flexion: 5 }], ['thumb_03', { flexion: 11.5 }]]);

/** Сидя, руки сзади, таз на весу: правая икра катается по валику, левая лодыжка лежит сверху на правой голени. */
export function calfRoll(fig, log, { levels }) {
  const b = new Body(fig), H = openHand(fig, { spread: 3 }, log), yaw = rad(-13), p = V(-0.2, F + H.lift, 0), q = H.turn(Y, V(-Math.sin(yaw), 0, Math.cos(yaw))), pole = V(-0.3, 0, -1), RX = -0.075;
  dress(b, H); footTurn(b, 'r', Y, Z); // подошва считается один раз и при этом ставит правую ногу
  const calf = b.patch('икра снизу r', /^(shin(_ease\d)?_r|foot_r)$/), low = b.patch('низ голени l', /^(shin(_ease\d)?_l|foot_l)$/, (v) => v[1] < 0.17), top = b.patch('голень и стопа r', /^(shin(_ease\d)?|foot)_r$/);
  const OFF = [-0.385, -0.015], HIP = 0.215, NEAR = 0.085;
  // u = 1 — таз у стоп, валик под коленом; 0 — таз отъехал назад, валик у лодыжки
  const trunk = (u) => {
    const z = lerp(...OFF, u);
    b.spine = { flexion: [3, 3, 2, 2, 1] }; b.neck = { flexion: lerp(9, 6, u) };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: -8, elevation: -3 });
    const w = p.x - b.joint('upper_arm_r').x, y = p.y + Math.sqrt(0.508 ** 2 - z * z - w * w);
    b.pitch = bisect((k) => { b.pitch = k; return b.joint('upper_arm_r').y - b.hips().y - (y - HIP); }, -85, -5);
    const S = b.joint('upper_arm_r'); b.shift.y += y - S.y; b.shift.z += z - S.z;
  };
  let over = null;
  const legs = (k) => {
    b.leg.r = { thigh: { flexion: k, abduction: 0, rotation: 2 }, shin: { flexion: 4 }, foot: { dorsiflexion: -14 }, toes: {} };
    return over ? over() : null;
  };
  // левая лодыжка ложится на правую голень ближе к стопе и дальше едет вместе с ней
  const cross = () => {
    const K = b.joint('shin_r'), A = b.joint('foot_r'), n = V(0, 1, 0), put = (h) => { const P = K.clone().lerp(A, 0.85).add(V(0.014, 0, 0)).addScaledVector(n, h), u = b.joint('thigh_l').sub(P).setX(0.25).normalize(); return { p: P, q: footTurn(b, 'l', u, V(0.4, 1, 0.5)) }; };
    const set = (o) => b.legTo('l', { ...o, pole: V(1, 1.1, 0) }), h = bisect((v) => { set(put(v)); return stacked(b, low, top) + 0.004; }, 0.05, 0.17), hold = put(h), follow = keep(b, 'shin_r', hold);
    over = () => set(follow());
    log(`левая лодыжка на ${cm(h)} см выше оси правой голени, колено ${set(hold).knee.toFixed(0)}°`);
  };
  // подбор начинается с чуть согнутого локтя: от прямой руки он не находит выхода, и ладонь ползёт по полу
  const arms = (u, n = 2) => { let r; for (let i = 0; i < n; i++) { trunk(u); b.aimAt('r', p, pole, -80); r = planted(b, 'r', { p, q, pole, wrist: -60, rest: (h) => (h.a.supination + 172) * 0.3 }, { iters: 60 }); b.mirror('r', ['arm']); } return { miss: b.joint('hand_r').distanceTo(p) * 1000, tilt: r.tilt }; };
  b.pitch = -50; b.shift.set(0, 0.2, 0);
  // колено проезжает столько же, сколько таз, а валик — вдвое меньше: так он катится, а не скользит
  const path = table(12, (t) => { trunk(1 - t); return [b.hips().z]; }), z1 = path(0)[0] + THIGH + NEAR, roller = (u) => z1 + (path(1 - u)[0] - path(0)[0]) / 2;
  arms(1, 5);
  const rise = table(12, (t) => { const u = 1 - t; arms(u, 3); return [bisect((k) => { legs(k); return -lift(b, calf, roller(u)); }, 5, 80)]; });
  arms(0.5); legs(rise(0.5)[0]); cross();
  const pose = (u) => { const r = arms(u), l = legs(rise(1 - u)[0]); return { r, l }; };
  for (const u of [1, 0.5, 0]) { const { r, l } = pose(u), z = roller(u); log(`u ${u}: корпус ${b.pitch.toFixed(0)}°, колено z ${b.joint('shin_r').z.toFixed(3)}, валик ${z.toFixed(3)} (${cm(b.joint('shin_r').z - z)} от колена), левое колено ${l.knee.toFixed(0)}/${l.miss.toFixed(0)} ${xyz(b.joint('shin_l'))}; запястье мимо ${r.miss.toFixed(1)}, кисть довёрнута ${r.tilt.toFixed(0)}°, ${b.text()}; ${where(b, z)}; ${touches(b, ['голень l/голень r', 'стопа l/голень r', 'стопа l/стопа r'])}`); }
  return cycle(b, log, { rhythm: SLOW, pose: (u) => { pose(u); return { tracks: rolled(roller(u), 0, RX) }; }, levels, gear: () => [{ ...ROLL, length: SHORT }, mat(0.42, 1.6)] });
}

/**
 * На правом боку, лицом к +x, голова к +z: правое предплечье стоит на коврике, плечо качается над локтем, таз на весу.
 * out — на сколько ° колено правой ноги повёрнуто вверх. Валик лежит поперёк под наружной стороной правой голени, левая стопа стоит впереди, левая ладонь лежит на своём бедре.
 */
export function sideShin(fig, log, { levels, sway = 36, hip = 0.205, near = 0.1, out: turned = 33 }) {
  const b = new Body(fig), E = V(-0.02, F + 0.043, 0.45), out = V(Math.cos(rad(12)), 0, Math.sin(rad(12))), W = E.clone().setY(F + 0.036).addScaledVector(out, Math.sqrt(FORE ** 2 - 0.007 ** 2));
  dress(b, { fingers: FIST }, ['r']);
  b.yaw = 90; b.roll = -70; footTurn(b, 'r', Y, Z);
  const shin = b.patch('голень r', /^shin(_ease\d)?_r$/), sole = b.patch('стопа l', /^(foot|toes)_l$/);
  const shape = (u) => {
    b.pitch = 0; b.spine = { side_bend: [-1, -1, 0, 1, 1], flexion: 1, rotation: -1.6 }; b.neck = { side_bend: [3, 3, 2], flexion: 2 };
    Object.assign(b.arm.r, { protraction: 4, elevation: lerp(-2, -5, u) }); Object.assign(b.arm.l, { protraction: 8, elevation: 0 });
  };
  const angle = (u) => rad(lerp(sway, -sway, u)); // 1 — тело у стоп, валик под коленом; 0 — тело уехало к голове, валик у лодыжки
  const arm = b.patch('локоть r', /^(upper_arm|forearm|radius)(_ease\d)?_r$/), fist = b.patch('кулак r', /^(hand|index|middle|ring|little|thumb).*_r$/), up2 = { e: 0, w: 0 };
  const support = (iters) => forearm(b, 'r', { elbow: E.clone().setY(E.y + up2.e), wrist: W.clone().setY(W.y + up2.w), turn: -100 }, { iters });
  const put = (u) => { const a = angle(u), was = b.joint('upper_arm_r'); b.shift.add(V(E.x + 0.012, E.y + up2.e + UPPER * Math.cos(a), E.z + UPPER * Math.sin(a))).sub(was); };
  /** Правая нога прямая и повёрнута коленом чуть вверх, чтобы валик лёг под малоберцовые мышцы; down — на сколько ° голеностоп ниже таза. */
  const face = [Math.cos(rad(turned)), Math.sin(rad(turned))];
  const straight = (down) => { const h = b.joint('thigh_r'), d = V(0.02, -Math.sin(rad(down)), -Math.cos(rad(down))).normalize(), p = h.addScaledVector(d, legSpan(fig, 5)); return b.legTo('r', { p, q: footTurn(b, 'r', d.negate(), V(face[0], face[1] - 0.05, -0.35)), pole: V(...face, 0) }); };
  shape(1); b.setArm('r', { abduction: 85, elbow: 90, supination: -80 }); b.setArm('l', { abduction: 10, elbow: 20, supination: -80 }); b.shift.set(0, 0.3, 0); put(1);
  b.aimAt('r', W, V(-1, -1, 0), -10); support(150);
  const trunk = table(10, (t) => { const u = 1 - t; shape(u); for (let i = 0; i < 3; i++) { b.roll = bisect((r) => { b.roll = r; put(u); return hip - b.joint('thigh_r').y; }, -95, -55, 16); put(u); support(50); up2.e = Math.max(-0.01, up2.e - b.gap(arm, Y, F) - 0.007); up2.w = Math.max(-0.01, up2.w - b.gap(fist, Y, F) - 0.003); } put(u); return [b.roll, b.joint('thigh_r').z, up2.e, up2.w]; });
  // валик проезжает половину пути ноги
  const z1 = trunk(0)[1] - THIGH - near, roller = (u) => z1 + (trunk(1 - u)[1] - trunk(0)[1]) / 2;
  const stand = (u, iters) => { const T = trunk(1 - u); shape(u); b.roll = T[0]; up2.e = T[2]; up2.w = T[3]; let r; for (let i = 0; i < 2; i++) { put(u); r = support(iters); } put(u); return r; };
  const slope = table(10, (t) => { const u = 1 - t; stand(u, 40); return [bisect((k) => { straight(k); return lift(b, shin, roller(u)); }, -20, 25, 18)]; });
  const body = (u, iters = 30) => { const r = stand(u, iters); return { r, leg: straight(slope(1 - u)[0]) }; };
  body(0.5, 80);
  const foot = { q: footTurn(b, 'l', Y, V(1, 0, -0.35)), p: b.joint('thigh_r').add(V(0.33, 0, -0.25)).setY(0.1), pole: V(0.6, 1, 0.15) };
  for (let i = 0; i < 3; i++) { b.legTo('l', foot); foot.p.y -= b.gap(sole, Y, F) + 0.002; }
  // левая ладонь лежит на своём бедре и ходит вместе с ним
  b.legTo('l', foot);
  const w = b.world(), top = b.joint('thigh_l', w), knee = b.joint('shin_l', w), th = knee.clone().sub(top), L = th.length(), front = knee.clone().sub(b.joint('foot_l', w));
  th.normalize(); front.addScaledVector(th, -front.dot(th)).normalize();
  const up = Y.clone().addScaledVector(th, -th.y).normalize(), hold = drape(b, 'l', legShell(b, 'l', { face: front, world: w }), { at: { s: 0.42 * L, out: up.addScaledVector(front, 0.25) }, dir: th.clone().addScaledVector(X, 0.15), name: 'левая на бедре' }, log), grab = keep(b, 'thigh_l', hold, w), side = V(-0.35, 1, 0.1);
  b.fingers.l = hold.fingers; b.aimAt('l', grab().p, side, -90);
  const rest = (iters) => { const g = grab(), r = b.reach('l', (h) => [at(h.wrist, g.p), facing(h.m, g.q, 14), elbowTo(h, side, 40)], { iters, lim: { hand: [-65, 50] } }); return { miss: b.joint('hand_l').distanceTo(g.p) * 1000, tilt: b.plant('l', g.q), r }; };
  const pose = (u, iters) => { const o = body(u, iters), l = b.legTo('l', foot), h = rest(iters); return { ...o, l, h }; };
  for (const u of [0.5, 0, 0.5, 1]) { const o = pose(u, 80), z = roller(u); log(`u ${u}: крен ${b.roll.toFixed(0)}, таз ${xyz(b.joint('thigh_r'))}, плечи ${xyz(b.joint('upper_arm_r'))} | ${xyz(b.joint('upper_arm_l'))}, колено ${xyz(b.joint('shin_r'))}, голеностоп ${xyz(b.joint('foot_r'))}, валик ${z.toFixed(3)} (${cm(b.joint('shin_r').z - z)} от колена); предплечье ${o.r.error.toFixed(1)}, локоть мимо ${cm(b.joint('forearm_r').distanceTo(E))}, в коврике ${(b.gap(arm, Y, F) * 1000).toFixed(0)} ${(b.gap(fist, Y, F) * 1000).toFixed(0)} ${b.text('r')}; левая нога ${o.l.knee.toFixed(0)}/${o.l.miss.toFixed(0)}, левая рука мимо ${o.h.miss.toFixed(1)}/${o.h.tilt.toFixed(0)}° ${b.text('l')}; ${where(b, z)}; ${touches(b, ['бедро l/бедро r', 'голень l/бедро r', 'голень l/голень r', 'кисть l/бедро r', 'предплечье l/корпус', 'предплечье l/бедро l'])}`); }
  return cycle(b, log, { rhythm: SLOW, pose: (u) => { pose(u, 30); return { tracks: rolled(roller(u), 0, 0.02) }; }, levels, gear: () => [{ ...ROLL, length: SHORT }, { ...mat(-0.06, 1.95), width: 0.96 }] });
}

/** Сидя на коврике, колени согнуты: обе руки прижимают ручной ролик к наружной стороне правой голени и катят его. turn — на сколько ° ролик сбоку от передней кромки голени. */
export function stickShin(fig, log, { levels, turn = 32, way = [0.075, 0.305], r = 0.021, hands = 0.185 }) {
  const b = new Body(fig); b.grasp(gripFor(fig, 0.0145, 0, log));
  const sit = sitter(b), R = { x: 0.13, z: 0.56, y: F, yaw: 3, pole: V(-0.05, 1, 0.1) }, L = { x: 0.36, z: 0.54, y: F, yaw: 24, pole: V(0.9, 1, 0) };
  const body = (u) => {
    b.pitch = lerp(24, 7, u); b.pelvis = {}; b.spine = { flexion: [lerp(6, 4, u), lerp(7, 5, u), lerp(7, 5, u), lerp(5, 4, u), 3], rotation: -3.4 }; b.neck = { flexion: lerp(-2, 1, u) };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(12, 6, u), elevation: -2 });
    return sit(() => [b.step('r', R), b.step('l', L)]);
  };
  body(0.5);
  // где на голени лежит ролик: ось поперёк голени, прижат так, что мышцы чуть промяты
  const K = b.joint('shin_r'), A = b.joint('foot_r'), d = A.clone().sub(K).normalize(), front = Z.clone().addScaledVector(d, -d.z).normalize(), side = X.clone().negate().addScaledVector(d, d.x).normalize(), n = front.multiplyScalar(Math.cos(rad(turn))).addScaledVector(side, Math.sin(rad(turn))).normalize(), a = d.clone().cross(n).normalize();
  const skin = b.surface(b.patch('голень r', /^(shin(_ease\d)?|foot)_r$/)), press = 0.007, k = r - press;
  const high = table(14, (t) => { const s = lerp(...way, t); let m = -1; for (let i = 0; i < skin.length; i += 3) { const v = V(skin[i], skin[i + 1], skin[i + 2]).sub(K), e = v.dot(d) - s; if (Math.abs(e) < k) m = Math.max(m, v.dot(n) + Math.sqrt(k * k - e * e)); } return [m]; }, 2);
  const right = a.x < 0 ? 1 : -1; // куда вдоль оси правая рука
  const spot = (u) => { const t = 1 - u, s = lerp(...way, t); return { c: K.clone().addScaledVector(d, s).addScaledVector(n, high(t)[0]), s }; };
  const pole = { r: V(-1, 0.1, -0.9), l: V(0.8, -0.55, -0.25) };
  const arms = (u, iters) => { const { c } = spot(u), out = {}; for (const s of SIDES) { const e = a.clone().multiplyScalar(s === 'r' ? right : -right), p = c.clone().addScaledVector(e, hands); const g = b.reach(s, (h) => [at(h.hold, p, 2000), along(h.dir, e, 40), elbowTo(h, pole[s], 40)], { iters, wrist: 8, stiff: 2 }); out[s] = p; out[s + 'e'] = g.error; } return out; };
  for (const s of SIDES) { const e = a.clone().multiplyScalar(s === 'r' ? right : -right), p = spot(0.5).c.addScaledVector(e, hands); b.aimAt(s, p.add(V(0, 0.05, -0.06)), pole[s], s === 'r' ? -40 : -85); }
  body(0.5); arms(0.5, 200);
  const base = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(a, n, a.clone().cross(n)));
  const track = (u) => { const { c, s } = spot(u); return { stick: [...c.toArray().map((v) => round(v)), ...base.toArray().map((v) => round(v, 1e5))], spin: [round(-(s - way[0]) / r)] }; };
  for (const u of [0.5, 1, 0.5, 0]) { const l = body(u), o = arms(u, 100); log(`u ${u}: ролик ${xyz(spot(u).c)}, колени ${l.map((v) => v.knee.toFixed(0)).join(' и ')}°, плечи ${xyz(b.joint('upper_arm_r'))}, ошибки ${o.re.toFixed(1)} ${o.le.toFixed(1)}, ${b.text('r')} | ${b.text('l')}; ${touches(b, ['кисть r/голень r', 'кисть l/голень r', 'кисть l/голень l', 'предплечье r/бедро r', 'предплечье l/бедро r', 'предплечье l/бедро l', 'предплечье l/голень l', 'плечо r/бедро r', 'корпус/бедро r'])}`); }
  return cycle(b, log, { rhythm: SLOW, grips: 'rl', pose: (u) => { body(u); const o = arms(u, 30); return { at: { r: o.r, l: o.l }, tracks: track(u) }; }, levels, gear: () => [{ kind: 'rollstick', half: 0.235, r, roll: 0.13, handle: 0.0145 }, { ...mat(0.2, 1.35), width: 0.86 }] });
}

/** На четвереньках: мяч радиуса r лежит под правой голенью, голень едет по нему вперёд и назад, а он катится вдвое медленнее. way — где он от колена [у колена, у голеностопа]. */
export function ballShin(fig, log, { levels, r = 0.032, way = [0.09, 0.285], soft = 0.01, side = 0.012, tip = -7 }) {
  const M = onFours(fig, log, { base: 0.53, hand: 0.19, half: 0.1 }), { b } = M, FREE = 0.12, mid = (way[0] + way[1]) / 2;
  footTurn(b, 'r', Y, Z);
  // правая сторона таза чуть выше, чтобы колену хватило места над ковриком; поясница возвращает плечи в ровное положение
  let spine = b.spine;
  Object.defineProperty(b, 'spine', { configurable: true, get: () => ({ ...spine, rotation: -tip / 5 }), set: (v) => { spine = v; } });
  b.pelvis = { rotation: tip };
  // u = 1 — мяч у колена, голень сзади; 0 — мяч у голеностопа, колено впереди
  const c = (u) => lerp(way[1], way[0], u), sway = (u) => lerp(0.03, -0.03, u);
  const stand = (u, iters) => M.stand({ x: 0.015, sway: sway(u) * 2, knees: ['l'], form: FLAT, iters });
  stand(0.5, 120); stand(0.5, 120);
  const z0 = b.joint('thigh_r').z - 0.015, knee = (u) => z0 + 2 * (c(u) - mid), ball = (u) => z0 - mid + (c(u) - mid);
  const shin = b.patch('голень r', /^shin(_ease\d)?_r$/), X0 = -FREE;
  /** Правая голень: колено — на дуге бедра, наклон такой, что голень лежит на мяче. */
  const leg = (u, slope, ankle = 30) => {
    const h = b.joint('thigh_r'), kz = knee(u), dx = X0 - h.x, y = h.y - Math.sqrt(THIGH ** 2 - (kz - h.z) ** 2 - dx * dx), K = V(X0, y, kz), e = V(0.02, Math.sin(rad(slope)), -Math.cos(rad(slope))).normalize(), A = K.clone().addScaledVector(e, SHIN);
    return b.legTo('r', { p: A, q: footOnShin(fig, h, K, A, ankle), toes: footOnShin(fig, h, K, A, Math.max(8, ankle - 12)), pole: K.clone().sub(h.add(A).multiplyScalar(0.5)) });
  };
  /** На сколько поднять голень, чтобы мяч в z был лишь чуть вдавлен. */
  const raise = (z) => { const P = b.surface(shin), k = r - soft, cy = F + r; let m = -1; for (let i = 0; i < P.length; i += 3) { const e = Math.hypot(P[i] - (X0 - side), P[i + 2] - z); if (e < k) m = Math.max(m, cy + Math.sqrt(k * k - e * e) - P[i + 1]); } return m; };
  const foot = b.patch('стопа r', /^(foot|toes)_r$/);
  // наклон голени — по мячу, вытянутая стопа — на весу у самого коврика
  const rows = table(10, (t) => { const u = 1 - t; stand(u, 60); const k = bisect((s) => { leg(u, s); return -raise(ball(u)); }, -15, 35, 18); return [k]; });
  const point = Math.min(...[1, 0].map((u) => { stand(u, 60); return bisect((a) => { leg(u, rows(1 - u)[0], a); return 0.006 - b.gap(foot, Y, F); }, 16, 62, 14); }));
  const pose = (u, iters) => { const o = stand(u, iters), l = leg(u, rows(1 - u)[0], point); return { ...o, l }; };
  for (const u of [0.5, 1, 0.5, 0]) { const o = pose(u, 80); log(`u ${u}: таз ${xyz(b.joint('thigh_r'))} | ${xyz(b.joint('thigh_l'))}, колено ${xyz(b.joint('shin_r'))}, голеностоп ${xyz(b.joint('foot_r'))}, носок ${xyz(b.joint('toes_r'))}, наклон голени ${rows(1 - u)[0].toFixed(1)}°, стопа к голени ${point.toFixed(0)}°, мяч ${ball(u).toFixed(3)}, руки ${o.error.toFixed(1)}/${o.tilt.toFixed(0)}°, запястье мимо ${(b.joint('hand_r').distanceTo(M.palm.p) * 1000).toFixed(1)}, левое колено мимо ${o.off.toFixed(1)}, ${b.text()}; над ковриком: колено ${cm(b.gap(b.patch('колено r', /^(shin|thigh)(_ease\d)?_r$/, (v) => v[1] > 0.3 && v[1] < 0.6), Y, F))}, стопа ${cm(b.gap(b.patch('стопа r', /^(foot|toes)_r$/), Y, F))}`); }
  return cycle(b, log, { rhythm: SLOW, pose: (u) => { pose(u, 30); const z = ball(u); return { tracks: { ball: [round(X0 - side), round(F + r - 0.002), round(z), round((z - z0) / r)] } }; }, levels, gear: () => [{ kind: 'massball', r }, mat(-0.08, 1.75)] });
}
