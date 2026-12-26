// Пресс на коврике: подъёмы корпуса, складка, ножницы, касания пяток, удержание «лодочки», скручивания, повороты с блином.
import * as THREE from 'three';
import { V, lerp, rad, s5, tempo } from './lib/kit.mjs';
import { Body, SIDES, Y, cm, flip, flipQ, taking } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { air, alongside, backOf, behindEars, lieDown, liftsText, matGear, settle } from './lib/supine.mjs';
import { along, armLine, evenly } from './lib/pilates-roll.mjs';
import { CLOSED, armTo, floorReport, leg, legDir } from './lib/pilates-supine.mjs';
import { gripPlate, turned } from './lib/situps-plate.mjs';
import { glide as curve, nearest, rolling, cushion, skinOf } from './lib/pilates2-mat.mjs';
import { minimize, root } from './lib/solve.mjs';
import { dress, openHand, planted } from './lib/hands.mjs';
import { F, fromTop, ground, longHand, mix, rise, share, sum, swing, toward } from './lib/situps-floor.mjs';

const HIPS = { iliacus: 0.5, psoas_major: 0.5, rectus_femoris: 0.45 };
/** Стопы целиком на коврике, колени врозь на ширину таза. */
const feet = (b, foot, sides = SIDES) => sides.map((s) => b.step(s, { y: F, yaw: 8, ...foot, pole: V(s === 'r' ? -0.1 : 0.1, 1, 0) }));

export const moves = {
  // Полный подъём: голова, лопатки, поясница, потом весь корпус садится к бёдрам; стопы стоят на месте
  'sit-up': (fig, log) => {
    const b = new Body(fig), stand = () => feet(b, { x: 0.125, z: 0.56 }), low = lieDown(b, F, stand, {}, log);
    const poses = rise(b, { low, legs: stand, top: { pitch: -14, spine: [7, 8, 9, 9, 7], neck: [3, 3, 2] } }, log), rhythm = fromTop(0.5, 2.4, 0.3, 1.9);
    const body = (w) => { along(b, poses, w); return stand(); };
    body(0.4);
    const hands = behindEars(b, {}, log), way = evenly((w) => { body(w); return [[1, b.joint('upper_arm_r')], [0.5, b.joint('head')], [2, b.joint('pelvis')]]; }, { ease: 0.4 });
    const pose = (_, t) => { const w = way(share(rhythm, t)), legs = body(w), [r] = hands.put(['r']); b.mirror('r', ['arm']); return { r, legs }; };
    for (const t of [2.9, 0.5, 1.1, 1.7, 2.3, 2.9, 0]) { const { r, legs } = pose(0, t); log(`${t} с: колено ${legs[0].knee.toFixed(0)}°, плечи ${b.joint('upper_arm_r').toArray().map(cm).join(':')}, локоть ${b.joint('forearm_r').toArray().map(cm).join(':')}, кисть мимо ${r.off.toFixed(2)} мм, довёрнута на ${r.tilt.toFixed(0)}°`); }
    const res = cycle(b, log, { rhythm, pose, levels: { rectus_abdominis: 1, external_oblique: 0.45, ...HIPS }, gear: () => [matGear(-0.05, { length: 1.76 })] });
    floorReport(b, res.frames.filter((_, i) => i % 6 === 0), F, log);
    return res;
  },

  // Лопатки всё время подняты, корпус наклоняется вбок: рука скользит вдоль бедра к своей пятке
  'heel-touches': (fig, log) => {
    const b = new Body(fig), B = backOf(b), H = longHand(fig), { at, rhythm } = swing(1.3), foot = { x: 0.17, z: 0.385 }, stand = () => feet(b, foot);
    dress(b, H);
    const low = lieDown(b, F, stand, {}, log), up = { spine: [7, 9, 12, 13, 11], neck: [6, 6, 5] }, bend = [5, 6, 7, 7, 5];
    const trunk = (s) => { // s: −1 — к правой пятке, 1 — к левой
      b.spine = { flexion: mix(low.spine, up.spine, 1), side_bend: bend.map((v) => v * s) }; b.neck = { flexion: [...up.neck], side_bend: 1.5 * s };
      b.arm.r.elevation = 6 * s; b.arm.l.elevation = -6 * s;
      for (let i = 0; i < 2; i++) { settle(b, F, [[B.seat, 0.004], [B.loin, 0.002]]); b.hipsAt(V(0, b.hips().y, 0)); stand(); }
    };
    const arms = (s, iters) => SIDES.map((k) => {
      const m = k === 'r' ? -1 : 1, near = Math.max(0, m * s), far = Math.max(0, -m * s), to = V(m * (lerp(0.27, 0.235, near) + 0.24 * far), F + 0.07, 0.46), p = toward(b, H, k, { to, back: V(m, 0.25, 0) });
      return armTo(b, k, { ...p, pole: V(m, 0.35, -0.1), exact: true }, { iters });
    });
    trunk(0);
    b.aimAt('r', b.joint('upper_arm_r').add(V(-0.05, -0.1, 0.45)), V(-1, 0.3, 0), -90);
    for (let i = 0; i < 2; i++) { arms(0, 120); b.mirror('r', ['arm']); }
    const pose = (_, t) => { const s = at(t); trunk(s); return arms(s, 50); };
    for (const t of [0.65, 0.3, 0, 0.3, 0.65, 1.3]) { const r = pose(0, t), w = b.world(), tip = (k) => b.joint('middle_03_' + k, w).toArray().map(cm).join(':'); log(`${t} с: ${liftsText(b, F)}; пальцы ${tip('r')} и ${tip('l')}, голеностоп ${b.joint('foot_r', w).toArray().map(cm).join(':')}, довёрнуты на ${r.map((x) => x.tilt.toFixed(0)).join(' ')}°, ${b.text('r')} | ${b.text('l')}`); }
    const res = cycle(b, log, { rhythm, pose, levels: { external_oblique: 1, internal_oblique: 1, rectus_abdominis: 0.7 }, gear: () => [matGear(-0.09, { length: 1.62 })] });
    floorReport(b, res.frames.filter((_, i) => i % 6 === 0), F, log);
    return res;
  },

  // Локоть и плечо идут к противоположному колену, колено — навстречу; другая стопа стоит. Стороны чередуются через положение лёжа
  'cross-crunch': (fig, log) => {
    const b = new Body(fig), B = backOf(b), foot = { x: 0.12, z: 0.52 };
    const low = lieDown(b, F, () => feet(b, foot), {}, log), up = { spine: [8, 10, 14, 15, 13], neck: [4, 4, 5] }, turn = [4, 6, 9, 10, 10], bend = [0, 1, 2, 2, 1];
    // k: 0 — стопа на коврике, 1 — колено у груди
    const knee = (s, k) => {
      feet(b, foot, [s]);
      if (k < 1e-4) return;
      const w = () => b.world()[b.id('foot_' + s)], Q = () => new THREE.Quaternion().setFromRotationMatrix(w()), p0 = b.joint('foot_' + s), q0 = Q();
      air(b, s, { thigh: 124, shin: 14, x: 0.085, point: 30, out: 0 });
      const p1 = b.joint('foot_' + s), q1 = Q(), p = p0.lerp(p1, k).add(V(0, 0.05 * Math.sin(Math.PI * k), 0));
      b.legTo(s, { p, q: q0.slerp(q1, k), pole: V((s === 'r' ? -1 : 1) * lerp(0.1, 0.02, k), 1, lerp(0, -0.6, k)) });
    };
    const trunk = (r, l) => { // r — правый локоть к левому колену
      const u = r + l, s = r - l, lead = u * (1 + 0.3 * (1 - u));
      b.spine = { flexion: low.spine.map((v, i) => lerp(v, up.spine[i], i > 2 ? lead : u)), rotation: turn.map((v) => v * s), side_bend: bend.map((v) => v * s) };
      b.neck = { flexion: mix(low.neck, up.neck, lead), rotation: 3 * s };
      b.arm.r.protraction = 8 * s; b.arm.l.protraction = -8 * s;
      for (let i = 0; i < 2; i++) { settle(b, F, [[B.seat, 0.004], [B.loin, 0.002]]); b.hipsAt(V(0, b.hips().y, 0)); knee('l', r); knee('r', l); }
    };
    trunk(0.5, 0);
    const hands = behindEars(b, {}, log), elbow = (k) => V(-1, lerp(0.15, 0, k), lerp(0.1, 0.85, k * k));
    const rhythm = taking([{ id: 'up', dur: 1.2 }, { id: 'top', dur: 0.35 }, { id: 'down', dur: 1.5 }, { id: 'touch', dur: 0.2 }], { sides: ['l', 'r'], first: 1 });
    const pose = (_, t) => { const r = rhythm.u(t, 'r'), l = rhythm.u(t, 'l'); trunk(r, l); return [...hands.put(['r'], { pole: elbow(r) }), ...hands.put(['l'], { pole: elbow(l) })]; };
    for (const t of [2, 1.2, 0.8, 0.3]) { const r = pose(0, t), w = b.world(); log(`${t} с: ${liftsText(b, F)}; локоть–колено ${cm(b.joint('forearm_r', w).distanceTo(b.joint('shin_l', w)))} см, кисти мимо ${r.map((x) => x.off.toFixed(2)).join(' ')} мм, довёрнуты на ${r.map((x) => x.tilt.toFixed(0)).join(' ')}°, ${b.text('r')} | ${b.text('l')}`); }
    const res = cycle(b, log, { rhythm, pose, levels: { rectus_abdominis: 1, external_oblique: 1, internal_oblique: 1, iliacus: 0.3, psoas_major: 0.3 }, gear: () => [matGear(-0.06, { length: 1.7 })] });
    floorReport(b, res.frames.filter((_, i) => i % 6 === 0), F, log);
    return res;
  },

  // Прямые ноги смотрят в потолок и не двигаются, лопатки отрываются, пальцы тянутся к носкам
  'legs-up-crunch': (fig, log) => {
    const b = new Body(fig), B = backOf(b), H = longHand(fig), legs = () => { for (const s of SIDES) air(b, s, { thigh: 91, shin: 85, x: 0.052, point: 18, yaw: 5, out: 0.08 }); };
    dress(b, H);
    const low = lieDown(b, F, legs, {}, log), top = { spine: [8, 11, 15, 16, 14], neck: [6, 6, 5] };
    const trunk = (u) => {
      const lead = u * (1 + 0.3 * (1 - u));
      b.spine.flexion = low.spine.map((v, i) => lerp(v, top.spine[i], i > 2 ? lead : u)); b.neck.flexion = mix(low.neck, top.neck, lead);
      for (const s of SIDES) b.arm[s].protraction = lerp(4, 16, u);
      for (let i = 0; i < 2; i++) { settle(b, F, [[B.seat, 0.004], [B.loin, 0.002]]); b.hipsAt(V(0, b.hips().y, 0)); legs(); }
    };
    const arms = (iters) => { const to = b.joint('toes_r').add(V(-0.05, 0, -0.03)), p = toward(b, H, 'r', { to, back: V(-0.35, 0.5, -1) }), r = armTo(b, 'r', { ...p, pole: V(-1, 0, -0.2), exact: true }, { iters }); b.mirror('r', ['arm']); return r; };
    trunk(0);
    b.aimAt('r', b.joint('upper_arm_r').add(V(-0.02, 0.4, 0.3)), V(-1, 0, -0.2), -80);
    arms(120);
    const pose = (u) => { trunk(u); return arms(50); };
    for (const u of [0, 0.5, 1]) { const r = pose(u); log(`u ${u}: ${liftsText(b, F)}; от пальцев до носков ${cm(b.joint('middle_03_r').distanceTo(b.joint('toes_r')))} см, довёрнута на ${r.tilt.toFixed(0)}°, ${b.text()}`); }
    return cycle(b, log, { rhythm: fromTop(0.5, 1.8, 0.3, 1.2), pose, levels: { rectus_abdominis: 1, external_oblique: 0.45, iliacus: 0.3, psoas_major: 0.3, rectus_femoris: 0.3 }, gear: () => [matGear(-0.3, { length: 1.46 })] });
  },

  // Поясница прижата, руки, плечи и прямые ноги над ковриком: тело как лодочка; через три секунды — опуститься и снова подняться
  'hollow-hold': (fig, log) => {
    const b = new Body(fig), B = backOf(b), H = longHand(fig);
    dress(b, H);
    const legs = (u) => { leg(b, 'r', { dir: legDir('r', lerp(-2.2, 19, u), CLOSED.inward), bend: lerp(5, 3, u), pole: V(-0.09, 1, -0.2) }); b.mirror('r', ['leg']); };
    const low = lieDown(b, F, () => legs(0), {}, log), top = { spine: [7, 9, 11, 12, 11], neck: [5, 5, 4] };
    const trunk = (u, air) => {
      b.spine.flexion = low.spine.map((v, i) => lerp(v, top.spine[i], u) + [0, 0, 0.3, 0.5, 0.5][i] * air); b.neck.flexion = mix(low.neck, top.neck, u);
      for (const s of SIDES) b.arm[s].elevation = 12;
      legs(u);
      for (let i = 0; i < 2; i++) { settle(b, F, [[B.seat, 0.004], [B.loin, 0.002]]); b.hipsAt(V(0, b.hips().y, 0)); legs(u); }
    };
    const arms = (u, iters) => {
      const { dir, back, pole } = armLine(lerp(186.5, 156, u), 5), sh = b.joint('upper_arm_r'), r = armTo(b, 'r', { p: sh.addScaledVector(dir, 0.508), q: H.turn(back, dir), pole }, { iters });
      b.mirror('r', ['arm']);
      return r;
    };
    trunk(1, 0);
    b.setArm('r', { flexion: 170, abduction: 0, elbow: 6, supination: -90 });
    arms(1, 200);
    const rhythm = tempo([{ id: 'hold', dur: 3 }, { id: 'down', dur: 1.8 }, { id: 'touch', dur: 0.5 }, { id: 'up', dur: 1.7 }]);
    const pose = (_, t) => { const u = rhythm.u(t); trunk(u, t < 3 ? Math.sin(Math.PI * t / 1.5) ** 2 : 0); return arms(u, 50); };
    for (const t of [0, 3.9, 5, 0]) { const r = pose(0, t), w = b.world(); log(`${t} с: ${liftsText(b, F)}; пятка ${cm(fig.anchor(w, 'heel_r').y - F)}, запястье ${b.joint('hand_r', w).toArray().map(cm).join(':')}, ошибка ${r.error.toFixed(1)}, ${b.text()}`); }
    const res = cycle(b, log, { rhythm, pose, levels: { rectus_abdominis: 1, transversus_abdominis: 1, external_oblique: 0.5, ...HIPS }, gear: () => [matGear(-0.16, { length: 2.3 })] });
    floorReport(b, res.frames.filter((_, i) => i % 6 === 0), F, log);
    return res;
  },

  // Двигается только таз: поясница прижимается к коврику, потом мягко прогибается
  'pelvic-tilt': (fig, log) => {
    const b = new Body(fig), stand = () => feet(b, { x: 0.125, z: 0.56 }), pick = (o) => ({ pitch: o.pitch, spine: [...o.spine], neck: [...o.neck] });
    const flat = pick(lieDown(b, F, stand, { want: { seat: -2, loin: -8, ribs: -2 } }, log)), arch = pick(lieDown(b, F, stand, { want: { seat: -6, loin: 23, ribs: 10 } }, log));
    log(`таз: ${(arch.pitch + 90).toFixed(0)}° → ${(flat.pitch + 90).toFixed(0)}°`);
    const B = backOf(b), trunk = (u) => { b.pitch = lerp(arch.pitch, flat.pitch, u); b.spine = { flexion: mix(arch.spine, flat.spine, u) }; b.neck = { flexion: mix(arch.neck, flat.neck, u) }; for (let i = 0; i < 2; i++) { b.rest(B.blades, Y, F, 0.004); b.shift.z += z0 - b.joint('spine_05').z; stand(); } };
    let z0 = b.joint('spine_05').z;
    trunk(0.5);
    const arms = alongside(b, 0, { out: 0.37, toe: 46, bend: 24, pole: V(-0.4, -0.3, -1) }, log), pose = (u) => { trunk(u); return arms(); }; // руки в стороны: сбоку видно поясницу
    for (const u of [0, 0.5, 1]) { const r = pose(u); log(`u ${u}: ${liftsText(b, F)}; таз ${b.hips().toArray().map(cm).join(':')}, кисть довёрнута на ${r.tilt.toFixed(0)}°`); }
    return cycle(b, log, { rhythm: fromTop(0.8, 1.8, 0.5, 1.8), pose, levels: { rectus_abdominis: 1, transversus_abdominis: 0.7, gluteus_maximus: 0.35, erector_spinae: 0.4 }, gear: () => [matGear(-0.05, { length: 1.76 })] });
  },

  // Прямые ноги и корпус поднимаются навстречу друг другу, руки тянутся к стопам; наверху — равновесие на ягодицах
  'v-up': (fig, log) => {
    const b = new Body(fig), H = longHand(fig), LEGS = [-1, 60], bed = cushion(b, { part: b.patch('back', /^(pelvis|spine|scapula|clavicle|thigh|neck|head|upper_arm)/, (p, n) => n[2] < 0.5 && p[1] > 0.6), top: F, volume: 1e-5 });
    dress(b, H);
    const legs = (u) => { leg(b, 'r', { dir: legDir('r', lerp(...LEGS, u), CLOSED.inward), bend: 3, pole: V(-0.09, 1, -lerp(0, 1.7, u)) }); b.mirror('r', ['leg']); };
    const low = lieDown(b, F, () => legs(0), {}, log), top = [8, 8, 8, 6, 4], more = [3, 5, 6, 7, 7];
    const arm = (u) => lerp(186, 20, u), neck = curve([[0, 0], [0.25, 7], [0.7, 6], [1, 3]]);
    const set = (u, pitch) => {
      b.pitch = pitch; b.shift.set(0, 0, 0);
      const lead = Math.min(1, u * 1.6);
      b.spine = { flexion: low.spine.map((v, i) => lerp(v, top[i], lead) + more[i] * Math.sin(Math.PI * u)) }; b.neck = { flexion: low.neck.map((v) => lerp(v, 0, lead) + neck(u)) };
      for (const s of SIDES) Object.assign(b.arm[s], { elevation: lerp(10, 0, u), protraction: lerp(0, 9, u) });
      legs(u);
    };
    const high = root((p) => { set(1, p); return (b.com().z - bed.press().z) * 100; }, -40, -39, 0.02), pitch = (u) => lerp(low.pitch, high, u ** 1.6);
    const z = rolling(b, bed, (k) => set(k, pitch(k))), z0 = (set(0, pitch(0)), b.hips().z);
    const body = (u) => { set(u, pitch(u)); b.shift.z = z(u) - z0; return bed.settle(); };
    const arms = (u, iters) => { const { dir, back, pole } = armLine(arm(u), lerp(4, -1, u)), sh = b.joint('upper_arm_r'), r = armTo(b, 'r', { p: sh.addScaledVector(dir, 0.508), q: H.turn(back, dir), pole }, { iters }); b.mirror('r', ['arm']); return r; };
    body(1); b.aimAt('r', b.joint('upper_arm_r').addScaledVector(armLine(arm(1), 0).dir, 0.5), V(-1, 0, 0), -90); arms(1, 150);
    const pose = (u) => { body(u); return arms(u, 50); };
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { const r = pose(u), w = b.world(); log(`u ${u}: таз ${(b.pitch + 90).toFixed(0)}°, грудь ${(b.pitch + 90 + sum(b.spine.flexion)).toFixed(0)}°, ${liftsText(b, F)}; таз z ${cm(b.hips(w).z)}, пальцы–голеностоп ${cm(b.joint('middle_03_r', w).distanceTo(b.joint('foot_r', w)))} см, ошибка ${r.error.toFixed(1)}, ${b.text()}`); }
    const res = cycle(b, log, { rhythm: fromTop(0.4, 2.2, 0.3, 1.7), pose, levels: { rectus_abdominis: 1, external_oblique: 0.5, ...HIPS }, gear: () => [matGear(-0.16, { length: 2.2 })] });
    floorReport(b, res.frames.filter((_, i) => i % 6 === 0), F, log);
    return res;
  },

  // Прямые ноги над ковриком расходятся и скрещиваются; сверху по очереди то правая, то левая
  'scissors-abs': (fig, log) => {
    const b = new Body(fig), T = 1.4, MID = 26, UP = 11, WIDE = -13, CROSS = 6.5;
    // phi: 0 — ноги врозь, π — скрещены, правая сверху, 3π — скрещены, левая сверху
    const legs = (phi) => { for (const s of SIDES) { const k = (1 - Math.cos(phi)) / 2, h = Math.sin(phi / 2) * (s === 'r' ? 1 : -1); leg(b, s, { dir: legDir(s, MID + UP * h, lerp(WIDE, CROSS, k)), bend: 3, pole: V((s === 'r' ? -1 : 1) * 0.1, 1, -0.45) }); } };
    lieDown(b, F, () => legs(Math.PI), {}, log);
    const arms = alongside(b, F, {}, log);
    const pose = (_, t) => { legs(Math.PI + (t / T) * 2 * Math.PI); };
    { let m = Infinity, at = 0; const R = b.patch('low_r', /^(thigh|shin|foot|toes)(_ease\d)?_r/, (p) => p[1] < 0.68), L = b.patch('low_l', /^(thigh|shin|foot|toes)(_ease\d)?_l/, (p) => p[1] < 0.68); for (let t = 0; t < 2 * T; t += T / 10) { pose(0, t); const w = b.world(), g = nearest(b, L, skinOf(b, R, w), w).gap; if (g < m) { m = g; at = `${t.toFixed(2)} с у ${nearest(b, L, skinOf(b, R, w), w).where.toArray().map(cm).join(':')}`; } } log(`между ногами самое меньшее ${(m * 1000).toFixed(0)} мм на ${at}`); }
    pose(0, 0); arms();
    const rhythm = { total: 2 * T, phases: [0, 1].flatMap((i) => [{ id: 'down', from: i * T, to: (i + 0.5) * T }, { id: 'up', from: (i + 0.5) * T, to: (i + 1) * T }]), u: () => 0 };
    return cycle(b, log, { rhythm, pose, levels: { rectus_abdominis: 1, transversus_abdominis: 0.7, external_oblique: 0.45, ...HIPS, adductor_longus: 0.35, adductor_magnus: 0.35 }, gear: () => [matGear(0.0, { length: 1.86 })] });
  },

  // Сидя на краю скамьи, руки держат её за бока: колени идут к груди, корпус — им навстречу
  'seated-knee-tuck': (fig, log) => {
    const TOP = 0.43, W = 0.29, b = new Body(fig), H = openHand(fig, { spread: 0, curl: [76, 55, 18], thumb: { thumb_01: { flexion: 5, abduction: 30, rotation: 10 }, thumb_02: { flexion: 25 }, thumb_03: { flexion: 25 } } }), seat = b.patch('sit', /^(pelvis|thigh)/, (p) => p[1] > 0.7 && p[1] < 1);
    dress(b, H);
    // ладонь прижата к боку подушки, пальцы загнуты под неё, большой палец сверху
    const q = H.turn(V(-1, 0, 0), V(0.06, -1, 0.12)), p = V(-W / 2 - H.lift + 0.002, TOP + 0.022, -0.27);
    const body = (u) => {
      b.pitch = lerp(-54, -52, u); b.spine = { flexion: mix([2, 2, 1, 0, 0], [6, 8, 8, 7, 5], u) }; b.neck = { flexion: lerp(5, 3, u) };
      for (const s of SIDES) Object.assign(b.arm[s], { elevation: lerp(0, -6, u), protraction: lerp(-6, 0, u) });
      const legs = () => { for (const s of SIDES) air(b, s, { thigh: lerp(-1, 98, u), shin: lerp(-13, -12, u) + 16 * Math.sin(Math.PI * u), x: 0.065, point: lerp(42, 30, u) }); };
      for (let i = 0; i < 2; i++) { legs(); b.rest(seat, Y, TOP, 0.016); b.hipsAt(V(0, b.hips().y, 0)); }
      legs();
    };
    const pose = (u, iters) => { body(u); const r = planted(b, 'r', { p, q, pole: V(-0.5, 0, -1), wrist: 0 }, { iters }); b.mirror('r', ['arm']); return r; };
    body(0); b.aimAt('r', p, V(-0.5, 0, -1), -80); pose(0, 200);
    for (const u of [0, 0.5, 1]) { const r = pose(u), w = b.world(); log(`u ${u}: колени ${b.joint('shin_r', w).toArray().map(cm).join(':')}, голеностоп ${b.joint('foot_r', w).toArray().map(cm).join(':')}, плечи ${b.joint('upper_arm_r', w).toArray().map(cm).join(':')}, центр тяжести z ${cm(b.com([], w).z)}, ошибка ${r.error.toFixed(1)}, кисть довёрнута на ${r.tilt.toFixed(0)}°, ${b.text()}`); }
    return cycle(b, log, { rhythm: fromTop(0.5, 1.9, 0.3, 1.3), pose: (u) => pose(u, 50), levels: { rectus_abdominis: 1, external_oblique: 0.45, ...HIPS }, gear: () => [{ kind: 'bench', top: TOP, width: W, length: 1.15, thick: 0.06, from: -1.1, alone: true }] });
  },

  // Стопы на весу, лодыжки скрещены: блин идёт вместе с корпусом и касается пола то справа, то слева
  'plate-twist': (fig, log) => {
    const b = new Body(fig), { at, rhythm } = swing(1.6), G = gripPlate(b, { kg: 10, side: 76, tilt: 55 }, log), sit = b.patch('sit', /^(pelvis|thigh)/, (p) => p[1] > 0.62 && p[1] < 1.0), turn = [7, 9, 11, 12, 12], bend = [1, 2, 2, 2, 1];
    const load = (s) => { // блин сначала уходит в сторону, потом опускается: бедро не задевает
      const f = Math.abs(s) ** 2.6, yaw = 46 * s, roll = -22 * s; return { c: V(0.355 * Math.sin(Math.PI / 2 * s), lerp(0.47, F + G.R - 0.002, f), lerp(0.1, -0.06, f)), q: turned(yaw, lerp(-12, -4, f), roll) }; };
    const trunk = (s) => {
      b.spine = { flexion: [5, 4, 2, 1, 0], rotation: turn.map((v) => v * s), side_bend: bend.map((v) => v * s) }; b.neck = { flexion: [6, 6, 6], rotation: 3 * s };
      b.arm.r.protraction = 6 + 10 * s; b.arm.l.protraction = 6 - 10 * s;
      const legs = () => { air(b, 'r', { thigh: 43, shin: -4, x: -0.015, point: 20, out: 0.5 }); air(b, 'l', { thigh: 38, shin: -22, x: -0.015, point: 20, out: 0.5 }); };
      legs(); b.rest(sit, Y, F, 0.006); b.hipsAt(V(0, b.hips().y, 0)); legs();
    };
    b.pitch = -44; trunk(0);
    b.pitch = root((v) => { b.pitch = v; trunk(0); const w = b.world(), P = b.surface(sit, w); let y = Infinity, z = 0, k = 0; for (let i = 1; i < P.length; i += 3) y = Math.min(y, P[i]); for (let i = 1; i < P.length; i += 3) if (P[i] < y + 0.008) { z += P[i + 1]; k++; } return (b.com([[10 / 75, load(0).c]], w).z - z / k) * 100; }, -44, -43, 0.02);
    log(`равновесие: корпус отклонён на ${(-b.pitch).toFixed(0)}°`);
    const poles = (s) => ({ r: V(-1, lerp(-0.7, -0.2, Math.max(0, s)), -0.9 * Math.max(0, -s)), l: V(1, lerp(-0.7, -0.2, Math.max(0, -s)), -0.9 * Math.max(0, s)) });
    const arms = (s, iters) => { const L = load(s); return { L, r: G.put(L, poles(s), iters) }; };
    for (const k of SIDES) { const m = k === 'r' ? -1 : 1; b.aimAt(k, V(m * 0.17, 0.5, 0.04), V(m, -0.8, 0), -60); }
    arms(0, 200);
    const pose = (_, t) => { const s = at(t); trunk(s); const { L } = arms(s, 60); return { tracks: { plate: G.track(L) } }; };
    for (const t of [0.8, 0.6, 0.4, 0.2, 0]) { const s = at(t); trunk(s); const { r } = arms(s, 80), w = b.world(); log(`${t} с (${s.toFixed(2)}): плечи ${b.joint('upper_arm_r', w).toArray().map(cm).join(':')} и ${b.joint('upper_arm_l', w).toArray().map(cm).join(':')}, ошибка ${r.map((x) => x.error.toFixed(1)).join(' ')}, довёрнуты на ${r.map((x) => x.tilt.toFixed(0)).join(' ')}°, ${b.text('r')} | ${b.text('l')}`); }
    trunk(0); arms(0, 200);
    return cycle(b, log, { rhythm, pose, levels: { external_oblique: 1, internal_oblique: 1, rectus_abdominis: 0.7, erector_spinae: 0.35, deltoid_anterior: 0.3, ...HIPS }, gear: () => [matGear(0.15, { length: 1.5, width: 1 }), { kind: 'handplate', kg: 10 }] });
  },

  // Ладони под поясницей, одна нога согнута: отрываются только голова и плечи, поясница не двигается
  'mcgill-curl-up': (fig, log) => {
    const b = new Body(fig), B = backOf(b), H = openHand(fig, { spread: -3, curl: [3, 4, 3] });
    dress(b, H);
    const legs = () => { leg(b, 'r', { dir: legDir('r', -2.6, 0), bend: 5, pole: V(-0.12, 1, 0), foot: { dorsiflexion: -28, inversion: -6 }, toes: {} }); feet(b, { x: 0.12, z: 0.5 }, ['l']); };
    const low = lieDown(b, F, legs, { want: { loin: 28, ribs: 10 } }, log);
    const trunk = (u, air) => { const w = [0, 0, 1.5, 5, 7]; b.pitch = low.pitch; b.spine = { flexion: low.spine.map((v, i) => v + w[i] * (u + 0.05 * air)) }; b.neck = { flexion: mix(low.neck, low.neck.map((v) => v + 1), u) }; legs(); b.rest(B.seat, Y, F, 0.004); b.hipsAt(V(0, b.hips().y, 0)); legs(); };
    trunk(0, 0);
    const spot = { r: { p: V(-0.125, F + H.lift - 0.001, -0.13), dir: V(1, 0, 0.45) }, l: { p: V(0.125, F + H.lift - 0.001, -0.23), dir: V(-1, 0, 0.45) } }, pole = { r: V(-1, 0.05, 0), l: V(1, 0.05, 0) };
    const hand = (s, iters) => planted(b, s, { p: spot[s].p, q: s === 'r' ? H.turn(Y, spot[s].dir) : flipQ(H.turn(Y, flip(spot[s].dir))), pole: pole[s], wrist: 0 }, { iters });
    for (const s of SIDES) b.aimAt(s, spot[s].p, pole[s], -60);
    const rhythm = tempo([{ id: 'hold', dur: 4 }, { id: 'down', dur: 1.4 }, { id: 'touch', dur: 0.5 }, { id: 'up', dur: 1.3 }]), arms = (iters) => SIDES.map((s) => hand(s, iters));
    arms(200);
    const pose = (_, t) => { trunk(rhythm.u(t), t < 4 ? Math.sin(Math.PI * t / 2) ** 2 : 0); return arms(50); };
    for (const t of [0, 5.6]) { const r = pose(0, t), w = b.world(); log(`${t} с: ${liftsText(b, F)}; локти ${b.joint('forearm_r', w).toArray().map(cm).join(':')} и ${b.joint('forearm_l', w).toArray().map(cm).join(':')}, ошибка ${r.map((x) => x.error.toFixed(1)).join(' ')}, довёрнуты на ${r.map((x) => x.tilt.toFixed(0)).join(' ')}°, ${b.text('r')} | ${b.text('l')}`); }
    { const w = b.world(), skin = skinOf(b, b.patch('trunk', /^(pelvis|spine|thigh)/), w); log(`кисти от спины, мм: ${SIDES.map((s) => (nearest(b, b.patch('hand' + s, new RegExp(`^(hand|index|middle|ring|little|thumb).*_${s}`)), skin, w).gap * 1000).toFixed(0)).join(' ')}`); }
    const res = cycle(b, log, { rhythm, pose, levels: { rectus_abdominis: 1, external_oblique: 0.4, transversus_abdominis: 0.6 }, gear: () => [matGear(-0.0, { length: 1.86 })] });
    floorReport(b, res.frames.filter((_, i) => i % 6 === 0), F, log);
    return res;
  },

  // Лёжа на боку, колени согнуты и сложены вместе: верхняя рука по дуге открывается назад, за ней поворачиваются грудь и голова
  'open-book': (fig, log) => {
    const b = new Body(fig), H = longHand(fig), turn = [6, 8, 10, 11, 11];
    b.yaw = -90; b.roll = 90; // голова к +z, лицом к −x, снизу левый бок
    dress(b, H);
    const hip = b.patch('hip_l', /^(pelvis|thigh)(_ease\d)?(_l)?$/, (p) => p[0] > 0.08 && p[1] > 0.7), low = { knee: b.patch('knee_l', /^(thigh|shin)(_ease\d)?_l/, (p) => p[1] > 0.38 && p[1] < 0.6), foot: b.patch('foot_l', /^(foot|toes|shin)(_ease\d)?_l/, (p) => p[1] < 0.25) };
    const legs = (x) => { b.leg.l = { thigh: { flexion: 78, abduction: x[0], rotation: x[1] }, shin: { flexion: 88 }, foot: { dorsiflexion: -22 }, toes: {} }; b.leg.r = { thigh: { flexion: 78, abduction: x[2], rotation: x[3] }, shin: { flexion: 88 }, foot: { dorsiflexion: -22 }, toes: {} }; };
    const up = { knee: b.patch('knee_r', /^(thigh|shin)(_ease\d)?_r/, (p) => p[1] > 0.38 && p[1] < 0.6), foot: b.patch('foot_r', /^(foot|toes|shin)(_ease\d)?_r/, (p) => p[1] < 0.25) }, lower = b.patch('leg_l', /^(thigh|shin|foot|toes)(_ease\d)?_l/);
    let x = [0, 0, -8, 0];
    legs(x); b.rest(hip, Y, F, 0.008);
    for (let i = 0; i < 2; i++) {
      x = [...minimize(x.slice(0, 2), (v) => { legs([...v, x[2], x[3]]); const w = b.world(); return [(b.gap(low.knee, Y, F, w) + 0.003) * 1000, (b.gap(low.foot, Y, F, w) + 0.002) * 1000]; }, [[-30, 30], [-40, 40]], { h: 0.05, iters: 30 }).x, x[2], x[3]];
      legs(x); b.rest(hip, Y, F, 0.008);
    }
    { const skin = skinOf(b, lower); x = [x[0], x[1], ...minimize(x.slice(2), (v) => { legs([x[0], x[1], ...v]); const w = b.world(); return [(nearest(b, up.knee, skin, w).gap + 0.002) * 1000, (nearest(b, up.foot, skin, w).gap + 0.001) * 1000]; }, [[-30, 10], [-40, 40]], { h: 0.05, iters: 30 }).x]; legs(x); }
    { const w = b.world(); log(`ноги ${x.map((v) => v.toFixed(1)).join(' ')}; над ковриком, мм: бедро ${(b.gap(hip, Y, F, w) * 1000).toFixed(0)}, колено ${(b.gap(low.knee, Y, F, w) * 1000).toFixed(0)}, стопа ${(b.gap(low.foot, Y, F, w) * 1000).toFixed(0)}, колени друг от друга ${(nearest(b, up.knee, skinOf(b, lower, w), w).gap * 1000).toFixed(0)}`); }
    b.hipsAt(V(0.15, b.hips().y, 0)); // дальше таз и ноги не двигаются
    const side = b.patch('side_l', /^(spine|scapula|clavicle|upper_arm)(_\d\d)?(_ease\d)?(_l)?$/, (p) => p[1] > 1.2 && p[1] < 1.42 && p[0] > -0.13), head = b.patch('skull', /^head/);
    const bisect = (f, lo, hi) => { for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (f(m) < 0) lo = m; else hi = m; } return (lo + hi) / 2; };
    let lean = 0, nod = 0, pillow = null;
    const trunk = (u) => {
      const set = () => { b.spine = { flexion: [1, 2, 2, 1, 0], rotation: turn.map((v) => -v * u), side_bend: lean }; b.neck = { flexion: [3, 3, 2], rotation: -13 * u, side_bend: nod }; };
      b.arm.r.protraction = lerp(20, -16, u); b.arm.r.elevation = -4; b.arm.l.protraction = lerp(14, -6, u); b.arm.l.elevation = 0;
      lean = bisect((v) => { lean = v; set(); return b.gap(side, Y, F) + 0.008; }, 4, -9); set();
      if (pillow === null) return;
      nod = bisect((v) => { nod = v; set(); return b.gap(head, Y, pillow) + 0.01; }, 14, -14); set();
    };
    const rest = (iters) => { // нижняя рука лежит на полу перед грудью ладонью вверх
      const sh = b.joint('upper_arm_l'), p = V(rest.x ??= sh.x - 0.455, F + 0.014, rest.z ??= sh.z + 0.02), d = V(-1, 0, 0.4), k = V(0, -1, 0);
      return armTo(b, 'l', { p, q: flipQ(H.turn(flip(k), flip(d))), pole: V(0, 0.12, -1), exact: true }, { iters });
    };
    trunk(0); b.aimAt('l', b.joint('upper_arm_l').add(V(-0.42, -0.04, 0)), V(0, 0.12, -1), 60); rest(200);
    log(`голова без подушки над полом: ${cm(b.gap(head, Y, 0))} см`);
    pillow = F + 0.16; for (let i = 0; i < 2; i++) { trunk(0); rest(100); }
    log(`подушка ${cm(pillow - F)} см, наклон спины ${lean.toFixed(1)}°, шеи ${nod.toFixed(1)}°; плечи ${b.joint('upper_arm_r').toArray().map(cm).join(':')} и ${b.joint('upper_arm_l').toArray().map(cm).join(':')}`);
    const c0 = b.joint('hand_l').add(V(0.11, 0.1, -0.02)), from = c0.clone().sub(b.joint('upper_arm_r')), a0 = Math.atan2(from.y, -from.x), r0 = Math.hypot(from.x, from.y), z0 = from.z;
    const arc = (u, iters) => {
      const a = lerp(a0, rad(158), u), R = lerp(Math.min(r0, 0.5), 0.5, Math.min(1, u * 3)), h = a - a0 * (1 - s5(Math.min(1, u / 0.35))), dz = lerp(z0, 0.06, Math.min(1, u * 2));
      const p = b.joint('upper_arm_r').add(V(-Math.cos(a) * R, Math.sin(a) * R, dz)), d = V(-Math.cos(h), Math.sin(h), 0.1), k = V(Math.sin(h), Math.cos(h), 0);
      return armTo(b, 'r', { p, q: H.turn(k, d), pole: k.clone().multiplyScalar(0.5).add(V(0, 0, -1)), exact: true }, { iters });
    };
    b.aimAt('r', c0, V(0, 0.5, -1), -60); arc(0, 200);
    const rhythm = fromTop(1, 2.4, 0.4, 2.4), pose = (u) => { trunk(u); return [rest(50), arc(u, 60)]; };
    for (const u of [0, 0.25, 0.5, 0.75, 1]) { const r = pose(u), w = b.world(); log(`u ${u}: наклон спины ${lean.toFixed(1)}°, шеи ${nod.toFixed(1)}°, запястье ${b.joint('hand_r', w).toArray().map(cm).join(':')}, плечо ${b.joint('upper_arm_r', w).toArray().map(cm).join(':')}, ошибка ${r.map((e) => e.error.toFixed(1)).join(' ')}, довёрнуты на ${r.map((e) => e.tilt.toFixed(0)).join(' ')}°, ${b.text('r')} | ${b.text('l')}`); }
    const P = b.joint('head'), res = cycle(b, log, { rhythm, pose, levels: { chest: 1, rhomboids: 0.6, trapezius_middle: 0.6, external_oblique: 0.4, 'deltoid_posterior@r': 0.4 }, gear: () => [matGear(0.05, { length: 1.75, width: 1.2 }), { kind: 'pillow', top: pillow, base: F, at: [0.12, Math.round((P.z + 0.1) * 100) / 100], size: [0.42, 0.28] }] });
    floorReport(b, res.frames.filter((_, i) => i % 6 === 0), F, log);
    return res;
  },
};
