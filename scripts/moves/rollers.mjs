// Валик для массажа: икры, верх спины, прогиб в грудном отделе, ягодицы, широчайшие.
import * as THREE from 'three';
import { V, lerp, rad, tempo } from './lib/kit.mjs';
import { Body, SIDES, X, Y, at, cm, elbowTo, facing, flipQ, xyz } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { dress, openHand, planted } from './lib/hands.mjs';
import { span } from './lib/pushups.mjs';
import { footTurn } from './lib/asana-pose.mjs';
import { LOOSE, crossArms } from './lib/posterior-arms.mjs';
import { Shell, drape, into, keep, legShell } from './lib/stretch2-skin.mjs';
import { F, ROLL, SHORT, SLOW, bisect, lift, mat, mix, rolled, table, where } from './lib/rollers.mjs';

export const moves = {
  // Сидя, руки сзади, таз на весу: валик катится под голенями от лодыжек почти до колен
  'roll-calves': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 3 }, log), yaw = rad(-13), p = V(-0.2, F + H.lift, 0), q = H.turn(Y, V(-Math.sin(yaw), 0, Math.cos(yaw))), pole = V(-0.3, 0, -1);
    dress(b, H);
    const calf = b.patch('икры', /^(shin|foot)/), OFF = [-0.34, 0.02], HIP = 0.215, start = 0.9;
    const roller = (u) => start + (lerp(...OFF, u) - OFF[1]) / 2;
    // u = 1 — таз у стоп, валик под коленями; 0 — таз отъехал назад, валик у лодыжек
    const trunk = (u) => {
      const z = lerp(...OFF, u);
      b.spine = { flexion: [3, 3, 2, 2, 1] }; b.neck = { flexion: lerp(9, 6, u) };
      for (const s of SIDES) Object.assign(b.arm[s], { protraction: -8, elevation: -3 });
      const w = p.x - b.joint('upper_arm_r').x, y = p.y + Math.sqrt(span(6) ** 2 - z * z - w * w);
      b.pitch = bisect((k) => { b.pitch = k; return b.joint('upper_arm_r').y - b.hips().y - (y - HIP); }, -85, -5);
      const S = b.joint('upper_arm_r'); b.shift.y += y - S.y; b.shift.z += z - S.z;
    };
    const legs = (k) => { for (const s of SIDES) b.leg[s] = { thigh: { flexion: k, abduction: 1, rotation: 2 }, shin: { flexion: 4 }, foot: { dorsiflexion: -14 }, toes: {} }; };
    // плечевой сустав сдвигается за рукой, поэтому корпус и руки ставятся по очереди
    const arms = (u, iters, n = 2) => { let r; for (let i = 0; i < n; i++) { trunk(u); r = planted(b, 'r', { p, q, pole, wrist: -60, rest: (h) => (h.a.supination + 172) * 0.3 }, { iters }); b.mirror('r', ['arm']); } trunk(u); return r; };
    b.pitch = -50; b.shift.set(0, 0.2, 0); trunk(1); b.aimAt('r', p, pole, -76); arms(1, 80, 6);
    const rise = table(12, (t) => { const u = 1 - t; arms(u, 60, 3); return [bisect((k) => { legs(k); return -lift(b, calf, roller(u)); }, 20, 80)]; });
    const pose = (u, iters) => { const r = arms(u, iters); legs(rise(1 - u)[0]); return r; };
    for (const u of [1, 0.5, 0]) { const r = pose(u, 80), z = roller(u); log(`u ${u}: корпус ${b.pitch.toFixed(0)}°, колено z ${b.joint('shin_r').z.toFixed(3)}, голеностоп ${xyz(b.joint('foot_r'))}, валик ${z.toFixed(3)}; ошибка ${r.error.toFixed(1)}, кисть довёрнута ${r.tilt.toFixed(0)}°, ${b.text()}; ${where(b, z)}`); }
    return cycle(b, log, { rhythm: SLOW, pose: (u) => { pose(u, 30); return { tracks: rolled(roller(u)) }; }, levels: { calves: 1, soleus: 0.7, triceps: 0.25 }, gear: () => [ROLL, mat(0.42, 1.6)] });
  },

  // Лёжа лопатками на валике, руки скрещены, таз на весу: ноги толкают тело, валик катится от лопаток к середине спины
  'roll-upper-back': (fig, log) => {
    const b = new Body(fig), back = b.patch('спина', /^(spine|scapula|clavicle|pelvis)/), SPINE = [2, 2, 1, 1, 2];
    b.spine = { flexion: SPINE };
    crossArms(fig, b, { girdle: { protraction: 16, elevation: 0 }, hands: { under: { wrist: [0.03, 1.23, 0.275], palm: [0.12, -0.25, -0.96], pole: [-0.5, -1, 0.5] }, over: { wrist: [0.05, 1.255, 0.322], palm: [-0.35, -0.38, -0.88], pole: [-0.5, -1, 0.7] } } }, log);
    b.neck = { flexion: [6, 7, 7] };
    const foot = { x: 0.12, z: 0.86, yaw: 6, y: F, pole: V(-0.1, 1, 0.5) }, TRAVEL = 0.15, roller = (u) => (u - 0.5) * TRAVEL;
    // u = 1 — тело у стоп, валик у верха лопаток; 0 — тело уехало к голове, валик под серединой спины
    const place = (u) => { b.pitch = lerp(-92, -94, u); b.shift.z += lerp(0.04 - 2 * TRAVEL, 0.04, u) - b.joint('upper_arm_r').z; };
    const high = table(12, (u) => { place(u); return [b.shift.y + lift(b, back, roller(u))]; });
    const pose = (u) => { place(u); b.shift.y = high(u)[0]; return b.steps(foot); };
    for (const u of [1, 0.5, 0]) { const l = pose(u); log(`u ${u}: таз ${xyz(b.hips())}, плечо ${xyz(b.joint('upper_arm_r'))}, валик ${roller(u).toFixed(3)}, колено ${l[0].knee.toFixed(0)}°, не достаёт ${l[0].miss.toFixed(1)}; ${where(b, roller(u))}`); }
    return cycle(b, log, { rhythm: SLOW, pose: (u) => { pose(u); return { tracks: rolled(roller(u)) }; }, levels: { trapezius_middle: 1, trapezius_lower: 1, rhomboids: 1 }, gear: () => [ROLL, mat(0.2)] });
  },

  // Ягодицы на коврике, валик под лопатками стоит на месте, ладони держат голову: грудной отдел разгибается через валик
  'thoracic-roller-extension': (fig, log) => {
    const b = new Body(fig), back = b.patch('спина', /^(spine|scapula|clavicle)/), seat = b.patch('таз сзади', /^(pelvis|thigh)/, (p) => p[1] > 0.66 && p[1] < 1.0), Z0 = 0, foot = { x: 0.13, z: 0.88, yaw: 7, y: F, pole: V(-0.1, 1, 0.5) };
    const RHYTHM = tempo([{ id: 'top', dur: 0.9 }, { id: 'down', dur: 2 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 2.2 }]);
    // u = 1 — прогиб назад, 0 — спина чуть округлена
    const shape = (u) => {
      b.spine = { flexion: mix([3, 4, 5, 6, 6], [0, -2, -7, -9, -8], u) }; b.neck = { flexion: mix([6, 5, 4], [2, 1, 0], u) };
      for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(4, -10, u), elevation: lerp(4, 3, u) });
    };
    const settle = (u) => { // таз на коврике, лопатки на валике
      shape(u);
      const y = () => { b.hipsAt(V(0, 0.1, 0.36)); for (let i = 0; i < 2; i++) { b.steps(foot); b.shift.y -= b.gap(seat, Y, F) + 0.008; } };
      const k = bisect((a) => { b.pitch = a; y(); return -lift(b, back, Z0); }, -89, -35);
      b.pitch = k; y();
      return [b.pitch, b.shift.y, b.shift.z];
    };
    const lying = table(8, settle), body = (u) => { shape(u); const [a, y, z] = lying(u); b.pitch = a; b.shift.set(0, y, z); return b.steps(foot); };
    for (const u of [0, 1]) { const l = body(u); log(`u ${u}: корпус ${b.pitch.toFixed(1)}°, таз ${xyz(b.hips())}, плечо ${xyz(b.joint('upper_arm_r'))}, голова ${xyz(b.joint('head'))}, колено ${l[0].knee.toFixed(0)}°, ${where(b, Z0)}`); }
    // ладони на затылке, кончики пальцев встречаются посередине; кисти ходят вместе с головой
    body(0);
    const w = b.world(), hj = b.joint('head', w), up = V(0, 1, 0).transformDirection(w[b.id('head')]), rear = V(0, 0, -1).transformDirection(w[b.id('head')]), a = rad(65), tilt = rad(4);
    const shell = new Shell({ a: hj, d: up, e: rear, from: -0.06, to: 0.24 }).add(fig, b.patch('head skin', /^(head|neck_0\d)$/), w).done();
    const out = rear.clone().multiplyScalar(Math.cos(a)).addScaledVector(X, -Math.sin(a)), along = rear.clone().multiplyScalar(Math.sin(a)).addScaledVector(X, Math.cos(a));
    const hold = drape(b, 'r', shell, { at: { s: 0.075, out }, dir: along.multiplyScalar(Math.cos(tilt)).addScaledVector(up, Math.sin(tilt)), name: 'кисть на затылке' }, log), grab = keep(b, 'head', hold, w);
    b.fingers.r = hold.fingers; b.fingers.l = hold.fingers;
    const arms = (u) => {
      const { p, q } = grab(), m = b.world()[b.id('spine_05')], pole = V(-1, lerp(0.05, 0.25, u), lerp(0.75, 0.25, u)).transformDirection(m);
      const r = b.reach('r', (h) => [at(h.wrist, p), facing(h.m, q, 14), elbowTo(h, pole, 60)], { wrist: 0, lim: { hand: [-65, 50] } }), miss = b.joint('hand_r').distanceTo(p) * 1000, tilt = b.plant('r', q);
      b.mirror('r', ['arm']);
      return `не достаёт ${miss.toFixed(1)} мм, довёрнута на ${tilt.toFixed(0)}°, локоть ${xyz(b.joint('forearm_r'))}, ${b.text()}`;
    };
    body(0); b.aimAt('r', grab().p, V(-1, 0.05, 0.75).transformDirection(b.world()[b.id('spine_05')]), -90);
    for (const u of [0, 0.5, 1]) { body(u); log(`u ${u}: ${arms(u)}; ${where(b, Z0)}`); }
    return cycle(b, log, { rhythm: RHYTHM, pose: (u) => { body(u); arms(u); return { tracks: rolled(Z0) }; }, levels: { trapezius_middle: 1, trapezius_lower: 1, rhomboids: 0.8, erector_spinae: 0.8 }, gear: () => [ROLL, mat(0.2)] });
  },

  // На правой ягодице: правая лодыжка на левом колене, корпус завален вправо, правая рука сзади на полу, левая лежит на бедре
  'roll-glutes': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 3 }, log), LEAN = [14, 23], PITCH = -51, TRAVEL = 0.075;
    b.fingers.r = H.fingers;
    const seat = b.patch('ягодица', /^(pelvis|spine_01|thigh)/), foot = { x: 0.1, z: 0.5, yaw: 4, y: F, pole: V(0.06, 1, 0.5) };
    // u = 1 — таз ближе к стопе, валик под верхом ягодицы; 0 — дальше, валик ближе к бедру
    const roller = (u) => (u - 0.5) * TRAVEL, hipZ = (u) => (u - 0.5) * TRAVEL * 2 + 0.012;
    let ankle = null;
    const cross = () => { // правая лодыжка лежит на левом бедре у колена и ходит вместе с ним
      const m = b.world()[b.id('thigh_l')], l = b.legTo('r', { p: ankle.p.clone().applyMatrix4(m), q: new THREE.Quaternion(), pole: ankle.pole.clone().transformDirection(m) });
      b.leg.r.foot = { dorsiflexion: 6 }; b.leg.r.toes = {};
      return l;
    };
    const shape = (u) => {
      b.roll = -lerp(...LEAN, u); b.pitch = PITCH; b.spine = { flexion: [3, 3, 2, 2, 1], side_bend: [1, 1, 1, 1, 0] }; b.neck = { flexion: 8, side_bend: 3 };
      Object.assign(b.arm.r, { protraction: -8, elevation: -2 }); Object.assign(b.arm.l, { protraction: 6, elevation: -2 });
      const h = b.hips(); b.shift.x -= h.x; b.shift.z += hipZ(u) - h.z;
    };
    const legs = () => { const l = b.step('l', foot); if (ankle) cross(); return l; };
    const settle = () => {
      const w = b.world(), hip = b.joint('thigh_l', w), knee = b.joint('shin_l', w), th = knee.clone().sub(hip), L = th.length(), inv = w[b.id('thigh_l')].clone().invert();
      th.normalize();
      const front = b.joint('foot_l', w).sub(knee).negate(); front.addScaledVector(th, -front.dot(th)).normalize();
      const out = X.clone().addScaledVector(th, -th.x).addScaledVector(front, -front.x).normalize(), shell = legShell(b, 'l', { face: front, world: w }), lower = b.patch('низ голени r', /^(shin_r|foot_r)$/, (p) => p[1] < 0.12), v = V(0, 0, 0);
      const put = (h) => { ankle = { p: hip.clone().addScaledVector(th, 0.88 * L).addScaledVector(front, h).applyMatrix4(inv), pole: out.clone().negate().addScaledVector(front, 0.15).transformDirection(inv) }; return cross(); };
      const h = bisect((k) => { put(k); const P = b.surface(lower); let m = Infinity; for (let i = 0; i < P.length; i += 3) m = Math.min(m, shell.gap(v.set(P[i], P[i + 1], P[i + 2]))); return m + 0.003; }, 0.05, 0.16), l = put(h);
      log(`лодыжка на бедре: ${cm(h)} см от его оси, колено ${l.knee.toFixed(0)}°`);
    };
    b.shift.y = -0.6; shape(0.5);
    for (let i = 0; i < 4; i++) { b.leg.r = { thigh: { flexion: 95, abduction: 30, rotation: 40 }, shin: { flexion: 100 }, foot: {}, toes: {} }; ankle = null; legs(); settle(); b.shift.y += lift(b, seat, roller(0.5)); }
    const high = table(12, (u) => { shape(u); for (let i = 0; i < 4; i++) { legs(); b.shift.y += lift(b, seat, roller(u)); } return [b.shift.y]; });
    const body = (u) => { shape(u); b.shift.y = high(u)[0]; return legs(); };
    body(0.5);
    const S = b.joint('upper_arm_r'), yaw = rad(-13), p = V(S.x - 0.03, F + H.lift, S.z - 0.03), q = H.turn(Y, V(-Math.sin(yaw), 0, Math.cos(yaw))), pole = V(-0.3, 0, -1);
    b.aimAt('r', p, pole, -76);
    // левая ладонь лежит на своём бедре
    const w = b.world(), hip = b.joint('thigh_l', w), th = b.joint('shin_l', w).sub(hip), L = th.length(); th.normalize();
    const front = b.joint('foot_l', w).sub(b.joint('shin_l', w)).negate(); front.addScaledVector(th, -front.dot(th)).normalize();
    const hold = drape(b, 'l', legShell(b, 'l', { face: front, world: w }), { at: { s: 0.4 * L, out: front.clone().addScaledVector(X, 0.35) }, dir: th.clone().addScaledVector(X, -0.6), name: 'левая на бедре' }, log), grab = keep(b, 'thigh_l', hold, w), side = V(1, 0.1, -0.3);
    b.fingers.l = hold.fingers; b.aimAt('l', grab().p, side, -60);
    const arms = (iters) => {
      const r = planted(b, 'r', { p, q, pole, wrist: -60 }, { iters }), g = grab(), l = b.reach('l', (h) => [at(h.wrist, g.p), facing(h.m, g.q, 14), elbowTo(h, side, 60)], { iters, lim: { hand: [-65, 50] } }), miss = b.joint('hand_l').distanceTo(g.p) * 1000;
      return `правая ${r.error.toFixed(1)}, довёрнута ${r.tilt.toFixed(0)}°, ${b.text()} | левая не достаёт ${miss.toFixed(1)}, ${b.text('l')}, довёрнута ${b.plant('l', g.q).toFixed(0)}°`;
    };
    for (const u of [0.5, 0, 0.5, 1]) { const l = body(u); log(`u ${u}: таз ${xyz(b.hips())}, плечо ${xyz(b.joint('upper_arm_r'))} от кисти ${b.joint('upper_arm_r').distanceTo(p).toFixed(3)}, валик ${roller(u).toFixed(3)}, колено ${l.knee.toFixed(0)}°; ${arms(80)}; ${where(b, roller(u))}; левая кисть в правой ноге ${into(b, b.patch('кисть l', /^(hand|index|middle|ring|little|thumb).*_l$/), b.patch('нога r', /^(thigh|shin|foot).*_r$/)).mm.toFixed(0)} мм, предплечье ${into(b, b.patch('предплечье l', /^(forearm|radius).*_l$/), b.patch('нога r', /./)).mm.toFixed(0)} мм`); }
    return cycle(b, log, { rhythm: SLOW, pose: (u) => { body(u); arms(30); return { tracks: rolled(roller(u)) }; }, levels: { 'gluteus_maximus@r': 1, 'gluteus_medius@r': 0.6, 'piriformis@r': 1, 'deep_hip_rotators@r': 0.8 }, gear: () => [ROLL, { ...mat(0.12, 1.4), width: 0.86 }] });
  },

  // На правом боку, головой к −z, лицом к −x: валик под подмышкой, правая рука вытянута, опора на левую ладонь и стопу
  'roll-lats': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 3 }, log), L = openHand(fig, LOOSE), TURN = 18, TRAVEL = 0.12, X0 = 0.09, RX = 0.07;
    b.fingers.r = L.fingers; b.fingers.l = H.fingers;
    const side = b.patch('бок', /^(spine|scapula|clavicle|pelvis|upper_arm(_ease\d)?_r)/), hip = b.patch('таз сбоку', /^(pelvis|thigh)/, (p) => p[1] > 0.6), sole = b.patch('стопа r', /^(foot|toes)_r/);
    // u = 1 — тело у стоп, валик у подмышки; 0 — тело уехало к голове, валик под серединой рёбер
    const roller = (u) => (u - 0.5) * TRAVEL, head = (u) => roller(u) - lerp(0.19, 0.07, u);
    b.yaw = -90; b.pitch = TURN; b.roll = -78;
    const shape = () => {
      b.spine = { flexion: [1, 1, 1, 1, 1], side_bend: [0, 0, 0, -1, -2] }; b.neck = { flexion: 1, side_bend: -2 };
      Object.assign(b.arm.r, { protraction: 8, elevation: 14 }); Object.assign(b.arm.l, { protraction: 22, elevation: 0 });
    };
    const stretch = () => { // правая рука вытянута за голову и чуть вперёд, на весу, большой палец вверх
      const d = V(-0.32, 0.02, -1).normalize(), p = b.joint('upper_arm_r').addScaledVector(d, span(8));
      return planted(b, 'r', { p, q: L.turn(X, d), pole: V(0.3, -0.2, 0), wrist: 0 }, { iters: 40 });
    };
    const lay = (roll, u) => { b.roll = roll; b.shift.z += head(u) - b.joint('upper_arm_r').z; b.shift.x += X0 - b.joint('spine_04').x; b.shift.y += lift(b, side, roller(u)); };
    shape(); b.setArm('r', { flexion: 150, abduction: 20, elbow: 10 }); b.shift.set(X0, 0.2, 0);
    const settle = (u) => { for (let i = 0; i < 3; i++) { lay(b.roll, u); stretch(); } b.roll = bisect((r) => { lay(r, u); return 0.02 - b.gap(hip, Y, F); }, -92, -60); lay(b.roll, u); stretch(); lay(b.roll, u); return [b.roll, b.shift.y, b.shift.x]; };
    for (const s of SIDES) b.leg[s] = { thigh: { flexion: s === 'r' ? 2 : 60, abduction: s === 'r' ? -9 : 0 }, shin: {}, foot: {}, toes: {} };
    settle(1);
    const lying = table(8, (t) => settle(1 - t)), pins = {};
    const body = (u) => {
      const [r, y, x] = lying(1 - u); shape(); b.roll = r; b.shift.y = y; b.shift.x = x; b.shift.z += head(u) - b.joint('upper_arm_r').z;
      const e = stretch(); b.shift.z += head(u) - b.joint('upper_arm_r').z;
      return e;
    };
    body(0.5);
    { const h = b.joint('thigh_l'); pins.q = footTurn(b, 'l', Y, V(-1, 0, 0.35)); pins.p = V(h.x - 0.3, 0.1, h.z + 0.36); for (let i = 0; i < 3; i++) { b.legTo('l', { p: pins.p, q: pins.q, pole: V(-0.7, 1, 0) }); pins.p.y -= b.gap(b.patch('стопа l', /^(foot|toes)_l/), Y, F) + 0.002; } }
    const legs = () => {
      const l = b.legTo('l', { p: pins.p, q: pins.q, pole: V(-0.7, 1, 0) });
      const a = bisect((k) => { b.leg.r = { thigh: { flexion: 2, abduction: k }, shin: { flexion: 5 }, foot: { dorsiflexion: -22 }, toes: {} }; return -b.gap(sole, Y, F) - 0.001; }, -30, 30);
      return `левое колено ${l.knee.toFixed(0)}°, правое бедро ${a.toFixed(1)}°`;
    };
    const mid = b.joint('upper_arm_l'), p = V(RX - SHORT / 2 - 0.07, F + H.lift, mid.z), q = flipQ(H.turn(Y, V(0.05, 0, -1))), pole = V(-0.4, 0.3, 1);
    b.aimAt('l', p, pole, -60);
    const prop = (iters) => planted(b, 'l', { p, q, pole, wrist: -60, rest: (h) => (h.a.supination + 150) * 0.3 }, { iters });
    for (const u of [0.5, 0, 0.5, 1]) { const e = body(u), t = legs(), r = prop(80); log(`u ${u}: наклон ${b.roll.toFixed(1)}, таз ${xyz(b.hips())}, плечи ${xyz(b.joint('upper_arm_r'))} | ${xyz(b.joint('upper_arm_l'))} (до кисти ${b.joint('upper_arm_l').distanceTo(p).toFixed(3)}), валик ${roller(u).toFixed(3)}, ${t}, вытянутая ${e.error.toFixed(1)}/${e.tilt.toFixed(0)}° ${b.text()}, опорная ${r.error.toFixed(1)}/${r.tilt.toFixed(0)}° ${b.text('l')}; ${where(b, roller(u))}`); }
    return cycle(b, log, { rhythm: SLOW, pose: (u) => { body(u); legs(); prop(30); return { tracks: rolled(roller(u), 0, RX) }; }, levels: { 'latissimus_dorsi@r': 1, 'teres_major@r': 0.8, 'serratus_anterior@r': 0.3 }, gear: () => [{ ...ROLL, length: SHORT }, mat(0.42)] });
  },
};
