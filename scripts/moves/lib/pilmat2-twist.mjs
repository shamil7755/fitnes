// Скручивание в боковой планке: левая ладонь и обе стопы стоят на месте, таз поднимается и поворачивается к полу, правая рука уходит под корпус.
// Голова — к +z, лицом к −x, снизу левый бок; верх коврика — F.
import * as THREE from 'three';
import { V, lerp, rad } from './kit.mjs';
import { Body, SIDES, Y, cm, flip, flipQ, xyz } from './body.mjs';
import { turnOf } from './crunches.mjs';
import { armTo, wristOf } from './flow-limbs.mjs';
import { dress, openHand } from './hands.mjs';
import { minimize } from './solve.mjs';
import { F, armSpan, footTurn, legSpan, palmDown } from './yoga-floor.mjs';
import { glide } from './pilates2-mat.mjs';
import { bisect } from './pilmat2-side.mjs';

const mix = (a, c, k) => a.map((v, i) => lerp(v, c[i], k)), soft = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };

/**
 * Возвращает { b, place(u) }: u = 0 — боковая планка, свободная рука вверху; 1 — рука под корпусом, таз выше и повёрнут к полу.
 * step — на сколько правая стопа впереди левой, м; roll — куда смотрит таз вокруг оси тела (90 — вперёд, 0 — в пол), twist — поворот позвоночника по сегментам в конце, rise — на сколько поднимается таз, м;
 * head — разворот таза вокруг отвеса в конце, feet — поворот стоп вокруг голени в конце; reach — рука в конце: [сколько ° прошла вокруг груди от «в сторону», на сколько ° опущена к ногам].
 */
export function threadPlank(fig, { step = 0.18, roll = 34, twist = [7, 9, 11, 11, 8], round = [3, 4, 4, 3, 2], rise = 0.12, feet = 40, reach = [138, 26], head = -3, arch = [2, 3, 3, 2, 1], from = 0.1, to = 0.75, swing = 0, neck = { flexion: 4, rotation: 8 }, dip = 46, bend = 2, lead = 0.05 } = {}, log) {
  const b = new Body(fig), H = openHand(fig, { spread: 5 }), S = openHand(fig, { spread: 2, curl: [4, 5, 4] }), palm = palmDown(H, { x: 0, z: 0, yaw: 6 }), W = flip(palm.p), far = armSpan(fig, bend), long = legSpan(fig, 2);
  dress(b, H, ['l']); dress(b, S, ['r']);
  // ---------- таз: наклон tilt, разворот head вокруг отвеса, поворот вокруг оси тела ----------
  let Q = b.turn();
  b.turn = () => Q.clone();
  const turn = (tilt, head, r) => {
    const a = V(Math.sin(rad(head)) * Math.cos(rad(tilt)), Math.sin(rad(tilt)), Math.cos(rad(head)) * Math.cos(rad(tilt))), c0 = V(0, -1, 0).addScaledVector(a, a.y).normalize(), left = a.clone().cross(c0), c = c0.clone().multiplyScalar(Math.cos(rad(r))).addScaledVector(left, -Math.sin(rad(r)));
    Q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(a.clone().cross(c), a, c));
  };
  const hang = (sh) => { const was = b.joint('upper_arm_l'); b.shift.add(sh).sub(was); }, over = (x, z) => W.clone().add(V(x, Math.sqrt(far * far - x * x - z * z), z));
  const shape = (u) => {
    const bow = soft((u - from) / (to - from));
    b.spine = { flexion: mix([0.5, 0.5, 0, 0, 0], round, u), rotation: twist.map((v) => v * u), side_bend: arch.map((v) => v * bow) };
    b.neck = { flexion: lerp(-1, neck.flexion, u), rotation: lerp(0, neck.rotation, u) };
    Object.assign(b.arm.l, { protraction: lerp(3, 5, u), elevation: -5 }); Object.assign(b.arm.r, { protraction: lerp(0, 22, soft(u * 1.2)), elevation: lerp(-2, 0, u) });
  };
  // ---------- стопы: точка у края подушечки стоит, стопа поворачивается вокруг голени, пятка поднимается ----------
  const w0 = fig.pose({}).world, part = fig.select(/^(foot|toes)_r/), A0 = fig.joint(w0, 'foot_r'), local = part.ids.map((i) => V(...fig.rest.P.subarray(i * 3, i * 3 + 3)).sub(A0));
  /** Стопа s: её ось голени leg, roll — куда смотрит носок вокруг неё (90 — вперёд, 0 — в пол). */
  const facing = (s, leg, r) => { const d = V(-Math.sin(rad(r)), -Math.cos(rad(r)), 0).addScaledVector(leg, Math.sin(rad(r)) * leg.x + Math.cos(rad(r)) * leg.y).normalize(); return { d, q: s === 'r' ? footTurn(fig, d, leg) : flipQ(footTurn(fig, flip(d), flip(leg))) }; };
  const points = (s, q) => local.map((v) => (s === 'r' ? v.clone() : flip(v)).applyQuaternion(q));
  const lowest = (P) => P.reduce((m, v) => Math.min(m, v.y), Infinity);
  const FEET = { l: [90, feet], r: [90, feet] }, mark = {}, spot = {};
  const ankle = (s, q) => { const P = points(s, q), m = P[mark[s]]; return V(spot[s].x - m.x, F - 0.003 - lowest(P), spot[s].z - m.z); };
  const legs = {};
  const footAt = (s, u) => { const { d, q } = facing(s, legs[s], lerp(FEET[s][0], FEET[s][1], u)); return { p: ankle(s, q), q, pole: d }; };
  // ---------- прямое тело: левая нога продолжает корпус, край стопы на коврике ----------
  const armL = () => armTo(b, 'l', { p: W, q: flipQ(palm.q), pole: V(0.75, 0.1, -0.65) }, { straight: -8 });
  shape(0); b.setArm('l', { flexion: 0, abduction: 80, rotation: 0, elbow: 2, supination: -90 });
  let tilt = 21, line = null;
  const straight = (t) => { turn(t, 0, 90); hang(over(0, 0)); line = V(0, Math.sin(rad(t)), Math.cos(rad(t))); return b.joint('thigh_l').addScaledVector(line, -long); };
  for (let i = 0; i < 5; i++) {
    tilt = -bisect((t) => { const p = straight(-t), { q } = facing('l', line, 90); return p.y - (F - 0.003 - lowest(points('l', q))); }, -35, -8); armL();
  }
  const pl = straight(tilt); legs.l = line.clone();
  // точка опоры каждой стопы — та, что ниже всех и в начале, и в конце
  const choose = (s, l0, l1) => { const P = points(s, facing(s, l0, FEET[s][0]).q), R = points(s, facing(s, l1, FEET[s][1]).q); let best = Infinity; const a = lowest(P), c = lowest(R); P.forEach((v, i) => { const x = Math.max(v.y - a, R[i].y - c); if (x < best) { best = x; mark[s] = i; } }); return best; };
  const down = V(0.03, 0.5, 0.86).normalize(), off = { l: choose('l', legs.l, down) };
  { const q = facing('l', legs.l, 90).q, m = points('l', q)[mark.l]; spot.l = V(pl.x + m.x, F, pl.z + m.z); }
  const hr = b.joint('thigh_r');
  legs.r = legs.l.clone(); off.r = choose('r', legs.r, down);
  for (let i = 0; i < 6; i++) { // правая стопа — впереди левой, нога тоже прямая
    const q = facing('r', legs.r, 90).q, P = points('r', q), y = F - 0.003 - lowest(P), x = pl.x - step, p = V(x, y, hr.z - Math.sqrt(long ** 2 - (hr.y - y) ** 2 - (hr.x - x) ** 2)), m = P[mark.r];
    legs.r = hr.clone().sub(p).normalize(); spot.r = V(p.x + m.x, F, p.z + m.z);
  }
  const h0 = b.joint('thigh_l').y;
  log?.(`прямое тело: корпус поднят на ${tilt.toFixed(1)}°, таз ${xyz(b.joint('thigh_l'))} | ${xyz(hr)}, опора стоп ${xyz(spot.l)} | ${xyz(spot.r)}, точка опоры выше самой низкой не больше чем на ${(off.l * 1000).toFixed(0)} и ${(off.r * 1000).toFixed(0)} мм`);
  // ---------- вся поза ----------
  const sag = glide([[0, -tilt], [0.35, 14], [0.68, dip], [1, reach[1]]]), fold = glide([[0, 3], [0.6, 34], [1, 12]]);
  let at = [tilt, 0];
  const armR = (u) => { // рука идёт вокруг груди: в сторону — вперёд — поперёк, ладонь смотрит по ходу
    const c = turnOf(b.world()[b.id('spine_05')]), a = rad(lerp(0, reach[0], u)), low = rad(sag(u)), out = V(-Math.cos(a), 0, Math.sin(a)), d = out.clone().multiplyScalar(Math.cos(low)).add(V(0, -Math.sin(low), 0)).applyQuaternion(c), n = V(-Math.sin(a), 0, -Math.cos(a)).applyQuaternion(c);
    const R = armSpan(fig, fold(u));
    return armTo(b, 'r', { p: (s) => s.clone().addScaledVector(d, R), q: S.turn(n, d), pole: n.clone().add(V(0, -0.4, 0).applyQuaternion(c)) }, { straight: -8 });
  };
  const place = (u, times = 3) => {
    let e = 0, l, r;
    shape(u);
    for (let i = 0; i < times; i++) {
      const f = Object.fromEntries(SIDES.map((s) => [s, footAt(s, u)])), high = h0 + rise * soft(u);
      // та нога, которой дальше до своей стопы, прямая, вторая чуть согнута; высота таза задана
      const r0 = lerp(90, roll, u), h = head * soft(u) + swing * Math.sin(Math.PI * u) ** 2;
      const m = minimize(at, (x) => { turn(x[0], h, r0); hang(over(lead * u, x[1] / 100)); const w = b.world(), L = b.joint('thigh_l', w), R = b.joint('thigh_r', w), l1 = L.distanceTo(f.l.p), r1 = R.distanceTo(f.r.p); return [((l1 + r1 + Math.sqrt((l1 - r1) ** 2 + 1e-6)) / 2 - long) * 1000, (L.y - high) * 1000]; }, [[-50, 40], [-28, 14]], { h: 0.01, iters: 20 });
      at = m.x; e = Math.sqrt(m.cost); turn(at[0], h, r0); hang(over(lead * u, at[1] / 100));
      for (const s of SIDES) legs[s] = b.joint('thigh_' + s).sub(f[s].p).normalize();
      l = armL(); r = armR(u);
    }
    const k = SIDES.map((s) => { const f = footAt(s, u), g = b.legTo(s, f), up = Math.max(0, 90 - lerp(FEET[s][0], FEET[s][1], u)); b.leg[s].toes = { extension: up * 0.75 }; return g; });
    return { e, l, r, k };
  };
  return { b, place, state: () => at, mark, spot };
}
/** Углы таза одной ноги в осях таза: сгиб / отведение, °. */
export const hipText = (b, s) => { const w = b.world(), d = b.joint('shin_' + s, w).sub(b.joint('thigh_' + s, w)).normalize().applyQuaternion(b.turn().invert()); return `${((Math.atan2(d.z, -d.y) * 180) / Math.PI).toFixed(0)}/${((Math.asin(d.x) * (s === 'r' ? -1 : 1) * 180) / Math.PI).toFixed(0)}`; };
export { cm, wristOf };
