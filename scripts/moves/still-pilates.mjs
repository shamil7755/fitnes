// Неподвижные картинки: пилатес. Снаряды — src/body/gear/stills/pilates.ts, виды и описания — src/body/stills/pilates.ts.
import { Body, along, at, elbowTo } from './lib/body.mjs';
import { planted } from './lib/hands.mjs';
import { bisect, bridge, onBlades } from './lib/bridges-floor.mjs';
import { frameAt, freeze, ONE } from './lib/still.mjs';
import { alongside, backOf, behindEars, lieDown, liftsText, settle } from './lib/supine.mjs';
import { down, foot, onSide, prop } from './lib/still-pilates-side.mjs';
import { THUMB, holdShin } from './lib/pilates-hold.mjs';
import { clasp, cushion, skinOf, stretch } from './lib/pilates2-mat.mjs';
import { root } from './lib/solve.mjs';
import { stand } from './lib/base.mjs';
import { gripFor } from './lib/grip.mjs';
import { OVER } from './lib/hang.mjs';
import { FIST, forearm, onKnees, shoulders, tiptoe } from './lib/prone.mjs';
import { palms } from './posterior.mjs';
import { moves as floorAbs } from './absfloor.mjs';
import { CORE, F, LIFTED, SIDES, THREE, V, Y, air, armsAlong, axes, both, cm, dress, floor, kneeGap, lay, layText, lerp, mat, one, openHand, rad, round, seven, sign, soft, spin } from './lib/still-pilates.mjs';

/** Поворот правой кисти или стопы — для левой. */
const mirrored = (q) => new THREE.Quaternion(q.x, -q.y, -q.z, q.w);
const mirrorLeg = (l) => Object.fromEntries(Object.entries(l).map(([k, v]) => [k, v.quat ? { ...v, quat: mirrored(v.quat) } : { ...v }]));
const structuredCloneLegs = (b) => ({ r: b.leg.r, l: b.leg.l });
/** Реформер под лежащего человека: плечевые упоры касаются плеч (или стоят в z = rest), перекладина bar — [высота, z]. */
function reformer(b, top, { bar, rest, hold = false }) {
  const restX = 0.155;
  if (rest === undefined) {
    const P = b.surface(b.patch('верх плеч', /^(clavicle|scapula|upper_arm|spine_05)/)); rest = Infinity;
    for (let i = 0; i < P.length; i += 3) if (Math.abs(Math.abs(P[i]) - restX) < 0.055 && P[i + 1] < top + 0.13) rest = Math.min(rest, P[i + 2]);
    rest -= 0.002;
  }
  const from = rest - 0.36;
  return { kind: 'reformer', top, from: round(from), to: round(rest + 0.72), rest: round(rest), restX, foot: bar, r: 0.02, ends: [round(Math.min(from - 0.28, bar[1] - 2.05)), round(bar[1] + 0.3)], ...(hold ? { hold } : {}) };
}
/** Передвинуть тело: середина плеч — в точке p. */
const toShoulders = (b, p) => { const was = shoulders(b); b.shift.add(p).sub(was); };
const TABLE = { thigh: 92, shin: 1, x: 0.075, point: 45, out: 0.05 };
/** Лёжа на спине, руки вдоль тела; legs() ставит ноги. */
function supine(fig, log, legs, { levels, gear = [mat(-0.92, 0.8)] }) {
  const b = new Body(fig);
  lieDown(b, F, legs(b), {}, log);
  alongside(b, F, {}, log)(80);
  floor(b, log);
  return one(b, log, { levels, gear });
}
/** Голова и лопатки подняты, стопы стоят, пальцы за головой; turn — поворот корпуса влево, доля. */
function chestLift(fig, log, turn, levels) {
  const b = new Body(fig), B = backOf(b), foot = { x: 0.1, z: 0.55, y: F, yaw: 6 }, stand = () => b.steps({ r: { ...foot, pole: V(-0.08, 1, 0) }, l: { ...foot, pole: V(0.08, 1, 0) } });
  lieDown(b, F, stand, {}, log);
  b.spine = { flexion: [6, 9, 13, 14, 12], rotation: [3, 5, 9, 11, 11].map((v) => v * turn), side_bend: [0, 1, 2, 2, 1].map((v) => v * turn) }; b.neck = { flexion: [6, 6, 5], rotation: 3 * turn };
  b.arm.r.protraction = 7 * turn; b.arm.l.protraction = -7 * turn;
  for (let i = 0; i < 4; i++) { settle(b, F, [[B.seat, 0.004], [B.loin, 0.002]]); b.hipsAt(V(0, b.hips().y, 0)); stand(); }
  const hands = behindEars(b, { place: [1.57, -0.045], elbow: V(-1, 0.12, 0), palm: V(0.45, -0.1, 0.9) }, log);
  const r = hands.put(SIDES, { iters: 100 });
  log(`${liftsText(b, F)}; кисти мимо ${r.map((x) => x.off.toFixed(1))} мм, довёрнуты на ${r.map((x) => x.tilt.toFixed(0))}°`);
  return one(b, log, { levels, gear: [mat(-0.86, 0.8)] });
}
/** Кольцо зажато между коленями: open(k) разводит колени, k подбирается. c и up — середина кольца и его ось y. */
const RING = { a: 0.15, b: 0.185 };
const squeeze = (b, open, from, to) => bisect((k) => { open(k); return kneeGap(b) - RING.a - 0.012 + 0.006; }, from, to, 16);

/** Чем тело лежит на коврике: спиной и животом. */
const BACK = [/^(pelvis|spine|scapula|clavicle|thigh|neck|head|upper_arm)/, (p, n) => n[2] < 0.5 && p[1] > 0.6];
const FRONT = [/^(pelvis|spine|clavicle|scapula|thigh)/, (p, n) => n[2] > -0.3 && p[1] > 0.42 && Math.abs(p[0]) < 0.2];
/** Равновесие: наклон таза, при котором центр тяжести над опорой (плюс off метров вперёд). lean(p) ставит позу. */
const poise = (b, bed, lean, p0, off = 0) => { const p = root((x) => { lean(x); return (b.com().z - bed.press().z - off) * 100; }, p0, p0 + 1, 0.02); lean(p); bed.settle(); b.shift.z -= b.hips().z; return p; };
/** Правая ладонь на своём теле: c — ось конечности, r — примерный радиус, n — от тела к ладони, point — куда пальцы, skin — чья кожа. */
const PALM = V(-0.018, -0.075, 0.012), POINT = V(-0.31, -0.89, 0.33).normalize();
function lay_on(b, { c, r, n, point, pole, skin, start = -60, soft: k = 0.5 }, log) {
  const u = n.clone().normalize(), t = point.clone().addScaledVector(u, -point.dot(u)).normalize(), P = pole.clone().normalize(), spot = c.clone().addScaledVector(u, r);
  const rest = (g) => (h, up = 0) => [at(PALM.clone().applyMatrix4(h.m), spot.clone().addScaledVector(u, up), 600 * g), along(POINT.clone().transformDirection(h.m), t, 20 * g), along(h.palm, u.clone().negate(), 20 * g), elbowTo(h, P, 20 * g)];
  b.aimAt('r', spot.clone().addScaledVector(t, -0.07), P, start);
  for (let i = 0; i < 3; i++) b.reach('r', rest(1), { lim: { hand: [-60, 70] } });
  const out = clasp(b, skinOf(b, b.patch(...skin)), rest(k));
  log?.('ладонь на теле, мм:', Object.entries(out).map(([k, v]) => `${k} ${typeof v === 'number' ? v.toFixed(1) : v}`).join(', '), '|', b.text());
  return out;
}
/** Рука держит щиколотку: место на голени (от колена, м) подобрано так, чтобы рука была почти прямой. */
const shinSpot = (b, s, far) => { const k = b.joint('shin_' + s), f = b.joint('foot_' + s), h = b.joint('upper_arm_r'), l = k.distanceTo(f); let best = 0, e = Infinity; for (let d = 0.08; d < l - 0.03; d += 0.005) { const g = Math.abs(k.clone().lerp(f, d / l).distanceTo(h) - far); if (g < e) { e = g; best = d; } } return best; };

export const moves = {
  // Одна нога стоит, другая поднята «столиком»
  's100264': (fig, log) => supine(fig, log, (b) => () => { air(b, 'r', TABLE); b.step('l', { x: 0.09, z: 0.47, y: F, yaw: 5, pole: V(0.05, 1, 0) }); }, { levels: { rectus_abdominis: 1, transversus_abdominis: 1, 'iliacus@r': 0.6, 'psoas_major@r': 0.6, 'rectus_femoris@r': 0.5 } }),
  // Обе ноги «столиком», одна опущена и касается пола носком; угол в колене прежний
  's100265': (fig, log) => supine(fig, log, (b) => {
    const toe = b.patch('носок', /^(foot|toes)_r/);
    return () => { air(b, 'l', TABLE); const a = bisect((t) => { air(b, 'r', { ...TABLE, thigh: t, shin: t - 88 }); return b.gap(toe, Y, F) + 0.002; }, 20, 80); log(`бедро опущено до ${a.toFixed(0)}°`); };
  }, { levels: { rectus_abdominis: 1, transversus_abdominis: 1, iliacus: 0.45, psoas_major: 0.45, rectus_femoris: 0.35 } }),
  // Прямые ноги опущены до полпути, поясница прижата
  's100244': (fig, log) => { const r = floorAbs['lying-leg-raise'](fig, log); return freeze(r, frameAt(r, 0.42), { levels: { ...CORE, rectus_abdominis: 1 } }); },
  's100262': (fig, log) => chestLift(fig, log, 0, { rectus_abdominis: 1, external_oblique: 0.45 }),
  's100263': (fig, log) => chestLift(fig, log, -1, { rectus_abdominis: 1, external_oblique: 0.9, internal_oblique: 0.9 }),
  // Сотня, кольцо между коленями
  's100275': (fig, log) => {
    const b = new Body(fig);
    lay(b, { ...LIFTED, top: F }); log(layText(b, F));
    const legs = (x) => SIDES.forEach((s) => air(b, s, { ...TABLE, thigh: 95, shin: 0, x, out: x * 1.1 }));
    const x = squeeze(b, legs, 0.06, 0.35), k = b.joint('shin_r'), h = b.joint('thigh_r');
    armsAlong(b, openHand(fig, { spread: -9, curl: [4, 5, 4] }), { out: 9 });
    const c = k.clone().lerp(h, 0.12).setX(0);
    log(`голеностоп от середины ${cm(x)} см`); floor(b, log);
    return one(b, log, { levels: { ...CORE, adductor_longus: 0.7, adductor_magnus: 0.7 }, gear: [mat(-0.95, 0.75), { kind: 'pilring', ...RING, at: seven(c, axes(V(1, 0, 0), V(0, 1, 0.12))) }] });
  },
  // Мостик, кольцо между коленями
  's100277': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 3 }, log);
    dress(b, H);
    const hands = palms(b, H, { x: 0.3, z: 0.482, pole: V(-1, -0.2, 0) }), foot = { z: 0.86, yaw: 4, y: 0.01 };
    let x = 0.17;
    const legs = () => { squeeze(b, (k) => { x = k; b.step('r', { ...foot, x, pole: V(-0.02, 1, 0.6) }); }, 0.08, 0.32); b.mirror('r', ['leg']); };
    const res = bridge(fig, log, b, { legs, hands, rhythm: ONE, levels: { gluteal: 1, hamstring: 0.6, abductors: 0.8, erector_spinae: 0.35, abs: 0.25 }, gear: () => [] });
    const k = b.joint('shin_r'), h = b.joint('thigh_r'), d = k.clone().sub(h).setX(0).normalize(), c = k.clone().lerp(h, 0.12).setX(0);
    log(`голеностоп от середины ${cm(x)} см`);
    res.extra.gear = [{ kind: 'mat', width: 0.86, thick: 0.01, length: 1.6, z: 0.36 }, { kind: 'pilring', ...RING, at: seven(c, axes(V(1, 0, 0), V(0, d.z, -d.y))) }];
    return res;
  },

  // На боку: верхняя нога стоит впереди, прямая нижняя поднята
  's100254': (fig, log) => {
    const b = new Body(fig);
    b.step('r', { x: 0.1, z: 0 });
    const lift = b.fig._sole.lift, legs = () => {
      b.leg.l = { thigh: { flexion: 4, abduction: -15, rotation: 6 }, shin: { flexion: 1 }, foot: { dorsiflexion: -8 }, toes: {} };
      const h = b.hips(), toe = V(-0.75, 0, -0.65);
      b.legTo('r', { p: V(h.x - 0.2, F + lift - 0.002, h.z - 0.36), q: foot(fig, 'r', toe, Y), pole: V(-0.55, 1, -0.1) });
    };
    onSide(b, { legs }, log); prop(b, {}, log); floor(b, log);
    return one(b, log, { levels: { 'adductor_magnus@l': 1, 'adductor_longus@l': 1, 'gracilis@l': 1, 'abductors@l': 1, obliques: 0.25 }, gear: [mat(-1.05, 1.18)] });
  },
  // На боку: обе прямые ноги вместе подняты
  's100243': (fig, log) => {
    const b = new Body(fig), legs = () => { for (const [s, a] of [['l', -11], ['r', 6]]) b.leg[s] = { thigh: { flexion: 6, abduction: a, rotation: 3 }, shin: { flexion: 1 }, foot: { dorsiflexion: -45 }, toes: { extension: -10 } }; };
    onSide(b, { legs }, log); prop(b, {}, log); floor(b, log);
    return one(b, log, { levels: { 'adductor_magnus@l': 1, 'adductor_longus@l': 1, 'abductors@l': 1, 'obliques@r': 0.8, 'gluteus_medius@r': 0.7, rectus_abdominis: 0.4 }, gear: [mat(-1.1, 1.18)] });
  },
  // На боку: верхняя нога на высоте таза согнута и вынесена вперёд, нижняя прямая лежит
  's100253': (fig, log) => {
    const b = new Body(fig), low = (k) => { b.leg.l = { thigh: { flexion: 10, abduction: k }, shin: { flexion: 3 }, foot: { dorsiflexion: -25 }, toes: {} }; };
    const legs = () => { down(b, 'l', low, -20, 20); b.leg.r = { thigh: { flexion: 78, abduction: 4, rotation: 0 }, shin: { flexion: 88 }, foot: { dorsiflexion: -40 }, toes: { extension: -8 } }; };
    onSide(b, { legs }, log); legs(); prop(b, { x: -0.27, z: -0.02 }, log); floor(b, log);
    return one(b, log, { levels: { 'gluteal@r': 1, 'gluteus_medius@r': 1, 'quadriceps@r': 0.8, 'iliacus@r': 0.6, 'hamstring@r': 0.5, abs: 0.35 }, gear: [mat(-1.05, 1.18, 0.8)] });
  },
  // На боку, колени согнуты: грудь развёрнута, верхняя рука открыта назад, взгляд за ней
  's100269': (fig, log) => {
    const b = new Body(fig), H = soft(fig), P = openHand(fig, { spread: 0, curl: [6, 8, 6] }), pillow = 0.1;
    const low = (k) => { b.leg.l = { thigh: { flexion: 72, abduction: k }, shin: { flexion: 88 }, foot: { dorsiflexion: -25 }, toes: {} }; };
    const legs = () => { down(b, 'l', low, -25, 25); b.leg.r = { thigh: { flexion: 72, abduction: -3 }, shin: { flexion: 88 }, foot: { dorsiflexion: -25 }, toes: {} }; };
    const lower = () => { const sh = b.joint('upper_arm_l'), y = F + 0.045, p = V(0, y, sh.z + 0.02); p.x = sh.x - Math.sqrt(0.5 ** 2 - (y - sh.y) ** 2 - 0.02 ** 2); return planted(b, 'l', { p, q: mirrored(P.turn(V(0, -1, 0), V(1, 0, 0.02))), pole: V(0, -0.2, -1), wrist: 0, k: 60 }); };
    
    onSide(b, { legs, lower, twist: [-6, -9, -13, -15, -15], pillow, neck: 0, look: -10 }, log); legs();
    b.fingers.r = H.fingers;
    Object.assign(b.arm.r, { protraction: -14, elevation: 0 });
    b.aimAt('r', b.joint('upper_arm_r').add(V(0.47, 0.13, 0.08)), V(0, -0.6, -0.8), 60);
    floor(b, log);
    const h = b.joint('head');
    return one(b, log, { levels: { 'obliques@r': 1, 'obliques@l': 0.7, chest: 0.6, 'back_deltoids@r': 0.7, 'front_deltoids@r': 0.5, erector_spinae: 0.4 }, gear: [{ kind: 'pilmat', width: 1.3, length: 1.75, at: [-0.27, 0.12] }, { kind: 'pilpillow', at: [round(h.x), F, round(h.z + 0.08)], size: [0.42, pillow, 0.3] }] });
  },
  // Боком на левом колене, левая ладонь на полу, правая у головы; правая нога вытянута параллельно полу
  's100255': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 2 }), K = V(0, F + 0.044, 0), A = K.clone().add(V(0.02, -0.01, -0.399)), q = foot(fig, 'l', V(0, -0.45, -0.89), V(0, -0.89, 0.45));
    dress(b, H, ['l']);
    b.spine = { flexion: [1, 1, 1, 0, 0], side_bend: [-2, -2, -2, -2, -1] }; b.neck = { flexion: 2, side_bend: -5 };
    Object.assign(b.arm.l, { protraction: 2, elevation: -6 });
    let p = V(0, 0, 0);
    const set = (roll) => {
      b.roll = roll; const h = b.joint('thigh_l'); b.shift.add(K.clone().add(V(0.03, 0.4212, 0))).sub(h);
      const sh = b.joint('upper_arm_l'); p = V(sh.x + 0.02, F + H.lift, sh.z + 0.02); return p.distanceTo(sh) - 0.495;
    };
    const roll = bisect((r) => -set(r), 45, 100);
    b.legTo('l', { p: A, q, pole: V(0, -0.2, 1) });
    b.leg.r = { thigh: { flexion: 12, abduction: 1, rotation: 0 }, shin: { flexion: 1 }, foot: { dorsiflexion: -40 }, toes: { extension: -8 } };
    const leg = bisect((a) => { b.leg.r.thigh.abduction = a; return b.joint('foot_r').y - b.joint('thigh_r').y; }, -20, 60);
    const free = behindEars(b, {}, log).put(['r'], { iters: 100 });
    dress(b, H, ['l']);
    b.aimAt('l', p.clone().add(V(0, 0.03, 0)), V(0, 0, -1), -60);
    const e = planted(b, 'l', { p, q: mirrored(H.turn(Y, V(-0.93, 0, 0.35))), pole: V(0.1, 0, -1) });
    log(`корпус ${roll.toFixed(0)}°, нога ${leg.toFixed(0)}°, рука ошибка ${e.error.toFixed(1)}, довёрнута ${e.tilt.toFixed(0)}°, ${b.text('l')}; у головы мимо ${free[0].off.toFixed(1)}`);
    floor(b, log);
    const c = b.hips();
    return one(b, log, { levels: { 'gluteal@r': 1, 'gluteus_medius@r': 1, obliques: 0.8, rectus_abdominis: 0.5, 'iliacus@r': 0.4, 'quadriceps@r': 0.35, 'deltoid_lateral@l': 0.35 }, gear: [{ kind: 'pilmat', width: 1.75, length: 0.68, at: [round(c.x - 0.02), -0.13] }] });
  },
  // Боковая планка на прямой левой руке: корпус скручен к полу, таз высоко, правая рука проведена под ним
  's100256': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 3 }), S = soft(fig), p = V(0, F + H.lift, 0);
    dress(b, H, ['l']); dress(b, S, ['r']);
    b.pelvis = { quat: spin(Y, -42) }; b.spine = { flexion: [4, 5, 5, 4, 3], rotation: [6, 9, 12, 13, 12] }; b.neck = { flexion: 4, rotation: 6 };
    Object.assign(b.arm.l, { protraction: -4, elevation: -4 }); Object.assign(b.arm.r, { protraction: 16, elevation: 0 });
    const toe = { r: tiptoe(fig, { x: 0.06, z: -1.02, yaw: 42, floor: F }), l: tiptoe(fig, { x: 0.05, z: -1.12, yaw: -42, floor: F }) };
    b.pitch = 118;
    for (const s of SIDES) b.leg[s] = { thigh: { flexion: 42 }, shin: { flexion: 2 }, foot: {}, toes: {} };
    const sh = V(0, p.y + 0.513, 0), knees = V(-0.67, -0.6, 0.2);
    let zs, legs, e;
    b.aimAt('l', p.clone().add(V(0, 0.03, 0)), V(0.6, 0, -0.7), -60);
    for (let k = 0; k < 4; k++) { // плечо идёт за рукой, поэтому в несколько проходов
      const was = b.joint('upper_arm_l'); b.shift.add(sh).sub(was);
      const T = SIDES.map((s) => { const t = toe[s].on(52); return s === 'r' ? t : { p: V(-t.p.x, t.p.y, t.p.z), q: mirrored(t.q), toes: mirrored(t.toes) }; });
      // стопы встают туда, куда достают прямые ноги
      zs = SIDES.map((s, i) => { const h = b.joint('thigh_' + s), t = T[i].p, l = 0.8195; const z = h.z - Math.sqrt(Math.max(0.01, l * l - (h.y - t.y) ** 2 - (h.x - t.x) ** 2)); T[i].p = V(t.x, t.y, z); return z; });
      legs = SIDES.map((s, i) => b.legTo(s, { ...T[i], pole: knees }));
      e = planted(b, 'l', { p, q: mirrored(H.turn(Y, V(0, 0, 1))), pole: V(0.6, 0, -0.8) });
    }
    b.aimAt('r', b.joint('upper_arm_r').add(V(0.36, -0.12, -0.32)), V(-0.5, -0.7, 0.5), -60);
    log(`таз ${b.hips().toArray().map(cm)}, плечо ${b.joint('upper_arm_l').toArray().map(cm)}, стопы z ${zs.map(cm)}, колени ${legs.map((l) => l.knee.toFixed(0))}, не достаёт ${legs.map((l) => l.miss.toFixed(0))}, рука ${e.error.toFixed(1)}/${e.tilt.toFixed(0)}°, ${b.text('l')}`);
    floor(b, log);
    return one(b, log, { levels: { obliques: 1, rectus_abdominis: 0.7, 'front_deltoids@l': 0.5, 'deltoid_lateral@l': 0.6, 'triceps@l': 0.3, 'gluteus_medius@l': 0.4 }, gear: [mat(Math.min(...zs) - 0.3, 0.3)] });
  },

  // Равновесие за седалищными костями: прямые ноги разведены на ширину плеч, руки держат голени
  's100242': (fig, log) => {
    const b = new Body(fig), bed = cushion(b, { part: b.patch('back', ...BACK), top: F, volume: 1e-5 });
    b.spine = { flexion: [9, 11, 11, 9, 7] }; b.neck = { flexion: [5, 4, 3] };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 12, elevation: 0 });
    both(b, { thigh: { flexion: 109, abduction: 15, rotation: 4 }, shin: { flexion: 0 }, foot: { dorsiflexion: -46 }, toes: { extension: -12 } });
    const lean = (p) => { b.pelvis = { flexion: p }; b.shift.set(0, 0, 0); };
    lean(-38); b.setArms({ flexion: 80, abduction: 10, elbow: 10 });
    const s = shinSpot(b, 'r', 0.565);
    holdShin(b, { leg: 'r', s, out: V(-1, 0.1, 0.2), pole: V(-1, -0.5, 0.1), thumb: -1, turn: 0.3, slant: 20, tilt: 0.3 }, log);
    b.fingers.l = b.fingers.r; b.mirror('r', ['arm']);
    log(`таз ${poise(b, bed, lean, -38).toFixed(1)}°, хват ${cm(s)} см от колена`); floor(b, log);
    return one(b, log, { levels: { ...CORE, rectus_abdominis: 1, hamstring: 0.6 }, gear: [mat(-0.85, 0.75)] });
  },
  // Сгруппирован на копчике, колени разведены, голени скрещены, руки держат стопы
  's100248': (fig, log) => {
    const b = new Body(fig), bed = cushion(b, { part: b.patch('back', ...BACK), top: F, volume: 1e-5 });
    b.spine = { flexion: [16, 17, 17, 16, 15] }; b.neck = { flexion: [11, 11, 10] };
    b.pelvis = { flexion: -52 }; b.setArms({ abduction: 15, flexion: 60, elbow: 60, protraction: 12 });
    const hip = b.hips();
    // правая голень спереди, левая за ней; колени наружу
    const A = { r: hip.clone().add(V(0.075, 0.07, 0.385)), l: hip.clone().add(V(-0.075, 0.06, 0.29)) };
    for (const s of SIDES) { const k = sign(s); b.legTo(s, { p: A[s], q: foot(fig, s, V(-k * 0.62, -0.42, 0.66), V(0, 0.75, -0.6)), pole: V(k * 1.1, 1, 0.1) }); }
    const legs = structuredCloneLegs(b), lean = (p) => { b.leg = legs; b.pelvis = { flexion: p }; b.shift.set(0, 0, 0); };
    // правая рука держит левую стопу снаружи (она справа), левая — правую
    const hold = (s, side) => {
      const f = b.joint('foot_' + s), t = b.joint('toes_' + s), c = f.clone().lerp(t, 0.45);
      const flipped = side === 'l', v = (a) => (flipped ? V(-a.x, a.y, a.z) : a);
      return { c: v(c), d: v(t.clone().sub(f)) };
    };
    const first = hold('l', 'r');
    lay_on(b, { c: first.c, r: 0.045, n: V(-0.6, 0.8, 0.1), point: V(0.3, -0.3, 1), pole: V(-1, 0.3, -0.1), skin: ['стопа левая', /^(foot|toes|shin)(_ease\d)?_l/] }, log);
    const right = { arm: b.arm.r, fingers: b.fingers.r };
    // левая рука считается в отражении: ноги меняются местами
    b.leg = { r: mirrorLeg(legs.l), l: mirrorLeg(legs.r) };
    const f = b.joint('foot_l'), t = b.joint('toes_l');
    lay_on(b, { c: f.clone().lerp(t, 0.6), r: 0.045, n: V(-0.6, 0.8, 0.1), point: V(0.3, -0.3, 1), pole: V(-1, 0.3, -0.1), skin: ['стопа левая', /^(foot|toes|shin)(_ease\d)?_l/] }, log);
    b.fingers.l = b.fingers.r; b.mirror('r', ['arm']);
    b.arm.r = right.arm; b.fingers.r = right.fingers; b.leg = legs;
    log(`таз ${poise(b, bed, lean, -52).toFixed(1)}°`); floor(b, log);
    return one(b, log, { levels: { ...CORE, rectus_abdominis: 1, erector_spinae: 0.3 }, gear: [mat(-0.8, 0.75)] });
  },
  // Стойка на плечах: одна нога за головой, руки держат её лодыжку, другая смотрит вверх
  's100274': (fig, log) => {
    const b = new Body(fig), put = onBlades(b, { girdle: { protraction: 4, elevation: 6 }, high: true });
    const toe = b.patch('носок', /^(foot|toes)_l/);
    b.arm.r.elbow = b.arm.l.elbow = 10;
    put(88, [6, 8, 9, 9, 8]);
    const legs = () => {
      const h = b.joint('thigh_r');
      b.legTo('r', { p: h.clone().add(V(0.05, 0.818, 0.06)), q: foot(fig, 'r', V(0, 0.95, -0.3), V(0, 0.3, 0.95)), pole: V(-0.05, 0.1, -1) });
      bisect((y) => { const g = b.joint('thigh_l'), dz = Math.sqrt(0.8195 ** 2 - (g.y - y) ** 2 - (g.x - 0.03) ** 2); b.legTo('l', { p: V(0.03, y, g.z - dz), q: foot(fig, 'l', V(0, -0.85, -0.5), V(0, -0.5, 0.85)), pole: V(0, -1, -0.4) }); return b.gap(toe, Y, F) + 0.002; }, 0.03, 0.4, 18);
    };
    legs();
    const mine = structuredCloneLegs(b), spotL = shinSpot(b, 'l', 0.55);
    b.aimAt('r', b.joint('foot_l'), V(-1, 0.3, 0), -60);
    holdShin(b, { leg: 'l', s: spotL, out: V(-1, 0.3, 0), pole: V(-1, 0.5, 0.2), thumb: -1, turn: 0.3, slant: 15, tilt: 0.3 }, log);
    const right = { arm: b.arm.r, fingers: b.fingers.r };
    b.leg = { r: mirrorLeg(mine.l), l: mirrorLeg(mine.r) };
    holdShin(b, { leg: 'r', s: spotL - 0.095, out: V(-1, 0.3, 0), pole: V(-1, 0.5, 0.2), thumb: -1, turn: 0.3, slant: 15, tilt: 0.3 }, log);
    b.fingers.l = b.fingers.r; b.mirror('r', ['arm']);
    b.arm.r = right.arm; b.fingers.r = right.fingers; b.leg = mine;
    log(`таз ${b.hips().toArray().map(cm)}, шея ${b.neck.flexion.toFixed(0)}, центр тяжести z ${cm(b.com().z)}, хват ${cm(spotL)}`); floor(b, log);
    return one(b, log, { levels: { rectus_abdominis: 1, transversus_abdominis: 0.8, obliques: 0.5, erector_spinae: 0.6, hamstring: 0.6, gluteal: 0.5 }, gear: [mat(-1.05, 0.6)] });
  },
  // Качнулся вперёд на грудь: тело — дуга, прямые ноги высоко, руки вытянуты вперёд
  's100341': (fig, log) => {
    const b = dress(new Body(fig), soft(fig)), bed = cushion(b, { part: b.patch('front', ...FRONT), top: F, volume: 1.2e-5 }), p = 110;
    b.pelvis = { flexion: p }; b.spine = { flexion: [-8, -9, -9, -8, -7] }; b.neck = { flexion: [-3, -3, -3] };
    both(b, { thigh: { flexion: -16, abduction: 1, rotation: 4 }, shin: { flexion: 2 }, foot: { dorsiflexion: -50 }, toes: { extension: -12 } });
    for (const s of SIDES) { Object.assign(b.arm[s], { protraction: 2, elevation: 8 }); const a = rad(12); stretch(b, s, { line: V(sign(s) * 0.1, Math.sin(a), Math.cos(a)), m: V(-sign(s) * 0.87, 0.5, 0), twist: -30 }); }
    const r = bed.settle(); b.shift.z -= b.hips().z;
    log(`коврик вдавлен на ${(r.deep * 1000).toFixed(0)} мм, опора z ${cm(r.z)}`); floor(b, log);
    return one(b, log, { levels: { lower_back: 1, gluteus_maximus: 0.9, hamstring: 0.6, back_deltoids: 0.4, trapezius_lower: 0.4 }, gear: [mat(-0.95, 1.05)] });
  },
  // Лук: руки держат лодыжки, грудь и бёдра подняты
  's100258': (fig, log) => {
    const b = new Body(fig), bed = cushion(b, { part: b.patch('front', ...FRONT), top: F, volume: 1.2e-5 });
    b.spine = { flexion: [-11, -12, -12, -10, -8] }; b.neck = { flexion: [-3, -3, -2] };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: -14, elevation: 0 });
    const lean = (p) => { b.pelvis = { flexion: p }; b.shift.set(0, 0, 0); };
    lean(90);
    b.setArms({ flexion: -45, abduction: 12, elbow: 8, protraction: -14 });
    const knee = bisect((k) => { both(b, { thigh: { flexion: -20, abduction: 6 }, shin: { flexion: k }, foot: { dorsiflexion: -35 }, toes: { extension: -8 } }); return 0.565 - b.joint('upper_arm_r').distanceTo(b.joint('shin_r').lerp(b.joint('foot_r'), 0.86)); }, 50, 125);
    holdShin(b, { leg: 'r', s: 0.343, out: V(-0.7, 0.5, 0.2), pole: V(-1, 0.6, 0), thumb: -1, turn: 0.15, slant: 5, tilt: 0.15 }, log);
    b.fingers.l = b.fingers.r; b.mirror('r', ['arm']);
    log(`колено ${knee.toFixed(0)}°, таз ${poise(b, bed, lean, 88).toFixed(1)}°`); floor(b, log);
    return one(b, log, { levels: { lower_back: 1, gluteus_maximus: 1, hamstring: 0.6, 'quadriceps': 0.3, back_deltoids: 0.4 }, gear: [mat(-0.85, 0.85)] });
  },
  // Сидя, стопы на полу: спина округлена, корпус откатился назад, кисти придерживают бёдра
  's100272': (fig, log) => {
    const b = new Body(fig), bed = cushion(b, { part: b.patch('back', ...BACK), top: F, volume: 1e-5 }), stepTo = { x: 0.1, z: 0.6, y: F, yaw: 5 };
    b.pitch = -62; b.spine = { flexion: [13, 15, 15, 13, 11] }; b.neck = { flexion: [6, 5, 5] };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 12, elevation: -2 });
    b.shift.set(0, 0, 0);
    const legs = () => { b.step('r', { ...stepTo, pole: V(-0.06, 1, 0.2) }); b.mirror('r', ['leg']); };
    b.hipsAt(V(0, 0.12, 0));
    for (let i = 0; i < 4; i++) { legs(); bed.settle(); b.shift.z -= b.hips().z; }
    legs();
    const h = b.joint('thigh_r'), k = b.joint('shin_r'), d = k.clone().sub(h).normalize(), under = V(0, -1, 0.6).addScaledVector(d, 0).normalize();
    under.addScaledVector(d, -under.dot(d)).normalize();
    const side = V(-1, 0, 0), n = side.clone().multiplyScalar(0.96).addScaledVector(under, 0.28).normalize();
    lay_on(b, { c: h.clone().lerp(k, 0.74), r: 0.068, n, point: V(0.12, -0.55, 1), start: 0, soft: 1, pole: V(-0.6, -1, -0.3), skin: ['бедро правое', /^(thigh|shin)(_ease\d)?_r/] }, log);
    b.fingers.l = b.fingers.r; b.mirror('r', ['arm']);
    floor(b, log);
    return one(b, log, { levels: { ...CORE, rectus_abdominis: 1 }, gear: [mat(-0.8, 0.85)] });
  },
  // Спиной к стене: корпус скручен вниз, руки свисают, таз касается стены
  's90063': (fig, log) => {
    const b = dress(new Body(fig), soft(fig)), feet = { x: 0.095, z: 0.3, yaw: 5 }, seat = b.patch('ягодицы', /^(pelvis|thigh)/, (p) => p[1] > 0.7 && p[1] < 1);
    b.pitch = 22; b.spine = { flexion: [15, 19, 21, 21, 19] }; b.neck = { flexion: [11, 11, 10] };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 8, elevation: 0 });
    b.hipsAt(V(0, 0.835, 0.12));
    for (let i = 0; i < 5; i++) { b.steps(feet); b.shift.z -= b.gap(seat, V(0, 0, 1), 0) + 0.006; }
    const l = b.steps(feet);
    for (const s of SIDES) stretch(b, s, { line: V(sign(s) * 0.02, -1, 0.02), m: V(-sign(s) * 0.5, 0, 0.87), twist: -20 });
    log(`колени ${l.map((x) => x.knee.toFixed(0))}, не достаёт ${l.map((x) => x.miss.toFixed(0))}, кисти на ${cm(b.joint('hand_r').y)} см, центр тяжести z ${cm(b.com().z)}`); floor(b, log, 0);
    return one(b, log, { levels: { erector_spinae: 1, rectus_abdominis: 0.8, hamstring: 0.4, trapezius: 0.3 }, gear: [{ kind: 'wall', z: 0, x: 0, turn: 180, width: 1.1, height: 1.75 }] });
  },
  // Стоя: кольцо между ладонями перед грудью
  's90065': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: -2 }), R = { a: 0.155, b: 0.185 };
    dress(b, H);
    stand(b, { feet: { x: 0.12, z: 0, yaw: 8 }, hip: 0.872 }, log);
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 4, elevation: -6 });
    const sh = b.joint('upper_arm_r'), c = V(0, sh.y - 0.12, sh.z + 0.36), tilt = rad(18), dir = V(0, Math.sin(tilt), Math.cos(tilt)), n = V(-1, 0, 0), p = c.clone().add(V(-R.a - 0.0115 - H.lift, 0, 0)).addScaledVector(dir, -0.07);
    b.aimAt('r', p, V(-1, -0.45, -0.1), -90);
    const r = planted(b, 'r', { p, q: H.turn(n, dir), pole: V(-1, -0.45, -0.1), wrist: -20 });
    b.mirror('r', ['arm']);
    log(`рука: ошибка ${r.error.toFixed(1)}, довёрнута ${r.tilt.toFixed(0)}°, ${b.text()}`);
    return one(b, log, { levels: { chest: 1, front_deltoids: 0.5, triceps: 0.35, biceps: 0.3, serratus_anterior: 0.4 }, gear: [{ kind: 'pilring', ...R, at: seven(c, axes(V(1, 0, 0), V(0, Math.cos(tilt), -Math.sin(tilt)))) }] });
  },
  // Складка: ладони на полу, прямые ноги голеностопами на мяче, таз высоко
  's100297': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 3 }), R = 0.3, p = V(-0.19, H.lift - 0.002, 0);
    dress(b, H);
    b.pitch = 152; b.spine = { flexion: [2, 2, 1, 0, 0] }; b.neck = { flexion: [2, 2, 2] };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 6, elevation: 8 });
    const far = 0.515, q = H.turn(Y, V(-0.1, 0, 1)), pole = V(-0.6, 0, -0.8);
    toShoulders(b, V(0, 0.55, 0)); b.aimAt('r', p.clone().add(V(0, 0.04, 0)), pole, -90);
    let r;
    for (let i = 0; i < 4; i++) { const s = b.joint('upper_arm_r'), dz = -0.03; b.shift.y += p.y + Math.sqrt(far * far - (s.x - p.x) ** 2 - dz * dz) - s.y; b.shift.z += dz - s.z; r = planted(b, 'r', { p, q, pole }); b.mirror('r', ['arm']); }
    // мяч под низом голеней; ноги опускаются, пока не лягут на него
    const y = R * 0.98, zc = b.hips().z - 0.55, limb = b.patch('низ ноги', /^(shin|foot|toes)(_ease\d)?_r/), set = (f) => both(b, { thigh: { flexion: f, abduction: -1.2, rotation: 0 }, shin: { flexion: 1 }, foot: { dorsiflexion: -48 }, toes: { extension: -12 } });
    const near = () => { const P = b.surface(limb); let m = Infinity; for (let i = 0; i < P.length; i += 3) m = Math.min(m, Math.hypot(P[i], P[i + 1] - y, P[i + 2] - zc)); return m - R; };
    const f = bisect((x) => { set(x); return -(near() + 0.01); }, 20, 130), a = b.joint('foot_r');
    log(`бедро ${f.toFixed(0)}°, таз ${b.hips().toArray().map(cm)}, голеностоп ${a.toArray().map(cm)}, мяч z ${cm(zc)} (${(near() * 1000).toFixed(1)} мм), рука ${r.error.toFixed(1)}/${r.tilt.toFixed(0)}°, ${b.text()}`); floor(b, log, 0);
    return one(b, log, { levels: { ...CORE, rectus_abdominis: 1, iliacus: 0.7, psoas_major: 0.7, front_deltoids: 0.5, triceps: 0.3 }, gear: [{ kind: 'pilball', r: R, flat: 0.98, at: [0, round(y), round(zc)] }] });
  },
  // На коленях, предплечья на мяче, тело вытянуто вперёд
  's100298': (fig, log) => {
    const b = new Body(fig), kneel = onKnees(b, { floor: F }), R = 0.3, C = V(0, R * 0.97, 0);
    dress(b, { fingers: FIST });
    b.spine = { flexion: [2, 2, 1, 1, 1] }; b.neck = { flexion: [-1, -1, 0] };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 8, elevation: 8 });
    b.pitch = 42; kneel.set(36); b.hipsAt(kneel.hip); kneel.legs();
    let r, E, W, more = 0.04;
    b.setArms({ flexion: 110, elbow: 60, supination: -90, protraction: 8, elevation: 8 });
    for (let i = 0; i < 6; i++) { // предплечья лежат сверху мяча, чуть за его верхушкой
      const s = b.joint('upper_arm_r'), rr = R - 0.008 + more, up = rad(17), wr = rad(-32);
      const e = (z) => V(-0.13, C.y + Math.sqrt(rr * rr - 0.09 ** 2) * Math.cos(up), z - rr * Math.sin(up));
      C.z = bisect((z) => e(z).distanceTo(s) - 0.2708, s.z + 0.0, s.z + 0.6);
      E = e(C.z); W = V(-0.05, C.y + (rr - 0.004) * Math.cos(wr) * 0.985, C.z - rr * Math.sin(wr) * 0.985);
      const d = W.clone().sub(E).setLength(0.2476); W = E.clone().add(d);
      if (!i) b.aimAt('r', W, V(-0.3, -1, 0), -10);
      r = forearm(b, 'r', { elbow: E, wrist: W, turn: -95 }); b.mirror('r', ['arm']);
      const P = b.surface(b.patch('предплечье', /^(forearm|radius|hand)(_ease\d)?_r/)); let m = Infinity; for (let j = 0; j < P.length; j += 3) m = Math.min(m, Math.hypot(P[j], P[j + 1] - C.y, P[j + 2] - C.z)); more += R - 0.008 - m;
    }
    log(`плечо ${b.joint('upper_arm_r').toArray().map(cm)}, локоть ${E.toArray().map(cm)}, кисть ${W.toArray().map(cm)}, мяч ${C.toArray().map(cm)}, ошибка ${r.error.toFixed(1)}`); floor(b, log);
    return one(b, log, { levels: { ...CORE, rectus_abdominis: 1, serratus_anterior: 0.4, front_deltoids: 0.4, latissimus_dorsi: 0.4 }, gear: [{ kind: 'mat', width: 0.66, thick: F, length: 0.95, z: -0.13 }, { kind: 'pilball', r: R, flat: 0.97, at: C.toArray().map((v) => round(v)) }] });
  },
  // Животом на мяче, носки в полу, руки за головой: тело — прямая линия
  's100301': (fig, log) => {
    const b = new Body(fig), R = 0.3, y = R * 0.95, toe = tiptoe(fig, { x: 0.13, z: -1 });
    b.spine = { flexion: [-3, -3, -3, -3, -2] }; b.neck = { flexion: 0 };
    b.pitch = 62;
    both(b, { thigh: { flexion: 0, abduction: 3 }, shin: { flexion: 1 }, foot: {}, toes: {} });
    const t = toe.on(70), a = b.joint('foot_r'); b.shift.add(V(0, t.p.y - a.y, t.p.z - a.z));
    const leg = b.legTo('r', { ...t, pole: V(0, -1, 0.3) }); b.mirror('r', ['leg']);
    // мяч катится под живот, пока не коснётся
    const P = b.surface(b.patch('перед', /^(pelvis|spine|thigh)/)), gap = (z) => { let m = Infinity; for (let i = 0; i < P.length; i += 3) m = Math.min(m, Math.hypot(P[i], P[i + 1] - y, P[i + 2] - z)); return m - R + 0.018; };
    const h = b.hips(), z = bisect((c) => gap(c), h.z - 0.02, h.z + 0.9), hands = behindEars(b, { place: [1.57, -0.045], elbow: V(-1, 0.12, 0), palm: V(0.45, -0.1, 0.9) }, log).put(SIDES, { iters: 100 });
    log(`таз ${h.toArray().map(cm)}, мяч z ${cm(z)}, зазор ${(gap(z) * 1000).toFixed(1)}, колено ${leg.knee.toFixed(0)}, ${hands[0].off.toFixed(1)}`); floor(b, log, 0);
    return one(b, log, { levels: { lower_back: 1, gluteus_maximus: 0.8, hamstring: 0.5, back_deltoids: 0.3, trapezius_middle: 0.35 }, gear: [{ kind: 'pilball', r: R, flat: 0.95, at: [0, round(y), round(z)] }] });
  },
  // Лёжа: лента охватывает стопы, концы в кулаках, ноги почти выпрямлены вверх-вперёд
  's100310': (fig, log) => {
    const r = 0.012, b = new Body(fig, { ...gripFor(fig, r, 10), slant: 10 }), up = 50, d = V(0, Math.sin(rad(up)), Math.cos(rad(up)));
    const legs = () => { for (const s of SIDES) { const h = b.joint('thigh_' + s), p = h.clone().addScaledVector(d, 0.775).setX(sign(s) * 0.06); b.legTo(s, { p, q: foot(fig, s, V(sign(s) * 0.05, d.z, -d.y), d.clone().negate()), pole: V(sign(s) * 0.08, 1, -1) }); } };
    lieDown(b, F, legs, {}, log);
    // середина ленты — под подушечками стоп
    const sole = b.fig._sole ?? (b.step('r', { x: 0.1, z: 0.4 }), legs(), b.fig._sole), P = b.surface(b.patch('подошва', /^(foot|toes)_[rl]/)), ball = b.joint('toes_r').add(b.joint('toes_l')).multiplyScalar(0.5);
    let far = -Infinity; for (let i = 0; i < P.length; i += 3) { const v = V(P[i], P[i + 1], P[i + 2]).sub(ball); if (Math.abs(v.y * d.z - v.z * d.y) < 0.03) far = Math.max(far, v.dot(d)); }
    const mid = ball.clone().addScaledVector(d, far + 0.001).setX(0), q = axes(V(1, 0, 0), d.clone()), h = b.hips();
    const p = V(-0.25, F + 0.32, h.z - 0.2), pull = V(-0.11, mid.y, mid.z).sub(p).normalize();
    b.aimAt('r', p.clone().add(V(0, -0.07, 0)), V(-0.3, -1, -0.3), 0);
    const e = b.reach('r', (g) => [at(g.hold, p), along(g.dir, pull, 14), elbowTo(g, V(-0.3, -1, -0.2), 100), (g.elbow.y - F - 0.045) * 600], { lim: { hand: [-30, 30] } });
    b.mirror('r', ['arm']);
    log(`кулак ${p.toArray().map(cm)}, ошибка ${e.error.toFixed(1)}, ${b.text()}, локоть ${b.joint('forearm_r').toArray().map(cm)}`); floor(b, log);
    const long = 2 * V(-0.11, mid.y, mid.z).distanceTo(p) + 0.22;
    return one(b, log, { levels: { calves: 1, quadriceps: 0.9, rectus_abdominis: 0.5, biceps: 0.3, forearm: 0.25 }, grips: 'r', gear: [mat(-0.92, 0.6), { kind: 'band', width: 0.1, thick: 0.003, rest: round(long / 1.25), over: [{ fist: 'r' }, { at: seven(mid, q), half: 0.105, squeeze: 0.9 }, { fist: 'l' }] }] });
  },
  // Сотня вдоль ролла
  's100317': (fig, log) => {
    const b = new Body(fig), R = 0.075, top = R * 2;
    lay(b, { ...LIFTED, top }); log(layText(b, top));
    for (const s of SIDES) air(b, s, { ...TABLE, thigh: 95, x: 0.06 });
    armsAlong(b, openHand(fig, { spread: -9, curl: [4, 5, 4] }), { out: 12, angle: -9 }); floor(b, log, 0);
    return one(b, log, { levels: { ...CORE, rectus_abdominis: 1, obliques: 0.7 }, gear: [mat(-0.95, 0.75, 0.8), { kind: 'pilroller', r: R - F / 2, length: 0.92, at: [0, R + F / 2, -0.36] }] });
  },
  // Мостик, стопы на поперечном ролле
  's100313': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 3 }), R = 0.075, T = 0.01;
    dress(b, H);
    const hands = palms(b, H, { x: 0.3, z: 0.482, pole: V(-1, -0.2, 0) }), foot = { x: 0.1, z: 0.9, yaw: 3, y: T + R * 2 };
    const res = bridge(fig, log, b, { legs: () => { const r = b.step('r', { ...foot, pole: V(-0.06, 1, 0.6) }); b.mirror('r', ['leg']); return r; }, hands, rhythm: ONE, levels: { gluteal: 1, hamstring: 0.9, erector_spinae: 0.35, abs: 0.35, calves: 0.3 }, gear: () => [] });
    res.extra.gear = [{ kind: 'mat', width: 0.66, thick: T, length: 1.6, z: 0.38 }, { kind: 'pilroller', r: R, length: 0.62, across: true, at: [0, T + R, round(b.arch({ z: foot.z, yaw: 3 }))] }];
    return res;
  },
  // Реформер, сотня: петли в руках, ноги «столиком»
  's100322': (fig, log) => {
    const top = 0.38, r = 0.0145, b = new Body(fig, { ...gripFor(fig, r, 8), slant: 8 });
    lay(b, { ...LIFTED, top }); log(layText(b, top));
    for (const s of SIDES) air(b, s, { ...TABLE, thigh: 95 });
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 6, elevation: -6 });
    const sh = b.joint('upper_arm_r'), pole = V(-1, 0.1, 0), dir = V(-0.13, -0.03, 1).normalize();
    b.aimAt('r', sh.clone().addScaledVector(dir, 0.47), pole, -80);
    b.arm.r.supination = -120;
    const e = b.reach('r', (h, [l]) => [at(h.hold, sh.clone().addScaledVector(dir, l)), along(h.dir, OVER, 40), elbowTo(h, pole, 120), along(h.palm, V(0, -1, -0.03), 30), (h.a.elbow - 4) * 3], { extra: [[0.58, 0.45, 0.65]], lim: { hand: [-30, 30] } });
    b.mirror('r', ['arm']);
    log(`рука: ошибка ${e.error.toFixed(1)}, ${b.text()}`); floor(b, log, top);
    return one(b, log, { levels: { ...CORE, rectus_abdominis: 1, latissimus_dorsi: 0.4, triceps: 0.3 }, grips: 'r', gear: [reformer(b, top, { hold: true, bar: [0.62, 0.78] })] });
  },
  // Реформер, работа ногами: стопы на перекладине, ноги выталкивают каретку
  's90066': (fig, log) => {
    const top = 0.38, b = new Body(fig), bar = [0.62, 0.62], rr = 0.02, B = V(0, bar[0], bar[1]);
    b.step('r', { x: 0.1, z: 0 });
    const legs = () => { // подушечка стопы лежит на перекладине, стопа поперёк нажима
      const h = b.hips(), push = B.clone().sub(h).normalize(), u = push.clone().negate(), toe = V(-0.04, 1, 0.25);
      toe.addScaledVector(u, -toe.dot(u));
      const q = foot(fig, 'r', toe, u), ball = b.fig._sole.ball.clone().applyQuaternion(q), p = B.clone().addScaledVector(u, rr - 0.003).sub(ball).setX(-0.1);
      const l = b.legTo('r', { p, q, pole: V(-0.06, 1, -0.3) }); b.mirror('r', ['leg']); return l;
    };
    lieDown(b, top, legs, {}, log); const l = legs();
    alongside(b, top, { out: 0.03 }, log)(80);
    log(`колено ${l.knee.toFixed(0)}°`); floor(b, log, top);
    return one(b, log, { levels: { quadriceps: 1, gluteal: 0.6, calves: 0.7, hamstring: 0.4, abs: 0.35 }, gear: [reformer(b, top, { bar })] });
  },
  // Реформер, длинное растяжение: планка, ладони на перекладине, стопы у плечевых упоров
  's90067': (fig, log) => {
    const top = 0.38, r = 0.02, slant = 8, b = new Body(fig, { ...gripFor(fig, r, slant), slant }), bar = [0.53, 0], B = V(-0.2, bar[0], 0), pole = V(-0.6, 0, -0.8);
    b.spine = { flexion: [2, 2, 1, 0, 0] }; b.neck = { flexion: [-2, -2, -2] };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 8, elevation: -4 });
    const up = V(0, B.y + 0.575, -0.02);
    let toe = tiptoe(fig, { x: 0.09, z: 0, floor: top }), leg, e;
    b.pitch = 62; toShoulders(b, up);
    b.aimAt('r', B.clone().add(V(0, 0.06, -0.02)), pole, -90);
    both(b, { thigh: { flexion: 0 }, shin: { flexion: 2 }, foot: {}, toes: {} });
    const tilt = (p) => { b.pitch = p; toShoulders(b, up); return b.joint('foot_r').y - toe.on(74).p.y; };
    for (let i = 0; i < 4; i++) { // наклон — чтобы стопы встали на каретку, высота плеч — чтобы руки были прямыми
      bisect(tilt, 30, 95);
      toe = tiptoe(fig, { x: 0.09, floor: top, z: 0 }); toe = tiptoe(fig, { x: 0.09, floor: top, z: b.joint('foot_r').z - toe.on(74).p.z });
      e = b.reach('r', (h) => [at(h.hold, B), along(h.dir, OVER), elbowTo(h, pole, 100)], { wrist: -20, lim: { hand: [-70, 30] } });
      up.y += 0.588 - b.joint('upper_arm_r').distanceTo(B); b.mirror('r', ['arm']);
    }
    leg = { lift: 74, ...b.legTo('r', { ...toe.on(74), pole: V(0, -1, 0) }) }; b.mirror('r', ['leg']); e = b.reach('r', (h) => [at(h.hold, B), along(h.dir, OVER), elbowTo(h, pole, 100)], { wrist: -20, lim: { hand: [-70, 30] } }); b.mirror('r', ['arm']);
    log(`наклон ${b.pitch.toFixed(0)}°, подошва ${leg.lift.toFixed(0)}°, рука ${e.error.toFixed(1)}, ${b.text()}, мимо ${(b.hand('r').hold.distanceTo(B) * 1000).toFixed(1)} мм`); floor(b, log, top);
    const S = b.surface(b.patch('стопы', /^foot_/)); let rest = Infinity; for (let i = 0; i < S.length; i += 3) if (S[i + 1] < top + 0.13) rest = Math.min(rest, S[i + 2] - 0.001);
    return one(b, log, { levels: { ...CORE, rectus_abdominis: 1, front_deltoids: 0.6, latissimus_dorsi: 0.5, triceps: 0.4, serratus_anterior: 0.5, gluteal: 0.4 }, gear: [reformer(b, top, { bar, rest })] });
  },
};
