// Пилатес, третья часть: сидя и лёжа на спине.
import * as THREE from 'three';
import { V, deg, lerp, rad, s5 } from './lib/kit.mjs';
import { Body, SIDES, Y, cm, sign } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { dress, openHand } from './lib/hands.mjs';
import { THUMB, clearance, holdShin, mixHand, upTo } from './lib/pilates-hold.mjs';
import { along, armLine, evenly, glide as even, peel } from './lib/pilates-roll.mjs';
import { CLOSED, POINT, contact, floorReport, hold, lay, layText, leg, legDir, overlap, trunkOf, trunkTo } from './lib/pilates-supine.mjs';
import { cushion, glide, pace, rolling, stretch } from './lib/pilates2-mat.mjs';
import { between, fromShoulder, putArm } from './lib/pilates3-arms.mjs';
import { overhead, pressed } from './lib/pilates3-over.mjs';
import { chestOf, seated } from './lib/pilates3-seat.mjs';
import { minimize, root } from './lib/solve.mjs';
import { air, alongside, backOf, behindEars, lieDown, liftsText, settle } from './lib/supine.mjs';

const TOP = 0.012, mat = (z, length = 1.8, width = 0.74) => ({ kind: 'mat', width, length, thick: TOP, z });
/** Длинная мягкая кисть: пальцы вместе, чуть согнуты, большой палец рядом. */
const longHand = (fig) => openHand(fig, { spread: -4, curl: [[10, 12, 14, 16], [14, 16, 18, 20], [8, 10, 12, 12]], thumb: { thumb_01: { flexion: 0, abduction: -5, rotation: 0 }, thumb_02: { flexion: 10 }, thumb_03: { flexion: 12 } } });

/** Голова и плечи подняты, нижние углы лопаток ещё на коврике. */
const LIFTED = { spine: [2, 5, 11, 16, 17], neck: [8, 8, 7], down: [1, 1, 1, 1, 1, 1, 1, 0.8, 0, 0, 0, 0, 0] };
const CORE = { rectus_abdominis: 1, transversus_abdominis: 1, obliques: 0.5, iliacus: 0.5, psoas_major: 0.5, rectus_femoris: 0.5 };
const turnOf = (m) => new THREE.Quaternion().setFromRotationMatrix(m);
/** «Тюлень»: ладонь лежит снизу под голенью у щиколотки, пальцы выходят наружу. */
const SEAL = { s: 0.31, out: V(-0.2, -1, -0.3), pole: V(-0.4, 0.6, 0.6), turn: 2, slant: 35, tilt: 0.1, stiff: 2, elbow: 60, starts: [-80] };

export const moves = {
  // Таз и прямые ноги стоят на месте, спина округляется сверху вниз, руки вытягиваются вперёд между стопами
  'pilates-spine-stretch': (fig, log) => {
    const b = dress(new Body(fig), longHand(fig)), sit = seated(b, { top: TOP, abduction: 14, rotation: -10 });
    const curl = [12, 15, 16, 16, 15], neck = [9, 9, 8];
    // голова и верх спины начинают, поясница и таз — последними; обратно — в обратном порядке
    const part = [0.5, 0.36, 0.22, 0.1, 0.02].map((a) => glide([[0, 0], [a || 0.01, 0.02], [Math.min(0.98, a + 0.5), 0.98], [1, 1]])), head = glide([[0, 0], [0.45, 0.95], [1, 1]]), tilt = glide([[0, 0], [0.45, 0.05], [1, 1]]);
    const pose = (u) => {
      sit.trunk({ tilt: lerp(0, 9, tilt(u)), spine: { flexion: curl.map((v, i) => v * part[i](u)) }, neck: { flexion: neck.map((v) => v * head(u)) }, arm: { protraction: lerp(2, 15, u), elevation: lerp(-3, 2, u) } });
      const a = rad(lerp(-1, -11, u));
      for (const s of SIDES) stretch(b, s, { line: V(-sign(s) * 0.03, Math.sin(a), Math.cos(a)), m: V(-sign(s) * 0.5, 0.8, 0), twist: lerp(-40, -55, u) });
    };
    log(`ноги: бедро ${sit.thigh.toFixed(1)}°, колено ${sit.knee.toFixed(1)}°`);
    for (const u of [0, 0.5, 1]) { pose(u); log(`u ${u}: плечо ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}, запястье ${b.joint('hand_r').toArray().map(cm).join(' ')}, голеностоп ${b.joint('foot_r').toArray().map(cm).join(' ')}, макушка-пол ${cm(b.gap(b.patch('head', /^head/), Y, TOP))}`); }
    return cycle(b, log, {
      rhythm: pace([{ id: 'top', dur: 0.8 }, { id: 'down', dur: 2.2 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 2.4 }], s5), warm: false,
      levels: { rectus_abdominis: 1, transversus_abdominis: 1, obliques: 0.4, lower_back: 0.6, hamstring: 0.5 }, pose: (u) => void pose(u), gear: () => [mat(0.4, 1.6, 0.86)],
    });
  },

  // Прямая спина поворачивается вокруг своей оси, руки идут вместе с плечами; в конце — второй, чуть больший доворот. Стороны по очереди
  'pilates-spine-twist': (fig, log) => {
    const b = dress(new Body(fig), longHand(fig)), sit = seated(b, { top: TOP, abduction: -1.9, rotation: -15 });
    const pose = (a) => { // a — поворот, ° : плюс — влево
      sit.trunk({ spine: { flexion: [0, 0, 0, -1, -1], rotation: [0.15, 0.19, 0.22, 0.23, 0.21].map((k) => k * a) }, neck: { rotation: 0.09 * a }, arm: { protraction: -3, elevation: -2 } });
      const c = chestOf(b);
      for (const s of SIDES) stretch(b, s, { line: c.x.clone().multiplyScalar(sign(s)).addScaledVector(Y, 0.02).addScaledVector(c.z, 0.12), m: c.z.clone(), twist: 0 });
    };
    pose(0);
    log(`ноги: бедро ${sit.thigh.toFixed(1)}°, колено ${sit.knee.toFixed(1)}°, стопы ${cm(b.joint('foot_r').x)}, плечи ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}`);
    const side = (way, next) => [{ id: 'top', dur: 1.3, way }, { id: 'down', dur: 1.6, way }, { id: 'touch', dur: 0.3, way }, { id: 'up', dur: 1.5, way: next }], rhythm = pace([...side(-1, 1), ...side(1, -1)], s5);
    return cycle(b, log, {
      rhythm, warm: false, levels: { obliques: 1, transversus_abdominis: 0.5, lower_back: 0.5, back_deltoids: 0.25, front_deltoids: 0.25 },
      // дошёл — чуть отпустил — довернулся ещё раз
      pose: (u, t) => { const { id, way, k } = rhythm.now(t); pose(47 * way * u * (id === 'top' ? 1 - 0.16 * Math.sin(Math.PI * k) ** 2 : 1)); },
      gear: () => [mat(0.4, 1.6, 0.74)],
    });
  },

  // Из отвеса прямые ноги уходят за голову, таз и спина отрываются позвонок за позвонком; наверху ноги разводятся, у пола сводятся
  'pilates-rollover': (fig, log) => {
    const b = dress(new Body(fig), openHand(fig, { spread: -3, curl: [0, 1, 2] })), H = openHand(fig, { spread: -3, curl: [0, 1, 2] });
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: -2, elevation: -4 });
    const flat = [0, 2, 3, 1, -3], top = [17, 19, 18, 13, 6], bend = [[0, 0.45], [0.08, 0.58], [0.2, 0.72], [0.34, 0.88], [0.5, 1]].map(([a, c]) => glide([[0, 0], [a || 0.01, 0.01], [c - 0.001, 0.99], [1, 1]]));
    const legs = glide([[0, 90], [0.55, 148], [1, 184]]), chest = glide([[0, -94], [0.6, -94], [1, -101]]);
    const put = overhead(b, { top: TOP, shape: (w) => ({ spine: flat.map((v, i) => lerp(v, top[i], bend[i](w))), chest: chest(w), legs: legs(w) }) }, log);
    put(0);
    const sh = b.joint('upper_arm_r'), arms = pressed(b, H, { top: TOP, x: 0.27, z: sh.z + 0.49 });
    for (const u of [0, 0.5, 1]) { put(u); const r = arms(); log(`u ${u}: кисть мимо ${r.miss.toFixed(1)} мм, довёрнута на ${r.tilt.toFixed(0)}°, рука над ковриком ${r.floor.toFixed(0)} мм, ${b.text()}`); }
    const WIDE = -9, open = (t) => { const { id, k } = rhythm.now(t); return id === 'top' ? s5(k) : id === 'down' ? 1 : id === 'touch' ? 1 - s5(k) : 0; };
    const rhythm = pace([{ id: 'top', dur: 0.9 }, { id: 'down', dur: 3.2 }, { id: 'touch', dur: 0.8 }, { id: 'up', dur: 2.6 }], (k) => even(k, 0.4));
    const res = cycle(b, log, { rhythm, levels: { rectus_abdominis: 1, transversus_abdominis: 0.8, obliques: 0.4, iliacus: 0.3, psoas_major: 0.3, triceps: 0.25, hamstring: 0.25 }, pose: (u, t) => { put(u, lerp(2.8, WIDE, open(t))); arms(); }, gear: () => [mat(-0.2, 1.85)] });
    floorReport(b, res.frames.filter((_, i) => i % 6 === 0), TOP, log);
    return res;
  },

  // Сначала ноги уходят за голову, потом всё тело вытягивается вверх над плечами; вниз — тем же путём, без рывка
  'pilates-jackknife': (fig, log) => {
    const H = openHand(fig, { spread: -3, curl: [0, 1, 2] }), b = dress(new Body(fig), H);
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: -2, elevation: -4 });
    const flat = [0, 2, 3, 1, -3], over = [17, 19, 18, 13, 6], tall = [2, 6, 14, 19, 18], M = 0.6; // M — момент, когда ноги за головой
    const bend = [[0, 0.45], [0.08, 0.58], [0.2, 0.72], [0.34, 0.88], [0.5, 1]].map(([a, c]) => glide([[0, 0], [(a || 0.01) * M, 0.01], [(c - 0.001) * M, 0.99], [M, 1]]));
    const legs = glide([[0, 90], [0.34, 144], [M, 167], [1, 92]]), chest = glide([[0, -94], [0.38, -94], [0.58, -103], [1, -117]]), rise = glide([[0, 0], [M, 0], [1, 1]]);
    const put = overhead(b, { top: TOP, shape: (w) => ({ spine: flat.map((v, i) => lerp(lerp(v, over[i], bend[i](w)), tall[i], rise(w))), chest: chest(w), legs: legs(w) }) }, log);
    put(0);
    const sh = b.joint('upper_arm_r'), arms = pressed(b, H, { top: TOP, x: 0.275, z: sh.z + 0.465 });
    for (const u of [0, 0.3, 0.6, 1]) { put(u); const r = arms(); log(`u ${u}: кисть мимо ${r.miss.toFixed(1)} мм, довёрнута на ${r.tilt.toFixed(0)}°, рука над ковриком ${r.floor.toFixed(0)} мм, ${b.text()}`); }
    // два движения подряд: ноги за голову — и вверх; на переходе ход почти останавливается
    const spots = (from, to) => evenly((k) => { put(lerp(from, to, k)); return [[1, b.hips()], [0.5, b.joint('foot_r')]]; }, { n: 60, ease: 0.42 }), parts = [spots(0, M), spots(M, 1)], inv = (k) => (k < 0.5 ? M * parts[0](k * 2) : lerp(M, 1, parts[1](k * 2 - 1)));
    const rhythm = pace([{ id: 'top', dur: 0.9 }, { id: 'down', dur: 4.2 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 3.4 }]);
    const res = cycle(b, log, { rhythm, levels: { rectus_abdominis: 1, transversus_abdominis: 0.8, obliques: 0.4, gluteal: 0.5, lower_back: 0.4, triceps: 0.3 }, pose: (u) => { put(inv(u)); arms(); }, gear: () => [mat(-0.2, 1.85)] });
    floorReport(b, res.frames.filter((_, i) => i % 6 === 0), TOP, log);
    return res;
  },

  // Прямые ноги вместе рисуют круг: в сторону, вниз, в другую сторону и вверх; поясница и плечи лежат неподвижно
  'pilates-corkscrew': (fig, log) => {
    const b = new Body(fig), HIGH = 90, LOW = 52, SIDE = 17;
    // phi — от верхней точки: сначала вправо; way = −1 — влево
    const legs = (phi, way = 1) => {
      const a = lerp(HIGH, LOW, 0.5 - 0.5 * Math.cos(phi)), side = rad(-SIDE * Math.sin(phi) * way), d = V(Math.sin(side), Math.cos(side) * Math.sin(rad(a)), Math.cos(side) * Math.cos(rad(a))), front = V(0, Math.cos(rad(a)), -Math.sin(rad(a)));
      for (const s of SIDES) leg(b, s, { dir: d.clone().add(V((s === 'r' ? 1 : -1) * Math.sin(rad(CLOSED.inward)), 0, 0)), bend: 3, pole: front.clone().add(V((s === 'r' ? -1 : 1) * Math.sin(rad(CLOSED.turnout)), 0, 0)) });
    };
    legs(0);
    lieDown(b, TOP, () => legs(0), {}, log);
    log(`ноги вместе, мм за середину: ${JSON.stringify(overlap(b))}`);
    const arms = alongside(b, TOP, {}, log);
    arms();
    // наверху ноги приостанавливаются и меняют направление; повтор начинается с ног, уведённых в сторону
    const TURN = 3.4, REST = 0.4, LAP = TURN + REST, FROM = TURN * 0.27, rhythm = pace([['down', TURN / 2 - FROM], ['up', TURN / 2], ['top', REST], ['down', TURN / 2], ['up', TURN / 2], ['top', REST], ['down', FROM]].map(([id, dur]) => ({ id, dur })));
    const circle = (t) => { const x = (t + FROM) % (2 * LAP), way = x < LAP ? 1 : -1; legs(2 * Math.PI * even(Math.min(1, (x % LAP) / TURN), 0.35), way); };
    const res = cycle(b, log, { rhythm, warm: false, levels: { rectus_abdominis: 1, transversus_abdominis: 0.8, obliques: 0.8, iliacus: 0.5, psoas_major: 0.5, rectus_femoris: 0.4, adductor_longus: 0.3, adductor_magnus: 0.3 }, pose: (_, t) => circle(t), gear: () => [mat(-0.02)] });
    floorReport(b, res.frames.filter((_, i) => i % 6 === 0), TOP, log);
    return res;
  },

  // Таз поднят и не двигается, левая стопа стоит; прямая правая нога идёт к потолку и опускается до уровня колена
  'pilates-shoulder-bridge': (fig, log) => {
    const H = openHand(fig, { spread: 0 }), b = dress(new Body(fig), H), back = b.patch('upper', /^(spine_0[2345]|scapula|clavicle)/, (p, n) => n[2] < -0.2 && p[1] > 1.05), nape = b.patch('nape', /^(head|neck)/, (p, n) => n[2] < -0.1);
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: -2, elevation: -4 });
    const lying = (tilt) => {
      b.pitch = -90 - tilt; b.spine = { flexion: [0, 0, 0, 2, 3] }; b.shift.set(0, 0, 0);
      b.shift.y = TOP - 0.004 - b.gap(back, Y, 0);
      b.neck = { flexion: 0 }; b.neck.flexion = root((k) => { b.neck.flexion = k; return (b.gap(nape, Y, TOP) + 0.003) * 100; }, 0, 5);
      b.shift.z -= b.joint('upper_arm_r').z;
      return b.step('l', { x: 0.085, z: 0.84, y: TOP, yaw: 4 });
    };
    const line = () => { const p = ['upper_arm_l', 'thigh_l', 'shin_l'].map((n) => b.joint(n)), a = p[1].clone().sub(p[0]), c = p[2].clone().sub(p[1]); return deg(Math.atan2(c.y, c.z) - Math.atan2(a.y, a.z)); };
    lying(20);
    const arms = pressed(b, H, { top: TOP, x: 0.29, z: 0.485, toe: -3 });
    let tilt = 22;
    for (let i = 0; i < 3; i++) { tilt = root((x) => { lying(x); return line(); }, tilt, tilt + 2, 1e-3); arms(); }
    const { knee } = lying(tilt), thigh = b.joint('shin_l').sub(b.joint('thigh_l')), low = deg(Math.atan2(thigh.y, thigh.z)), r = arms();
    log(`таз выше плеч на ${tilt.toFixed(1)}°, колено опорной ноги ${knee.toFixed(0)}°, бедро под ${low.toFixed(0)}°, кисть мимо ${r.miss.toFixed(1)} мм, рука над ковриком ${r.floor.toFixed(0)} мм, ${b.text()}`);
    const kick = (u) => { const a = lerp(low, 88, u); leg(b, 'r', { dir: legDir('r', a, 0.6), bend: 4, pole: V(-0.07, Math.cos(rad(a)), -Math.sin(rad(a))) }); };
    return cycle(b, log, {
      rhythm: pace([{ id: 'top', dur: 0.4 }, { id: 'down', dur: 1.9 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.3 }], s5), warm: false,
      levels: { gluteus_maximus: 0.6, 'gluteus_maximus@l': 1, 'gluteus_medius@l': 0.5, 'hamstring@l': 0.8, 'rectus_femoris@r': 0.4, 'iliacus@r': 0.4, 'psoas_major@r': 0.4, transversus_abdominis: 0.5, lower_back: 0.3 }, pose: (u) => kick(u), gear: () => [mat(0.36, 1.74, 0.78)],
    });
  },

  // Плечи всё время подняты; грудь поворачивается к согнутому колену и на миг замирает, другая нога вытягивается под 40°
  'pilates-criss-cross': (fig, log) => {
    const b = new Body(fig), B = backOf(b), KEEP = 0.7, GO = 1.6, HALF = KEEP + GO;
    const at = (t) => { const x = ((t % (2 * HALF)) + 2 * HALF) % (2 * HALF), half = x < HALF ? 0 : 1, k = even(Math.max(0, x - half * HALF - KEEP) / GO, 0.5), d = half ? -1 : 1; return { s: d * (2 * k - 1), c: -d * Math.sin(Math.PI * k) }; };
    const foot = (s, k, c) => air(b, s, { thigh: lerp(40, 122, k), shin: lerp(37, 12, k) + 9 * c, x: 0.068, point: lerp(50, 42, k), out: lerp(0.1, -0.02, k) });
    const legs = (s, c) => { foot('r', (1 - s) / 2, -c); foot('l', (1 + s) / 2, c); };
    const low = lieDown(b, TOP, () => legs(0, 0), {}, log), up = [8, 11, 15, 17, 15], turn = [4, 6, 10, 11, 10], bend = [0, 1, 1, 1, 0];
    const trunk = (s, c) => {
      b.spine = { flexion: low.spine.map((v, i) => lerp(v, up[i], 0.94 + 0.06 * s * s)), rotation: turn.map((v) => v * s), side_bend: bend.map((v) => v * s) };
      b.neck = { flexion: [4, 4, 5], rotation: 3 * s };
      b.arm.r.protraction = 8 * s; b.arm.l.protraction = -8 * s;
      for (let i = 0; i < 2; i++) { settle(b, TOP, [[B.seat, 0.004], [B.loin, 0.002]]); b.hipsAt(V(0, b.hips().y, 0)); legs(s, c); }
    };
    b.pitch = low.pitch; trunk(0, 0);
    const hands = behindEars(b, {}, log), elbow = (k) => V(-1, lerp(0.15, 0.05, (1 + k) / 2), lerp(0, 0.6, ((1 + k) / 2) ** 2));
    const pose = (_, t) => { const { s, c } = at(t); trunk(s, c); return { r: [...hands.put(['r'], { pole: elbow(s) }), ...hands.put(['l'], { pole: elbow(-s) })] }; };
    for (const t of [KEEP + GO / 2, KEEP + GO / 4, 0]) { const { r } = pose(0, t), w = b.world(); log(`${t.toFixed(2)} с: ${liftsText(b, TOP)}; локоть–колено ${cm(b.joint('forearm_l', w).distanceTo(b.joint('shin_r', w)))}, локти над ковриком ${cm(b.joint('forearm_r', w).y)} ${cm(b.joint('forearm_l', w).y)}, кисти мимо ${r.map((x) => x.off.toFixed(2)).join(' ')} мм, довёрнуты на ${r.map((x) => x.tilt.toFixed(0)).join(' ')}°`); }
    const rhythm = pace([{ id: 'hold', dur: KEEP }, { id: 'up', dur: GO }, { id: 'hold', dur: KEEP }, { id: 'up', dur: GO }]);
    const res = cycle(b, log, { rhythm, pose, levels: { obliques: 1, rectus_abdominis: 1, transversus_abdominis: 0.6, iliacus: 0.4, psoas_major: 0.4, rectus_femoris: 0.4 }, gear: () => [mat(0.03)] });
    floorReport(b, res.frames.filter((_, i) => i % 6 === 0), TOP, log);
    return res;
  },

  // Колени у груди, ладони на голенях — и всё тело вытягивается: ноги под 45°, руки за голову; обратно руки идут через стороны
  'pilates-double-leg-stretch': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: -4, curl: [12, 14, 10] }), open = { ...H.fingers, ...THUMB };
    lay(b, { ...LIFTED, top: TOP });
    const base = trunkOf(b), trunk = () => trunkTo(b, base), girdle = (k) => { for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(14, 2, k), elevation: lerp(-2, 9, k) }); };
    // e: 0 — колени у груди, 1 — прямые ноги под 45°
    const legs = (e) => {
      for (const s of SIDES) {
        const th = rad(lerp(126, 46, e)), sh = rad(lerp(2, 43, e)), k = sign(s), p = b.joint('thigh_' + s).add(V(-k * lerp(0.012, 0.04, e), 0.4223 * Math.sin(th) + 0.3995 * Math.sin(sh), 0.4223 * Math.cos(th) + 0.3995 * Math.cos(sh)));
        b.legTo(s, { p, q: b.turn(), pole: V(0.08 * k, 1, -1) });
        b.leg[s].foot = POINT.foot; b.leg[s].toes = POINT.toes;
      }
    };
    trunk(); girdle(0); legs(0);
    log(`корпус: ${layText(b, TOP)}, плечи ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}`);
    const G = holdShin(b, { leg: 'r', s: 0.23, out: V(-0.6, 0.8, 0), pole: V(-1, 0.1, -0.2), turn: 0.4, slant: 20, tilt: 0.4, starts: [60] }, log), LONG = 0.506;
    const free = (a, out, l = LONG) => { const { dir, back, pole } = armLine(a, out); return { d: dir.normalize(), l, q: H.turn(back, dir), pole }; };
    const away = free(143, 7), front = free(72, 16, 0.47), side = { d: V(-1, 0.42, -0.1).normalize(), l: 0.49, q: H.turn(V(-0.35, 1, 0.1), V(-1, 0.42, -0.1)), pole: V(-0.2, 0.2, -1) };
    const arm = (k, e, via, iters) => { // k: 0 — ладонь на голени, 1 — рука за головой
      girdle(k); legs(upTo(e, 0.08));
      const a = fromShoulder(b.joint('upper_arm_r'), { ...G.place(b.world()), pole: V(-1, 0.1, -0.2) });
      legs(e);
      b.fingers.r = b.fingers.l = mixHand(G.fingers, open, Math.min(1, k * 5));
      const r = putArm(b, between(b.joint('upper_arm_r'), a, via, away, k), { iters });
      b.mirror('r', ['arm']);
      return r;
    };
    const rhythm = pace([{ id: 'top', dur: 0.7 }, { id: 'down', dur: 2.4 }, { id: 'touch', dur: 0.7 }, { id: 'up', dur: 1.9 }]);
    let worst = 0;
    const pose = (_, t) => {
      const { id, k } = rhythm.now(t), x = id === 'top' ? 1 : id === 'touch' ? 0 : id === 'up' ? k : 1 - k;
      trunk();
      const r = arm(even(x, 0.45), id === 'down' ? even(Math.max(0, (x - 0.14) / 0.86), 0.5) : even(x, 0.5), id === 'down' ? side : front);
      worst = Math.max(worst, r.miss, r.tilt / 10);
    };
    b.arm.r = G.arm; arm(0, 0, front, 80);
    for (let k = 0.1; k < 1; k += 0.1) arm(k, k, front);
    const res = cycle(b, log, { rhythm, levels: CORE, pose, gear: () => [mat(-0.02, 1.8, 0.7)] });
    log(`запястье от пути или доворот/10: до ${worst.toFixed(1)}`);
    floorReport(b, res.frames.filter((_, i) => i % 6 === 0), TOP, log);
    clearance(b, res.frames, log);
    return res;
  },

  // Скрутиться вверх и округлиться над ногами, вытянуться сидя, потом отклониться и лечь позвонок за позвонком; пальцы у затылка, стопы на себя
  'pilates-neck-pull': (fig, log) => {
    const b = new Body(fig), FOOT = { dorsiflexion: 4 }, TOES = { extension: 4 };
    const { poses } = peel(b, { top: TOP, curve: [11, 14, 15, 14, 12], neck: [8, 8, 7], sit: -3, ...CLOSED }, log);
    // ноги лежат, носки на себя
    along(b, poses, 0);
    const calf = b.patch('calf_r', /^shin(_ease\d)?_r/), heel = b.patch('foot_r', /^(foot|toes)_r/), pole = V(0.17, 1, 0), put = (a, k) => leg(b, 'r', { dir: legDir('r', a, 2.8), bend: k, pole, foot: FOOT, toes: TOES });
    const [a0, k0] = minimize([-2, 5], (x) => { put(...x); return [b.gap(calf, Y, TOP) * 1000 + 4, b.gap(heel, Y, TOP) * 1000 + 3]; }, [[-15, 8], [1, 20]], { h: 0.02, iters: 30 }).x;
    put(a0, k0);
    const lying = { ankle: b.joint('foot_r'), foot: turnOf(b.world()[b.id('foot_r')]), knee: k0, pole };
    const legs = () => { hold(b, lying); b.leg.r.toes = TOES; b.mirror('r', ['leg']); };
    log(`ноги: колено ${k0.toFixed(1)}°, мм за середину: ${JSON.stringify(overlap(b))}`);
    const at = (w) => trunkOf(along(b, poses, w)), over = at(1), tall = { pitch: 0, shift: over.shift.clone(), spine: [0, 0, 0, -1, -1], neck: [0, 0, 0] }, st = (v, a, c) => { const x = Math.min(1, Math.max(0, (v - a) / (c - a))); return x * x * (3 - 2 * x); };
    const sitOn = (keep = 0, y = 0) => { for (let i = 0; i < 3; i++) { legs(); b.shift.y -= contact(b, TOP) + 0.006; } b.shift.y = lerp(b.shift.y, y, keep); legs(); };
    const rise = (v) => { trunkTo(b, over, tall, v); sitOn(); };
    const roll = (v) => { const q = at(0.66 * (1 - st(v, 0.12, 1))), k = st(v, 0, 0.5); trunkTo(b, tall, q, k); sitOn(st(v, 0.3, 0.7), q.shift.y); };
    const curl = (w) => { along(b, poses, w); const y = b.shift.y; sitOn(1 - st(w, 0.8, 1), y); };
    const marks = () => [[1, b.joint('upper_arm_r')], [0.5, b.joint('head')], [0.5, b.joint('spine_03')]], E = { n: 80, ease: 0.35 };
    const ways = { up: evenly((k) => { curl(k); return marks(); }, E), hold: evenly((k) => { rise(k); return marks(); }, E), down: evenly((k) => { roll(k); return marks(); }, E) };
    curl(1);
    const hands = behindEars(b, {}, log), rhythm = pace([{ id: 'top', dur: 0.5 }, { id: 'hold', dur: 1.9 }, { id: 'down', dur: 4 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 3.2 }]);
    let off = 0;
    const pose = (_, t) => {
      const { id, k } = rhythm.now(t);
      if (id === 'top') curl(1); else if (id === 'touch') curl(0); else if (id === 'up') curl(ways.up(k)); else if (id === 'hold') rise(ways.hold(k)); else roll(ways.down(k));
      const [r] = hands.put(['r']); b.mirror('r', ['arm']); off = Math.max(off, r.off, r.tilt);
    };
    const res = cycle(b, log, { rhythm, levels: { ...CORE, lower_back: 0.3 }, pose, gear: () => [mat(0, 1.95, 0.74)] });
    log(`кисти у головы: мимо до ${off.toFixed(2)}`);
    floorReport(b, res.frames.filter((_, i) => i % 6 === 0), TOP, log);
    return res;
  },

  // Мячик с раскрытыми коленями: руки проходят между ног и держат щиколотки снаружи, стопы хлопают друг о друга в равновесии и у лопаток
  'pilates-seal': (fig, log) => {
    const b = new Body(fig), bed = cushion(b, { part: b.patch('back', /^(pelvis|spine|scapula|clavicle|thigh|neck|head|upper_arm)/, (p, n) => n[2] < 0.5 && p[1] > 0.6), top: TOP, volume: 1e-5 });
    b.spine = { flexion: [18, 18, 18, 18, 17] }; b.neck = { flexion: [13, 13, 12] };
    const lean = (p) => { b.pelvis = { flexion: p }; b.shift.set(0, 0, 0); }, SIT = -58;
    // стопы подошвами друг к другу; место голеностопа — в осях таза, поэтому «мячик» катится, не меняя формы
    const w0 = fig.pose({}).world, a0 = fig.joint(w0, 'foot_r'), t0 = fig.joint(w0, 'toes_r'), own = Math.atan2(a0.x - t0.x, t0.z - a0.z), up = rad(32), toe = V(0, Math.sin(up), Math.cos(up)), y = V(-1, 0.12, 0).normalize();
    const Q0 = turnOf(new THREE.Matrix4().makeBasis(y.clone().cross(toe).normalize(), y, toe)).multiply(new THREE.Quaternion().setFromAxisAngle(Y, own));
    lean(SIT);
    const inv = turnOf(b.world()[b.id('pelvis')]).invert(), rel = V(0, 0.05, 0.41).applyQuaternion(inv), qRel = inv.clone().multiply(Q0), poleRel = V(-1.3, 0.7, -0.1).applyQuaternion(inv);
    let shut = 0.06;
    const legs = (gap) => { // gap — на сколько каждая стопа отошла от середины, м
      const P = turnOf(b.world()[b.id('pelvis')]), p = b.hips().add(rel.clone().applyQuaternion(P)); p.x = -(shut + gap);
      const r = b.legTo('r', { p, q: P.clone().multiply(qRel), pole: poleRel.clone().applyQuaternion(P) });
      b.leg.r.toes = { extension: 0 }; b.mirror('r', ['leg']);
      return r;
    };
    const foot = b.patch('foot r', /^(foot|toes)_r/), wide = () => { const P = b.surface(foot); let m = -Infinity; for (let i = 0; i < P.length; i += 3) m = Math.max(m, P[i]); return m; };
    shut = root((x) => { shut = x; legs(0); return (wide() - 0.001) * 100; }, 0.06, 0.07, 1e-3);
    const { knee } = legs(0);
    log(`колено согнуто на ${knee.toFixed(0)}°, колено ${b.joint('shin_r').toArray().map(cm).join(' ')}, голеностоп ${b.joint('foot_r').toArray().map(cm).join(' ')}, плечо ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}, бёдра ${b.hips().toArray().map(cm).join(' ')}`);
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 14, elevation: -2 });
    const G = holdShin(b, { leg: 'r', ...SEAL }, log);
    const arm = (iters) => { const r = putArm(b, { ...G.place(b.world()), pole: SEAL.pole.clone().applyQuaternion(turnOf(b.world()[b.id('pelvis')]).multiply(inv)) }, { iters, k: 15, wrist: 30 }); b.mirror('r', ['arm']); return r; };
    b.fingers.l = b.fingers.r; b.arm.r = G.arm; arm(60);
    const sit = root((p) => { lean(p); return (b.com().z - bed.press().z) * 100; }, SIT, SIT + 4, 0.01), back = -160, OPEN = 0.045;
    const z = rolling(b, bed, (k) => lean(lerp(sit, back, k)));
    let off = 0;
    const pose = (u, gap) => { lean(lerp(back, sit, u)); legs(gap); const r = arm(); off = Math.max(off, r.miss, r.tilt); b.shift.z = z(1 - u); return bed.settle(); };
    const head = b.patch('head', /^(neck|head)/), deep = [1, 0.5, 0].map((u) => `${(pose(u, 0).deep * 1000).toFixed(1)} мм, голова ${cm(b.gap(head, Y, TOP))}, стопы ${cm(b.gap(foot, Y, TOP))} см`);
    log(`в равновесии таз ${sit.toFixed(1)}°; вдавлено и над ковриком: ${deep.join('; ')}`);
    // три хлопка стопами в равновесии и три у лопаток
    const ride = (k) => 1.5 * k ** 2 + k ** 3 - 1.5 * k ** 4, clap = (k) => OPEN * Math.sin(3 * Math.PI * k) ** 2, rhythm = pace([{ id: 'top', dur: 1.6 }, { id: 'down', dur: 1.5, ease: ride }, { id: 'touch', dur: 1.4 }, { id: 'up', dur: 1.5, ease: (k) => 1 - ride(1 - k) }]);
    const res = cycle(b, log, { rhythm, warm: false, levels: { ...CORE, adductor_longus: 0.4, adductor_magnus: 0.4 }, pose: (u, t) => { const { id, k } = rhythm.now(t); pose(u, id === 'top' || id === 'touch' ? clap(k) : 0); }, gear: () => [mat(-0.15, 1.6)] });
    log(`кисти на голенях: мимо или доворот до ${off.toFixed(1)}`);
    clearance(b, res.frames, log, { every: 6 });
    return res;
  },
};
