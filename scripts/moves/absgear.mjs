// Пресс со снарядами: скамья вниз головой, фитбол, тренажёр, блок, гантель.
import * as THREE from 'three';
import { V, deg, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Body, SIDES, Y, along, at as at3, cm, elbowTo, toLine } from './lib/body.mjs';
import { dress, openHand, planted } from './lib/hands.mjs';
import { bisect, onBlades } from './lib/bridges-floor.mjs';
import { footTurn } from './lib/yoga-floor.mjs';
import { MAT, palms } from './posterior.mjs';
import { bothHands, ropeOf } from './lib/absgear-hands.mjs';
import { onWaist } from './lib/cablecurls-hold.mjs';
import { arc } from './lib/cablefly.mjs';
import { stand } from './lib/base.mjs';
import { gripFor } from './lib/grip.mjs';
import { KNURL } from './lib/elbow.mjs';
import { cycle } from './lib/cycle.mjs';
import { tiptoe } from './lib/prone.mjs';
import { onDecline } from './lib/presses.mjs';
import { BALL, ballAt, ballGear, ballTrack, layOnBall, toBall } from './lib/absgear-ball.mjs';
import { crossArms } from './lib/posterior-arms.mjs';
import { minimize, root } from './lib/solve.mjs';
import { air, backOf, behindEars, lieDown } from './lib/supine.mjs';

/** Цикл начинается с верхней точки: это кадр для картинки. */
const fromTop = (top, down, touch, up) => tempo([{ id: 'top', dur: top }, { id: 'down', dur: down }, { id: 'touch', dur: touch }, { id: 'up', dur: up }]);
const mix = (a, b, u) => a.map((v, i) => lerp(v, b[i], u)), sum = (a) => a.reduce((s, v) => s + v, 0);
const ABS = { rectus_abdominis: 1, external_oblique: 0.45 };

/** Передняя сторона тела, которой лежат на мяче: таз с низом живота, живот, грудь. */
const front = (b) => { const strip = (name, re, y0, y1) => b.patch('перед: ' + name, re, (p, n) => n[2] > 0.3 && p[1] > y0 && p[1] < y1); return { lap: strip('таз', /^(pelvis|spine|thigh)/, 0.82, 0.95), belly: strip('живот', /^(pelvis|spine)/, 0.95, 1.12), chest: strip('грудь', /^(spine|clavicle|scapula)/, 1.12, 1.35) }; };
/** Руки скрещены на груди — как в гиперэкстензии. */
const ARMS = {
  girdle: { protraction: 16, elevation: 0 },
  hands: { under: { wrist: [0.03, 1.23, 0.275], palm: [0.12, -0.25, -0.96], pole: [-0.5, -1, 0.5] }, over: { wrist: [0.05, 1.255, 0.322], palm: [-0.35, -0.38, -0.88], pole: [-0.5, -1, 0.7] } },
};

export const moves = {
  // Ноги держат валики, поясница лежит на скамье, отрываются только голова и лопатки
  'decline-crunch': (fig, log) => {
    const leg = { thigh: 15, shin: -76, x: 0.12, point: 18, out: 0.12, yaw: 8 }, tilt = 20, a = rad(tilt), n = V(0, Math.cos(a), -Math.sin(a));
    // спина прижата к подушке, как к полу
    const flat = new Body(fig), low = lieDown(flat, 0, () => SIDES.forEach((s) => air(flat, s, { ...leg, thigh: 0 })), {}, log);
    const b = new Body(fig), deck = { top: 0.42, tilt, width: 0.29, thick: 0.075, head: -0.4, length: 1.2 };
    const G = onDecline(b, { deck, sink: { hips: 0.012, back: 0.01, head: 0.004 }, spine: low.spine, ...leg }, log);
    const B = backOf(b), hip = b.hips(), d = deck.top * n.y, neck = b.neck.flexion, top = { spine: [8, 11, 14, 15, 13], neck: [6, 6, 5] };
    const trunk = (u) => {
      const lead = u * (1 + 0.35 * (1 - u)); // голова и верх спины поднимаются первыми
      b.spine.flexion = low.spine.map((v, i) => lerp(v, top.spine[i], i > 2 ? lead : u)); b.neck.flexion = top.neck.map((v) => lerp(neck, v, lead));
      const lay = (p) => { b.pitch = p; b.hipsAt(hip); return (b.gap(B.loin, n, d) + 0.007) * 100; };
      lay(root(lay, b.pitch, b.pitch + 1, 1e-4, 20));
      SIDES.forEach((s) => air(b, s, leg));
    };
    trunk(0.5);
    const hands = behindEars(b, {}, log), pose = (u) => { trunk(u); const [r] = hands.put(['r']); b.mirror('r', ['arm']); return { r }; };
    for (const u of [0.5, 0, 0.5, 1]) { const { r } = pose(u); log(`u ${u}: таз ${(b.pitch + 90 + tilt).toFixed(1)}°, грудь ${(b.pitch + 90 + tilt + sum(b.spine.flexion)).toFixed(0)}° к скамье, до подушки ${Object.entries(B).map(([k, p]) => `${k} ${((b.gap(p, n, d)) * 1000).toFixed(0)}`).join(' ')} мм, кисть мимо ${r.off.toFixed(2)} мм, довёрнута на ${r.tilt.toFixed(0)}°, ${b.text()}`); }
    return cycle(b, log, { rhythm: fromTop(0.8, 2, 0.3, 1.4), pose, levels: ABS, gear: () => [G] });
  },

  // Поясница лежит на мяче, верх спины свисает; таз и мяч стоят на месте
  'ball-crunch': (fig, log) => {
    const b = new Body(fig), C = ballAt(), B = backOf(b), pitch = -66, low = { spine: [-6, -8, -8, -7, -5], neck: -2 }, top = { spine: [-1, 4, 6, 6, 5], neck: 4 };
    crossArms(fig, b, ARMS, log);
    const trunk = (u) => { const lead = u * (1 + 0.3 * (1 - u)); b.pitch = pitch; b.spine = { flexion: low.spine.map((v, i) => lerp(v, top.spine[i], i > 2 ? lead : u)) }; b.neck = { flexion: lerp(low.neck, top.neck, lead) }; };
    trunk(0.35);
    b.hipsAt(V(0, C.y + 0.24, 0.3));
    let e = layOnBall(b, C, [[B.seat, 0.02], [B.loin, 0.024]]);
    // внизу спина обнимает мяч: прогиб подбирается так, чтобы она лежала на нём вся, до лопаток
    for (let i = 0; i < 2; i++) {
      const set = (x) => { b.spine = { flexion: x }; };
      const r = minimize(low.spine, (x) => { set(x); const w = b.world(), g = [B.loin, B.ribs, B.blades].map((p) => (toBall(b, p, C, w) + 0.022) * 1000); return [g[0], g[1], g[2] * 0.6, x.map((v) => v * 0.15), x.slice(1).map((v, k) => (v - x[k]) * 0.4)].flat(); }, Array(5).fill([-15, 0]), { h: 1e-2, iters: 30 });
      low.spine = r.x;
      trunk(0.35); e = layOnBall(b, C, [[B.seat, 0.02], [B.loin, 0.024]]);
    }
    const hip = b.hips();
    log(`спина на мяче: ${low.spine.map((v) => v.toFixed(1)).join(' ')}`);
    const feet = { x: 0.15, z: 0, yaw: 10 }, knee = hip.z + Math.sqrt(0.4223 ** 2 - (hip.y - 0.485) ** 2);
    feet.z = knee - 0.02;
    let legs;
    const pose = (u) => { trunk(u); b.hipsAt(hip); legs = b.steps(feet); return { tracks: { ball: ballTrack(C) } }; };
    for (const u of [0, 0.5, 1]) { pose(u); const w = b.world(); log(`u ${u}: до мяча ${Object.entries(B).map(([k, p]) => `${k} ${(toBall(b, p, C, w) * 1000).toFixed(0)}`).join(' ')} мм (подбор ${e.toFixed(1)}), таз ${hip.toArray().map(cm).join(' ')}, колено ${legs[0].knee.toFixed(0)}° ${b.joint('shin_r').toArray().map(cm).join(' ')}, грудь ${(b.pitch + 90 + sum(b.spine.flexion)).toFixed(0)}°, плечи ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}, центр тяжести z ${cm(b.com().z)}`); }
    return cycle(b, log, { rhythm: fromTop(0.8, 2, 0.4, 1.4), pose, levels: ABS, gear: () => [ballGear] });
  },

  // Лопатки на полу, голени на мяче: пятки подкатывают его к тазу и откатывают обратно, таз всё время на весу
  'ball-leg-curl': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 3 }), hands = palms(b, H, { x: 0.33, z: 0.47, pole: V(-1, -0.2, 0) }), put = onBlades(b, { high: true });
    dress(b, H);
    const foot = b.patch('голени и стопы', /^(shin|foot|toes)(_ease\d)?_r/, (p) => p[1] < 0.42), rest = [0, 0, 0, 1, 2];
    // стопа относительно мяча: toe — куда смотрит носок, ° от пола; at — где голеностоп, ° от верха мяча к тазу
    const T = { toe: [97, 50], at: [8, 37] }, sole = (u) => { const a = rad(lerp(...T.toe, u)); return footTurn(fig, V(0, Math.sin(a), Math.cos(a)), V(0, Math.cos(a), -Math.sin(a))); };
    let tilt = [25, 33], C = ballAt(1.25), far = 0.4, leg;
    const long = 0.809;
    const ankle = (u, r) => { const a = rad(lerp(...T.at, u)); return V(-0.075, C.y + r * Math.cos(a), C.z - r * Math.sin(a)); };
    const lay = (u) => { put(lerp(...tilt, u), rest); hands(b, u); put(lerp(...tilt, u), rest); };
    const legs = (u) => { // голень и стопа лежат на мяче
      for (let i = 0; i < 4; i++) { leg = b.legTo('r', { p: ankle(u, far), q: sole(u), pole: V(-0.06, 1, 0.3) }); const g = toBall(b, foot, C) + 0.012; far -= g; if (Math.abs(g) < 1e-4) break; }
      leg = b.legTo('r', { p: ankle(u, far), q: sole(u), pole: V(-0.06, 1, 0.3) }); b.mirror('r', ['leg']);
      return leg;
    };
    // начало: плечи, таз и стопы на одной прямой, колени почти прямые
    for (let i = 0; i < 14; i++) {
      lay(0); legs(0);
      const h = b.joint('thigh_r'), p = ankle(0, far);
      C.z += h.z + Math.sqrt(long ** 2 - (p.y - h.y) ** 2 - (p.x - h.x) ** 2) - p.z;
      const s = b.joint('upper_arm_r'); tilt[0] = root((t) => { put(t, rest); const k = b.joint('thigh_r'); return deg(Math.atan2(p.y - k.y, p.z - k.z) - Math.atan2(k.y - s.y, k.z - s.z)) + 1; }, tilt[0], tilt[0] + 1, 1e-3);
    }
    for (let i = 0; i < 4; i++) { lay(0); legs(0); const h = b.joint('thigh_r'), p = ankle(0, far); C.z += h.z + Math.sqrt(long ** 2 - (p.y - h.y) ** 2 - (p.x - h.x) ** 2) - p.z; }
    // мяч катится без скольжения: на сколько сдвинулась по нему кожа в месте касания, на столько он и повернулся
    const N = 60, path = [C.z], knees = [], skin = () => { const P = b.surface(foot); let m = 0, d = Infinity; for (let i = 0; i < P.length; i += 3) { const k = Math.hypot(P[i] - C.x, P[i + 1] - C.y, P[i + 2] - C.z); if (k < d) { d = k; m = i; } } return { P, m }; };
    for (let i = 0; i < N; i++) {
      lay(i / N); knees.push(legs(i / N).knee);
      const a = skin(), p = V(a.P[a.m], a.P[a.m + 1] - C.y, a.P[a.m + 2] - C.z), t = V(0, -p.z, p.y).normalize();
      lay((i + 1) / N); legs((i + 1) / N);
      const c = b.surface(foot), q = V(0, c[a.m + 1] - C.y - p.y, c[a.m + 2] - C.z - p.z);
      C.z += q.dot(t);
      path.push(C.z);
    }
    knees.push(leg.knee);
    // колено сгибается ровно: по нему и считается, где сейчас мяч
    const even = (u) => { const k = lerp(knees[0], knees[N], u); let i = 0; while (i < N - 1 && knees[i + 1] < k) i++; return Math.min(1, Math.max(0, (i + (k - knees[i]) / (knees[i + 1] - knees[i])) / N)); };
    const roll = (u) => { const i = Math.min(N - 1, Math.floor(u * N)); return lerp(path[i], path[i + 1], u * N - i); };
    log(`мяч: ${cm(path[0])} → ${cm(path[N])} см`);
    const pose = (v) => { const u = even(v); C.z = roll(u); lay(u); legs(u); return { tracks: { ball: ballTrack(C, (C.z - path[0]) / BALL.r) } }; };
    for (const u of [0, 0.25, 0.5, 0.75, 1]) { pose(u); log(`u ${u}: наклон ${lerp(...tilt, u).toFixed(1)}°, колено ${leg.knee.toFixed(0)}°, не достаёт ${leg.miss.toFixed(1)} мм, таз ${b.hips().toArray().map(cm).join(' ')}, колено ${b.joint('shin_r').toArray().map(cm).join(' ')}, голеностоп ${b.joint('foot_r').toArray().map(cm).join(' ')}, мяч z ${cm(C.z)}, до мяча ${(toBall(b, foot, C) * 1000).toFixed(0)}, стопа ${b.leg.r.foot.quat ? deg(2 * Math.acos(Math.min(1, Math.abs(b.leg.r.foot.quat.w)))).toFixed(0) : ''}°, ладони ${hands.worst.toFixed(2)}`); }
    return cycle(b, log, {
      rhythm: fromTop(0.6, 2.1, 0.4, 1.6), pose, levels: { hamstring: 1, gluteal: 0.6, gastrocnemius_medial: 0.4, gastrocnemius_lateral: 0.4, erector_spinae: 0.3 },
      gear: () => [ballGear, { kind: 'mat', ...MAT, length: 1.0, z: 0.06 }],
    });
  },

  // Живот на мяче, ладони на полу: прямые ноги поднимаются до одной линии с корпусом
  'ball-reverse-hyper': (fig, log) => {
    const b = new Body(fig), C = ballAt(), F = front(b), H = openHand(fig, { spread: 4 }), line = { pitch: 109, spine: [2, 3, 3, 2, 1], neck: -5 };
    dress(b, H);
    b.pitch = line.pitch; b.spine = { flexion: line.spine }; b.neck = { flexion: line.neck };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 6, elevation: 0 });
    const legs = (slope, knee = 3) => { for (const s of SIDES) b.leg[s] = { thigh: { flexion: line.pitch - 90 + slope, abduction: 1 }, shin: { flexion: knee }, foot: { dorsiflexion: -38 }, toes: { extension: -8 } }; }; // slope — ноги ниже горизонтали, °
    legs(0);
    b.hipsAt(V(0, C.y + 0.44, -0.08));
    layOnBall(b, C, [[F.lap, 0.012], [F.belly, 0.022]]);
    const thigh = b.patch('бёдра спереди', /^thigh/, (p, n) => n[2] > 0 && p[1] > 0.45 && p[1] < 0.8), toe = b.patch('стопы', /^(foot|toes)/), high = -20;
    const low = bisect((a) => { legs(a); return -(Math.min(toBall(b, thigh, C) + 0.024, b.gap(toe, Y, 0) - 0.03)); }, 0, 70);
    const sh = b.joint('upper_arm_r'), p = V(sh.x - 0.045, H.lift, sh.z + 0.05), q = H.turn(Y, V(-0.06, 0, 1)), pole = V(-0.25, 0, -1);
    b.aimAt('r', p, pole, -60);
    let hand;
    const pose = (u) => { legs(lerp(low, high, u)); hand = planted(b, 'r', { p, q, pole }); b.mirror('r', ['arm']); return { tracks: { ball: ballTrack(C) } }; };
    for (let i = 0; i < 4; i++) pose(0);
    for (const u of [0, 1]) { pose(u); log(`u ${u}: ноги ${(-lerp(low, high, u)).toFixed(1)}° к полу, до мяча: таз ${(toBall(b, F.lap, C) * 1000).toFixed(0)}, живот ${(toBall(b, F.belly, C) * 1000).toFixed(0)}, грудь ${(toBall(b, F.chest, C) * 1000).toFixed(0)}, бёдра ${(toBall(b, thigh, C) * 1000).toFixed(0)} мм, стопы над полом ${cm(b.gap(toe, Y, 0))} см, плечи ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}, таз ${b.hips().toArray().map(cm).join(' ')}, голова ${b.joint('head').toArray().map(cm).join(' ')}, центр тяжести z ${cm(b.com().z)}, кисть: ошибка ${hand.error.toFixed(1)}, довёрнута на ${hand.tilt.toFixed(0)}°, ${b.text()}`); }
    return cycle(b, log, { rhythm: fromTop(0.8, 2, 0.4, 1.4), pose, levels: { gluteal: 1, lower_back: 0.7, hamstring: 0.6 }, gear: () => [ballGear] });
  },

  // Стойка слева: рукоять уходит от груди прямо вперёд, корпус не поворачивается за тросом
  'pallof-press': (fig, log) => {
    const H = bothHands(fig, {}, log), b = stand(H.dress(new Body(fig)), { feet: { x: 0.155, z: 0, yaw: 10 }, hip: 0.855, lean: 3, spine: 0, neck: [-1, -1, -1] }, log), sh = b.joint('upper_arm_r');
    const post = { at: [1.06, round(sh.z + 0.3)], turn: -90, pulley: 1.24, r: 0.0165, side: 'l', picked: 3 }, near = V(0, sh.y - 0.14, sh.z + 0.235), far = V(0, sh.y - 0.07, sh.z + 0.535);
    const poles = { l: V(1, -0.75, -0.1), r: V(-1, -0.75, -0.1) };
    const pose = (u, iters = 40) => {
      for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(-2, 12, u), elevation: -3 });
      const p = near.clone().lerp(far, u), e = H.put(b, { p, axis: V(0, -1, lerp(0.05, -0.12, u)), poles, roll: V(-0.77, 0, -0.64), firm: 20 }, iters);
      return { at: { l: p }, e };
    };
    for (let i = 0; i < 4; i++) pose(0, 150);
    for (const u of [0, 0.25, 0.5, 0.75, 1]) { const { e } = pose(u, 80); log(`u ${u}: ошибки ${e.l.toFixed(1)} и ${e.r.toFixed(1)}, правая довёрнута на ${e.tilt.toFixed(0)}°, мимо ${e.off.toFixed(1)} мм | ${b.text('l')} | ${b.text('r')}`); }
    for (const u of [0.75, 0.5, 0.25, 0]) pose(u);
    const rhythm = tempo([{ id: 'hold', dur: 2 }, { id: 'down', dur: 1.5 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.4 }]);
    return cycle(b, log, {
      rhythm, pose: (u) => ({ at: pose(u).at }), grips: 'rl', levels: { rectus_abdominis: 0.8, external_oblique: 1, internal_oblique: 1, transversus_abdominis: 0.8, deltoid_anterior: 0.3, chest: 0.25, triceps: 0.25 },
      gear: (_, t) => [{ kind: 'onecable', ...post, rope: ropeOf(post, t.gripL) }],
    });
  },

  // Стойка слева, ролик наверху: прямые руки идут наискось вниз к правому колену, вместе с ними поворачиваются грудь и таз
  'cable-woodchop': (fig, log) => {
    const H = bothHands(fig, {}, log), b = H.dress(new Body(fig)), post = { at: [1.2, 0.5], turn: -90, pulley: 1.95, r: 0.0165, side: 'l', picked: 4 };
    // подушечки стоп стоят на месте, вокруг них стопа поворачивается, когда поднимается пятка
    const w = fig.pose({}).world, a0 = fig.joint(w, 'foot_r'), t0 = fig.joint(w, 'toes_r'), long = Math.hypot(a0.x - t0.x, a0.z - t0.z), ball = { x: 0.225, z: 0.1 };
    const foot = (yaw, heel) => { const c = rad(yaw), k = Math.cos(rad(heel)); return { x: ball.x - long * Math.sin(c), z: ball.z - long * Math.cos(c), yaw, heel: Math.max(heel, 0.01), k }; };
    const turn = (u) => { const m = (2 * u - 1); return { yaw: -24 * m, spine: -3.2 * m, lean: lerp(1, 17, u), bend: lerp(0, 3, u), hip: lerp(0.86, 0.77, u), x: lerp(0.03, -0.045, u) }; };
    const from = V(0.6, 0.56, 0.6), to = V(-0.38, -0.6, 0.76), R = [0.535, 0.485];
    let legs, e;
    const pose = (u, iters = 40, times = 3) => {
      const k = turn(u);
      b.yaw = k.yaw; b.pitch = k.lean; b.spine = { flexion: k.bend, rotation: k.spine }; b.neck = { flexion: lerp(-2, 2, u), rotation: lerp(1, -1, u) };
      for (const s of SIDES) Object.assign(b.arm[s], { protraction: 9, elevation: lerp(8, -3, u) });
      const stand1 = () => { legs = b.steps({ r: foot(lerp(-10, 14, u), lerp(16, 0, u ** 0.7)), l: foot(lerp(14, -32, u), lerp(0, 34, u ** 1.3)) }); };
      b.shift.y += k.hip - b.hips().y;
      for (let i = 0; i < times; i++) { stand1(); const c = b.com(); b.shift.x += k.x - c.x; b.shift.z += 0.02 - c.z; }
      stand1();
      const mid = b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5), d = arc(from, to, u), p = mid.addScaledVector(d, lerp(...R, u));
      const side = new THREE.Vector3(1, 0, 0).applyQuaternion(b.turn()), low = V(0, -1, 0).addScaledVector(d, d.y);
      e = H.put(b, { p, axis: low, poles: { l: side.clone().multiplyScalar(lerp(1, 0.4, u)).add(V(0, -0.9, -0.9 * u)), r: side.clone().negate().add(V(0, -0.9, 0)) }, roll: side.clone().multiplyScalar(-0.77).addScaledVector(d, -0.64), firm: 20 }, iters);
      return { at: { l: p } };
    };
    // где скоба сходится в кольцо, трос не должен лежать в предплечье
    const lower = b.patch('левое предплечье', /^(forearm|radius|ulna|lower_arm)(_ease\d)?_l/), clear = () => { const p = b.hand('l').hold, d = V(post.at[0], post.pulley, post.at[1]).sub(p).normalize(), P = b.surface(lower); let m = 1; for (let i = 0; i < P.length; i += 3) { const v = V(P[i], P[i + 1], P[i + 2]).sub(p), t = v.dot(d); if (t > 0.1) m = Math.min(m, v.addScaledVector(d, -t).length()); } return m; };
    b.shift.y = 0; b.hipsAt(V(0, 0.8, 0));
    for (let i = 0; i < 5; i++) pose(0.5, 150, 6);
    for (let i = 5; i <= 10; i++) pose(i / 10, 100, 5);
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { for (let i = 4; i >= 0; i--) pose(Math.min(1, u + i * 0.05), 80); const c = b.com(); log(`u ${u}: рукоять ${b.hand('l').hold.toArray().map(cm).join(' ')}, колени ${legs.map((l) => l.knee.toFixed(0)).join(' и ')}°, не достаёт ${legs.map((l) => l.miss.toFixed(0)).join(' и ')}, центр тяжести ${cm(c.x)} ${cm(c.z)}; ошибки ${e.l.toFixed(1)} и ${e.r.toFixed(1)}, правая довёрнута на ${e.tilt.toFixed(0)}°, мимо ${e.off.toFixed(1)} мм | ${b.text('l')} | ${b.text('r')}; трос до левого предплечья ${cm(clear())} см`); }
    return cycle(b, log, {
      rhythm: tempo([{ id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.5 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.2 }]), pose: (u) => pose(u), grips: 'rl',
      levels: { 'external_oblique@l': 1, 'internal_oblique@r': 1, 'external_oblique@r': 0.6, 'internal_oblique@l': 0.6, rectus_abdominis: 0.6, front_deltoids: 0.4, latissimus_dorsi: 0.3, gluteal: 0.25, quadriceps: 0.2 },
      gear: (_, t) => [{ kind: 'onecable', ...post, rope: ropeOf(post, t.gripL) }],
    });
  },

  // Гантель в правой руке, левая кисть на поясе: наклоняется только корпус, таз стоит
  'dumbbell-side-bend': (fig, log) => {
    const b = stand(new Body(fig, { ...gripFor(fig, KNURL, 8, log), slant: 8 }), { feet: { x: 0.15, z: 0, yaw: 10 }, hip: 0.868, lean: 1, spine: 0, neck: 0, load: [[0.16, V(0, 0.6, 0.03)]] }, log);
    onWaist(b, log);
    const hip = b.hips(), wrist = b.joint('hand_l'), q = new THREE.Quaternion().setFromRotationMatrix(b.world()[b.id('hand_l')]), way = [-24, 27], share = [0.7, 1.1, 1.2, 1.1, 0.9], leg = b.patch('бедро сбоку', /^(thigh|pelvis)(_ease\d)?(_r)?$/), skinX = (y) => { const P = b.surface(leg); let m = 0; for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i + 1] - y) < 0.09 && P[i] < 0) m = Math.max(m, -P[i]); return m; };
    // s: наклон корпуса, ° (минус — к гантели)
    let e, hold, last = null;
    const pose = (u, iters = 40) => {
      const s = lerp(...way, u);
      b.spine = { flexion: 0, side_bend: share.map((k) => k * s / 5) }; b.neck = { flexion: 0, side_bend: s * 0.05 };
      Object.assign(b.arm.r, { protraction: 2, elevation: lerp(-6, -2, u) });
      const x = -s * 0.0007; // таз чуть уходит навстречу, чтобы вес остался над стопами
      b.hipsAt(hip.clone().add(V(x, 0, 0))); b.steps({ x: 0.15, z: 0, yaw: 10 });
      const sh = b.joint('upper_arm_r'), y = last ?? sh.y - 0.58, out = Math.max(skinX(y) + 0.076, -sh.x - 0.01);
      hold = b.reach('r', (h) => [(h.hold.x + out) * 1000, (h.hold.z - sh.z - 0.015) * 1000, (h.a.elbow - 8) * 3, along(h.dir, V(0, 0, -1)), elbowTo(h, V(-0.35, 0, -1), 120)], { iters, stiff: 2, lim: { hand: [-30, 30] } });
      last = b.hand('r').hold.y;
      e = planted(b, 'l', { p: wrist.clone().add(V(x, 0, 0)), q, pole: V(1, 0.05, -0.35), wrist: -60, rest: (h) => (h.a.supination - (u < 0.5 ? lerp(-46, -64, u * 2) : lerp(-64, -88, u * 2 - 1))) * 4 }, { iters }); // предплечье поворачивается ровно, без рывков
      return {};
    };
    b.setArm('r', { flexion: 2, abduction: 8, elbow: 10, supination: -85 });
    for (let i = 0; i < 4; i++) pose(0.5, 120);
    for (let i = 5; i >= 0; i--) pose(i / 10);
    for (const u of [0, 0.5, 1]) { for (let i = 0; i < 6; i++) pose(Math.max(0, u - 0.25 + i * 0.05)); const h = b.hand('r'), c = b.com([[0.16, h.hold]]); log(`u ${u}: плечи ${b.joint('upper_arm_r').toArray().map(cm).join(' ')} | ${b.joint('upper_arm_l').toArray().map(cm).join(' ')}, гантель ${h.hold.toArray().map(cm).join(' ')} (кожа ${cm(skinX(h.hold.y))}), ошибка ${hold.error.toFixed(1)}, ${b.text()}, центр тяжести ${cm(c.x)} ${cm(c.z)}; левая кисть: ошибка ${e.error.toFixed(1)}, довёрнута ${e.tilt.toFixed(0)}°, ${b.text('l')}`); }
    return cycle(b, log, {
      rhythm: tempo([{ id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.6 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.1 }]), pose: (u) => pose(u), grips: 'r',
      levels: { 'external_oblique@l': 1, 'internal_oblique@l': 1, 'external_oblique@r': 0.4, 'internal_oblique@r': 0.4, lower_back: 0.35, rectus_abdominis: 0.3, 'forearm@r': 0.25 },
      gear: (frames) => [{ kind: 'dumbbells', kg: 12, r: KNURL, only: 'r', spin: b.upright('r', frames[0].world) }],
    });
  },

  // Живот и таз на мяче, носки в полу, блин прижат ладонями к груди: корпус поднимается до одной линии с ногами
  'ball-back-extension': (fig, log) => {
    const b = new Body(fig), C = ballAt(), F = front(b), H = openHand(fig, { spread: 0, curl: [1, 2, 2] }), kg = 5, [R, W] = [0.115, 0.024];
    dress(b, H);
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 6, elevation: -2 });
    // где блин лежит на груди: считается стоя, дальше он едет вместе с ней
    const chest = b.id('spine_05'), zone = b.patch('под блином', /^(spine|clavicle|scapula)/, (p, n) => n[2] > 0 && Math.hypot(p[0], p[1] - 1.225) < R), P = b.surface(zone), w0 = b.world()[chest].clone();
    const plane = (t) => { const n = V(0, Math.sin(rad(t)), Math.cos(rad(t))); let hi = -Infinity, lo = -Infinity; for (let i = 0; i < P.length; i += 3) { const d = P[i + 1] * n.y + P[i + 2] * n.z; if (P[i + 1] > 1.26) hi = Math.max(hi, d); if (P[i + 1] < 1.21) lo = Math.max(lo, d); } return { n, hi, lo }; };
    const tilt = root((t) => { const { hi, lo } = plane(t); return (hi - lo) * 1000; }, 5, 12, 1e-2), { n, hi } = plane(tilt), up = V(0, n.z, -n.y);
    const c = up.clone().multiplyScalar(V(0, 1.225, 0.1).dot(up)).addScaledVector(n, hi - 0.005 + W / 2);
    const inv = w0.invert(), disc = { p: c.clone().applyMatrix4(inv), m: new THREE.Matrix4().makeBasis(n, up, n.clone().cross(up)) };
    const face = c.clone().addScaledVector(n, W / 2 + H.lift - 0.001), hand = { p: face.addScaledVector(up, -0.055).add(V(-0.125, 0, 0)).applyMatrix4(inv), q: H.turn(n, V(0.75, 0, 0).add(up)) }, turnOf = (m) => new THREE.Quaternion().setFromRotationMatrix(m), back = turnOf(inv);
    log(`блин: наклон ${tilt.toFixed(1)}°, середина ${c.toArray().map(cm).join(' ')}`);
    const toe = tiptoe(fig, { x: 0.13, z: -0.71, yaw: 4 }), foot = toe.on(58), body = b.patch('на мяче', /^(pelvis|spine|thigh)/, (p, k) => k[2] > 0.2 && p[1] > 0.6 && p[1] < 1.3), long = 0.8185;
    const low = { pitch: 75, spine: [1, 3, 4, 3, 2], neck: 2 }, high = { pitch: 58, spine: [-3, -3, -3, -2, -1], neck: -2 };
    b.pitch = high.pitch; b.spine = { flexion: high.spine };
    b.hipsAt(V(0, C.y + 0.44, -0.1));
    let e, legs, hands;
    const pose = (u, iters = 40) => {
      b.pitch = lerp(low.pitch, high.pitch, u); b.spine = { flexion: mix(low.spine, high.spine, u) }; b.neck = { flexion: lerp(low.neck, high.neck, u) };
      const r = minimize([b.shift.y * 100, b.shift.z * 100], (x) => { b.shift.y = x[0] / 100; b.shift.z = x[1] / 100; return [(toBall(b, body, C) + 0.026) * 1000, (b.joint('thigh_r').distanceTo(foot.p) - long) * 1000]; }, [], { h: 1e-2, iters: 25 });
      [b.shift.y, b.shift.z] = r.x.map((v) => v / 100); e = Math.sqrt(r.cost);
      legs = b.legTo('r', { ...foot, pole: V(-0.05, -1, 0.6) }); b.mirror('r', ['leg']);
      const m = b.world()[chest], q = turnOf(m).multiply(back);
      hands = planted(b, 'r', { p: hand.p.clone().applyMatrix4(m), q: q.clone().multiply(hand.q), pole: V(-1, -0.9, -0.25).applyQuaternion(q), wrist: -50 }, { iters }); b.mirror('r', ['arm']);
      const dq = q.multiply(turnOf(disc.m));
      return { tracks: { ball: ballTrack(C), plate: [...disc.p.clone().applyMatrix4(m).toArray().map((v) => round(v)), ...dq.toArray().map((v) => round(v, 1e5))] } };
    };
    // сколько от блина до мяча: внизу он не должен в него упираться
    const gap = () => { const m = b.world()[chest].clone().multiply(disc.m), x = V(1, 0, 0).transformDirection(m), d = C.clone().sub(disc.p.clone().applyMatrix4(b.world()[chest])), a = d.dot(x), q = d.clone().addScaledVector(x, -a); return Math.hypot(Math.max(0, Math.abs(a) - W / 2), Math.max(0, q.length() - R)) - BALL.r; };
    b.setArm('r', { flexion: 30, abduction: 30, elbow: 125, supination: -90 });
    for (let i = 0; i < 4; i++) pose(1, 120);
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { pose(u, 80); const h = b.joint('thigh_r'); log(`u ${u}: подбор ${e.toFixed(1)}, колено ${legs.knee.toFixed(1)}°, ноги под ${deg(Math.atan2(h.y - foot.p.y, h.z - foot.p.z)).toFixed(0)}° к полу, грудь ${(90 - b.pitch - sum(b.spine.flexion)).toFixed(0)}°, таз ${b.hips().toArray().map(cm).join(' ')}, до мяча: таз ${(toBall(b, F.lap, C) * 1000).toFixed(0)}, живот ${(toBall(b, F.belly, C) * 1000).toFixed(0)}, грудь ${(toBall(b, F.chest, C) * 1000).toFixed(0)} мм, блин ${(gap() * 1000).toFixed(0)}, кисти: ошибка ${hands.error.toFixed(1)}, довёрнуты на ${hands.tilt.toFixed(0)}°, ${b.text()}`); }
    return cycle(b, log, { rhythm: fromTop(0.8, 2, 0.4, 1.5), pose: (u) => pose(u), levels: { lower_back: 1, gluteal: 0.6, hamstring: 0.5, latissimus_dorsi: 0.2 }, gear: () => [ballGear, { kind: 'oneplate', kg }] });
  },

  // Локти на подушке рычага, стопы под валиком: корпус скручивается вперёд, ноги одновременно поднимаются
  'crunch-machine': (fig, log) => {
    const seat = { top: 0.5, width: 0.3, thick: 0.07, tilt: 86, back: 0.52, seat: 0.36, rise: 0 }, r = 0.0165, b = new Body(fig, { ...gripFor(fig, r, 6, log), slant: 6 }), sink = { hips: 0.012, back: 0.008, seat: 0.02 };
    const low = { spine: [0, 0, 0, 1, 1], neck: -3 }, top = { spine: [6, 9, 11, 10, 8], neck: 4 }, rise = 18;
    const legs = (u) => SIDES.forEach((s) => air(b, s, { thigh: 1 + rise * u, shin: -88 + rise * u, x: 0.115, point: 4, out: 0.06, yaw: 6 }));
    b.spine = { flexion: low.spine };
    for (let i = 0; i < 4; i++) { b.lie({ top: seat.top, width: seat.width, sink, tilt: seat.tilt, seat: seat.rise, head: low.neck }); legs(0); }
    const pitch = b.pitch, hip = b.hips(), z = round(b.hinge), chest = b.id('spine_05');
    const trunk = (u) => { b.pitch = pitch; b.spine = { flexion: mix(low.spine, top.spine, u) }; b.neck = { flexion: lerp(low.neck, top.neck, u) }; b.hipsAt(hip); legs(u); for (const s of SIDES) Object.assign(b.arm[s], { protraction: 8, elevation: 0 }); };
    // ось верхнего рычага — точка, вокруг которой поворачивается грудь
    const at = (u) => { trunk(u); return b.world()[chest].clone(); }, m0 = at(0), m1 = at(1), full = rad(sum(top.spine) - sum(low.spine)), p0 = V(0, 0, 0).setFromMatrixPosition(m0), p1 = V(0, 0, 0).setFromMatrixPosition(m1);
    const mid = p0.clone().add(p1).multiplyScalar(0.5), d = p1.clone().sub(p0), axle = mid.add(V(0, -d.z, d.y).multiplyScalar(0.5 / Math.tan(full / 2)));
    const spin = (v, a) => V(v.x, v.y * Math.cos(a) - v.z * Math.sin(a), v.y * Math.sin(a) + v.z * Math.cos(a));
    log(`ось рычага ${axle.toArray().map(cm).join(' ')}, ось ног ${hip.toArray().map(cm).join(' ')}, поворот ${deg(full).toFixed(0)}°, плечи ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}`);
    // рука у рукояти: плечо вперёд, предплечье вверх; по ней ставятся рукоять и подушка
    trunk(0);
    const u0 = V(-0.12, -0.08, 1).normalize();
    b.aim('r', { u: u0, m: Y, bend: 88, twist: 0 });
    let e;
    for (let i = 0; i < 3; i++) e = b.reach('r', (h) => [along(h.elbow.clone().sub(h.shoulder).normalize(), u0, 60), along(h.wrist.clone().sub(h.elbow).normalize(), V(0.03, 1, -0.05).normalize(), 60), along(h.dir, V(0, 0, 1))], { iters: 100, stiff: 2, lim: { hand: [-32, 32] } });
    b.mirror('r', ['arm']);
    const free = b.hand('r'), hold = V(round(free.hold.x), round(free.hold.y), round(free.hold.z)).sub(axle), spot = (u) => spin(hold, full * u).add(axle);
    const zp = free.elbow.z - 0.055, arm = b.patch('трицепс', /^(upper_arm|forearm)(_ease\d)?_r/), A = b.surface(arm);
    let under = Infinity;
    for (let i = 0; i < A.length; i += 3) if (Math.abs(A[i + 2] - zp) < 0.055) under = Math.min(under, A[i + 1]);
    const pad = [under + 0.008 - axle.y, zp - axle.z];
    // валик на подъёме стоп: касается голени и стопы спереди
    const ankle = b.joint('foot_r'), S = b.surface(b.patch('подъём', /^(shin|foot|toes)(_ease\d)?_r/)), rr = 0.045, fits = (y, zz) => toLine(S, V(-0.2, y, zz), V(-0.03, y, zz)).gap;
    let roll = null;
    for (let y = ankle.y + 0.16; y > ankle.y - 0.02 && !roll; y -= 0.002) { let zz = ankle.z + 0.2; while (zz > ankle.z && fits(y, zz) > rr - 0.006) zz -= 0.002; const low1 = fits(y - 0.004, zz); if (low1 < rr - 0.0075 || y < ankle.y + 0.05) roll = V(0, y, zz); }
    const roller = [round(roll.y - hip.y), round(roll.z - hip.z)];
    log(`рука: ошибка ${e.error.toFixed(1)}, рукоять ${free.hold.toArray().map(cm).join(' ')}, локоть ${free.elbow.toArray().map(cm).join(' ')}, подушка под ним ${cm(under)}; голеностоп ${ankle.toArray().map(cm).join(' ')}, валик ${roll.toArray().map(cm).join(' ')}`);
    const pole = (u) => spin(V(-0.25, -0.6, 1), full * u);
    let err = 0;
    const pose = (u, iters = 40) => {
      trunk(u);
      const p = spot(u), g = b.reach('r', (h) => [at3(h.hold, p), along(h.dir, spin(V(0, 0, 1), full * u)), elbowTo(h, pole(u), 100)], { iters, stiff: 2, lim: { hand: [-32, 32] } });
      err = Math.max(err, g.error); b.mirror('r', ['arm']);
      return { at: { r: p }, tracks: { lever: round(full * u, 1e5), legs: [round(rad(rise) * u, 1e5)] } };
    };
    for (let i = 0; i <= 10; i++) {
      pose(i / 10);
      if (i % 5) continue;
      const Q = b.surface(arm), a = full * i / 10; let g = Infinity;
      for (let k = 0; k < Q.length; k += 3) { const v = spin(V(Q[k], Q[k + 1], Q[k + 2]).sub(axle), -a); if (Math.abs(v.z - pad[1]) < 0.06) g = Math.min(g, v.y - pad[0]); }
      log(`u ${i / 10}: ошибка ${err.toFixed(1)}, рука до подушки ${(g * 1000).toFixed(0)} мм, плечи ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}, голова ${b.joint('head').toArray().map(cm).join(' ')}, ${b.text()}`);
    }
    return cycle(b, log, {
      rhythm: fromTop(0.8, 2.1, 0.3, 1.5), pose: (u) => pose(u), levels: { ...ABS, iliacus: 0.45, psoas_major: 0.45, rectus_femoris: 0.35 },
      gear: () => [{ kind: 'crunchmachine', seat: { ...seat, z }, axle: [round(axle.y), round(axle.z)], hip: [round(hip.y), round(hip.z)], hand: [round(-hold.x), round(hold.y), round(hold.z)], pad: pad.map((v) => round(v)), roller, r }],
    });
  },
};
