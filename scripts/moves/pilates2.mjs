// Пилатес на коврике: тизер, перекат мячиком, лебедь, пила, плавание.
import * as THREE from 'three';
import { V, deg, lerp, rad, s5 } from './lib/kit.mjs';
import { Body, SIDES, Y, Z, along, at, cm, elbowTo, flipQ, other, sign, spin } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { dress, openHand, planted } from './lib/hands.mjs';
import { minimize, root } from './lib/solve.mjs';
import { clasp, cushion, glide, nearest, pace, rolling, skinOf, stretch } from './lib/pilates2-mat.mjs';

const TOP = 0.012, mat = (z, length = 1.8, width = 0.74) => ({ kind: 'mat', width, length, thick: TOP, z });
/** Чем тело лежит на коврике: спиной или животом. */
const BACK = [/^(pelvis|spine|scapula|clavicle|thigh|neck|head|upper_arm)/, (p, n) => n[2] < 0.5 && p[1] > 0.6];
const FRONT = [/^(pelvis|spine|clavicle|scapula|thigh)/, (p, n) => n[2] > -0.3 && p[1] > 0.42 && Math.abs(p[0]) < 0.2];
const both = (b, leg) => { for (const s of SIDES) b.leg[s] = structuredClone(leg); };
const mm = (v) => (v * 1000).toFixed(1);
/** Середина ладони и направление пальцев в осях правой кисти. */
const PALM = V(-0.018, -0.075, 0.012), POINT = V(-0.31, -0.89, 0.33).normalize();

/** Длинная мягкая кисть: пальцы вместе, чуть согнуты, большой палец рядом. */
const longHand = (fig) => openHand(fig, { spread: -4, curl: [[10, 12, 14, 16], [14, 16, 18, 20], [8, 10, 12, 12]], thumb: { thumb_01: { flexion: 0, abduction: -5, rotation: 0 }, thumb_02: { flexion: 10 }, thumb_03: { flexion: 12 } } });
const CORE = { rectus_abdominis: 1, transversus_abdominis: 0.8, obliques: 0.35, iliacus: 0.5, psoas_major: 0.5, rectus_femoris: 0.5 };

export const moves = {
  // Позвонок за позвонком: голова, лопатки, поясница — и равновесие за седалищными костями; ноги всё время под 45°
  'pilates-teaser': (fig, log) => {
    const b = dress(new Body(fig), longHand(fig)), bed = cushion(b, { part: b.patch('back', ...BACK), top: TOP, volume: 1e-5 }), LEGS = 45;
    // каждый сустав: лёжа — самый скрученный — наверху; верх спины начинает раньше, поясница последней
    const flat = [4, 4, 3, 1, 0], curl = [15, 17, 17, 16, 14], high = [8, 7, 5, 3, 2], spine = flat.map((v, i) => glide([[0, v], [0.32 - 0.07 * i, v], [0.64 - 0.075 * i, curl[i]], [1, high[i]]]));
    const neck = glide([[0, 0], [0.22, 10], [0.6, 9], [1, 3]]), arms = glide([[0, 176], [0.72, LEGS], [1, LEGS]]);
    const set = (u, p) => {
      b.spine = { flexion: spine.map((f) => f(u)) }; b.neck = { flexion: neck(u) }; b.pelvis = { flexion: p }; b.shift.set(0, 0, 0);
      both(b, { thigh: { flexion: 90 + LEGS + p, abduction: -0.6, rotation: 5 }, shin: { flexion: 0 }, foot: { dorsiflexion: -48 }, toes: { extension: -12 } });
      const a = rad(arms(u));
      for (const s of SIDES) stretch(b, s, { line: V(0, Math.sin(a), Math.cos(a)), m: V(-sign(s) * 0.4, Math.cos(a), -Math.sin(a)), twist: -35 });
    };
    // лёжа и наверху центр тяжести — точно над опорой
    const even = (u, p0) => root((p) => { set(u, p); return (b.com().z - bed.press().z) * 100; }, p0, p0 + 1, 0.02), low = even(0, -97), top = even(1, -41);
    const pelvis = glide([[0, low], [0.2, -98], [0.36, -101], [0.5, -96], [0.68, -70], [0.84, -48], [1, top]]), z = rolling(b, bed, (k) => set(k, pelvis(k)));
    const pose = (u) => { set(u, pelvis(u)); b.shift.z = z(u); return bed.settle(); };
    log(`таз: лёжа ${low.toFixed(1)}°, в равновесии ${top.toFixed(1)}°; коврик вдавлен на ${[0, 0.25, 0.5, 0.75, 1].map((u) => mm(pose(u).deep)).join(', ')} мм`);
    return cycle(b, log, { rhythm: pace([{ id: 'top', dur: 0.8 }, { id: 'down', dur: 2.8 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 2.4 }]), warm: false, levels: CORE, pose: (u) => void pose(u), gear: () => [mat(-0.26)] });
  },

  // Тело сгруппировано в мяч и не меняет формы: спина катится по коврику, как колесо, от крестца до лопаток
  'pilates-rolling-ball': (fig, log) => {
    const b = new Body(fig), bed = cushion(b, { part: b.patch('back', ...BACK), top: TOP, volume: 1e-5 });
    b.spine = { flexion: [18, 18, 18, 18, 17] }; b.neck = { flexion: [13, 13, 12] };
    both(b, { thigh: { flexion: 107, abduction: 7 }, shin: { flexion: 130 }, foot: { dorsiflexion: -38 }, toes: {} });
    b.setArms({ abduction: 25, flexion: 60, elbow: 80, protraction: 12 });
    const lean = (p) => { b.pelvis = { flexion: p }; b.shift.set(0, 0, 0); };
    lean(-58);
    { // ладони обхватывают голени чуть выше лодыжек, локти в стороны
      const knee = b.joint('shin_r'), d = b.joint('foot_r').sub(knee), long = d.length(), hip = b.joint('thigh_r');
      d.normalize();
      const front = knee.clone().sub(hip).addScaledVector(d, -knee.clone().sub(hip).dot(d)).normalize(), out = d.clone().cross(front).normalize(), mix = (a, u, v) => u.clone().multiplyScalar(Math.cos(rad(a))).addScaledVector(v, Math.sin(rad(a)));
      const n = mix(30, front, out), point = mix(16, n.clone().cross(d).normalize(), d), pole = V(-0.9, -0.4, 0).normalize();
      const c = knee.clone().addScaledVector(d, long * 0.74).addScaledVector(front, -0.017).addScaledVector(out, 0.008).addScaledVector(n, 0.033);
      const hold = (k) => (h, up = 0) => [at(PALM.clone().applyMatrix4(h.m), c.clone().addScaledVector(n, up), 600 * k), along(POINT.clone().transformDirection(h.m), point, 20 * k), along(h.palm, n.clone().negate(), 20 * k), elbowTo(h, pole, 20 * k)];
      b.aimAt('r', c.clone().addScaledVector(point, -0.07), pole, -60);
      for (let i = 0; i < 3; i++) b.reach('r', hold(1), { lim: { hand: [-60, 70] } });
      const r = clasp(b, skinOf(b, b.patch('leg', /^(thigh|shin|foot)(_ease\d)?_r/)), hold(0.5));
      b.fingers.l = b.fingers.r;
      b.mirror('r', ['arm']);
      log('ладонь на голени, мм:', Object.entries(r).map(([k, v]) => `${k} ${typeof v === 'number' ? v.toFixed(1) : v}`).join(', '), '|', b.text());
    }
    const sit = root((p) => { lean(p); return (b.com().z - bed.press().z) * 100; }, -58, -54, 0.01), back = -160; // равновесие на седалищных костях и перекат до лопаток
    const z = rolling(b, bed, (k) => lean(lerp(sit, back, k))), pose = (u) => { lean(lerp(back, sit, u)); b.shift.z = z(1 - u); return bed.settle(); };
    const head = b.patch('head', /^(neck|head)/), deep = [1, 0.75, 0.5, 0.25, 0].map((u) => mm(pose(u).deep));
    log(`в равновесии таз ${sit.toFixed(1)}°, коврик вдавлен на ${deep.join(', ')} мм, у лопаток голова над ковриком на ${cm(b.gap(head, Y, TOP))} см`);
    // срывается из равновесия медленно, у лопаток разворачивается без остановки, как маятник
    const ride = (k) => 1.5 * k ** 2 + k ** 3 - 1.5 * k ** 4;
    return cycle(b, log, { rhythm: pace([{ id: 'top', dur: 0.7 }, { id: 'down', dur: 1.7, ease: ride }, { id: 'up', dur: 1.7, ease: (k) => 1 - ride(1 - k) }]), warm: false, levels: CORE, pose: (u) => void pose(u), gear: () => [mat(-0.15, 1.6)] });
  },

  // Ладони стоят под плечами, грудь поднимается в длинный прогиб: разгибается вся спина, таз и бёдра остаются на коврике
  'pilates-swan': (fig, log) => {
    const b = new Body(fig), hand = openHand(fig, { spread: 1, thumb: { thumb_01: { flexion: -14, abduction: -9, rotation: 0 } } }, log), bed = cushion(b, { part: b.patch('front', ...FRONT), top: TOP, volume: 1.2e-5 });
    dress(b, hand);
    const spine = [[1, 1, 0, 0, 0], [-11, -12, -12, -11, -10]], neck = [[-3, -4, -4], [-3, -3, -3]], mix = (a, k) => a[0].map((v, i) => lerp(v, a[1][i], k)), toes = b.patch('toes', /^(foot|toes)/);
    let bend = -4; // разгибание бедра: носки лежат на коврике
    const body = (u) => {
      const p = lerp(84, 74, u), legs = (f) => both(b, { thigh: { flexion: f + p - 90, abduction: 1.5, rotation: 3 }, shin: { flexion: 4 }, foot: { dorsiflexion: -52 }, toes: { extension: -14 } });
      b.spine = { flexion: mix(spine, u) }; b.neck = { flexion: mix(neck, u) }; b.pelvis = { flexion: p }; b.shift.set(0, 0, 0);
      for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(2, -8, u), elevation: lerp(2, -7, u) });
      legs(bend);
      let r = bed.settle();
      for (let i = 0; i < 3; i++) { bend = root((f) => { legs(f); return (b.gap(toes, Y, TOP) + 0.002) * 100; }, bend, bend + 0.5, 0.005); legs(bend); r = bed.settle(); }
      return r;
    };
    // ладони стоят на месте: запястья чуть впереди и шире плеч, локти идут назад вдоль рёбер
    body(0);
    const q = hand.turn(Y, V(-0.06, 0, 1)), pole = [V(-0.25, 0.2, -1), V(-0.35, 0, -1)], p = b.joint('upper_arm_r').add(V(-0.065, 0, 0.025)).setY(TOP + hand.lift);
    const arm = (u) => { const r = planted(b, 'r', { p, q, pole: pole[0].clone().lerp(pole[1], u), k: 260 }); b.mirror('r', ['arm']); return r; }, pose = (u) => [body(u), arm(u)];
    body(1); b.aimAt('r', p, pole[1], -80); arm(1); arm(1);
    log('сверху вниз:', [1, 0.8, 0.6, 0.4, 0.2, 0].map((u) => { const [r, a] = pose(u); return `коврик ${mm(r.deep)} мм, локоть ${b.arm.r.elbow.toFixed(0)}°, запястье ${b.arm.r.hand.toFixed(0)}/${b.arm.r.deviation.toFixed(0)}° + ${a.tilt.toFixed(1)}°`; }).join('; '));
    for (let u = 0; u < 1; u += 0.1) pose(u);
    const res = cycle(b, log, { rhythm: pace([{ id: 'top', dur: 0.8 }, { id: 'down', dur: 2.2 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 2 }], s5), levels: { lower_back: 1, gluteus_maximus: 0.5, triceps: 0.3 }, pose: (u) => void pose(u), gear: () => [mat(-0.08)] });
    log(`запястье съезжает до ${(Math.max(...res.frames.map((f) => fig.joint(f.world, 'hand_r').distanceTo(p))) * 1000).toFixed(2)} мм`);
    return res;
  },

  // Таз и ноги стоят на месте; корпус поворачивается к ноге и вытягивается за ней, рука — мимо мизинца стопы. Стороны по очереди
  'pilates-saw': (fig, log) => {
    const b = dress(new Body(fig), longHand(fig)), seat = cushion(b, { part: b.patch('seat', /^(pelvis|thigh|spine_01)/, (p) => p[1] > 0.55 && p[1] < 1), top: TOP, volume: 0.6e-5 });
    // ноги прямые, шире плеч: икры и пятки лежат на коврике, носки на себя
    const heel = b.patch('heel', /^foot_r/), calf = b.patch('calf', /^shin_r/), legs = (f, k) => both(b, { thigh: { flexion: f, abduction: 21, rotation: -13 }, shin: { flexion: k }, foot: { dorsiflexion: 6 }, toes: { extension: 5 } });
    const [thigh, knee] = minimize([88, 5], (x) => { legs(...x); b.shift.set(0, 0, 0); seat.settle(); return [(b.gap(heel, Y, TOP) + 0.002) * 1000, (b.gap(calf, Y, TOP) + 0.008) * 1000]; }, [[80, 100], [0, 20]], { h: 0.05 }).x, hips = b.hips();
    /** turn — поворот к ноге side, fold — наклон к ней, 0…1. */
    const trunk = (side, turn, fold) => {
      const k = sign(side), tilt = lerp(1, 14, fold);
      b.pelvis = { flexion: tilt }; legs(thigh + tilt, knee);
      b.spine = { flexion: [11, 13, 14, 13, 11].map((v) => v * fold), side_bend: [5, 6, 7, 7, 6].map((v) => v * fold * k), rotation: [8, 9, 10, 10, 9].map((v) => v * turn * k) };
      b.neck = { flexion: 7 * fold, rotation: 5 * turn * k };
      Object.assign(b.arm[other(side)], { protraction: 14 * turn, elevation: 0 }); Object.assign(b.arm[side], { protraction: -10 * turn, elevation: 0 });
      b.hipsAt(hips);
    };
    // рука в мире: az — на сколько уведена вокруг вертикали от «в сторону», el — на сколько поднята, own — поворот вокруг себя
    const quat = (n) => new THREE.Quaternion().setFromRotationMatrix(b.world()[b.id(n)]), swung = (s, az, el) => spin(Y, az).multiply(spin(Z, sign(s) * el));
    const read = (s) => { const { elbow, shoulder } = b.hand(s), d = elbow.sub(shoulder).normalize(), az = deg(Math.atan2(-sign(s) * d.z, sign(s) * d.x)), el = deg(Math.asin(d.y)); return { az, el, own: swung(s, az, el).invert().multiply(quat('upper_arm_' + s)), a: { ...b.arm[s] } }; };
    const now = () => Object.fromEntries(SIDES.map((s) => [s, read(s)]));
    trunk('l', 0, 0);
    for (const s of SIDES) stretch(b, s, { line: V(sign(s), 0.02, 0.14), m: Z });
    const open = now();
    // правая рука вытянута мимо левой стопы: мизинец у мизинца, ладонь вниз; левая тянется назад
    const P = b.surface(b.patch('left_foot', /^(foot|toes)_l/)), toe = V(0, 0, 0), pole = V(-0.35, -0.6, 0.75).normalize();
    for (let i = 0; i < P.length; i += 3) if (P[i] > toe.x && P[i + 1] > 0.13) toe.set(P[i], P[i + 1], P[i + 2]);
    toe.add(V(0.021, 0.004, 0));
    trunk('l', 1, 1);
    b.aimAt('r', toe.clone().add(V(-0.02, 0.03, -0.06)), pole, -40);
    let past = 0, e; // насколько основание мизинца руки дальше мизинца стопы
    for (let i = 0; i < 4; i++) e = b.reach('r', (h) => {
      const m = b.joint('little_01_r', h.world), d = b.joint('little_03_r', h.world).sub(m).normalize(), r = toe.clone().sub(m);
      past = -r.dot(d);
      return [at(r.addScaledVector(d, past), V(0, 0, 0), 400), (past + 0.01) * 60, along(h.palm, V(-0.3, -0.92, 0.28).normalize(), 10), (h.a.elbow + 3) * 0.5, elbowTo(h, pole, 3)];
    }, { stiff: 5, iters: 100, lim: { elbow: [-5, 150] } });
    stretch(b, 'l', { line: V(0.32, 0.12, -1), m: V(1, 0, 0.3) });
    const far = now();
    log(`ноги: бедро ${thigh.toFixed(1)}°, колено ${knee.toFixed(1)}°; рука дотянулась: ошибка ${e.error.toFixed(1)}, ладонь дальше мизинца стопы на ${cm(past)} см, ${b.text()}`);
    /** k — рука уходит вокруг, low — опускается. Описано для поворота влево, вправо — отражение. */
    const arms = (side, k, low) => {
      for (const s of SIDES) {
        const to = side === 'l' ? s : other(s), x = open[s], y = far[s], world = swung(s, lerp(x.az, y.az, k), lerp(x.el, y.el, low)).multiply(x.own.clone().slerp(y.own, k)), { joints } = b.rig;
        const chest = quat(joints[joints[joints[b.id('upper_arm_' + to)].parent].parent].name);
        b.setArm(to, { quat: chest.invert().multiply(side === 'l' ? world : flipQ(world)), ...Object.fromEntries(['elbow', 'supination', 'hand', 'deviation'].map((n) => [n, lerp(x.a[n], y.a[n], k)])) });
      }
    };
    // сначала поворот, за ним наклон; рука проходит над стопой и опускается за ней
    const turn = glide([[0, 0], [0.55, 0.88], [0.85, 1], [1, 1]]), fold = glide([[0, 0], [0.3, 0.07], [1, 1]]), sweep = glide([[0, 0], [0.48, 0.4], [0.94, 1], [1, 1]]), drop = glide([[0, 0], [0.7, 0.35], [1, 1]]);
    const pose = (u, side, saw = 0) => { trunk(side, turn(u), fold(u) * (1 - saw)); arms(side, sweep(u), drop(u)); };
    const fingers = b.patch('hand_r', /^(hand|index|middle|ring|little|thumb)(_\w+)?_r$/), limb = b.patch('leg_l', /^(thigh|shin|foot|toes)(_\w+)?_l$/);
    log('кисть над ногой, см:', [0.7, 0.75, 0.8, 0.85, 0.9, 0.95, 1].map((u) => { pose(u, 'l'); return `${u}: ${cm(nearest(b, fingers, skinOf(b, limb)).gap)}`; }).join(', '));
    // косые работают сразу с двух сторон, поэтому у отрезков нет стороны (side): leg — только к какой ноге тянется
    const half = (leg, next) => [{ id: 'top', dur: 1.4, leg }, { id: 'down', dur: 2.1, leg }, { id: 'touch', dur: 0.3, leg }, { id: 'up', dur: 2.2, leg: next }], rhythm = pace([...half('l', 'r'), ...half('r', 'l')]);
    return cycle(b, log, {
      rhythm, warm: false, levels: { obliques: 1, hamstring: 0.6, lower_back: 0.4 },
      // внизу — три пружинки
      pose: (u, t) => { const { id, leg, k } = rhythm.now(t); pose(u, leg, id === 'top' ? 0.07 * (0.5 - 0.5 * Math.cos(k * 6 * Math.PI)) : 0); },
      gear: () => [mat(0.4, 1.6, 0.86)],
    });
  },

  // Тело лежит на животе и тазу, руки и ноги на весу: правая рука с левой ногой, потом наоборот. Десять взмахов — вдох на пять, выдох на пять
  'pilates-swimming': (fig, log) => {
    const b = dress(new Body(fig), longHand(fig)), bed = cushion(b, { part: b.patch('front', ...FRONT), top: TOP, volume: 1.2e-5 }), BEAT = 14 / 15, BEATS = 5;
    /** w = 1 — выше всего правая рука и левая нога, −1 — левая рука и правая нога; air — вдох 0…1. */
    const set = (w, air, p) => {
      b.pelvis = { flexion: p }; b.spine = { flexion: [-2, -4, -6, -7, -7 - 0.6 * air] }; b.neck = { flexion: [-2, -3, -3] }; b.shift.set(0, 0, 0);
      for (const s of SIDES) {
        const k = s === 'r' ? w : -w, a = rad(7 + 7 * k), lift = 6.5 - 4.5 * k;
        b.leg[s] = { thigh: { flexion: p - 90 - lift, abduction: 1, rotation: 4 }, shin: { flexion: 2 }, foot: { dorsiflexion: -50 }, toes: { extension: -12 } };
        Object.assign(b.arm[s], { protraction: 2, elevation: 6 + 3 * k });
        stretch(b, s, { line: V(-sign(s) * 0.02, Math.sin(a), Math.cos(a)), m: V(-sign(s) * 0.87, 0.5, 0), twist: -30 });
      }
      return bed.settle();
    };
    const p = root((x) => { const r = set(0, 0, x); return (b.com().z - r.z) * 100; }, 86, 87, 0.01), z = -b.hips().z; // центр тяжести над опорой
    const limb = b.patch('limb', /^(shin|foot|toes|forearm|hand|head)/);
    log(`таз ${p.toFixed(1)}°, коврик вдавлен на ${mm(set(1, 0, p).deep)} мм, руки, голени и голова над ковриком не ниже ${cm(b.gap(limb, Y, TOP))} см`);
    return cycle(b, log, {
      rhythm: pace([{ id: 'hold', dur: BEAT * BEATS }]), warm: false, levels: { lower_back: 1, gluteus_maximus: 0.8, gluteus_medius: 0.4, back_deltoids: 0.5, trapezius_lower: 0.5 },
      pose: (_, t) => { set(Math.cos((t / BEAT) * 2 * Math.PI), 0.5 - 0.5 * Math.cos((t / BEAT / BEATS) * 2 * Math.PI), p); b.shift.z = z; },
      gear: () => [mat(0.06, 2.3, 0.7)],
    });
  },
};
