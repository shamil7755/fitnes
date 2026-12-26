// Упражнения на пресс на коврике: скручивания, подъём ног, обратные скручивания, «велосипед», русские скручивания.
import * as THREE from 'three';
import { V, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Body, SIDES, Y, cm, flip } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { planted } from './lib/hands.mjs';
import { clasp } from './lib/absfloor-clasp.mjs';
import { air, alongside, backOf, behindEars, lieDown, liftsText, matGear, settle } from './lib/supine.mjs';

const F = 0.012; // верх коврика
/** Цикл начинается с верхней точки: это кадр для картинки. */
const fromTop = (top, down, touch, up) => tempo([{ id: 'top', dur: top }, { id: 'down', dur: down }, { id: 'touch', dur: touch }, { id: 'up', dur: up }]);
const mix = (a, b, u) => a.map((v, i) => lerp(v, b[i], u)), sum = (a) => a.reduce((s, v) => s + v, 0);
/** Обе ноги на весу одинаково. */
const both = (b, leg) => SIDES.map((s) => air(b, s, leg));
/**
 * Повороты по очереди, HALF секунд в каждую сторону; половины цикла — отражение друг друга, в крайних точках движение чуть медленнее.
 * at(t): s от −1 (до конца вправо, с этого начинается цикл) до 1 (до конца влево), c — на полпути (минус — к середине повтора, плюс — обратно).
 */
const HALF = 1.5, SWING = {
  at: (t) => { const x = (t / HALF) % 2, a = Math.PI * (x - 0.3 * Math.sin(2 * Math.PI * x) / (2 * Math.PI)); return { s: -Math.cos(a), c: -Math.sin(a) }; },
  rhythm: { total: HALF * 2, phases: [0, HALF].flatMap((o) => [['top', 0, 0.2], ['down', 0.2, HALF / 2], ['up', HALF / 2, HALF]].map(([id, a, z]) => ({ id, from: round(o + a), to: round(o + z) }))), u: () => 0 },
};

export const moves = {
  // Поясница и стопы лежат на месте, отрываются только голова и лопатки
  'crunch': (fig, log) => {
    const b = new Body(fig), B = backOf(b), foot = { x: 0.125, z: 0.58, y: F, yaw: 8 }, stand = () => b.steps({ r: { ...foot, pole: V(-0.1, 1, 0) }, l: { ...foot, pole: V(0.1, 1, 0) } });
    const low = lieDown(b, F, stand, {}, log), top = { spine: [8, 10, 13, 14, 12], neck: [5, 5, 4] };
    const trunk = (u) => {
      const lead = u * (1 + 0.35 * (1 - u)); // голова и верх спины поднимаются первыми
      b.spine.flexion = low.spine.map((v, i) => lerp(v, top.spine[i], i > 2 ? lead : u)); b.neck.flexion = mix(low.neck, top.neck, lead);
      for (let i = 0; i < 2; i++) { settle(b, F, [[B.seat, 0.004], [B.loin, 0.002]]); b.hipsAt(V(0, b.hips().y, 0)); stand(); }
    };
    trunk(0.5);
    const hands = behindEars(b, {}, log), pose = (u) => { trunk(u); const [r] = hands.put(['r']); b.mirror('r', ['arm']); return { r }; };
    for (const u of [0.5, 0, 0.5, 1]) { const { r } = pose(u); log(`u ${u}: грудь под ${(b.pitch + 90 + sum(b.spine.flexion)).toFixed(0)}°, ${liftsText(b, F)}; кисть мимо ${r.off.toFixed(2)} мм, довёрнута на ${r.tilt.toFixed(0)}°, ${b.text()}`); }
    return cycle(b, log, { rhythm: fromTop(0.5, 1.9, 0.3, 1.3), pose, levels: { rectus_abdominis: 1, external_oblique: 0.45 }, gear: () => [matGear(-0.04, { length: 1.72 })] });
  },

  // Поясница прижата, почти прямые ноги идут от пола до отвеса
  'lying-leg-raise': (fig, log) => {
    const b = new Body(fig), B = backOf(b), leg = (u) => both(b, { thigh: lerp(4, 91, u), shin: lerp(0, 84, u), x: 0.068, point: 52 });
    const low = lieDown(b, F, () => leg(0), {}, log), z0 = b.joint('spine_05').z;
    const trunk = (u) => { // наверху таз чуть подкручивается, грудь и голова лежат неподвижно
      b.spine.flexion = low.spine.map((v, i) => v + [3, 2, 1, 0, 0][i] * u);
      b.pitch = low.pitch - 6 * u;
      leg(u); b.rest(B.blades, Y, F, 0.004); b.shift.z += z0 - b.joint('spine_05').z;
    };
    trunk(0);
    const arms = alongside(b, F, {}, log), pose = (u) => { trunk(u); return { r: arms() }; };
    for (const u of [0, 0.5, 1]) { const { r } = pose(u); log(`u ${u}: ${liftsText(b, F)}; кисть довёрнута на ${r.tilt.toFixed(0)}°, пятка ${cm(fig.anchor(b.world(), 'heel_r').y - F)} см от коврика`); }
    return cycle(b, log, { rhythm: fromTop(0.4, 2.0, 0.2, 1.4), pose, levels: { rectus_abdominis: 1, external_oblique: 0.4, iliacus: 0.4, psoas_major: 0.4, rectus_femoris: 0.4 }, gear: () => [matGear(0.01, { length: 1.82 })] });
  },

  // Таз подкручивается и отрывается от коврика, колени идут к груди
  'reverse-crunch': (fig, log) => {
    const b = new Body(fig), B = backOf(b), leg = (u) => both(b, { thigh: lerp(90, 146, u), shin: lerp(0, 46, u), x: 0.06, point: 38 });
    const low = lieDown(b, F, () => leg(0), {}, log), z0 = b.joint('spine_05').z, top = [15, 16, 15, 9, -3], flat = low.pitch + 90 + sum(low.spine);
    const trunk = (u) => { // грудь лежит, поясница отрывается снизу вверх
      b.spine.flexion = mix(low.spine, top, u);
      b.pitch = -90 - sum(b.spine.flexion) + lerp(flat, 1, u);
      leg(u); b.rest(B.blades, Y, F, 0.004); b.shift.z += z0 - b.joint('spine_05').z;
    };
    trunk(0);
    const arms = alongside(b, F, {}, log), pose = (u) => { trunk(u); return { r: arms() }; };
    for (const u of [0, 0.5, 1]) { const { r } = pose(u); log(`u ${u}: таз под ${(b.pitch + 90).toFixed(0)}°, ${liftsText(b, F)}; кисть довёрнута на ${r.tilt.toFixed(0)}°, колено ${cm(b.joint('shin_r').y)}:${cm(b.joint('shin_r').z)}`); }
    return cycle(b, log, { rhythm: fromTop(0.5, 1.9, 0.3, 1.3), pose, levels: { rectus_abdominis: 1, external_oblique: 0.5, iliacus: 0.35, psoas_major: 0.35, rectus_femoris: 0.3 }, gear: () => [matGear(-0.14, { length: 1.5 })] });
  },

  // Локоть тянется к противоположному колену, другая нога вытягивается
  'bicycle-crunch': (fig, log) => {
    const b = new Body(fig), B = backOf(b), { at, rhythm } = SWING;
    // k: 1 — колено у груди, 0 — нога вытянута; c: нога вытягивается по верху, возвращается по низу
    const leg = (s, k, c) => air(b, s, { thigh: lerp(11, 126, k), shin: lerp(6, 16, k) + 14 * c, x: 0.074, point: lerp(50, 38, k), out: lerp(0.1, -0.04, k) });
    const legs = (s, c) => { leg('r', (1 - s) / 2, -c); leg('l', (1 + s) / 2, c); }; // s: 1 — правый локоть к левому колену
    const low = lieDown(b, F, () => legs(0, 0), {}, log), up = { spine: [8, 10, 14, 15, 13], neck: [4, 4, 5] }, turn = [4, 6, 9, 10, 10], bend = [0, 1, 2, 2, 1];
    const trunk = (s, c) => {
      const u = 0.88 + 0.12 * s * s;
      b.spine = { flexion: mix(low.spine, up.spine, u), rotation: turn.map((v) => v * s), side_bend: bend.map((v) => v * s) };
      b.neck = { flexion: mix(low.neck, up.neck, u), rotation: 3 * s };
      b.arm.r.protraction = 8 * s; b.arm.l.protraction = -8 * s;
      for (let i = 0; i < 2; i++) { settle(b, F, [[B.seat, 0.004], [B.loin, 0.002]]); b.hipsAt(V(0, b.hips().y, 0)); legs(s, c); }
    };
    b.pitch = low.pitch; trunk(0, 0);
    const hands = behindEars(b, {}, log), elbow = (k) => V(-1, lerp(0.15, 0, (1 + k) / 2), lerp(0, 0.85, ((1 + k) / 2) ** 2)); // локоть, который идёт к колену, чуть сводится вперёд
    const pose = (_, t) => { const { s, c } = at(t); trunk(s, c); return { r: [...hands.put(['r'], { pole: elbow(s) }), ...hands.put(['l'], { pole: elbow(-s) })] }; };
    for (const t of [0.75, 0.35, 0, 0.35, 0.75, 1.1, 1.5]) { const { r } = pose(0, t), w = b.world(), d = (p, q) => cm(b.joint(p, w).distanceTo(b.joint(q, w))); log(`${t.toFixed(2)} с: ${liftsText(b, F)}; локоть–колено ${d('forearm_r', 'shin_l')} и ${d('forearm_l', 'shin_r')} см, кисти мимо ${r.map((x) => x.off.toFixed(2)).join(' ')} мм, довёрнуты на ${r.map((x) => x.tilt.toFixed(0)).join(' ')}°, пятка ${cm(fig.anchor(w, 'heel_r').y - F)}, ${b.text('r')} | ${b.text('l')}`); }
    return cycle(b, log, { rhythm, pose, levels: { rectus_abdominis: 1, external_oblique: 1, internal_oblique: 1, iliacus: 0.35, psoas_major: 0.35, rectus_femoris: 0.35 }, gear: () => [matGear(0.03, { length: 1.8 })] });
  },

  // Сидя, корпус отклонён назад, пятки на коврике; поворачивается весь корпус, руки в замке идут вместе с ним
  'russian-twist': (fig, log) => {
    const b = new Body(fig), { at, rhythm } = SWING, G = clasp(fig), chest = b.id('spine_05'), sit = b.patch('sit', /^(pelvis|thigh)/, (p) => p[1] > 0.62 && p[1] < 1.0), turn = [5, 7, 9, 10, 10], bend = [0.5, 1, 2, 2, 1.5];
    const heel = Object.fromEntries(SIDES.map((s) => [s, b.heelOn(s, { x: 0.1, z: 0.6, y: F, yaw: 6, up: 22 })]));
    const trunk = (s) => { // s: −1 — вправо, 1 — влево
      b.pitch = -43; b.spine = { flexion: [4, 3, 1, 0, -1], rotation: turn.map((v) => v * s), side_bend: bend.map((v) => v * s) }; b.neck = { flexion: [6, 6, 6], rotation: 3 * s };
      b.arm.r.protraction = 9 * s; b.arm.l.protraction = -9 * s;
      b.rest(sit, Y, F, 0.005); b.hipsAt(V(0, b.hips().y, 0));
      return SIDES.map((k) => b.legTo(k, { ...heel[k], pole: V(k === 'r' ? -0.12 : 0.12, 1, 0.3) }));
    };
    const arms = (s, iters) => { // замок идёт дугой: в середине — перед грудью, в крайних точках — ниже, сбоку от бедра; большие пальцы всё время сверху
      const Q = new THREE.Quaternion().setFromRotationMatrix(b.world()[chest]), W = Q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(rad(lerp(27, 49, s * s)), rad(14 * s), 0, 'YXZ')));
      const C = V(0.31 * s, lerp(0.5, 0.28, s * s), lerp(0.12, 0.02, s * s)), pole = (far) => V(-0.8, lerp(-1, -0.75, far ** 3), 0.35 * far ** 3); // локоть дальней руки отходит от живота
      return SIDES.map((k) => planted(b, k, { p: G[k].p.clone().applyQuaternion(W).add(C), q: W.clone().multiply(G[k].q), pole: (k === 'r' ? pole((1 + s) / 2) : flip(pole((1 - s) / 2))).applyQuaternion(Q), k: 60 }, { iters }));
    };
    trunk(0);
    for (const k of SIDES) { b.fingers[k] = G[k].fingers; b.aimAt(k, V(k === 'r' ? -0.07 : 0.07, b.joint('upper_arm_r').y, 0.05), V(k === 'r' ? -0.8 : 0.8, -1, 0), 0); }
    arms(0, 200);
    const pose = (_, t) => { const { s } = at(t), legs = trunk(s); return { r: arms(s, 60), legs }; };
    for (const t of [0.75, 0.35, 0, 0.35, 0.75, 1.1, 1.5]) { const { r, legs } = pose(0, t), w = b.world(), c = b.com([], w); log(`${t.toFixed(2)} с: колено ${legs[0].knee.toFixed(0)}°, плечи ${cm(b.joint('upper_arm_r', w).y)} и ${cm(b.joint('upper_arm_l', w).y)}, кисть ${b.joint('hand_r', w).toArray().map(cm).join(':')}, ошибка ${r.map((x) => x.error.toFixed(1)).join(' ')}, довёрнуты на ${r.map((x) => x.tilt.toFixed(0)).join(' ')}°, центр тяжести ${cm(c.x)}:${cm(c.z)}, ${b.text('r')} | ${b.text('l')}`); }
    return cycle(b, log, { rhythm, pose, levels: { external_oblique: 1, internal_oblique: 1, rectus_abdominis: 0.7, erector_spinae: 0.35, iliacus: 0.3, psoas_major: 0.3 }, gear: () => [matGear(0.12, { length: 1.4 })] });
  },
};
