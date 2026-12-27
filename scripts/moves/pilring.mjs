// Пилатес с кольцом: стоя, на спине, на животе, на боку и сидя. Кольцо пружинит (lib/pilring.mjs), движения тела — как в упражнениях без него.
import { lerp, s5, tempo } from './lib/kit.mjs';
import { BEND, Body, cm, feetOn, legText, part, poised, SIDES, spread, V, X, xyz, Y } from './lib/sidebends.mjs';
import { cycle } from './lib/cycle.mjs';
import { footing as steadyText } from './lib/lunge-kit.mjs';
import { glide, pace } from './lib/pilates2-mat.mjs';
import { chestOf, seated } from './lib/pilates3-seat.mjs';
import { armsText, atAnkles, atKnees, atLegs, clasped, girdle, half, intoPad, palms, reaching, rider, RING, say, swung, track } from './lib/pilring.mjs';
import { bridge } from './lib/bridges-floor.mjs';
import { dress, openHand } from './lib/hands.mjs';
import { clasp } from './lib/bands-clasp.mjs';
import { squatting, stance, tell } from './lib/squat-body.mjs';
import { CLOSED, floorReport, hold as keepLegs, lay, layText, leg, legDir, trunkOf, trunkTo } from './lib/pilates-supine.mjs';
import { along, evenly, peel, step } from './lib/pilates-roll.mjs';
import { upToV } from './lib/pilmat1-rise.mjs';
import { curling, lean } from './lib/crunches.mjs';
import { LIFTED, armsAlong } from './lib/still-pilates.mjs';
import { air, alongside, lieDown, liftsText, matGear } from './lib/supine.mjs';
import { proneRest } from './lib/legmach-curls.mjs';
import { floorText, legAlong, legDown, lieOnArm, matGear as sideMat, palmAhead, ray } from './lib/sidelying.mjs';
import { palms as onFloor } from './posterior.mjs';

const F = 0.012, ring = () => [RING], HIPS = (k) => ({ iliacus: k, psoas_major: k, rectus_femoris: k }), CORE = { rectus_abdominis: 1, transversus_abdominis: 1, external_oblique: 0.6, internal_oblique: 0.6, ...HIPS(0.5) };
/** Направление рук, когда человек лежит или сидит головой к −z: a — от горизонтали вперёд, ° (90 — вверх, 180 — за голову). */
const armsAt = (a) => V(0, Math.sin((a * Math.PI) / 180), Math.cos((a * Math.PI) / 180));
/** Стопы на коврике, колени согнуты. */
const soles = (b) => SIDES.map((s) => b.step(s, { x: 0.115, z: 0.5, y: F, yaw: 6, pole: V(s === 'r' ? -0.1 : 0.1, 1, 0) }));
/** Приводящие мышцы бедра. */
const inner = (k) => ({ adductor_longus: k, adductor_brevis: k, adductor_magnus: k, gracilis: k, pectineus: k });

export const moves = {
  // ---------- стоя, кольцо в ладонях ----------
  // Ладони сближаются на выдохе, держат две секунды и плавно отпускают; плечи и корпус на месте
  'n90065': (fig, log) => {
    const b = new Body(fig), { spot, z, legs } = feetOn(b, { x: 0.115, yaw: 8 }), hold = palms(b);
    b.pitch = 1; b.spine = { flexion: [1, 1, 1, 0, -1] }; b.neck = { flexion: 2 };
    b.hipsAt(V(0, 0.87, 0));
    girdle(b, { protraction: 2, elevation: -6 });
    const st = poised(b, { z, knee: 6, feet: spot, legs, hipX: 0 }), S = b.joint('upper_arm_r').setX(0), tilt = 0.28, c = S.add(V(0, -0.13, 0.49));
    const at = { c, y: V(0, Math.cos(tilt), -Math.sin(tilt)) }, dir = V(0, Math.sin(tilt), Math.cos(tilt));
    const pose = (u) => { girdle(b, { protraction: lerp(1, 5, u), elevation: -6 }); const s = lerp(1, 7, u); return { r: hold(at, s, { dir, pole: V(-1, -0.7, -0.25) }), tracks: track(at, s) }; };
    for (const u of [0, 1]) { const { r } = pose(u); log(`u ${u}: ${legText(st.legs)}, кольцо ${say(at.c)}, локоть ${say(b.joint('forearm_r'))}, ${armsText(b, r)}`); }
    return cycle(b, log, { rhythm: tempo([{ id: 'top', dur: 2 }, { id: 'down', dur: 1.2 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.2 }]), pose, levels: { chest: 1, front_deltoids: 0.5, triceps: 0.35 }, gear: ring });
  },

  // Руки над головой, локти мягкие: ладони сжимают кольцо, плечи остаются внизу
  'n100281': (fig, log) => {
    const b = new Body(fig), { spot, z, legs } = feetOn(b, { x: 0.105, yaw: 6 }), hold = palms(b);
    b.pitch = 1; b.spine = { flexion: [1, 1, 1, 0, -1] }; b.neck = { flexion: 2 };
    b.hipsAt(V(0, 0.87, 0));
    girdle(b, { protraction: 0, elevation: -4 });
    const st = poised(b, { z, knee: 6, feet: spot, legs, hipX: 0 }), S = b.joint('upper_arm_r').setX(0), at = { c: S.add(V(0, 0.625, 0.02)), y: Y };
    const pose = (u) => { const s = lerp(1, 7, u); return { r: hold(at, s, { dir: V(0, 1, 0.02), pole: V(-1, 0, 0.35) }), tracks: track(at, s) }; };
    for (const u of [0, 1]) { const { r } = pose(u); log(`u ${u}: ${legText(st.legs)}, кольцо ${say(at.c)}, плечо ${say(b.joint('upper_arm_r'))}, локоть ${say(b.joint('forearm_r'))}, ${armsText(b, r)}`); }
    return cycle(b, log, { rhythm: tempo([{ id: 'top', dur: 0.6 }, { id: 'down', dur: 1.4 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.4 }]), pose, levels: { front_deltoids: 1, chest: 0.5 }, gear: ring });
  },

  // Вытянуться вверх и вбок, вернуться через середину и в другую сторону; таз над стопами, кольцо едет вместе с грудью
  'n100286': (fig, log) => {
    const b = new Body(fig), foot = { x: 0.05, yaw: 3 }, { spot, z, legs } = feetOn(b, foot), hold = palms(b), TILT = 34;
    b.hipsAt(V(0, 0.87, 0));
    girdle(b, { protraction: 0, elevation: 0 });
    const trunk = (c) => { // c: 1 — наклон вправо, −1 — влево
      b.pitch = 1; b.roll = 0;
      b.spine = { flexion: [1, 1, 1, 0, -1], side_bend: spread(BEND, -TILT * c) }; b.neck = { flexion: 2, side_bend: -2.5 * c };
      return poised(b, { z, knee: 7, feet: spot, legs, hipX: 0.02 * c });
    };
    trunk(0);
    const own = rider(b, b.joint('upper_arm_r').setX(0).add(V(0, 0.622, 0.01)));
    const pose = (c) => {
      const st = trunk(c), C = chestOf(b), at = { c: own().addScaledVector(C.x, 0.012 * c), x: C.x, y: C.y }, s = lerp(1.5, 4.5, Math.abs(c));
      return { st, at, r: hold(at, s, { dir: C.y, pole: { r: C.x.clone().multiplyScalar(-1).addScaledVector(C.z, 0.35), l: C.x.clone().addScaledVector(C.z, 0.35) } }), tracks: track(at, s) };
    };
    for (const c of [0, 1]) { const { st, at, r } = pose(c); log(`c ${c}: ${legText(st.legs)}, кольцо ${say(at.c)}, центр тяжести ${cm(st.com.x)} ${cm(st.com.z)}, таз ${xyz(b.hips())}, ${armsText(b, r)}`); }
    const side = (way, next) => [{ id: 'top', dur: 0.5, way }, { id: 'down', dur: 1.5, way }, { id: 'touch', dur: 0.25, way }, { id: 'up', dur: 1.5, way: next }], rhythm = pace([...side(1, -1), ...side(-1, 1)], s5);
    const res = cycle(b, log, { rhythm, pose: (u, t) => ({ tracks: pose(rhythm.now(t).way * u).tracks }), levels: { external_oblique: 1, internal_oblique: 1, rectus_abdominis: 0.6 }, gear: ring });
    steadyText(b, res.frames, 0, log, { load: () => [] });
    return res;
  },

  // ---------- кольцо между коленями ----------
  // Спина отходит от коврика по позвонку, колени всё время сжимают кольцо, наверху — сильнее
  'n100277': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 3 }), foot = { x: 0.18, z: 0.86, yaw: 4, y: F };
    dress(b, H);
    const hands = onFloor(b, H, { x: 0.295, z: 0.482, pole: V(-1, -0.2, 0) }), hold = clasped(b, { what: 'колени', range: [-0.3, 1.3], spot: () => atKnees(b, { up: 0.008, lean: 14 }), open: (k) => { const r = b.step('r', { ...foot, pole: V(-k, 1, 0.6) }); b.mirror('r', ['leg']); return r; } });
    let now;
    const legs = (u) => { now = hold(lerp(1.5, 6.5, u)); return now.leg; };
    const res = bridge(fig, log, b, {
      legs, hands, roll: [3, 3, 2.5, 1.5, 0], after: () => ({ tracks: track(now.at, now.s) }),
      rhythm: tempo([{ id: 'top', dur: 0.9 }, { id: 'down', dur: 2.2 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.7 }]),
      levels: { gluteal: 1, ...inner(1), hamstring: 0.5 }, gear: () => [RING, { kind: 'mat', width: 0.86, thick: F, length: 1.62, z: 0.36 }],
    });
    log(`кольцо: ${say(now.at.c)}, колени ${say(b.joint('shin_r'))}, в накладку ${cm(now.deep)} см, ${now.k.toFixed(2)}`);
    return res;
  },

  // Стопы шире плеч, кольцо чуть выше коленей: на вдохе вниз, на выдохе вверх и сильнее сжать
  'n100285': (fig, log) => {
    const b = new Body(fig), foot = { x: 0.255, z: 0, yaw: 24 }, turn = { v: 20 };
    b.spine = { flexion: [0, 0, -1, -1, -1] }; b.hipsAt(V(0, 0.85, 0)); b.steps(foot);
    clasp(b, { p: b.joint('upper_arm_r').setX(0).add(V(0, -0.14, 0.27)) }, log);
    const body = squatting(b, { feet: () => stance({ ...foot, knee: turn.v }), lean: [30, 3], knee: [98, 23], neck: [-6, -2] });
    let u0 = 1;
    const hold = clasped(b, { what: 'колени', range: [-10, 70], steps: 13, spot: () => atKnees(b, { up: 0.01, lean: -4 }), open: (k) => { turn.v = k; return body(u0); } });
    const pose = (u) => { u0 = u; const r = hold(lerp(2, 8, u)); return { r, tracks: track(r.at, r.s) }; };
    for (const u of [1, 0.5, 0]) { const { r } = pose(u); tell(b, log, `u ${u}`, foot); log(`  кольцо ${say(r.at.c)}, в накладку ${cm(r.deep)} см, колени наружу ${r.k.toFixed(1)}°`); }
    const res = cycle(b, log, { rhythm: tempo([{ id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.5 }, { id: 'top', dur: 0.5 }, { id: 'down', dur: 2 }]), pose, levels: { rectus_femoris: 1, vastus_lateralis: 1, vastus_medialis: 1, vastus_intermedius: 1, gluteus_maximus: 0.8, ...inner(0.8), lower_back: 0.4 }, gear: ring });
    steadyText(b, res.frames, 0, log, { load: () => [] });
    return res;
  },

  // Ноги «столиком», кольцо между коленями; голова и плечи подняты, прямые руки пружинят: пять махов на вдох, пять на выдох
  'n100275': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: -9, curl: [4, 5, 4] }), BEAT = 0.8;
    girdle(b, { protraction: 6, elevation: -6 });
    const legs = (x) => { for (const s of SIDES) air(b, s, { thigh: 92, shin: 2, x: x * 0.96, point: 42, out: 0.12 + x * 1.1, yaw: 6 }); };
    legs(0.2);
    const inhale = (lay(b, { ...LIFTED, top: F }), trunkOf(b));
    log(`вдох: ${layText(b, F)}, плечи ${say(b.joint('upper_arm_r'))}`);
    const exhale = (lay(b, { ...LIFTED, spine: [2, 5, 9, 14, 16], top: F }), trunkOf(b));
    log(`выдох: ${layText(b, F)}, плечи ${say(b.joint('upper_arm_r'))}`);
    const hold = clasped(b, { what: 'колени', range: [0.1, 0.36], spot: () => atKnees(b, { up: 0.004, lean: 42 }), open: legs });
    const pose = (_, t) => {
      const breath = (1 - Math.cos((t / (10 * BEAT)) * 2 * Math.PI)) / 2, press = Math.sin((t / BEAT) * 2 * Math.PI);
      trunkTo(b, exhale, inhale, breath);
      const r = hold(lerp(6.5, 4, breath)), a = armsAlong(b, H, { angle: -5 + 4.2 * press, out: 7 });
      return { r, a, tracks: track(r.at, r.s) };
    };
    for (const t of [0, 4]) { const { r } = pose(0, t); log(`${t} с: кольцо ${say(r.at.c)}, колени ${say(b.joint('shin_r'))}, лодыжки ${say(b.joint('foot_r'))}, в накладку ${cm(r.deep)} см, ${b.text()}`); }
    const res = cycle(b, log, { rhythm: tempo([{ id: 'hold', dur: 5 * BEAT }, { id: 'up', dur: 5 * BEAT }]), pose, levels: { rectus_abdominis: 1, transversus_abdominis: 0.9, external_oblique: 0.5, internal_oblique: 0.5, ...inner(0.6) }, gear: () => [RING, matGear(-0.1, { length: 1.72 })] });
    floorReport(b, res.frames.filter((_, i) => i % 12 === 0), F, log);
    return res;
  },

  // ---------- кольцо между лодыжками ----------
  // Ноги смотрят вверх и чуть вперёд; лодыжки медленно сходятся и отпускают кольцо, таз и поясница лежат
  'n100278': (fig, log) => {
    const b = new Body(fig), foot = { foot: { dorsiflexion: -34, inversion: -4 }, toes: { extension: -8 } }, UP = 80;
    const open = (k) => { for (const s of SIDES) leg(b, s, { dir: legDir(s, UP, -k), bend: 4, pole: V(s === 'r' ? -0.12 : 0.12, 0.18, -1), ...foot }); };
    open(9);
    lieDown(b, F, () => open(9), {}, log);
    const arms = alongside(b, F, { out: 0.07 }, log), hold = clasped(b, { what: 'лодыжки', range: [0, 18], spot: () => atAnkles(b, { up: 0.012 }), open });
    const pose = (u) => { const r = hold(lerp(1, 7, u)); arms(); return { r, tracks: track(r.at, r.s) }; };
    for (const u of [0, 1]) { const { r } = pose(u); log(`u ${u}: кольцо ${say(r.at.c)}, ноги в стороны ${r.k.toFixed(1)}°, лодыжки ${say(b.joint('foot_r'))}, в накладку ${cm(r.deep)} см, ${liftsText(b, F)}`); }
    return cycle(b, log, { rhythm: tempo([{ id: 'top', dur: 0.6 }, { id: 'down', dur: 1.5 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.5 }]), pose, levels: { ...inner(1), rectus_abdominis: 0.5, transversus_abdominis: 0.5 }, gear: () => [RING, matGear(-0.18, { length: 1.72 })] });
  },

  // На животе, лоб на кистях: прямые ноги с кольцом поднимаются из тазобедренных суставов, таз прижат
  'n100343': (fig, log) => {
    const b = new Body(fig), low = proneRest(b, log, { T: F, foot: -50 });
    let u0 = 0;
    const open = (k) => { for (const s of SIDES) b.leg[s] = { thigh: { flexion: lerp(low.thigh, -13, u0), abduction: k }, shin: { flexion: lerp(low.shin, 2, Math.min(1, u0 * 2)) }, foot: { dorsiflexion: -50 }, toes: { extension: -5 } }; };
    const hold = clasped(b, { what: 'лодыжки', range: [0, 20], spot: () => atAnkles(b, { up: 0.012 }), open });
    const pose = (u) => { u0 = u; const r = hold(lerp(2, 6, u)); return { r, tracks: track(r.at, r.s) }; };
    const knees = b.patch('колени', /^(thigh|shin)(_ease\d)?_[rl]/, (p, n) => n[2] > 0.3 && p[1] > 0.3 && p[1] < 0.6), soles = b.patch('стопы', /^(foot|toes)/);
    for (const u of [0, 0.5, 1]) { const { r } = pose(u); log(`u ${u}: кольцо ${say(r.at.c)}, ноги в стороны ${r.k.toFixed(1)}°, в накладку ${cm(r.deep)} см, колени над ковриком ${cm(b.gap(knees, Y, F))}, стопы ${cm(b.gap(soles, Y, F))} см`); }
    return cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: 0.8 }, { id: 'down', dur: 1.8 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.6 }]), pose, levels: { gluteal: 1, hamstring: 0.6, lower_back: 0.5, ...inner(0.5) },
      gear: () => [RING, { kind: 'mat', width: 0.72, length: 1.95, thick: F, z: Math.round((b.hips().z - 0.05) * 1e4) / 1e4 }],
    });
  },

  // На боку: верхняя нога тянет вверх, кольцо чуть расправляется, и вслед за ним от коврика отходит нижняя
  'n100279': (fig, log) => {
    const b = new Body(fig), look = { bend: 3, foot: -28 }, low = () => legDown(b, { ahead: 2, ...look }), high = (k) => legAlong(b, 'r', { dir: ray(2, k), ...look, turn: 6 }), LIFT = 13;
    lieOnArm(b, { legs: () => { low(); high(17); } }, log);
    const put = palmAhead(b, {}, log), side = b.spine.side_bend;
    low();
    const own = structuredClone({ shin: b.leg.l.shin, toes: b.leg.l.toes }), thigh = b.leg.l.thigh.quat.clone(), sole = b.leg.l.foot.quat.clone();
    let s0 = 6;
    const hold = clasped(b, { what: 'лодыжки', range: [5, 60], sink: 0.003, spot: () => atLegs(b, s0, { sink: 0.003 }), open: high });
    const pose = (u) => {
      b.spine.side_bend = side;
      s0 = lerp(6.5, 2.5, part(u, 0, 0.55)); swung(b, 'l', { ...own, thigh: { quat: thigh }, foot: { quat: sole } }, X, LIFT * part(u, 0.12, 1));
      const r = hold(s0); put();
      return { r, tracks: track(r.at, r.s) };
    };
    for (const u of [0, 0.3, 0.6, 1]) { const { r } = pose(u); log(`u ${u}: кольцо ${say(r.at.c)} (${(half(r.s) * 200).toFixed(1)} см), верхняя нога ${r.k.toFixed(1)}°, лодыжки ${say(b.joint('foot_r'))} | ${say(b.joint('foot_l'))}, в накладки ${cm(r.deep)} ${cm(intoPad(b, r.at, r.s, 'лодыжки', 'l'))} см; ${floorText(b)}`); }
    return cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: 0.6 }, { id: 'down', dur: 1.7 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.6 }]), pose,
      levels: { 'gluteus_medius@r': 1, 'gluteus_minimus@r': 1, 'gluteus_maximus@r': 0.7, 'adductor_longus@l': 0.6, 'adductor_brevis@l': 0.6, 'adductor_magnus@l': 0.6, 'gracilis@l': 0.6 }, gear: () => [RING, sideMat(0.12, 2)],
    });
  },

  // ---------- лёжа и сидя, кольцо в ладонях ----------
  // Руки с кольцом уходят за голову, рёбра и поясница остаются на коврике; возвращаясь, ладони сдавливают кольцо
  'n100280': (fig, log) => {
    const b = new Body(fig), put = palms(b), way = glide([[0, 166], [1, 90]]);
    girdle(b, { protraction: 2, elevation: 0 });
    lieDown(b, F, () => soles(b), {}, log);
    const pose = (u) => { girdle(b, { protraction: lerp(0, 3, u), elevation: lerp(4, -2, u) }); const s = lerp(1.5, 5.5, u), r = reaching(b, put, s, { d: armsAt(way(u)), bend: 13 }); return { ...r, tracks: track(r.at, s) }; };
    for (const u of [0, 0.5, 1]) { const { at, r } = pose(u); log(`u ${u}: руки под ${way(u).toFixed(0)}°, кольцо ${say(at.c)}, плечо ${say(b.joint('upper_arm_r'))}, ${armsText(b, r)}, ${liftsText(b, F)}`); }
    return cycle(b, log, { rhythm: tempo([{ id: 'touch', dur: 0.5 }, { id: 'up', dur: 1.7 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 1.9 }]), pose: (u) => ({ tracks: pose(u).tracks }), levels: { rectus_abdominis: 1, transversus_abdominis: 1, latissimus_dorsi: 0.6, front_deltoids: 0.45, back_deltoids: 0.45 }, gear: () => [RING, matGear(-0.32, { length: 1.95 })] });
  },

  // Плечи всё время подняты, ноги «столиком»: грудь поворачивается к колену, кольцо едет вместе с ней
  'n100283': (fig, log) => {
    const b = new Body(fig), put = palms(b);
    girdle(b, { protraction: 6, elevation: -4 });
    const C = curling(b, { legs: () => SIDES.forEach((s) => air(b, s, { thigh: 92, shin: 2, x: 0.055, point: 48, out: 0, yaw: 4 })), top: { spine: [7, 11, 15, 17, 14], neck: [5, 5, 5] }, turn: [3, 6, 10, 12, 12], bend: [0, 1, 1, 1, 0], head: 3, reach: 2 }, log);
    const pose = (u, c) => { // u — насколько подняты плечи, c: 1 — поворот влево
      C.put(u, c);
      const ch = chestOf(b), s = lerp(2, 5.5, Math.abs(c)), r = reaching(b, put, s, { d: ch.z.clone().addScaledVector(ch.y, 0.1).normalize(), x: ch.x, bend: 20 });
      return { ...r, tracks: track(r.at, s) };
    };
    for (const [u, c] of [[0.8, 0], [1, 1]]) { const { at, r } = pose(u, c); log(`подъём ${u}, поворот ${c}: корпус под ${lean(b).toFixed(0)}°, кольцо ${say(at.c)}, колени ${say(b.joint('shin_r'))}, ${armsText(b, r)}, ${liftsText(b, F)}`); }
    const side = (way, next) => [{ id: 'top', dur: 0.5, way }, { id: 'down', dur: 1.3, way }, { id: 'touch', dur: 0.25, way }, { id: 'up', dur: 1.3, way: next }], rhythm = pace([...side(-1, 1), ...side(1, -1)], s5);
    const res = cycle(b, log, { rhythm, pose: (u, t) => ({ tracks: pose(lerp(0.82, 1, u), rhythm.now(t).way * u).tracks }), levels: { external_oblique: 1, internal_oblique: 1, rectus_abdominis: 1, transversus_abdominis: 0.6, ...HIPS(0.4) }, gear: () => [RING, matGear(-0.1, { length: 1.72 })] });
    floorReport(b, res.frames.filter((_, i) => i % 8 === 0), F, log);
    return res;
  },

  // Сидя с прямыми ногами: поворачивается только корпус, кольцо перед грудью едет вместе с ней
  'n100284': (fig, log) => {
    const b = new Body(fig), put = palms(b, { thumb: null }), sit = seated(b, { top: F, abduction: -1.9, rotation: -15 }), TURN = 42;
    const pose = (c) => {
      sit.trunk({ spine: { flexion: [0, 0, 0, -1, -1], rotation: [0.15, 0.19, 0.22, 0.23, 0.21].map((k) => k * TURN * c) }, neck: { rotation: 0.07 * TURN * c }, arm: { protraction: 3, elevation: -4 } });
      const ch = chestOf(b), s = lerp(1.5, 5.5, Math.abs(c)), d = ch.z.clone().addScaledVector(Y, -0.1).normalize(), r = reaching(b, put, s, { d, x: ch.x, y: ch.y, bend: 34, out: 0.5 });
      return { ...r, tracks: track(r.at, s) };
    };
    for (const c of [0, 1]) { const { at, r } = pose(c); log(`поворот ${c}: кольцо ${say(at.c)}, плечи ${say(b.joint('upper_arm_r'))} | ${say(b.joint('upper_arm_l'))}, ${armsText(b, r)}`); }
    const side = (way, next) => [{ id: 'top', dur: 0.6, way }, { id: 'down', dur: 1.5, way }, { id: 'touch', dur: 0.3, way }, { id: 'up', dur: 1.5, way: next }], rhythm = pace([...side(-1, 1), ...side(1, -1)], s5);
    return cycle(b, log, { rhythm, pose: (u, t) => ({ tracks: pose(rhythm.now(t).way * u).tracks }), levels: { obliques: 1, transversus_abdominis: 0.8, lower_back: 0.5 }, gear: () => [RING, matGear(0.4, { length: 1.6 })] });
  },

  // Из положения лёжа позвонок за позвонком вверх и вперёд над ногами: руки с кольцом идут рядом с ушами, а не выбрасываются вперёд
  'n100276': (fig, log) => {
    const b = new Body(fig), put = palms(b), { poses, lying } = peel(b, { top: F, curve: [11, 14, 15, 14, 12], neck: [8, 8, 7], sit: -7, ...CLOSED }, log);
    const line = glide([[0, 90], [0.22, 88], [0.45, 72], [0.75, 32], [1, -2]]);
    const body = (w) => { girdle(b, { protraction: lerp(2, 8, step(w, 0.2, 0.7)), elevation: lerp(-2, 2, step(w, 0.3, 1)) }); along(b, poses, w); keepLegs(b, lying); };
    const arms = (w) => { const s = lerp(1.5, 5, step(w, 0, 0.5)), r = reaching(b, put, s, { d: armsAt(line(w)), bend: 13 }); return { ...r, s }; };
    const rhythm = tempo([{ id: 'top', dur: 0.6 }, { id: 'down', dur: 3.4 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 3.4 }]);
    body(0); arms(0);
    const way = evenly((w) => { body(w); const { at } = arms(w); return [[1, b.joint('upper_arm_r')], [1, at.c], [0.4, b.joint('head')]]; });
    const share = (t) => { const p = rhythm.phases.find((k) => t < k.to - 1e-9) ?? rhythm.phases.at(-1), x = (t - p.from) / (p.to - p.from); return p.id === 'top' ? 1 : p.id === 'touch' ? 0 : p.id === 'up' ? x : 1 - x; };
    const pose = (_, t) => { const w = way(share(t)); body(w); const r = arms(w); return { tracks: track(r.at, r.s) }; };
    for (const w of [0, 0.25, 0.5, 0.75, 1]) { body(w); const { at, r } = arms(w), c = chestOf(b); log(`${w}: руки под ${line(w).toFixed(0)}°, к корпусу ${(c.y.angleTo(armsAt(line(w))) * 180 / Math.PI).toFixed(0)}° от ушей, кольцо ${say(at.c)}, стопы ${say(b.joint('foot_r'))}, ${armsText(b, r)}`); }
    const res = cycle(b, log, { rhythm, pose, levels: CORE, gear: () => [RING, matGear(0.05, { length: 1.95 })] });
    floorReport(b, res.frames.filter((_, i) => i % 6 === 0), F, log);
    return res;
  },

  // Ноги всё время под 45°: корпус поднимается до равновесия на копчике, кольцо из-за головы приходит параллельно ногам
  'n100282': (fig, log) => {
    const b = new Body(fig), put = palms(b), line = glide([[0, 168], [0.3, 150], [0.75, 60], [1, 45]]);
    girdle(b, { protraction: 2, elevation: 2 });
    const legs = () => { for (const s of SIDES) leg(b, s, { dir: legDir(s, 45, CLOSED.inward), bend: 3, pole: V((s === 'r' ? -1.41 : 1.41) * Math.sin((CLOSED.turnout * Math.PI) / 180), 1, -1) }); };
    let last;
    const arms = (u) => { const s = lerp(1.5, 5, step(u, 0.05, 0.6)); last = { s, ...reaching(b, put, s, { d: armsAt(line(u)), bend: 13 }) }; };
    const V45 = upToV(b, { legs, arms }, log), rhythm = tempo([{ id: 'top', dur: 0.8 }, { id: 'down', dur: 2.8 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 2.6 }]);
    const share = (t) => { const p = rhythm.phases.find((k) => t < k.to - 1e-9) ?? rhythm.phases.at(-1), x = (t - p.from) / (p.to - p.from); return p.id === 'top' ? 1 : p.id === 'touch' ? 0 : p.id === 'up' ? x : 1 - x; };
    const pose = (_, t) => { V45.pose(V45.way(share(t))); return { tracks: track(last.at, last.s) }; };
    for (const u of [0, 0.3, 0.6, 1]) { V45.pose(u); log(`${u}: руки под ${line(u).toFixed(0)}°, кольцо ${say(last.at.c)}, плечи ${say(b.joint('upper_arm_r'))}, ${armsText(b, last.r)}`); }
    const res = cycle(b, log, { rhythm, warm: false, pose, levels: CORE, gear: () => [RING, matGear(-0.26, { length: 1.95 })] });
    floorReport(b, res.frames.filter((_, i) => i % 6 === 0), F, log);
    return res;
  },
};
