// Упражнения с резиновой лентой: ходьба с петлями на ногах, приведение бедра у стойки.
import { V, lerp, rad, tempo } from './lib/kit.mjs';
import { Body, SIDES, X, Y, along, at, cm, elbowTo, sign, spin } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { gripFor } from './lib/grip.mjs';
import { clasp } from './lib/bands-clasp.mjs';
import { ring, strap } from './lib/bands-ring.mjs';
import { inside, press, walk } from './lib/bands-steps.mjs';

/** Свободная кисть: пальцы чуть согнуты. */
const LOOSE = {
  index_01: { flexion: 16, spread: -1 }, index_02: { flexion: 24 }, index_03: { flexion: 12 }, middle_01: { flexion: 22, spread: -2 }, middle_02: { flexion: 28 }, middle_03: { flexion: 14 },
  ring_01: { flexion: 26, spread: -3 }, ring_02: { flexion: 30 }, ring_03: { flexion: 15 }, little_01: { flexion: 28, spread: -4 }, little_02: { flexion: 30 }, little_03: { flexion: 16 },
  thumb_01: { flexion: 4, abduction: 12, rotation: 8 }, thumb_02: { flexion: 12 }, thumb_03: { flexion: 14 },
};

export const moves = {
  // Полуприсед, петли на лодыжках и над коленями: два шага вперёд наискось, стойка шире; два шага назад — в исходную стойку
  'monster-walk': (fig, log) => {
    const total = 5.6, swing = 0.7, q = total / 4, wide = [0.215, 0.1], tight = [0.15, -0.1], hip = 0.745, yaw = 12;
    const b = new Body(fig), step = (k, side, to) => ({ side, to, from: q * (k + 0.5) - swing / 2, till: q * (k + 0.5) + swing / 2 });
    b.pitch = 27; b.spine = { flexion: [0, 0, -1, -1, -1] }; b.neck = { flexion: [-6, -6, -6] };
    b.steps({ x: wide[0], z: wide[1], yaw });
    const W = walk(b, { total, yaw, lift: 0.036, tilt: 5, feet: { r: wide, l: wide }, moves: [step(0, 'l', tight), step(1, 'r', tight), step(2, 'l', wide), step(3, 'r', wide)], margin: 0.004 });
    const knees = (s) => V(sign(s) * Math.sin(rad(20)), 0, Math.cos(rad(20))), legs = (feet) => Object.fromEntries(SIDES.map((s) => [s, b.legTo(s, { ...feet[s], pole: knees(s) })]));
    const place = (t) => {
      const feet = W.feet(t), [cx, cz] = W.com[Math.round(t * 15) % W.com.length];
      for (let k = 0; k < 6; k++) {
        b.shift.y += hip - b.hips().y;
        legs(feet);
        const c = b.com();
        b.shift.x += cx - c.x; b.shift.z += cz - c.z;
      }
      b.shift.y += hip - b.hips().y;
      return legs(feet);
    };
    // руки сложены перед грудью и держатся корпуса
    const chest = () => b.hips().setY(b.joint('upper_arm_r').y).setZ(b.joint('upper_arm_r').z).add(V(0, -0.12, 0.27).applyQuaternion(spin(X, 17)));
    place(0);
    clasp(b, { p: chest() }, log);
    place(0);
    const bands = [strap('knee', SIDES.map((s) => ring(b, s, 'thigh', { above: 0.09 })), { width: 0.052 }), strap('ankle', SIDES.map((s) => ring(b, s, 'shin', { above: 0.07, reach: 0.036 })), { width: 0.044 })];
    const stats = { knee: [], miss: 0, com: [] };
    const res = cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: 0.4 }, { id: 'down', dur: 2 }, { id: 'touch', dur: 0.8 }, { id: 'up', dur: 2.4 }]), warm: false,
      pose: (u, t) => {
        const L = place(t), w = b.world();
        for (const s of SIDES) { stats.knee.push(L[s].knee); stats.miss = Math.max(stats.miss, L[s].miss); }
        stats.com.push([b.com([], w).x, b.com([], w).z]);
        return { tracks: Object.assign({}, ...bands.map((k) => k.tracks(w))) };
      },
      levels: { gluteus_medius: 1, gluteus_minimus: 1, gluteus_maximus: 0.6, quadriceps: 0.5, tensor_fasciae_latae: 0.4, hamstring: 0.2, erector_spinae: 0.2 },
      gear: (frames, tracks) => bands.map((k) => k.gear(tracks, log)),
    });
    for (const k of bands) k.drift(res.frames, log);
    log(`колени ${Math.min(...stats.knee).toFixed(0)}–${Math.max(...stats.knee).toFixed(0)}°, не достаёт ${stats.miss.toFixed(1)} мм; центр тяжести внутри опоры на ${(Math.min(...stats.com.map((c, i) => inside(W.poly[i], c))) * 1000).toFixed(1)} мм, давление — на ${(Math.min(...stats.com.map((_, i) => inside(W.poly[i], press(stats.com, i)))) * 1000).toFixed(1)} мм; таз качается ±${cm(Math.max(...res.frames.map((f) => Math.abs(f.shift.x))))} см`);
    return res;
  },

  // Стойка слева. Левая нога, которую лента тянет к стойке, идёт внутрь и проходит перед опорной; таз и корпус не двигаются, левая рука держится за стойку
  'band-adduction': (fig, log) => {
    const post = { kind: 'post', x: 0.61, z: 0.1, r: 0.026, height: 1.45 }, held = V(post.x, 1.21, post.z), foot = { x: 0.08, z: 0, yaw: 9 }, hip = 0.873;
    const b = new Body(fig), G = gripFor(fig, post.r + 0.0025, 8, log); // чуть свободнее: ладонь обнимает стойку, а не тонет в ней
    b.grasp({ ...G, slant: 8 }, ['l']);
    b.fingers.r = LOOSE;
    b.spine = { flexion: 0 };
    b.setArm('r', { flexion: 3, abduction: 9, rotation: 4, elbow: 16, supination: -72 });
    // u = 1 — нога перед опорной, 0 — отведена к стойке
    const leg = (u) => { b.leg.l = { thigh: { flexion: lerp(9, 20, u), abduction: lerp(26, -14, u), rotation: lerp(4, 6, u) }, shin: { flexion: 6 }, foot: { dorsiflexion: 2 }, toes: {} }; };
    const over = V(-foot.x - 0.004, 0, b.arch(foot));
    /** Где стоять телу, чтобы центр тяжести был точно над опорной стопой. */
    const stand = (u) => { leg(u); let L; for (let k = 0; k < 6; k++) { b.shift.y += hip - b.joint('thigh_r').y; L = b.step('r', foot); const c = b.com(); b.shift.x += over.x - c.x; b.shift.z += over.z - c.z; } return { L, x: b.shift.x, z: b.shift.z }; };
    const [far, near] = [stand(0), stand(1)], rest = { x: (far.x + near.x) / 2, z: (far.z + near.z) / 2 };
    const place = (u) => { const s = stand(u); b.shift.x = lerp(rest.x, s.x, 0.4); b.shift.z = lerp(rest.z, s.z, 0.4); b.shift.y += hip - b.joint('thigh_r').y; return b.step('r', foot); };
    const pole = V(0.1, -1, -0.45), hold = (o) => b.reach('l', (h) => [at(h.hold, held), along(h.dir, Y.clone().negate()), elbowTo(h, pole, 12)], o);
    place(0.5);
    b.arm.l.elevation = 4;
    b.aimAt('l', held.clone().add(V(-0.075, 0, -0.03)), pole, 0);
    hold({ iters: 200, calm: 0 });
    const bands = strap('ankle', [ring(b, 'l', 'shin', { above: 0.07, reach: 0.036 }), { at: [post.x, 0.17, post.z], r: post.r }], { width: 0.044, tight: 1.1 }), stats = { com: [], knee: [], ankle: [] };
    const res = cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: 0.35 }, { id: 'down', dur: 2 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.35 }]),
      pose: (u) => {
        const L = place(u);
        hold();
        const w = b.world(), c = b.com([], w);
        stats.com.push([c.x - over.x, c.z - over.z]); stats.knee.push(L.knee); stats.ankle.push(b.joint('foot_l', w));
        return { at: { l: held }, tracks: bands.tracks(w) };
      },
      levels: { 'adductor_longus@l': 1, 'adductor_brevis@l': 1, 'adductor_magnus@l': 1, 'gracilis@l': 1, 'pectineus@l': 0.9, 'gluteus_medius@r': 0.3, 'gluteus_minimus@r': 0.3 },
      gear: (frames, tracks) => [post, bands.gear(tracks, log)],
    });
    bands.drift(res.frames, log);
    const span = (k) => `${cm(Math.min(...stats.ankle.map((p) => p[k])))}…${cm(Math.max(...stats.ankle.map((p) => p[k])))}`;
    log(`опорное колено ${Math.min(...stats.knee).toFixed(0)}–${Math.max(...stats.knee).toFixed(0)}°, рука ${b.text('l')}; центр тяжести от середины стопы вбок до ${cm(Math.max(...stats.com.map((c) => Math.abs(c[0]))))} см, вдоль до ${cm(Math.max(...stats.com.map((c) => Math.abs(c[1]))))} см; голеностоп левой x ${span('x')}, y ${span('y')}, z ${span('z')} см`);
    return res;
  },
};
