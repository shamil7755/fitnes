// Неподвижные картинки: растяжка, вторая часть — на полу, на ролике, на фитболе и у стула.
import { Body, F, SIDES, V, X, Y, Z, bisect, clasp, cm, done, floorLeg, flipQ, foot, footQ, mat, onBody, palm, part, rad, round, seat, side, soft, straight, way } from './lib/still-stretchb.mjs';
import { dress, openHand } from './lib/hands.mjs';
import { behindEars, air, backOf, lieDown, settle } from './lib/supine.mjs';
import { gripFor } from './lib/grip.mjs';
import { FIST, forearm, tiptoe } from './lib/prone.mjs';
import { sit } from './lib/base.mjs';
import { allFours, heelGap, kneel, onLap, palmDown, shape as yshape, shinDown } from './lib/yoga-floor.mjs';
import { DOWN, SHIN, THIGH, legSpan, minimize, root, toBall, toRoll } from './lib/still-stretchb.mjs';
import { hands as holds, palm as palmTo, take } from './lib/still-bars.mjs';

const arm = (b, s, o) => Object.assign(b.arm[s], { protraction: 0, elevation: 0, ...o });
const HAM = (s, k = 1) => ({ [`hamstring@${s}`]: k });
const CALF = (s, k = 0.5) => ({ [`gastrocnemius_medial@${s}`]: k, [`gastrocnemius_lateral@${s}`]: k });
/** Лёжа на спине, прямые руки в стороны на полу; angle — насколько кисти ниже плеч к тазу, °. */
function spread(b, angle, log) {
  const H = openHand(b.fig, { spread: 2, curl: [14, 18, 12] });
  dress(b, H);
  for (const s of SIDES) {
    const S = b.joint('upper_arm_' + s), a = rad(angle), y = F + 0.028, L = Math.sqrt(0.502 ** 2 - (S.y - y) ** 2), d = V(-Math.cos(a), 0, Math.sin(a)), q = H.turn(DOWN, d), D = side(s, d);
    palmTo(b, s, { p: V(S.x, y, S.z).addScaledVector(D, L), q: s === 'r' ? q : flipQ(q), pole: V(0, -1, 0.2), wrist: 0, twists: [0, 40, 80], lim: { elbow: [-6, 60], supination: [-120, 60] } }, log);
  }
}
/** Лёжа, таз повёрнут влево на turn, а плечи остаются на полу. */
function twisted(b, legs, turn, log) {
  b.leg.r = { thigh: { flexion: 60 }, shin: { flexion: 90 }, foot: {}, toes: {} }; b.mirror('r', ['leg']);
  const flat = () => { for (const s of SIDES) foot(b, s, { x: s === 'r' ? -0.12 : 0.12, z: b.hips().z + 0.4 }); };
  lieDown(b, F, flat, {}, log);
  const f = b.spine.flexion, B = backOf(b);
  b.pelvis = { rotation: turn }; b.spine = { flexion: f, rotation: [0.24, 0.24, 0.22, 0.18, 0.12].map((k) => -k * turn) };
  for (let i = 0; i < 2; i++) { settle(b, F, [[b.patch('тазище', /^(pelvis|thigh)/, (p, n) => n[2] < 0.3 && p[1] > 0.72 && p[1] < 0.95), 0.006], [B.blades, 0.004]]); legs(); }
  legs();
  const head = part(b, 'голова'), f0 = b.neck.flexion;
  const k = bisect((x) => { b.neck.flexion = f0.map((v) => v + x); return b.gap(head, Y, F) + 0.003; }, -10, 16);
  log(`шея ${k.toFixed(1)}`);
}

export const moves = {
  // Стопы шире таза, оба колена опущены влево, плечи лежат
  's100209': (fig, log) => {
    const b = new Body(fig);
    let kl = 0.2;
    const legs = () => {
      const h = b.hips(), z = h.z + 0.4;
      const put = (s, pole, lean) => foot(b, s, { x: s === 'r' ? -0.25 : 0.27, z, toe: way(s === 'r' ? -6 : 14), up: Y.clone().add(X.clone().multiplyScalar(lean)).normalize(), pole });
      kl = bisect((k) => { put('l', V(1, k, 0), 0.75); return b.gap(b.patch('кл', /^(shin|thigh)(_ease\d)?_l$/, (p) => p[1] < 0.5 && p[1] > 0.3), Y, F) - 0.03; }, -0.5, 1.5, 16);
      put('l', V(1, kl, 0), 0.75);
      put('r', V(1, 0.62, 0), 0.6);
    };
    twisted(b, legs, 20, log);
    spread(b, 38, log);
    return done(b, log, { obliques: 0.8, erector_spinae: 0.8, 'gluteus_medius@r': 0.7, 'tensor_fasciae_latae@r': 0.6 }, [mat(-0.02, 1.8, 0.9)]);
  },
  // Колени и стопы вместе лежат слева, руки в стороны
  's100159': (fig, log) => {
    const b = new Body(fig);
    const legs = () => {
      const h = b.hips(), z = h.z + 0.3, up = V(0.8, 0.25, 0.1).normalize();
      floorLeg(b, 'l', { thigh: 58, shin: -48, toe: 30, high: [0.0, 0], point: 20 });
      const A = b.joint('foot_l'), K = b.joint('shin_l'), H = b.joint('thigh_r'), a = A.clone().add(V(-0.02, 0.1, -0.01)), k = K.clone().add(V(-0.03, 0.165, -0.03));
      const u = k.clone().sub(a).normalize(), t = way(30), q = footQ(fig, 'r', t.clone().addScaledVector(u, -0.36).normalize(), u.clone().addScaledVector(t, 0.36).normalize());
      b.legTo('r', { p: a, q, pole: k.clone().sub(H.clone().add(a).multiplyScalar(0.5)) });
    };
    twisted(b, legs, 58, log);
    spread(b, 4, log);
    return done(b, log, { obliques: 1, erector_spinae: 0.8, 'gluteus_medius@r': 0.5, pectoralis_major_sternocostal: 0.3 }, [mat(-0.02, 1.8, 0.9)]);
  },
  // Подошвы вместе, правая ладонь на полу, левый локоть смотрит вверх
  's654': (fig, log) => {
    const b = new Body(fig), bend = -1;
    b.pitch = 2; b.pelvis = { side_bend: 0 };
    b.spine = { flexion: [0, 0, 0, 0, 0], side_bend: [6, 8, 9, 9, 7].map((v) => v * bend) }; b.neck = { flexion: 0, side_bend: [3 * bend, 3 * bend, 2 * bend] };
    arm(b, 'l', { protraction: -4, elevation: 6 }); arm(b, 'r', { elevation: 4 });
    const q = footQ(fig, 'r', V(-0.05, 0, 1), V(-1, 0.1, 0)), P = b.patch('стопа r', /^(foot|toes)_r$/), w = fig.pose({}).world, a0 = fig.joint(w, 'foot_r');
    let sole = -Infinity, low = Infinity;
    for (const i of P.ids) { const v = V(0, 0, 0).fromArray(fig.rest.P, i * 3).sub(a0).applyQuaternion(q); sole = Math.max(sole, v.x); low = Math.min(low, v.y); }
    const legs = () => { const l = b.legTo('r', { p: V(-sole + 0.001, F - 0.003 - low, 0.5), q, pole: V(-1, 0.18, 0.1) }); b.mirror('r', ['leg']); return l; };
    b.hipsAt(V(0, 0.11, 0));
    log(`колено ${seat(b, legs).knee.toFixed(0)}°`);
    const [e] = behindEars(b, {}, log).put(['l'], { pole: V(-0.75, 0.65, -0.05), iters: 150 });
    log(`рука у головы: мимо ${e.off.toFixed(1)}, довёрнута ${e.tilt.toFixed(0)}`);
    palm(b, 'r', { x: -0.43, z: 0.08, dir: way(-30), pole: V(-0.4, 0, -1) }, log);
    return done(b, log, { 'external_oblique@l': 1, 'internal_oblique@l': 1, 'latissimus_dorsi@l': 0.7, adductor_longus: 0.5, adductor_magnus: 0.5, gracilis: 0.5 }, [mat(0.1, 1.2, 1.1)], ['кисть l/голова', 'кисть r/бедро r']);
  },
  // Оба колена смотрят влево под прямым углом, руки вытянуты вперёд
  's100176': (fig, log) => {
    const b = new Body(fig);
    b.pelvis = { rotation: 18 }; b.pitch = 8;
    b.spine = { flexion: [-1, -2, -2, -2, -1], rotation: [3, 3, 4, 4, 3] }; b.neck = { flexion: -2, rotation: 2 };
    b.hipsAt(V(0, 0.12, 0));
    const legs = () => [floorLeg(b, 'l', { thigh: 52, shin: -40, toe: 45 }), floorLeg(b, 'r', { thigh: -38, shin: -128, toe: -35, point: 25 })];
    const l = seat(b, legs);
    log(`колени ${l.map((k) => k.knee.toFixed(0)).join(' ')}`);
    dress(b, soft(fig));
    for (const s of SIDES) { arm(b, s, { protraction: 8 }); b.aim(s, { u: way(37 + (s === 'r' ? -5 : 5), -0.14).normalize(), m: V(0, 1, 0), bend: 10, twist: 0 }); }
    return done(b, log, { gluteus_maximus: 0.8, gluteus_medius: 1, 'piriformis@l': 1, 'deep_hip_rotators@l': 1, 'adductor_magnus@r': 0.6, 'adductor_longus@r': 0.6, obliques: 0.4 }, [mat(0.15, 1.5, 1.3)]);
  },
  // Левая нога прямая, правая стопа за левым коленом; корпус повёрнут вправо
  's191': (fig, log) => {
    const b = new Body(fig);
    b.pitch = -10; b.pelvis = { rotation: -6 };
    b.spine = { flexion: [0, 0, -1, -1, 0], rotation: [-5, -7, -9, -10, -9], side_bend: [-1, -2, -3, -3, -2] }; b.neck = { flexion: 1, rotation: [-9, -9, -9] };
    arm(b, 'l', { protraction: 12, elevation: 0 }); arm(b, 'r', { protraction: -10, elevation: -8 });
    b.hipsAt(V(0, 0.12, 0));
    const legs = () => [straight(b, 'l', { out: -6, bend: 4 }), foot(b, 'r', { x: 0.225, z: 0.4, toe: way(10), pole: V(0.25, 1, 0.1) })];
    const l = seat(b, legs);
    log(`колени ${l.map((k) => k.knee.toFixed(0)).join(' ')}`);
    const Sr = b.joint('upper_arm_r'); palm(b, 'r', { x: Sr.x - 0.05, z: Sr.z - 0.07, dir: way(-150), pole: V(-0.6, 0.1, -0.6) }, log);
    const K = b.joint('shin_r'), H = b.joint('thigh_r'), to = K.clone().lerp(H, 0.2).add(V(-0.03, 0.05, 0));
    onBody(b, 'l', { host: /^(thigh|shin)(_ease\d)?_r$/, hold: 'thigh_r', to, n: V(-0.45, 0.85, 0.1), dir: V(-0.85, -0.45, -0.25), pole: V(0.7, 0.3, 0.6), flex: [18, 22], thumb: [0, 30, 8] }, log);
    return done(b, log, { erector_spinae: 1, 'obliques@l': 0.8, 'gluteus_maximus@r': 0.7, 'gluteus_medius@r': 0.7, 'piriformis@r': 0.8 }, [mat(0.2, 1.9, 1.1)], ['кисть l/бедро r', 'кисть l/голень r', 'предпл l/бедро r', 'предпл l/голень r', 'бедро r/спина', 'кисть r/таз', 'плечо l/бедро r']);
  },
  // Одна стопа стоит, вторая нога вертикально; руки держат её сзади под коленом
  's414': (fig, log) => {
    const b = new Body(fig);
    const legs = () => { foot(b, 'l', { x: 0.1, z: b.hips().z + 0.42 }); air(b, 'r', { thigh: 110, shin: 102, x: 0.075, point: 4 }); };
    b.pitch = -98; b.hipsAt(V(0, 0.12, 0)); legs();
    lieDown(b, F, legs, {}, log);
    for (const s of SIDES) arm(b, s, { protraction: 24, elevation: -2 });
    clasp(b, 'r', [{ s: 'r', k: 0.53, turn: 58, tilt: 0.05, pole: V(-0.8, -0.45, 0) }, { s: 'l', k: 0.5, turn: 54, tilt: 0.2, pole: V(0.8, -0.5, 0) }], log);
    return done(b, log, { ...HAM('r'), ...CALF('r', 0.6) }, [mat(-0.02)], ['кисть r/голень r', 'кисть l/голень r', 'кисть r/бедро r', 'кисть l/бедро r', 'кисть r/кисть l', 'предпл r/бедро r', 'предпл l/бедро r']);
  },
  // Таз у стены, прямые ноги разведены вдоль неё
  's100165': (fig, log) => {
    const b = new Body(fig), OUT = 42;
    let wall = 0.13, lift = 0.05;
    const legs = () => { for (const s of SIDES) {
      const k = s === 'r' ? -1 : 1, H = b.joint('thigh_' + s), d = V(k * Math.sin(rad(OUT)), Math.cos(rad(OUT)), 0), z = wall - lift, L = Math.sqrt(0.8195 ** 2 - (z - H.z) ** 2), p = H.clone().setZ(z).addScaledVector(d, L);
      b.legTo(s, { p, q: footQ(fig, s, V(k * 0.35, 0.12, -1).normalize(), d.clone().negate()), pole: V(k * 0.35, 0, -1) });
    } };
    b.pitch = -98; b.hipsAt(V(0, 0.12, 0)); legs();
    lieDown(b, F, legs, {}, log);
    const butt = b.patch('butt', /^(pelvis|thigh(_ease\d)?_[rl])$/, (p) => p[1] > 0.6 && p[1] < 1.0), heel = b.patch('пятки', /^(foot|shin)/);
    for (let i = 0; i < 5; i++) { wall = -b.gap(butt, V(0, 0, -1), 0); legs(); lift += -b.gap(heel, V(0, 0, -1), 0) - wall + 0.002; legs(); }
    log(`стена z ${cm(wall)}, голеностоп от неё ${cm(lift)}`);
    spread(b, 42, log);
    return done(b, log, { adductor_longus: 1, adductor_brevis: 1, adductor_magnus: 1, gracilis: 1, hamstring: 0.5 }, [mat(wall - 0.92, 1.8, 0.8), { kind: 'wall', z: round(wall + 0.001), width: 1.7, height: 1.25 }]);
  },
  // Ремень вокруг правой стопы, корпус чуть наклонён вперёд
  's647': (fig, log) => {
    const b = new Body(fig, { ...gripFor(fig, 0.012, 6, log), slant: 6 });
    b.pitch = 12; b.spine = { flexion: [2, 2, 1, 0, 0] }; b.neck = { flexion: 2 };
    for (const s of SIDES) arm(b, s, { protraction: 8, elevation: -2 });
    b.hipsAt(V(0, 0.12, 0));
    const legs = () => [straight(b, 'r', { out: 2, bend: 5, point: -10, roll: 3 }), straight(b, 'l', { out: 7, bend: 5, point: 18 })];
    seat(b, legs);
    const w = b.world(), A = b.joint('foot_r', w), T = b.joint('toes_r', w), P = b.surface(part(b, 'стопа r'), w), len = T.clone().sub(A).setX(0).normalize(), n = V(0, -len.z, len.y); // n — от подошвы
    if (n.z < 0) n.negate();
    let sole = -Infinity, topp = -Infinity; const o = T.clone();
    for (let i = 0; i < P.length; i += 3) { const v = V(P[i], P[i + 1], P[i + 2]).sub(o); if (Math.abs(v.dot(len)) < 0.02) sole = Math.max(sole, v.dot(n)); }
    const S = b.joint('upper_arm_r', w), mid = o.clone().addScaledVector(n, sole + 0.004), half = 0.052;
    const p = V(-0.15, S.y - 0.24, S.z + 0.45);
    const g = { r: { p, axis: V(0.1, -1, -0.3).normalize(), pole: V(-0.4, -1, 0) }, l: { p: V(0.12, p.y, p.z), axis: V(-0.1, -1, -0.3).normalize(), pole: V(0.4, -1, 0) } };
    take(b, 'r', g.r, log); take(b, 'l', g.l, log); holds(b, g, log);
    const res = done(b, log, { ...HAM('r'), ...CALF('r', 0.8), 'soleus@r': 0.5 }, [mat(0.35, 1.7, 0.7), { kind: 'band', over: [{ fist: 'r' }, { at: [round(mid.x), round(mid.y), round(mid.z)], half }, { fist: 'l' }], width: 0.036, thick: 0.004, rest: 1.6 }], ['кисть r/бедро r']);
    for (const s of SIDES) { const v = b.grip(s, b.world()); res.extra[s === 'r' ? 'grip' : 'gripL'] = [v, v, v]; }
    return res;
  },
};
Object.assign(moves, {
  // Наклон влево на стуле: правая рука над головой, левая ладонь на бедре
  's100214': (fig, log) => {
    const b = new Body(fig), top = 0.45, feet = { x: 0.13, z: 0.4, yaw: 8 };
    arm(b, 'r', { elevation: 10 }); arm(b, 'l', { elevation: -2 });
    b.spine = { side_bend: [5, 7, 8, 8, 6] }; b.neck = { side_bend: [3, 3, 2] };
    sit(b, { top, z: 0, lean: 0, spine: [0, 0, 0, 0, 0], neck: 0, feet, seat: [-0.2, 0.2] }, log);
    dress(b, soft(fig));
    b.aim('r', { u: V(0.52, 0.85, 0.06), m: V(1, -0.6, 0.1), bend: 26, twist: 40 });
    const H = b.joint('thigh_l'), K = b.joint('shin_l');
    onBody(b, 'l', { host: /^(thigh|shin|pelvis)(_ease\d)?_?(l|$)/, hold: 'thigh_l', to: H.lerp(K, 0.62).add(V(0.02, 0.07, 0)), n: V(0.15, 1, 0), dir: V(-0.25, 0, 1), pole: V(0.8, 0.1, -0.7), thumb: [0, 30, 8], flex: [14, 20], wrist: -20 }, log);
    return done(b, log, { 'latissimus_dorsi@r': 1, 'external_oblique@r': 1, 'internal_oblique@r': 0.8, 'teres_major@r': 0.6, 'triceps_long@r': 0.3 }, [{ kind: 'sbchair', at: [0, -0.02], top, back: 0.88 }], [], 0);
  },
  // Руки сзади на полу, таз на весу, ролик под правым бедром, левая стопа стоит
  's312': (fig, log) => onRoll(fig, log, { hip: 0.24, from: 'бедро r', at: 0.23, lean: -27, down: 5, leftLeg: (b) => foot(b, 'l', { x: 0.17, z: b.hips().z + 0.4, toe: way(6), pole: V(0.15, 1, 0) }), levels: HAM('r') }),
  // Ролик под правой голенью, левая нога скрещена поверх неё
  's141': (fig, log) => onRoll(fig, log, {
    hip: 0.2, from: 'голень r', at: 0.56, lean: -24, down: 1, levels: { ...CALF('r', 1), 'soleus@r': 0.8 }, leftLeg: (b) => {
      const K = b.joint('shin_r'), A = b.joint('foot_r'), low = b.patch('низ голени l', /^(shin(_ease\d)?_l|foot_l)$/, (p) => p[1] < 0.16), sh = part(b, 'голень r'), put = (h) => { const p = K.clone().lerp(A, 0.88).add(V(0.005, h, 0)), u = b.joint('thigh_l').sub(p).normalize(); b.legTo('l', { p, q: footQ(fig, 'l', V(0.35, 1, 0.45), u), pole: V(1, 1, 0) }); };
      put(bisect((h) => { put(h); return topOver(b, low, sh) + 0.004; }, 0.05, 0.16, 12));
    },
  }),
  // На правом предплечье, ролик под наружной стороной правого бедра, левая стопа стоит впереди
  's335': (fig, log) => {
    const b = new Body(fig), R = 0.075, E = V(-0.06, F + 0.043, 0.5), FORE = 0.2476;
    dress(b, { fingers: FIST }, ['r']);
    b.yaw = 90; b.roll = -70; b.spine = { side_bend: [-1, -1, 0, 1, 1] }; b.neck = { side_bend: [3, 3, 3] };
    arm(b, 'r', { elevation: -6 }); arm(b, 'l', { protraction: 6 });
    let down = 6, roll;
    const legs = () => {
      const h = b.joint('thigh_r'), d = V(0.04, -Math.sin(rad(down)), -1).normalize(), p = h.clone().addScaledVector(d, legSpan(fig, 4));
      b.legTo('r', { p, q: footQ(fig, 'r', V(1, -0.15, -0.25), d.clone().negate()), pole: V(1, 0, 0) });
      return foot(b, 'l', { x: 0.33, z: h.z - 0.3, toe: way(65), pole: V(0.9, 1, 0) });
    };
    const put = () => { const s = b.joint('upper_arm_r'); b.shift.add(V(E.x, E.y + 0.268, E.z - 0.03)).sub(s); return legs(); };
    const th = part(b, 'бедро r');
    b.roll = bisect((r) => { b.roll = r; put(); const h = b.joint('thigh_r'); roll = { c: V(0.0, F + R, h.z - 0.2), d: X, r: R, h: 0.165 }; return toRoll(b, th, roll) + 0.014; }, -95, -55, 14);
    log(`крен ${b.roll.toFixed(1)}, колено ${put().knee.toFixed(0)}`);
    const out = V(Math.cos(rad(12)), 0, Math.sin(rad(12))), W = E.clone().setY(F + 0.036).addScaledVector(out, Math.sqrt(FORE ** 2 - 0.007 ** 2));
    b.aimAt('r', W, V(-1, -1, 0), -10);
    const r = forearm(b, 'r', { elbow: E, wrist: W, turn: -100 }, { iters: 150 });
    log(`предплечье: ошибка ${r.error.toFixed(1)}, ${b.text('r')}`);
    const Hl = b.joint('thigh_l'), Kl = b.joint('shin_l');
    onBody(b, 'l', { host: /^(thigh|shin|pelvis)(_ease\d)?_?(l|$)/, hold: 'thigh_l', to: Hl.clone().lerp(Kl, 0.55).add(V(0, 0.07, 0.03)), n: V(0, 1, 0.5), dir: V(0.9, -0.2, -0.45), pole: V(-0.3, 0.6, 0.4), thumb: [0, 30, 8], flex: [14, 20], wrist: -10 }, log);
    return done(b, log, { 'tensor_fasciae_latae@r': 1, 'vastus_lateralis@r': 0.9, 'gluteus_medius@r': 0.7, 'gluteus_maximus@r': 0.5 }, [roller(roll), mat(-0.15, 1.95, 1.0)], ['кисть l/предпл r']);
  },
  // На предплечьях, ролик под передней стороной правого бедра, левая нога отведена и опирается коленом
  's577': (fig, log) => {
    const b = new Body(fig), R = 0.075, E = V(-0.172, F + 0.043, 0.45), FORE = 0.2476;
    dress(b, { fingers: FIST });
    b.pitch = 84; b.spine = { flexion: [-2, -2, -1, 0, 1] }; b.neck = { flexion: -5 };
    for (const s of SIDES) arm(b, s, { protraction: 6, elevation: -4 });
    let roll;
    const legs = () => {
      const h = b.joint('thigh_r'), d = V(0.0, -0.04, -1).normalize(), p = h.clone().addScaledVector(d, legSpan(fig, 6));
      b.legTo('r', { p, q: footQ(fig, 'r', V(-0.05, -0.75, -0.65), d.clone().negate()), pole: DOWN });
      return floorLeg(b, 'l', { thigh: 122, shin: 192, toe: 98, point: 35 });
    };
    const put = () => { const s = b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5); b.shift.add(V(0, E.y + 0.268, E.z - 0.02)).sub(s); return legs(); };
    const th = part(b, 'бедро r');
    b.pitch = bisect((p) => { b.pitch = p; put(); const h = b.joint('thigh_r'); roll = { c: V(-0.12, F + R, h.z - 0.22), d: X, r: R, h: 0.165 }; return toRoll(b, th, roll) + 0.014; }, 75, 100, 14);
    log(`наклон ${b.pitch.toFixed(1)}, колено ${put().knee.toFixed(0)}`);
    const W = E.clone().setY(F + 0.036).add(V(0.035, 0, 0.245));
    b.aimAt('r', W, V(-0.2, -1, -0.6), -10);
    const r = forearm(b, 'r', { elbow: E, wrist: W, turn: -100 }, { iters: 150 });
    b.mirror('r', ['arm']);
    log(`предплечье: ошибка ${r.error.toFixed(1)}, ${b.text('r')}`);
    return done(b, log, { 'rectus_femoris@r': 1, 'vastus_lateralis@r': 0.9, 'vastus_medialis@r': 0.9, 'vastus_intermedius@r': 0.9, abs: 0.3 }, [roller(roll), mat(-0.1, 2, 1.0)]);
  },
  // На боку: ролик под мышкой, правая рука вытянута за голову
  's412': (fig, log) => {
    const b = new Body(fig), R = 0.075;
    b.yaw = 90; b.spine = { side_bend: [7, 6, 0, -7, -10], rotation: [1, 1, 1, 1, 1] }; b.neck = { side_bend: [1, 2, 3] };
    arm(b, 'r', { elevation: 12, protraction: 4 }); arm(b, 'l', { protraction: 6 });
    b.roll = -75; b.hipsAt(V(0, 0.2, 0));
    const hip = b.patch('бок таза', /^(pelvis|thigh)(_ease\d)?(_r)?$/, (p) => p[0] < -0.05 && p[1] > 0.7), ribs = b.patch('бок рёбер', /^(spine_0[345]|scapula_r|upper_arm_r)/, (p) => p[0] < 0 && p[1] > 1.05 && p[1] < 1.3);
    let roll;
    const reach = () => b.aim('r', { u: V(0.05, -0.4, 1), m: V(0.3, 1, 0.4), bend: 3, twist: 40 }); // рука вверх вдоль пола до подбора: от неё зависит, чем лечь на ролик
    const legs = () => { b.hipsAt(V(0, b.hips().y, 0)); const l = floorLeg(b, 'r', { thigh: 150, shin: 215, toe: 125, point: 20 }); foot(b, 'l', { x: 0.38, z: -0.34, toe: way(60), pole: V(0.5, 1, 0) }); return l; };
    b.roll = -72; b.shift.y += 0.06;
    for (let i = 0; i < 3; i++) {
      const s = minimize([b.roll, b.shift.y * 100], ([r, y]) => { b.roll = r; b.shift.y = y / 100; reach(); const w = b.world(), S = b.joint('upper_arm_r', w); roll = { c: V(0.01, F + R, S.z - 0.115), d: X, r: R, h: 0.165 }; return [(b.gap(hip, Y, F, w) + 0.012) * 1000, (toRoll(b, ribs, roll, w) + 0.016) * 1000]; }, [[-88, -60], [-80, 80]], { h: 0.02, iters: 25 });
      log(`крен ${b.roll.toFixed(1)}, ошибки ${s.r.map((v) => v.toFixed(1)).join(' ')}, y ${s.x[1]}`); legs();
    }
    dress(b, soft(fig));
    const Hl = b.joint('thigh_l'), Kl = b.joint('shin_l');
    onBody(b, 'l', { host: /^(thigh|shin|pelvis)(_ease\d)?_?(l|$)/, hold: 'thigh_l', to: Hl.clone().lerp(Kl, 0.42).add(V(0, 0.07, 0.03)), n: V(0, 1, 0.5), dir: V(0.9, -0.2, -0.45), pole: V(-0.3, 0.6, 0.4), thumb: [0, 30, 8], flex: [14, 20], wrist: -10 }, log);
    return done(b, log, { 'latissimus_dorsi@r': 1, 'teres_major@r': 0.9, 'infraspinatus@r': 0.3 }, [roller(roll), mat(0.1, 2, 1.0)]);
  },
  // Широкая стойка, спина прямая, ладони на полу под плечами
  's100180': (fig, log) => {
    const b = new Body(fig), x = 0.56, feet = { x, z: 0, y: F, yaw: 0, pole: undefined };
    b.pitch = 108; b.spine = { flexion: [0, 1, 1, 0, -1] }; b.neck = { flexion: [-4, -4, -4] };
    for (const s of SIDES) arm(b, s, { protraction: 6, elevation: 2 });
    b.hipsAt(V(0, 0.68, -0.12));
    const legs = () => b.steps(feet);
    let l;
    for (let i = 0; i < 6; i++) { l = legs(); const h = b.joint('thigh_r'), a = b.joint('foot_r'); b.shift.y += Math.sqrt(legSpan(fig, 4) ** 2 - (h.x - a.x) ** 2 - (h.z - a.z) ** 2) - (h.y - a.y); b.shift.z += 0.09 - b.com().z; }
    l = legs();
    log(`колени ${l.map((k) => k.knee.toFixed(0)).join(' ')}, не достаёт ${l[0].miss.toFixed(0)}`);
    const S = b.joint('upper_arm_r');
    palm(b, 'r', { x: -0.19, z: S.z + 0.02, dir: way(-8), pole: V(-1, 0, -0.6), wrist: -80 }, log); b.fingers.l = b.fingers.r; b.mirror('r', ['arm']);
    return done(b, log, { adductor_longus: 1, adductor_brevis: 1, adductor_magnus: 1, gracilis: 1, hamstring: 0.8 }, [mat(0.15, 1.2, 1.6)]);
  },
  // Пятка прямой ноги на низкой опоре, наклон с прямой спиной, рука держится за спинку стула
  's100179': (fig, log) => {
    const b = new Body(fig), top = 0.3, B = 0.86;
    b.pitch = 44; b.spine = { flexion: [1, 0, -1, -1, -1] }; b.neck = { flexion: [-4, -4, -4] };
    arm(b, 'r', { protraction: 4 }); arm(b, 'l', { protraction: 2 });
    b.hipsAt(V(0, 0.85, 0));
    const legs = () => { const l = b.step('l', { x: 0.1, z: 0, yaw: 6 }); return [straight(b, 'r', { out: 1, bend: 4, point: -8, roll: 4, floor: top }), l]; };
    let l;
    for (let i = 0; i < 6; i++) { l = legs(); const h = b.joint('thigh_l'), a = b.joint('foot_l'); b.shift.y += Math.sqrt(legSpan(fig, 6) ** 2 - (h.x - a.x) ** 2 - (h.z - a.z) ** 2) - (h.y - a.y); b.shift.z += 0.09 - b.com().z; }
    l = legs();
    log(`колени ${l.map((k) => k.knee.toFixed(0)).join(' ')}`);
    const S = b.joint('upper_arm_r'), A = b.joint('foot_r'), z = S.z + 0.06;
    palm(b, 'r', { x: -0.325, z: z, y: B, dir: way(-75), pole: V(-0.5, -0.6, -0.7), wrist: -40, curl: [12, 26, 20] }, log);
    const H = b.joint('thigh_l'), K = b.joint('shin_l');
    onBody(b, 'l', { host: /^(thigh|shin|pelvis)(_ease\d)?_?(l|$)/, hold: 'thigh_l', to: H.lerp(K, 0.36).add(V(0.02, 0, 0.09)), n: V(0.2, 0.1, 1), dir: V(-0.35, -1, 0), pole: V(1, 0.2, -0.4), thumb: [0, 30, 8], flex: [14, 20], wrist: -20 }, log);
    return done(b, log, { ...HAM('r'), ...CALF('r', 0.6), 'gluteus_maximus@r': 0.6 }, [{ kind: 'stepbox', top, width: 0.42, depth: 0.34, at: [round(A.x), round(A.z + 0.06)] }, { kind: 'sbchair', at: [round(-0.4 - 0.25), round(z)], turn: -90, top: 0.45, back: B }], [], 0);
  },
  // Правое колено под тазом, левая нога прямая с носком на себя, ладони на блоках
  's100177': (fig, log) => {
    const b = new Body(fig), spot = shinDown(fig, { x: 0.09, z: 0 }), h = 0.15;
    b.pitch = 62; b.spine = { flexion: [1, 1, 0, 0, -1] }; b.neck = { flexion: [-3, -3, -3] };
    for (const s of SIDES) arm(b, s, { protraction: 6 });
    const legs = () => { b.shift.add(spot.K.clone().add(V(0.003, THIGH * Math.cos(rad(-5)), THIGH * Math.sin(rad(-5)))).sub(b.joint('thigh_r'))); return [kneel(b, 'r', spot), straight(b, 'l', { out: 1, bend: 4, point: -6, roll: 3 })]; };
    legs(); const l = legs();
    const arms = () => { const S = b.joint('upper_arm_r'); return [S, palm(b, 'r', { x: -0.215, z: S.z - 0.02, y: h, dir: way(-4), pole: V(-1, 0, -0.6), wrist: -80 }, log)]; };
    b.pitch = bisect((p) => { b.pitch = p; legs(); return b.joint('upper_arm_r').y - h - 0.53; }, 85, 45, 16);
    legs();
    const [S, r] = arms(); b.fingers.l = b.fingers.r; b.mirror('r', ['arm']);
    log(`колени ${l.map((k) => k.knee.toFixed(0)).join(' ')}, наклон ${b.pitch.toFixed(0)}, кисть ${r.error.toFixed(1)}/${r.tilt.toFixed(0)}`);
    return done(b, log, { ...HAM('l'), ...CALF('l', 0.7) }, [mat(0.12, 1.8, 0.7), ...[-1, 1].map((k) => ({ kind: 'yogablock', at: [k * 0.215, F, round(S.z + 0.05)], size: [0.1, h - F, 0.23] }))]);
  },
  // Сидя, прямые ноги широко разведены, носки вверх, ладони на блоках впереди
  's100181': (fig, log) => {
    const b = new Body(fig), h = 0.1 + F;
    b.pitch = 24; b.spine = { flexion: [2, 2, 1, 0, -1] }; b.neck = { flexion: [-1, -1, -1] };
    for (const s of SIDES) arm(b, s, { protraction: 8 });
    b.hipsAt(V(0, 0.12, 0));
    const l = seat(b, () => SIDES.map((s) => straight(b, s, { out: 66, bend: 4, point: 6, roll: 2 })));
    log(`колени ${l.map((k) => k.knee.toFixed(0)).join(' ')}`);
    const S = b.joint('upper_arm_r');
    palm(b, 'r', { x: -0.17, z: S.z + 0.22, y: h, dir: way(-6), pole: V(-1, 0, -0.5), wrist: -60 }, log); b.fingers.l = b.fingers.r; b.mirror('r', ['arm']);
    const W = b.joint('hand_r');
    return done(b, log, { adductor_longus: 1, adductor_brevis: 1, adductor_magnus: 1, gracilis: 1, hamstring: 0.8, gluteus_medius: 0.3 }, [mat(0.25, 1.25, 1.75), ...[-1, 1].map((k) => ({ kind: 'yogablock', at: [round(k * -W.x), F, round(W.z + 0.07)], size: [0.1, 0.1, 0.23] }))]);
  },
  // Бёдра вертикально, грудь раскрыта вверх, ладони на пятках
  's432': (fig, log) => {
    const b = new Body(fig), toe = tiptoe(fig, { x: 0.1, z: 0, yaw: 0, floor: F }), on = toe.on(78), K = V(-0.1, F + 0.046, 0);
    K.z = on.p.z + Math.sqrt(SHIN ** 2 - (on.p.y - K.y) ** 2);
    for (const s of SIDES) arm(b, s, { protraction: -14, elevation: 0 });
    const body = (k) => {
      b.pitch = -14 - 14 * k; b.spine = { flexion: [-9, -11, -12, -12, -10].map((v) => v * (0.7 + 0.45 * k)) }; b.neck = { flexion: [-8, -9, -9] };
      for (let i = 0; i < 3; i++) { b.hipsAt(V(0, K.y + THIGH * Math.cos(rad(3)), K.z + THIGH * Math.sin(rad(3)))); b.legTo('r', { ...on, pole: V(0, -0.2, 1) }); b.mirror('r', ['leg']); K.y -= (b.gap(b.patch('knees', /^(thigh|shin)(_ease\d)?_[rl]/, (p, n) => n[2] > 0 && p[1] > 0.3 && p[1] < 0.48), Y, F) + 0.004); }
      return b.joint('upper_arm_r');
    };
    const heel = on.p.clone().add(V(-0.03, 0.05, -0.05));
    const k = bisect((x) => body(x).distanceTo(heel) - 0.53, -0.5, 1.6, 14);
    body(k);
    log(`прогиб ${k.toFixed(2)}, плечо ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}, пятка ${heel.toArray().map(cm).join(' ')}`);
    onBody(b, 'r', { host: /^(foot|shin(_ease\d)?)_r$/, hold: 'foot_r', to: on.p.clone().add(V(-0.02, 0.0, -0.06)), n: V(-0.25, 0.5, -0.8), dir: V(0.1, -1, -0.5), pole: V(-0.5, 0.1, -1), flex: [16, 24], thumb: [0, 30, 8], wrist: -30 }, log);
    b.fingers.l = b.fingers.r; b.mirror('r', ['arm']);
    return done(b, log, { rectus_femoris: 1, vastus_lateralis: 0.7, vastus_medialis: 0.7, iliacus: 0.9, psoas_major: 0.9, rectus_abdominis: 0.8, pectoralis_major_sternocostal: 0.4 }, [mat(-0.02, 1.3, 0.66)]);
  },
  // Таз на пятках, лоб на коврике, обе руки вытянуты вперёд и вправо
  's100157': (fig, log) => {
    const b = new Body(fig), spot = shinDown(fig, { x: 0.16, z: 0, inward: 0.085 });
    for (const s of SIDES) arm(b, s, { protraction: 6, elevation: s === 'l' ? 12 : 6 });
    let hip;
    const bend = [-7, -8, -8, -7, -5];
    const body = (p) => { b.pitch = p; b.spine = { flexion: [10, 13, 13, 11, 8], side_bend: bend }; b.neck = { flexion: [-3, -3, -3], side_bend: [-2, -2, -2] }; b.hipsAt(hip); for (const s of SIDES) kneel(b, s, spot); };
    const seatAt = (knee) => { const far = legSpan(fig, knee), [y, z] = minimize([0.2, -0.36], ([y, z]) => { const p = V(-0.087, y, z); return [(p.distanceTo(spot.K) - THIGH) * 1000, (p.distanceTo(spot.A) - far) * 1000]; }, [], { h: 1e-4 }).x; hip = V(0, y, z); };
    root((v) => { seatAt(v); body(4); b.spine = {}; return heelGap(b) + 0.012; }, 150, 152, 1e-4, 12);
    const head = part(b, 'голова'), p = bisect((x) => { body(x); return b.gap(head, Y, F) + 0.004; }, 40, 80, 18);
    log(`наклон ${p.toFixed(1)}`);
    for (const s of SIDES) { const S = b.joint('upper_arm_' + s), d = way(s === 'r' ? -48 : -44), y = F + 0.03, L = Math.sqrt(0.5 ** 2 - (S.y - y) ** 2); palm(b, s, { x: S.x + d.x * L, z: S.z + d.z * L, dir: d, pole: s === 'r' ? V(-0.4, -0.3, -1) : V(0.9, -0.2, 0.3), wrist: -20 }, log); }
    return done(b, log, { 'latissimus_dorsi@l': 1, 'obliques@l': 0.8, 'teres_major@l': 0.7, 'triceps_long@l': 0.3, erector_spinae: 0.4 }, [mat(0.12, 1.6, 1.15)]);
  },
  // На четвереньках, правый локоть лежит на мяче сбоку, грудь опущена
  's158': (fig, log) => {
    const b = new Body(fig), R = 0.225, spot = shinDown(fig, { x: 0.11, z: -0.25 });
    b.pitch = 102; b.spine = { flexion: [-2, -2, -2, -2, -1], rotation: [1, 1, 1, 1, 1] }; b.neck = { flexion: [-5, -5, -5] };
    arm(b, 'r', { protraction: -14, elevation: 2 }); arm(b, 'l', { protraction: 2 });
    for (let i = 0; i < 2; i++) { b.hipsAt(V(0, spot.K.y + THIGH - 0.003, spot.K.z - 0.04)); for (const s of SIDES) kneel(b, s, spot); }
    dress(b, soft(fig, [14, 14, 10]));
    const S = b.joint('upper_arm_r'), u = V(-1, 0.12, 0.05).normalize();
    b.aim('r', { u, m: V(0, 0.05, 1), bend: 84, twist: -88 });
    const E = b.joint('forearm_r'), c = V(E.x - 0.035, R, E.z + 0.09), low = b.patch('рука на мяче', /^(upper_arm|forearm|radius|hand|index|middle|ring|little|thumb).*_r$/);
    const g = () => toBall(b, low, { c, r: R });
    const lift = bisect((a) => { b.aim('r', { u: V(-1, a, 0.05).normalize(), m: V(0, 0.0, 1), bend: 84, twist: -88 }); return g() + 0.014; }, -0.4, 0.8, 16);
    b.arm.r.hand = 14;
    log(`плечо над полом ${cm(S.y)}, подъём руки ${lift.toFixed(2)}, до мяча ${cm(g())}`);
    palm(b, 'l', { x: 0.2, z: b.joint('upper_arm_l').z + 0.02, dir: way(8), pole: V(0.25, 0, -1) }, log);
    return done(b, log, { 'pectoralis_major_sternocostal@r': 1, 'pectoralis_major_clavicular@r': 1, 'pectoralis_major_abdominal@r': 0.8, 'deltoid_anterior@r': 0.6 }, [mat(-0.1, 1.6, 0.7), { kind: 'sbball', at: [round(c.x), round(c.y), round(c.z)], r: R }]);
  },
  // Ролик вдоль позвоночника от крестца до затылка, руки раскрыты ладонями вверх
  's100152': (fig, log) => {
    const b = new Body(fig), R = 0.075, top = F + 2 * R, legs = () => SIDES.map((s) => foot(b, s, { x: (s === 'r' ? -1 : 1) * 0.13, z: b.hips().z + 0.4 }));
    b.pitch = -98; b.hipsAt(V(0, 0.27, 0)); legs();
    lieDown(b, top - 0.006, legs, {}, log);
    const H = openHand(fig, { spread: 3, curl: [14, 18, 12] });
    dress(b, H);
    for (const s of SIDES) arm(b, s, { protraction: -10, elevation: 0 });
    const S = b.joint('upper_arm_r'), a = rad(16), y = F + 0.026, L = Math.sqrt(0.5 ** 2 - (S.y - y) ** 2), d = V(-Math.cos(a), 0, Math.sin(a)), p = V(S.x, y, S.z).addScaledVector(d, L), q = H.turn(DOWN, d);
    const r = palmTo(b, 'r', { p, q, pole: V(0, -1, 0.2), wrist: 0, twists: [0, 40, 80], lim: { elbow: [-6, 60], supination: [-120, 60] } }, log);
    const hand = part(b, 'кисть r'), arm0 = part(b, 'предпл r');
    log(`рука над полом: кисть ${cm(b.gap(hand, Y, F))}, предплечье ${cm(b.gap(arm0, Y, F))}, ${r.error.toFixed(1)}`);
    b.mirror('r', ['arm']);
    const P = b.joint('head').z - 0.12, Q = b.hips().z + 0.12;
    return done(b, log, { pectoralis_major_sternocostal: 1, pectoralis_major_clavicular: 1, deltoid_anterior: 0.7, biceps_brachii_short: 0.4 }, [mat(-0.02, 1.8, 0.7), roller({ c: V(0, F + R, (P + Q) / 2), d: Z, r: R, h: (Q - P) / 2 })]);
  },
  // Опора на левое колено и правую ладонь; левая рука держит правую стопу у ягодицы
  's8': (fig, log) => {
    const b = new Body(fig), spot = shinDown(fig, { x: 0.05, z: -0.25 });
    b.pitch = 96; b.spine = { flexion: [-7, -7, -6, -5, -3], rotation: [2, 3, 3, 3, 3] }; b.neck = { flexion: [-6, -6, -6] };
    arm(b, 'l', { protraction: -16, elevation: -2 }); arm(b, 'r', { protraction: 6 });
    const legs = () => { b.hipsAt(V(0.02, spot.K.y + THIGH - 0.002, spot.K.z + 0.02)); kneel(b, 'l', spot); b.leg.r = { thigh: { flexion: -14, abduction: 4 }, shin: { flexion: 142 }, foot: { dorsiflexion: -38 }, toes: {} }; };
    legs(); legs();
    const S = b.joint('upper_arm_r');
    palm(b, 'r', { x: S.x + 0.02, z: S.z + 0.02, dir: way(-6), pole: V(-0.2, 0, -1), wrist: -80 }, log);
    const A = b.joint('foot_r'), T = b.joint('toes_r'), L = b.joint('upper_arm_l'), K = b.joint('shin_r');
    log(`левое плечо до стопы ${cm(L.distanceTo(A))} и носка ${cm(L.distanceTo(T))}, стопа ${A.toArray().map(cm).join(' ')}, носок ${T.toArray().map(cm).join(' ')}, колено ${K.toArray().map(cm).join(' ')}`);
    const f = T.clone().sub(A).normalize(), top = K.clone().sub(A).normalize(), n = top.addScaledVector(f, -top.dot(f)).normalize();
    onBody(b, 'l', { host: /^(foot|toes|shin(_ease\d)?)_r$/, hold: 'foot_r', to: A.clone().lerp(T, 0.35).addScaledVector(n, 0.05), n: n.clone().add(V(0.4, 0, 0)), dir: V(-1, 0.1, -0.2), pole: V(0.6, 0.8, -0.2), flex: [30, 40], thumb: [0, 30, 10], wrist: 0, twist: -20 }, log);
    return done(b, log, { 'rectus_femoris@r': 1, 'vastus_lateralis@r': 0.9, 'vastus_medialis@r': 0.9, 'vastus_intermedius@r': 0.9, 'iliacus@r': 0.6, 'psoas_major@r': 0.6 }, [mat(-0.15, 1.7, 0.66)], ['стопа r/таз', 'голень r/бедро r', 'кисть l/стопа r']);
  },
  // Ладони на полу пальцами к коленям, таз отведён назад
  's400': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 5 }, log), base = 0.42, spot = shinDown(fig, { x: 0.1, z: -base / 2 });
    dress(b, H);
    yshape(b, { spine: [2, 3, 3, 2, 1], neck: [-3, -3, -3], protraction: 6, elevation: 0 });
    const p = palmDown(H, { x: 0.18, z: base / 2, yaw: 172 }), pole = V(-0.5, 0, -1);
    b.pitch = 80; b.hipsAt(V(0, 0.45, -base / 2 - 0.05)); b.aimAt('r', p.p, pole, 60);
    let r;
    for (const sway of [0, -0.06, -0.12, -0.17]) r = allFours(b, { palm: p, spot, bend: 2, sway, pole, times: 4 });
    log(`ошибка ${r.error.toFixed(1)}, довёрнута ${r.tilt.toFixed(0)}, колено мимо ${r.legs.off.toFixed(1)}, ${b.text()}`);
    return done(b, log, { forearm: 1 }, [mat(-0.1, 1.5, 0.66)]);
  },
  // Сидя на пятках, пальцы стоп подвёрнуты и стоят на полу, ладони на бёдрах
  's100173': (fig, log) => {
    const b = new Body(fig), T = tiptoe(fig, { x: 0.1, z: 0, yaw: 0, floor: F }), knee = b.patch('knees', /^(thigh|shin)(_ease\d)?_[rl]/, (p, n) => n[2] > 0 && p[1] > 0.3 && p[1] < 0.48);
    b.pitch = 9; b.spine = { flexion: [1, 0, 0, -1, 0] }; b.neck = { flexion: 1 };
    const put = (lift, y, z) => { const on = T.on(lift); b.hipsAt(V(0, y, z)); const l = b.legTo('r', { ...on, pole: V(0, -0.2, 1) }); b.mirror('r', ['leg']); return l; };
    const s = minimize([30, 0, 78], ([y, z, a]) => { put(a, y / 100, T.on(a).p.z + z / 100); return [(b.gap(knee, Y, F) + 0.004) * 1000, (heelGap(b) + 0.014) * 1000, (a - 78) * 0.3]; }, [[18, 45], [-14, 22], [55, 100]], { h: 0.05, iters: 40 });
    log(`таз ${s.x.map((v) => v.toFixed(1)).join(' ')}, ошибка ${Math.sqrt(s.cost).toFixed(1)}`);
    const H = openHand(fig, { spread: 2 }), lap = onLap(b, H, 0.5, { out: -0.1 });
    dress(b, H);
    palmTo(b, 'r', { ...lap, pole: V(-0.5, 0, -1), wrist: -30 }, log); b.mirror('r', ['arm']);
    return done(b, log, { flexor_digitorum_brevis: 1, abductor_hallucis: 1, flexor_digitorum_longus: 1, flexor_hallucis_longus: 1, soleus: 0.6, tibialis_posterior: 0.7 }, [mat(0.15, 1.3, 0.66)], ['кисть r/бедро r']);
  },
  // Правым боком на мяче, прямые ноги ножницами, левая рука над головой
  's100237': (fig, log) => {
    const b = new Body(fig), R = 0.325, c = V(0, R - 0.012, 0);
    b.roll = -52; b.spine = { side_bend: [-6, -8, -9, -9, -7], flexion: 0 }; b.neck = { side_bend: [-2, -2, -2] };
    arm(b, 'l', { elevation: 10 }); arm(b, 'r', { elevation: 6 });
    dress(b, soft(fig));
    b.hipsAt(V(0.2, 0.72, 0));
    const side0 = b.patch('правый бок', /^(pelvis|spine|scapula_r|thigh_r|thigh_ease\d_r)/, (p) => p[0] < 0 && p[1] > 0.7), loin = b.patch('талия', /^(spine_0[123]|pelvis)/, (p) => p[0] < -0.05 && p[1] > 0.95 && p[1] < 1.1);
    const legs = () => SIDES.map((s) => { const x = s === 'r' ? 0.9 : 0.835, z = s === 'r' ? -0.17 : 0.2, H = b.joint('thigh_' + s), d = H.clone().sub(V(x, 0.08, z)).normalize(); return foot(b, s, { x, z, toe: V(0.1, 0, 1), up: Y.clone().multiplyScalar(0.65).addScaledVector(d, 0.5).normalize(), pole: V(0, 0.3, 1), floor: 0 }); });
    const m = minimize([20, 70, b.roll], ([x, y, r]) => { b.roll = r; b.hipsAt(V(x / 100, y / 100, 0)); legs(); const w = b.world(), P = b.surface(loin, w); let far = Infinity, at = null; for (let i = 0; i < P.length; i += 3) { const e = Math.hypot(P[i] - c.x, P[i + 1] - c.y, P[i + 2] - c.z); if (e < far) { far = e; at = P[i]; } } const H = b.joint('thigh_r', w); return [(toBall(b, side0, { c, r: R }, w) + 0.013) * 3000, (at - 0.02) * 100, (H.distanceTo(V(0.9, 0.07, -0.17)) - 0.804) * 1500, (r + 50) * 2]; }, [[-20, 60], [40, 110], [-85, -25]], { h: 0.05, iters: 40 });
    const l = legs();
    log(`мяч: ${m.x.map((v) => v.toFixed(1)).join(' ')}, остаток ${m.r.map((v) => v.toFixed(1))}, колени ${l.map((k) => `${k.knee.toFixed(0)}/${k.miss.toFixed(0)}`).join(' ')}`);
    b.aim('l', { u: V(-0.97, 0.05, 0.08), m: V(-0.3, -1, 0.1), bend: 28, twist: 40 });
    b.aim('r', { u: V(-0.72, -0.55, 0.42), m: V(0, -1, 0), bend: 40, twist: 0 });
    log(`рука до мяча ${cm(toBall(b, b.patch('рука r', /^(upper_arm|forearm|radius|hand).*_r$/), { c, r: R }))}`);
    return done(b, log, { 'latissimus_dorsi@l': 1, 'external_oblique@l': 1, 'internal_oblique@l': 0.8, 'teres_major@l': 0.6, 'gluteus_medius@l': 0.4 }, [{ kind: 'sbball', at: [0, round(c.y), 0], r: R, flat: 0.012 }], [], 0);
  },
});

/** Ролик для приложения. */
function roller({ c, d, r, h }) { return { kind: 'sbroller', at: c.toArray().map((v) => round(v)), dir: d.toArray(), r, length: round(h * 2) }; }
/** На сколько участок a выше поверхности участка h прямо под ним, м (минус — вдавлен). */
function topOver(b, a, h, cell = 0.012) {
  const w = b.world(), P = b.surface(h, w), Q = b.surface(a, w), top = new Map(), key = (x, z) => `${Math.round(x / cell)},${Math.round(z / cell)}`;
  for (let i = 0; i < P.length; i += 3) { const k = key(P[i], P[i + 2]); top.set(k, Math.max(top.get(k) ?? -9, P[i + 1])); }
  let m = Infinity;
  for (let i = 0; i < Q.length; i += 3) { const y = top.get(key(Q[i], Q[i + 2])); if (y !== undefined) m = Math.min(m, Q[i + 1] - y); }
  return m === Infinity ? 0.1 : m;
}
/** Сидя с опорой на руки сзади, таз на весу, правая прямая нога лежит на ролике: hip — высота таза (подбирается), from — чем она лежит, at — где ролик от таза. */
function onRoll(fig, log, { hip, from, at: far, lean, down, leftLeg, levels }) {
  const b = new Body(fig), R = 0.075;
  b.pitch = lean; b.spine = { flexion: [4, 4, 3, 1, 0] }; b.neck = { flexion: [8, 8, 8] };
  for (const s of SIDES) arm(b, s, { protraction: -10, elevation: 6 });
  let roll;
  const legs = () => { const h = b.joint('thigh_r'), d = V(0, -Math.sin(rad(down)), Math.cos(rad(down))), p = h.clone().addScaledVector(d, legSpan(fig, 4)); b.legTo('r', { p, q: footQ(fig, 'r', V(-0.18, 1, 0.3), d.clone().negate()), pole: Y }); roll = { c: V(-0.06, F + R, h.z + far), d: X, r: R, h: 0.165 }; };
  const drop = (v) => { b.hipsAt(V(0, v, 0)); legs(); return toRoll(b, part(b, from), roll) + 0.014; };
  let y;
  b.pitch = bisect((q) => { b.pitch = q; y = bisect(drop, hip - 0.09, hip + 0.1, 12); drop(y); return b.joint('upper_arm_r').y - F - 0.52; }, -20, -75, 12);
  b.hipsAt(V(0, y, 0)); legs(); leftLeg(b);
  const S = b.joint('upper_arm_r');
  log(`наклон ${b.pitch.toFixed(0)}, таз ${cm(y)}, плечо ${S.toArray().map(cm).join(' ')}`);
  palm(b, 'r', { x: S.x - 0.05, z: S.z - Math.sqrt(Math.max(0.001, 0.505 ** 2 - (S.y - F - 0.03) ** 2 - 0.0025)), dir: way(-28), pole: V(-0.5, 0.2, -1), wrist: -80 }, log); b.fingers.l = b.fingers.r; b.mirror('r', ['arm']);
  return done(b, log, levels, [roller(roll), mat(0.18, 1.8, 0.8)]);
}
