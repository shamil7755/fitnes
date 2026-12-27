// Рычажный тренажёр для приседа лицом к подушке: ось рычагов позади человека, подушка, упоры и рукояти едут вместе с корпусом по дуге.
import { V, deg, lerp, rad, round, tempo } from './kit.mjs';
import { Body, SIDES, along, at, cm, elbowTo } from './body.mjs';
import { cycle } from './cycle.mjs';
import { gripFor } from './grip.mjs';
import { evenly } from './legs-sled.mjs';
import { back } from './lunges3-bar.mjs';
import { root } from './solve.mjs';
import { stance } from './squat-body.mjs';
import { legSpan } from './stretch-pose.mjs';

const say = (p) => p.toArray().map(cm).join(' '), CALF = 0.3995, THIGH = 0.4223;
/** Размеры: рычаги и стойки — от середины вдоль x; подушка для груди — [низ, верх] от плеч вдоль корпуса, ширина и толщина; упоры — от середины, ширина, половина толщины, [сзади, спереди] от плеч; рукоять — от середины, вдоль корпуса и впереди подушки. */
export const LEVER = { arm: 0.43, pad: [-0.3, -0.025, 0.27, 0.07], roll: { x: 0.15, wide: 0.11, half: 0.04, span: [-0.06, 0.1] }, grip: { x: 0.225, e: -0.185, n: 0.015, r: 0.016 }, frame: 0.045, cross: -0.11, plates: [20], sole: 0.12, high: 0.5 };

/**
 * lean — наклон корпуса [внизу, стоя]: на разницу поворачиваются рычаги; knee — сгиб колена стоя (до конца не выпрямляется); shin — наклон голени вперёд внизу, thigh — на сколько ° бедро внизу выше горизонтали, tip — носки выше пяток.
 */
export function vsquat(fig, log, { feet: { x, yaw, knee: out }, tip, shin, thigh, lean, knee, rhythm, levels }) {
  const M = LEVER, b = new Body(fig, { ...gripFor(fig, M.grip.r, 8, log), slant: 8 }), feet = stance({ x, y: M.sole, yaw, knee: out, tip });
  b.spine = { flexion: back(-1) }; b.neck = { flexion: 2 };
  for (const s of SIDES) Object.assign(b.arm[s], { protraction: 4, elevation: -2 });
  b.hipsAt(V(0, 0.87 + M.sole, 0)); b.pitch = 0; b.steps(feet);
  const shoulders = () => b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5);
  /** Вдоль корпуса вверх и от него вперёд при наклоне a °. */
  const E = (a) => V(0, Math.cos(rad(a)), Math.sin(rad(a))), N = (a) => V(0, -Math.sin(rad(a)), Math.cos(rad(a)));
  // ---------- что едет с корпусом: считается, пока он прямой ----------
  const S0 = shoulders(), P = b.surface(b.patch('ribs', /^(spine|clavicle|scapula)/)), T = b.surface(b.patch('tops', /^(clavicle|scapula|upper_arm|spine_0[45]|neck)/, (p) => p[0] < 0));
  let face = -Infinity, top = -Infinity;
  for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i]) < M.pad[2] / 2 && P[i + 1] - S0.y > M.pad[0] && P[i + 1] - S0.y < M.pad[1]) face = Math.max(face, P[i + 2] - S0.z);
  face -= 0.012;
  const { grip, roll } = M, hold = V(-grip.x, S0.y + grip.e, S0.z + face + grip.n), pole = V(-0.55, -1, -0.35), want = (h) => [at(h.hold, hold), along(h.dir, V(0, -1, 0)), elbowTo(h, pole, 90)];
  b.aimAt('r', hold.clone().add(V(-0.02, 0, -0.07)), pole, 0);
  let r; for (let i = 0; i < 4; i++) { r = b.reach('r', want, { iters: 150, lim: { hand: [-40, 40] } }); b.mirror('r', ['arm']); }
  const Q = b.surface(b.patch('tops', /^(clavicle|scapula|upper_arm|spine_0[45]|neck)/, (p) => p[0] < 0));
  for (let i = 0; i < Q.length; i += 3) if (Math.abs(Q[i] + roll.x) < roll.wide / 2 - 0.012 && Q[i + 2] - S0.z > roll.span[0] && Q[i + 2] - S0.z < roll.span[1]) top = Math.max(top, Q[i + 1] - S0.y);
  top += roll.half - 0.012;
  log(`корпус в тренажёре: подушка впереди плеч на ${cm(face)}, середина упоров выше плеч на ${cm(top)}, рукоять ${say(hold)}, локоть ${say(b.joint('forearm_r'))}, ошибка ${r.error.toFixed(1)}, ${b.text()}`);
  const rel = S0.clone().sub(b.hips()); // плечи от таза у прямого корпуса
  const hipsOf = (S, a) => S.clone().addScaledVector(E(a), -rel.y).addScaledVector(N(a), -rel.z);
  // ---------- дуга: внизу задано бедро и голень, стоя — колено; из этих двух положений плеч находится ось рычагов ----------
  const A = b.joint('foot_r').setX(0), out2 = Math.cos(rad(out)), low = A.clone().add(V(0, CALF * Math.cos(rad(shin)), CALF * Math.sin(rad(shin)))).add(V(0, THIGH * Math.sin(rad(thigh)), -THIGH * Math.cos(rad(thigh)) * out2));
  const S = (H, a) => H.clone().addScaledVector(E(a), rel.y).addScaledVector(N(a), rel.z), Sb = S(low, lean[0]), turn = lean[0] - lean[1];
  let axle, local; // ось рычагов и плечи в их осях: вдоль корпуса и вперёд
  const hinge = (tall) => {
    const St = S(A.clone().add(V(0, tall, -0.035)), lean[1]), chord = St.clone().sub(Sb), L = chord.length() / 2 / Math.sin(rad(turn / 2)), side = V(0, chord.z, -chord.y).normalize();
    axle = Sb.clone().add(St).multiplyScalar(0.5).addScaledVector(side, Math.sqrt(L * L - chord.lengthSq() / 4));
    const arm = Sb.clone().sub(axle); local = [arm.dot(E(lean[0])), arm.dot(N(lean[0]))];
    return { L, St };
  };
  const on = (a, e, n, px = 0) => axle.clone().addScaledVector(E(a), local[0] + e).addScaledVector(N(a), local[1] + n).setX(px);
  const place = (a) => { b.pitch = a; b.hipsAt(hipsOf(on(a, 0, 0), a)); const l = b.steps(feet); return l[0]; };
  const t0 = legSpan(fig, knee), tall = root((t) => { hinge(t); return place(lean[1]).knee - knee; }, t0, t0 - 0.004, 1e-3, 20), { L, St } = hinge(tall);
  log(`ось рычагов ${say(axle)}, до плеч ${cm(L)} см, поворот ${turn}°, плечи внизу ${say(Sb)}, наверху ${say(St)}`);
  const lay = (v) => place(-v).knee, way = evenly(lay, -lean[0], -lean[1], { path: 40, bend: 85 }); // лежит по −наклону: чем он меньше, тем прямее ноги
  for (const u of [1, 0.75, 0.5, 0.25, 0]) {
    const a = -way(u), l = place(a), H = b.hips(), K = b.joint('shin_r'), F = b.joint('foot_r');
    log(`u ${u}: наклон ${a.toFixed(0)}°, колено ${l.knee.toFixed(0)}° у ${say(K)}, не достаёт ${l.miss.toFixed(1)}, таз ${say(H)}, бедро к полу ${deg(Math.asin((b.joint('thigh_r').y - K.y) / THIGH)).toFixed(0)}°, голень ${deg(Math.atan2(K.z - F.z, K.y - F.y)).toFixed(0)}°, плечи ${say(shoulders())}`);
  }
  const hand = [hold.y - S0.y, hold.z - S0.z];
  return cycle(b, log, {
    rhythm: tempo(rhythm), levels,
    pose: (u) => { const a = -way(u); place(a); return { at: { r: on(a, hand[0], hand[1], -grip.x) }, tracks: { lever: round(rad(a), 1e5) } }; },
    gear: () => [{ kind: 'vsquat', axle: [round(axle.y), round(axle.z)], hub: local.map((v) => round(v)), low: round(rad(lean[0]), 1e5), arm: M.arm, face: round(face), top: round(top), pad: M.pad, roll: [roll.x, roll.wide, roll.half, ...roll.span], grip: [grip.x, grip.e, grip.n, grip.r], frame: M.frame, cross: M.cross, plates: M.plates, foot: [M.sole, 0], tip, high: M.high }],
  });
}
