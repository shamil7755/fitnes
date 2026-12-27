// Голень и стопа на коврике и стоя: сед на пятках с вытянутыми и с подвёрнутыми пальцами, наклон к носкам, ходьба на пятках.
import * as THREE from 'three';
import { V, lerp, rad } from './kit.mjs';
import { Body, Y, at, cm, elbowTo, facing, flip, flipQ, xyz } from './body.mjs';
import { cycle } from './cycle.mjs';
import { WALK, gait } from './gait.mjs';
import { dress, openHand, planted } from './hands.mjs';
import { tiptoe } from './prone.mjs';
import { root } from './solve.mjs';
import { breath, hipHeight } from './stretch-pose.mjs';
import { table } from './rollers.mjs';
import { touches } from './still-stretcha.mjs';
import { F, heelGap, kneel, onLap, shinDown } from './yoga-floor.mjs';

const THIGH = 0.4223, SHIN = 0.3995;

/**
 * Сед на пятках. Без tuck подъёмы стоп лежат на коврике; tuck — { lift, x }: пальцы подвёрнуты, подошва наклонена к полу на lift °.
 * up — на сколько ° от отвеса подняты бёдра в лёгком положении, lean — наклон корпуса [таз поднят, сидя на пятках]. slide — где на бедре ладони (0 — таз, 1 — колено), press — насколько ягодицы вдавлены в пятки, м.
 */
export function heelSit(fig, log, { tuck, up, lean, rhythm, levels, x = 0.1, slide = [0.22, 0.5], press = 0.012 }) {
  const b = new Body(fig), H = openHand(fig, { spread: 3 }, log);
  dress(b, H);
  let spot;
  if (tuck) {
    // колено на коврике, голеностоп — там, где его держит стоящая на пальцах стопа
    const foot = tiptoe(fig, { x: tuck.x, z: 0, yaw: 3, floor: F }).on(tuck.lift), y = F + 0.0425, dy = foot.p.y - y, dx = -x - foot.p.x;
    spot = { K: V(-x, y, foot.p.z + Math.sqrt(SHIN ** 2 - dy ** 2 - dx ** 2)), A: foot.p, q: foot.q, toes: foot.toes };
  } else spot = shinDown(fig, { x, z: 0, inward: 0.02 });
  let low = 60;
  const body = (u, t = 9) => {
    const air = breath(t), a = rad(lerp(up, low, u)), dx = -0.087 - spot.K.x, l = Math.sqrt(THIGH ** 2 - dx ** 2);
    b.pitch = lerp(lean[0], lean[1], u); b.pelvis = { flexion: lerp(0, 2, u) }; b.spine = { flexion: [0, 0, 1, 1 - 0.5 * air, 1 - 0.5 * air] }; b.neck = { flexion: lerp(-1, 2, u) };
    b.hipsAt(V(0, spot.K.y + l * Math.cos(a), spot.K.z - l * Math.sin(a)));
    const leg = kneel(b, 'r', spot);
    b.mirror('r', ['leg']);
    return leg;
  };
  // сесть: ягодицы чуть вдавлены в пятки
  // опускаемся, пока ягодицы не вдавятся в пятки; дальше таз ушёл бы за них, поэтому место ищется с начала пути
  const pressed = (v) => { low = v; return body(1).knee > 157.6 || heelGap(b) < -press; }; // сильнее колено не сгибается
  { let hi = up + 4; while (!pressed(hi) && hi < 80) hi += 1; let lo = hi - 1; for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (pressed(m)) hi = m; else lo = m; } low = hi; }
  // ладони лежат на бёдрах и чуть скользят по ним: места считаются в осях бедра
  const thigh = () => b.world()[b.id('thigh_r')], rows = table(8, (u) => { body(u); const l = onLap(b, H, lerp(slide[0], slide[1], u), { out: -0.1 }), m = thigh().clone().invert(), q = new THREE.Quaternion().setFromRotationMatrix(m).multiply(l.q); if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); return [...l.p.applyMatrix4(m).toArray(), ...q.toArray()]; });
  const lap = (u) => { const v = rows(u), m = thigh(); return { p: V(v[0], v[1], v[2]).applyMatrix4(m), q: new THREE.Quaternion().setFromRotationMatrix(m).multiply(new THREE.Quaternion(v[3], v[4], v[5], v[6]).normalize()) }; };
  const pole = V(-0.9, -0.35, -0.5), hands = (u, iters = 30) => { const r = planted(b, 'r', { ...lap(u), pole, wrist: -25 }, { iters }); b.mirror('r', ['arm']); return r; };
  body(1);
  b.aimAt('r', lap(1).p, pole, -80);
  hands(1, 200);
  for (const u of [1, 0.5, 0]) { const l = body(u), r = hands(u, 80); log(`сед ${u}: колено согнуто на ${l.knee.toFixed(0)}°, мимо ${l.off.toFixed(1)} мм, бедро от отвеса ${lerp(up, low, u).toFixed(1)}°, таз ${xyz(b.hips())}, колено ${xyz(b.joint('shin_r'))}, голеностоп ${xyz(b.joint('foot_r'))}, до пяток ${(heelGap(b) * 1000).toFixed(0)} мм, руки: ошибка ${r.error.toFixed(1)}, доворот ${r.tilt.toFixed(0)}°, ${b.text()}; ${touches(b, ['кисть r/бедро r', 'предплечье r/бедро r', 'предплечье r/корпус', 'бедро r/голень r', 'бедро r/корпус'])}`); }
  return cycle(b, log, { rhythm, pose: (u, t) => { body(u, t); hands(u); }, levels, gear: () => [{ kind: 'mat', width: 0.72, length: 1.3, thick: F, z: spot.K.z - 0.24 }] });
}

/** Наклон к носкам из стойки: стопы почти вместе, ладони идут вниз перед ногами. u = 0 — внизу, пальцы рук на носках. */
export function toeReach(fig, log, { rhythm, levels }) {
  const b = new Body(fig), H = openHand(fig, { spread: 0, curl: [8, 10, 6] }), foot = { x: 0.065, z: 0, yaw: 3 }, over = b.arch({ z: 0, yaw: 3 }), q = H.turn(V(0, 0.05, 1), V(0.02, -1, -0.06)), pole = V(-1, 0.1, -0.2);
  dress(b, H);
  b.hipsAt(V(0, 0.8, 0)); b.step('r', foot);
  const A = b.joint('foot_r'), toes = b.surface(b.patch('пальцы r', /^toes_r/));
  let tip = -1, deep = 92;
  for (let i = 2; i < toes.length; i += 3) tip = Math.max(tip, toes[i]);
  const wrist = V(-0.085, 0.192, tip + 0.004);
  const body = (u) => {
    const k = 1 - u;
    b.pitch = deep * k; b.pelvis = {}; b.spine = { flexion: [9, 10, 10, 8, 6].map((v) => v * k) }; b.neck = { flexion: [4, 4, 3].map((v) => v * k) };
    Object.assign(b.arm.r, { protraction: lerp(0, 14, k), elevation: lerp(-2, 4, k) }); Object.assign(b.arm.l, { protraction: lerp(0, 14, k), elevation: lerp(-2, 4, k) });
    for (let i = 0; i < 6; i++) { b.shift.z += (over + 0.01 * k - b.com().z) * 1.1; hipHeight(b, 'r', A, lerp(3, 5, k)); b.steps(foot); }
    return b.steps(foot);
  };
  /** Где запястье: перед ногами, на длине почти прямой руки от плеча. */
  const place = (u) => { const S = b.joint('upper_arm_r'), k = 1 - u, x = lerp(-0.17, wrist.x, k ** 1.5), z = lerp(0.162, wrist.z, k), r = lerp(0.508, 0.514, k); return V(x, S.y - Math.sqrt(r * r - (S.x - x) ** 2 - (S.z - z) ** 2), z); };
  // наклон такой, чтобы внизу пальцы дошли до носков; тяжесть сдвигается вместе с руками, поэтому в несколько проходов
  const arms = (u, iters = 30) => { const p = place(u), r = b.reach('r', (h) => [at(h.wrist, p), facing(h.m, q, 12), elbowTo(h, pole, 60)], { iters, stiff: 0.2, lim: { elbow: [-4, 150] } }); b.mirror('r', ['arm']); return { ...r, p }; };
  body(1); b.aimAt('r', place(1), pole, -120); arms(1, 150);
  for (const u of [0.75, 0.5, 0.25, 0]) { body(u); arms(u, 80); }
  for (let i = 0; i < 3; i++) { deep = root((v) => { deep = v; body(0); return place(0).y - wrist.y; }, deep, deep + 1, 1e-5, 16); arms(0, 100); }
  for (const u of [0, 0.25, 0.5, 0.75, 1]) { const l = body(u), r = arms(u, 80); log(`наклон ${u}: корпус ${b.pitch.toFixed(1)}°, колени ${l[0].knee.toFixed(0)}°, таз ${xyz(b.hips())}, плечи ${xyz(b.joint('upper_arm_r'))}, кисть ${xyz(r.p)}, ошибка ${r.error.toFixed(1)}, ${b.text()}, пальцы рук до пола ${cm(b.gap(b.patch('кисть r', /^(hand|index|middle|ring|little|thumb)\w*_r$/), Y, 0))} см, тяжесть ${cm(b.com().z - over)}; ${touches(b, ['кисть r/бедро r', 'кисть r/голень r', 'кисть r/стопа r', 'кисть r/кисть l', 'предплечье r/бедро r'])}`); }
  return cycle(b, log, { rhythm, pose: (u) => { body(u); arms(u); }, levels, gear: () => [] });
}

/** Ходьба на пятках: стопа ставится на пятку и катится по ней, носок всё время поднят; шаги короткие, корпус прямой. */
export function heelWalk(fig, log, { levels }) {
  const TOP = 0.014, wave = (f, a) => Math.cos(2 * Math.PI * (f - a));
  return gait(fig, log, {
    ...WALK, speed: 0.5, period: 66 / 60, duty: 0.63, ground: TOP, cycles: 3, from: 0, levels, gear: (loop) => [{ kind: 'road', length: 1.8, width: 0.86, top: TOP, loop, marks: 3 }],
    track: { x: 0.075, yaw: 5, wide: 0.012 },
    foot: { land: 32, flat: 1.1, rise: 0.99, off: 0, power: 2, toes: 0.05, tip: -14, curl: 9, loose: 7 },
    pelvis: { tilt: 1, turn: [3, 0], list: [2.5, 0.17], sway: 0.026, waves: 2 },
    start: { height: 0.875, bob: 0.005, ahead: 0.16, drift: 0.002 },
    trunk: { spine: [0, 0, 0, 0, 0], turn: [-3, 0], bend: 0.1, look: 1 },
    arms: (f) => ({ flexion: 1 + 9 * wave(f, 0.52), abduction: 13, rotation: -8, elbow: 26 + 5 * wave(f, 0.56), supination: -74, hand: 3, deviation: 0, protraction: 1.5 * wave(f, 0.52), elevation: -2 }),
    curves: {
      knee: [[0, 8], [0.1, 9], [0.3, 8], [0.5, 9], [0.6, 13], [0.68, 30], [0.76, 42], [0.84, 35], [0.92, 17], [0.97, 9]],
      thigh: [[0, 15.5], [0.1, 13], [0.3, 5], [0.5, -3.5], [0.6, -5], [0.68, 4], [0.76, 17], [0.84, 23.5], [0.92, 20.5]],
      ankle: [[0, 24], [0.3, 24], [0.6, 27], [0.75, 27], [0.9, 25]],
    },
  });
}
export { THREE, flip, flipQ };
