// Пакет matquad, на коленях: наклон с тазом назад и жим Паллофа с лентой от стойки — на обоих коленях и на одном.
import { V, lerp, rad, round } from './kit.mjs';
import { Body, SIDES, cm, flip, flipQ } from './body.mjs';
import { bothHands } from './absgear-hands.mjs';
import { strap } from './bands-ring.mjs';
import { kneeling } from './base.mjs';
import { crossArms } from './posterior-arms.mjs';
import { onKnees } from './prone.mjs';
import { F, THIGH, Y, say } from './matquad.mjs';
import { kneel, shinDown } from './yoga-floor.mjs';

/** Стоит на коленях, руки скрещены на груди. pose(u): 1 — корпус прямой, 0 — таз отведён назад, корпус наклонён вперёд, спина ровная. thigh и lean — бёдра и корпус от отвеса [внизу, наверху], °. */
export function kneelingHinge(fig, log, { thigh = [-34, 1], lean = [52, 1], half = 0.1 } = {}) {
  const b = new Body(fig);
  b.spine = { flexion: [0, 0, 0, 0, 0] }; b.neck = { flexion: -1 };
  crossArms(fig, b, {
    girdle: { protraction: 16, elevation: 0 },
    hands: { under: { wrist: [0.03, 1.23, 0.275], palm: [0.12, -0.25, -0.96], pole: [-0.5, -1, 0.5] }, over: { wrist: [0.05, 1.255, 0.322], palm: [-0.35, -0.38, -0.88], pole: [-0.5, -1, 0.7] } },
  }, log);
  const K = onKnees(b, { floor: F, half, z: 0 }), pose = (u) => { b.pitch = lerp(lean[0], lean[1], u); b.neck = { flexion: lerp(-3, -1, u) }; return K.set(lerp(thigh[0], thigh[1], u)); };
  for (const u of [1, 0.75, 0.5, 0.25, 0]) { const leg = pose(u); log(`${u}: корпус ${b.pitch.toFixed(0)}°, колено ${leg.knee.toFixed(0)}°, сгиб в тазобедренном ${(lerp(lean[0], lean[1], u) - lerp(thigh[0], thigh[1], u)).toFixed(0)}°, таз ${say(b.hips())}, плечи ${say(b.joint('upper_arm_r'))}, центр тяжести ${say(b.com())}`); }
  return { b, pose };
}

/** Стойка на одном колене: левое колено и голень лежат на коврике, правая стопа стоит впереди целиком; таз ровный. knee и step — [от середины, z], thigh — опорное бедро от отвеса, °. */
function onLeftKnee(b, { knee = [0.09, -0.2], step = [0.12, 0.25], thigh = 3, lean = 1 }) {
  const spot = shinDown(b.fig, { x: knee[0], z: knee[1] }), K = flip(spot.K), a = rad(thigh);
  b.pitch = lean;
  for (let i = 0; i < 4; i++) { const h = b.joint('thigh_l'), dx = h.x - K.x; b.shift.add(V(0, K.y + Math.sqrt(THIGH ** 2 - dx * dx) * Math.cos(a) - h.y, K.z + THIGH * Math.sin(a) - h.z)); }
  const back = kneel(b, 'l', spot), front = b.step('r', { x: step[0], z: step[1], y: F, yaw: 5 });
  return { back, front };
}

/**
 * Жим Паллофа с лентой: петля накинута на стойку слева на высоте груди, её конец — в руках. one — стойка на левом (ближнем к стойке) колене, иначе на обоих.
 * pose(u): 0 — руки у груди, 1 — прямые руки впереди; корпус не двигается.
 */
export function kneelingPallof(fig, log, { one = false, far = 1.02, reach = [0.225, 0.52], drop = 0.12, belt = 0.032 } = {}) {
  const H = bothHands(fig, { r: 0.012 }, log), b = H.dress(new Body(fig));
  b.spine = { flexion: [0, 0, 0, 0, 0] }; b.neck = { flexion: [-1, -1, -1] };
  if (one) { const r = onLeftKnee(b, {}); log(`на одном колене: левое колено мимо ${r.back.off.toFixed(1)} мм, правое согнуто на ${r.front.knee.toFixed(0)}°, не достаёт ${r.front.miss.toFixed(1)} мм`); } else { b.pitch = 1; onKnees(b, { floor: F, half: 0.115, z: 0 }).set(1); }
  const S = b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5), y = S.y - drop, z = S.z + (reach[0] + reach[1]) / 2, post = { kind: 'post', x: far, z: round(z), r: 0.026, height: 1.3 };
  const poles = { l: V(1, -0.8, -0.1), r: V(-1, -0.8, -0.1) };
  const pose = (u, iters = 40) => {
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(-2, 12, u), elevation: -3 });
    const p = V(0, y, S.z + lerp(reach[0], reach[1], u)), e = H.put(b, { p, axis: V(0, -1, lerp(0.05, -0.1, u)), poles, roll: V(-0.77, 0, -0.64), firm: 20 }, iters);
    return { at: { l: p }, e };
  };
  for (let i = 0; i < 4; i++) pose(0, 150);
  for (const u of [0, 0.25, 0.5, 0.75, 1]) { const { e } = pose(u, 80); log(`u ${u}: ошибки ${e.l.toFixed(1)} и ${e.r.toFixed(1)}, правая довёрнута на ${e.tilt.toFixed(0)}°, мимо ${e.off.toFixed(1)} мм | ${b.text('l')} | ${b.text('r')}`); }
  for (const u of [0.75, 0.5, 0.25, 0]) pose(u);
  log(`плечи ${say(S)}, руки на высоте ${cm(y)} см, стойка в ${cm(far)} см слева, центр тяжести ${say(b.com())}`);
  const band = strap('band', [{ fist: 'l' }, { at: [post.x, round(y), post.z], r: post.r }], { width: belt, thick: 0.004, loop: true, tight: 1.35 });
  return { b, pose, post, band };
}
export { Y, flipQ, kneeling };
