// Стабилизация корпуса на коврике: «мёртвый жук», птица-собака, скалолаз, планки.
import { V, lerp, rad, tempo } from './lib/kit.mjs';
import { Body, SIDES, X, Y, cm, flip, flipQ, other, spin, taking, xyz } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { armTo } from './lib/flow-limbs.mjs';
import { between, knees, lowest, straight, tiptoe } from './lib/prone.mjs';
import { kneeSide, openSide } from './lib/deadbug-side.mjs';
import { air, lieDown, liftsText } from './lib/supine.mjs';
import { minimize, root } from './lib/solve.mjs';
import { F, HOLD, armSpan, breath, elbowBack, legSpan, palmDown, shape, shinDown } from './lib/yoga-floor.mjs';
import { THIGH, arc, armMix, aside, legMix, mat, side, sideQ, swing, twoHands } from './lib/deadbug-prone.mjs';

const CORE = { rectus_abdominis: 1, external_oblique: 0.5, internal_oblique: 0.5, transversus_abdominis: 0.5 };
const PLANK = { spine: [1, 1, 1, 1, 1], neck: [-3, -3, -3], protraction: 9, elevation: -4 };

/**
 * Планка на прямых руках: ладони под плечами, тело прямое. foot — { x, yaw } стоп, sole — угол подошвы, °.
 * hold({ thigh, knee, add }) — поставить корпус, ноги и руки; add — что прибавить к позвоночнику.
 */
function highPlank(fig, log, { hand = { x: 0.185, yaw: 5 }, foot = { x: 0.075 }, sole = 64, bend = 1, lead = 0.0, spread = 0, soft = 3 } = {}) {
  const b = new Body(fig), hands = twoHands(fig, log), palm = palmDown(hands.H, { ...hand, z: 0 }), up = V(0, 0.58, lead), high = up.clone(), pole = elbowBack(90, 25);
  const arms = () => { const r = armMix(b, 'r', hands, palm, pole, null, 0); b.fingers.l = b.fingers.r; b.mirror('r', ['arm']); return r; };
  let toe = tiptoe(fig, { z: -1.3, floor: F, ...foot }), leg, arm;
  shape(b, PLANK);
  const hold = ({ thigh = 0, knee = soft, back = 0 } = {}) => {
    up.set(0, high.y - 0.5 * back * back / 0.52, lead - back); for (let i = 0; i < 2; i++) { leg = between(b, { up, toe, thigh, knee, spread }); arm = arms(); } return { leg, arm }; };
  b.pitch = 76;
  b.setArms({ flexion: 80, abduction: 10, rotation: 0, elbow: 8, supination: -120 });
  for (let i = 0; i < 10; i++) {
    hold();
    const S = b.joint('upper_arm_r');
    high.y += palm.p.y + Math.sqrt(armSpan(fig, bend) ** 2 - (S.x - palm.p.x) ** 2 - (S.z - palm.p.z) ** 2) - S.y;
    toe = tiptoe(fig, { floor: F, ...foot, z: toe.ball.z + b.joint('foot_r').z - toe.on(sole).p.z });
  }
  hold();
  log(`планка: наклон ${b.pitch.toFixed(1)}°, подошва ${leg.lift.toFixed(0)}°, колено ${leg.knee.toFixed(1)}°, от прямой, мм ${JSON.stringify(straight(b))}, плечо ${xyz(b.joint('upper_arm_r'))}, таз ${xyz(b.hips())}, стопа ${xyz(b.joint('foot_r'))}; локоть ${arm.bend.toFixed(1)}°, не достаёт ${arm.miss.toFixed(2)} мм`);
  return { b, hands, palm, pole, toe, up, hold, arms };
}

/** Вытянутые рука и нога в «птице-собаке» (для правой стороны). */
const STRETCHED = {
  upper: V(-0.12, 0.13, 1), fore: V(0.03, 0.12, 1), back: V(-1, 0.3, 0), dir: V(0, 0.1, 1), pole: V(-0.7, -0.7, 0),
  thigh: V(-0.05, -0.02, -1), shin: V(0, 0.02, -1), point: 12,
};
/** Упор на ладонях и коленях, в котором рука и противоположная нога свободны. pose(k — { r, l }: рука этой стороны и другая нога подняты, рука, нога, спина). */
function fours(fig, log, { half = 0.095 } = {}) {
  const b = new Body(fig), hands = twoHands(fig, log), base = 0.485, palm = palmDown(hands.H, { x: 0.165, z: base / 2, yaw: 5 }), knee = shinDown(fig, { x: half, z: -base / 2 }), pole = elbowBack(90, 25);
  const spot = { r: { K: knee.K, p: knee.A, q: knee.q, toes: knee.toes }, l: { K: flip(knee.K), p: flip(knee.A), q: flipQ(knee.q), toes: flipQ(knee.toes) } }, K = { r: knee.K, l: flip(knee.K) }, W = { r: palm.p, l: flip(palm.p) }, far = armSpan(fig, 2);
  let sway = 0;
  b.pitch = 88; b.setArms({ flexion: 88, abduction: 5, rotation: 0, elbow: 5, supination: -120 });
  b.hipsAt(V(0, 0.46, -base / 2));
  const pose = (k, arm, leg, { spine = [0, 0, 0, 0, 0], neck = [0, 0, 0] } = {}, times = 3) => {
    const wr = (1 - k.r) / (2 - k.r - k.l), wl = 1 - wr, out = {}; // на какой руке вес; колено — с другой стороны
    shape(b, { spine: spine.map((v, i) => v + [0, -1, -1, -1, 0][i]), neck: neck.map((v) => v - 3), protraction: 6, elevation: -2 });
    b.shift.x = sway * (k.r - k.l);
    for (let i = 0; i < times; i++) {
      const s = minimize([b.pitch, b.shift.y * 100, b.shift.z * 100], ([p, y, z]) => {
        b.pitch = p; b.shift.y = y / 100; b.shift.z = z / 100;
        const w = b.world(), S = { r: b.joint('upper_arm_r', w), l: b.joint('upper_arm_l', w) }, H = { r: b.joint('thigh_r', w), l: b.joint('thigh_l', w) };
        return [(wr * S.r.distanceTo(W.r) + wl * S.l.distanceTo(W.l) - far) * 1000, (wr * H.l.distanceTo(K.l) + wl * H.r.distanceTo(K.r) - THIGH) * 1000, (wr * (S.r.z + H.l.z) + wl * (S.l.z + H.r.z)) * 1000];
      }, [], { iters: 20, h: 1e-3 });
      b.pitch = s.x[0]; b.shift.y = s.x[1] / 100; b.shift.z = s.x[2] / 100;
      for (const e of SIDES) out['рука ' + e] = armMix(b, e, hands, palm, pole, arm, k[e]);
    }
    for (const e of SIDES) { out['нога ' + e] = legMix(b, e, spot[e], leg, k[other(e)], { clear: 0.012, fold: 0.12 }); if (!k[other(e)]) out['нога ' + e].off = b.joint('shin_' + e).distanceTo(K[e]) * 1000; }
    return out;
  };
  const text = (r) => `${Object.entries(r).map(([n, v]) => `${n} ${(v.bend ?? v.knee).toFixed(0)}°${v.miss > 0.05 ? ` НЕ ДОСТАЁТ ${v.miss.toFixed(1)}` : ''}${v.off > 0.5 ? ` колено мимо ${v.off.toFixed(1)}` : ''}${v.lift ? ` поднята на ${cm(v.lift)}` : ''}`).join(', ')}; наклон ${b.pitch.toFixed(1)}°, таз ${xyz(b.hips())}`;
  /** Сдвинуть таз и плечи в сторону опоры, чтобы центр тяжести встал над линией ладонь — колено. test ставит позу с поднятой рукой up. */
  const balance = (test, up = 'l', part = 0.8) => {
    const e = up === 'l' ? 'r' : 'l', off = (x) => { sway = x; test(); return aside(b, W[e].clone().add(V(0, 0, 0.06)), K[up].clone().add(V(0, 0, -0.12))); }, a = off(0), c = off(0.01);
    const full = (0.01 * a) / (a - c);
    sway = Math.max(-0.06, Math.min(0.06, full * part));
    log(`центр тяжести без сдвига в стороне на ${cm(a)} см, сдвиг ${cm(sway)} см, осталось ${cm(off(sway))}`);
  };
  return { b, pose, text, balance };
}

/** Скалолаз: ладони стоят, таз на заданной высоте, ноги по очереди идут от упора на носок вперёд. pose(k — { r, l }, нога впереди, { high, out — колено наружу на полпути, turn — поворот таза, bow }). */
function climber(fig, log) {
  const P = highPlank(fig, log, { hand: { x: 0.18, yaw: 5 }, foot: { x: 0.085 }, sole: 62 }), { b, hands, palm, pole, toe } = P, far = armSpan(fig, 4);
  const spotAt = (s) => { // подошва наклонена так, чтобы нога была почти прямой
    const H = b.joint('thigh_' + s), need = (a) => (H.distanceTo(side(s, toe.on(a).p)) - LEG) * 100, a = root(need, 60, 61, 1e-6), o = toe.on(a);
    return { p: side(s, o.p), q: sideQ(s, o.q), toes: sideQ(s, o.toes), a };
  }, LEG = legSpan(fig, 5);
  const pose = (k, IN, { high, out = 0.3, fold = 0.6, turn = 0, bow = 0 }) => {
    const res = {}, e = 2 + bow;
    shape(b, { spine: [e, e, e, e, 1 + bow / 2], neck: [-3 - bow, -3 - bow, -3], protraction: 10, elevation: -3 });
    b.pelvis = { rotation: turn }; b.spine = { ...b.spine, rotation: -turn / 5 };
    for (let i = 0; i < 3; i++) {
      const s = minimize([b.pitch, b.shift.y * 100, b.shift.z * 100], ([p, y, z]) => {
        b.pitch = p; b.shift.y = y / 100; b.shift.z = z / 100;
        let w = b.world();
        b.shift.x -= (b.joint('upper_arm_r', w).x + b.joint('upper_arm_l', w).x) / 2; w = b.world();
        const S = b.joint('upper_arm_r', w), L = b.joint('upper_arm_l', w);
        return [((S.distanceTo(palm.p) + L.distanceTo(flip(palm.p))) / 2 - far) * 1000, (b.hips(w).y - high) * 1000, (S.z + L.z - 0.02) * 1000];
      }, [], { iters: 20, h: 1e-3 });
      b.pitch = s.x[0]; b.shift.y = s.x[1] / 100; b.shift.z = s.x[2] / 100;
      for (const n of SIDES) res['рука ' + n] = armMix(b, n, hands, palm, pole, null, 0);
    }
    for (const n of SIDES) { const spot = spotAt(n); res['нога ' + n] = { ...legMix(b, n, spot, IN, k[n], { out, fold, clear: 0.02 }), sole: spot.a }; }
    return res;
  };
  const text = (r) => `${Object.entries(r).map(([n, v]) => `${n} ${(v.bend ?? v.knee).toFixed(0)}°${v.miss > 0.05 ? ` НЕ ДОСТАЁТ ${v.miss.toFixed(1)}` : ''}${v.sole ? ` подошва ${v.sole.toFixed(0)}°` : ''}${v.lift ? ` поднята на ${cm(v.lift)}` : ''}`).join(', ')}; плечи ${xyz(b.joint('upper_arm_r'))} ${xyz(b.joint('upper_arm_l'))}, таз ${xyz(b.hips())}, колени ${cm(b.joint('shin_r').y)} ${cm(b.joint('shin_l').y)}`;
  return { b, pose, text };
}

/** Лёжа на спине, поясница прижата, корпус неподвижен. arm(s, k): рука вверх (0) … за голову, почти на пол (1). leg(s, …) — см. air в supine.mjs. */
function supine(fig, log) {
  const b = new Body(fig), hands = twoHands(fig), span = armSpan(fig, 3), leg = (s, o) => air(b, s, o);
  lieDown(b, F, () => SIDES.forEach((s) => leg(s, { thigh: 90, shin: 0, x: 0.085, point: 20 })), { want: { loin: -4, ribs: -2 } }, log);
  for (const s of SIDES) { b.fingers[s] = hands.soft.fingers; b.aim(s, { u: V(0, 1, 0), m: V(0, 0, -1), bend: 4, twist: 0 }); }
  const arm = (s, k) => {
    Object.assign(b.arm[s], { protraction: lerp(3, 0, k), elevation: lerp(0, 9, k) });
    const turn = spin(X, -lerp(0, 88, k)), dir = V(-0.05, 1, 0).normalize().applyQuaternion(turn);
    return armTo(b, s, { p: (S) => S.clone().addScaledVector(side(s, dir), span), q: sideQ(s, hands.soft.turn(V(-1, 0, 0).applyQuaternion(turn), dir)), pole: side(s, V(-0.6, 0, 0.8).applyQuaternion(turn)) }, { straight: -8 });
  };
  for (const s of SIDES) { const r = arm(s, 0); log(`рука ${s}: локоть ${r.bend.toFixed(1)}°, предплечье ${r.supination.toFixed(0)}°`); }
  return { b, arm, leg };
}

export const moves = {
  // Ладони под плечами, тело прямое; отдых — опустить колени
  'high-plank': (fig, log) => {
    const P = highPlank(fig, log), { b, hold } = P, rest = 6, back = 0.07; // отдыхая, плечи чуть отходят назад
    const gap = (k) => { hold({ thigh: rest, knee: k, back }); return (lowest(b, knees(b)) - F + 0.004) * 1000; };
    let knee = 6; while (gap(knee) > 0 && knee < 90) knee += 3;
    log(`у коврика: ${[knee - 6, knee - 3, knee].map((k) => `${k}° — ${gap(k).toFixed(0)} мм`).join(', ')}`);
    { let lo = knee - 3; for (let i = 0; i < 20; i++) { const m = (lo + knee) / 2; if (gap(m) > 0) lo = m; else knee = m; } }
    const low = hold({ thigh: rest, knee, back });
    log(`колени на коврике: сгиб ${knee.toFixed(1)}°, подошва ${low.leg.lift.toFixed(0)}°, локоть ${low.arm.bend.toFixed(1)}°`);
    return cycle(b, log, {
      rhythm: tempo(HOLD), levels: { ...CORE, serratus_anterior: 0.4, deltoid_anterior: 0.4, triceps: 0.3, gluteus_maximus: 0.2 },
      pose: (u, t) => { const k = 0.4 * breath(t); shape(b, { ...PLANK, spine: [1, 1, 1 + k / 2, 1 + k, 1 + k], neck: [-3 - k, -3 - k, -3 - k / 2] }); hold({ thigh: lerp(rest, 0, u), knee: lerp(knee, 3, u), back: lerp(back, 0, u) }); },
      gear: () => [mat(-0.52)],
    });
  },

  // Стопы шире плеч; рука и противоположная нога поднимаются до линии тела, таз не поворачивается
  'plank-arm-leg-raise': (fig, log) => {
    const P = highPlank(fig, log, { foot: { x: 0.24, yaw: 6 }, spread: 11.4, soft: 5, hand: { x: 0.17, yaw: 5 } }), { b, hands, palm, pole } = P;
    const rhythm = taking([{ id: 'up', dur: 1.2 }, { id: 'hold', dur: 2.2 }, { id: 'down', dur: 1.2 }, { id: 'touch', dur: 0.4 }], { sides: ['l', 'r'], first: 1 });
    const base = { pitch: b.pitch, shift: b.shift.clone() }, on = P.toe.on(P.hold().leg.lift);
    const spot = { r: { p: on.p, q: on.q, toes: on.toes } };
    spot.l = { p: flip(on.p), q: flipQ(on.q), toes: flipQ(on.toes) };
    const tilt = 90 - b.pitch, line = V(0, Math.sin(rad(tilt)), Math.cos(rad(tilt)));
    const ARM = { upper: V(-0.12, Math.sin(rad(tilt + 3)), 1), fore: V(0.02, Math.sin(rad(tilt + 3)), 1), back: V(-1, 0.35, 0), dir: line.clone(), pole: V(-0.6, -0.8, 0) };
    const back = (k) => V(-0.2, -Math.sin(rad(tilt - k)), -1).normalize(), LEG = { thigh: back(11), shin: back(13), point: 22 };
    let sway = 0;
    const pose = (t) => {
      const kr = rhythm.u(t, 'r'), kl = rhythm.u(t, 'l');
      b.pitch = base.pitch; b.shift.copy(base.shift); b.shift.x = sway * (kr - kl);
      b.shift.z -= 0.009 * (kr + kl); b.shift.y -= 0.005 * (kr + kl);
      const out = {};
      for (const [s, k] of [['r', kr], ['l', kl]]) {
        const o = other(s);
        out['arm' + s] = armMix(b, s, hands, palm, pole, ARM, k);
        out['leg' + o] = legMix(b, o, spot[o], LEG, k, { clear: 0.006 });
      }
      return out;
    };
    // вес — над линией между опорной ладонью и опорной стопой
    const off = () => { pose(0); pose(0); return aside(b, b.joint('hand_r').add(V(0, 0, 0.07)), P.toe.ball.clone().setX(-P.toe.ball.x)); };
    log(`без сдвига центр тяжести в стороне на ${cm(off())} см`);
    { const was = off(); sway = 0.01; const now = off(); sway = Math.max(-0.05, Math.min(0.05, 0.01 * was / (was - now))); }
    log(`сдвиг ${cm(sway)} см, осталось ${cm(off())}`);
    for (const t of [0, 2.6, 3.0, 3.5]) { const r = pose(t); log(`${t}: ${Object.entries(r).map(([n, v]) => `${n} сгиб ${(v.bend ?? v.knee).toFixed(1)}° мимо ${v.miss.toFixed(1)}${v.lift ? ` поднята на ${cm(v.lift)}` : ''}`).join(', ')}`); }
    return cycle(b, log, {
      rhythm, pose: (u, t) => { pose(t); }, gear: () => [mat(-0.42, 2.05, 0.8)],
      levels: { ...CORE, gluteus_maximus: 0.7, deltoid_anterior: 0.5, serratus_anterior: 0.4, erector_spinae: 0.4, hamstring: 0.3 },
    });
  },

  // На четвереньках: рука и противоположная нога вытягиваются, вес переходит на другую пару
  'bird-dog': (fig, log) => {
    const Q = fours(fig, log), { b } = Q;
    const rhythm = taking([{ id: 'up', dur: 1.4 }, { id: 'hold', dur: 2.2 }, { id: 'down', dur: 1.4 }, { id: 'touch', dur: 0.4 }], { sides: ['l', 'r'], first: 1 });
    const pose = (t) => Q.pose({ r: rhythm.u(t, 'r'), l: rhythm.u(t, 'l') }, STRETCHED, STRETCHED);
    Q.balance(() => pose(0));
    for (const t of [3.6, 3.2, 2.9, 2.5, 0]) { const r = pose(t); log(`${t}: ${Q.text(r)}`); }
    return cycle(b, log, {
      rhythm, pose: (u, t) => { pose(t); }, gear: () => [mat(-0.12, 1.83, 0.7)],
      levels: { lower_back: 1, gluteus_maximus: 0.9, abs: 0.45, hamstring: 0.4, back_deltoids: 0.4, trapezius_lower: 0.4, obliques: 0.3 },
    });
  },

  // Локоть и противоположное колено встречаются под животом, потом рука и нога снова вытягиваются
  'bird-dog-crunch': (fig, log) => {
    const Q = fours(fig, log, { half: 0.115 }), { b } = Q, soft = (a, c, u) => { // от вытянутых к собранным: колено проходит сбоку, пятка поднята
      const [thigh, shin] = swing(a.thigh, a.shin, c.thigh, c.shin, u, { out: 0.65, fold: 0.6 });
      return { ...a, ...Object.fromEntries(['upper', 'fore', 'back', 'dir', 'pole'].map((n) => [n, arc(a[n], c[n], u)])), thigh, shin, point: lerp(a.point, c.point, u) };
    };
    const ARM = { upper: V(0.26, -0.9, -0.4), fore: V(0.02, -0.1, 1), back: V(-0.75, -0.3, 0), dir: V(0.05, -0.1, 1), pole: V(0.26, -0.9, -0.4) };
    const LEG = { thigh: V(0.4, -0.46, 0.79), shin: V(-0.38, -0.2, -0.9), point: 42 };
    const pose = (u) => {
      const e = 5 * u;
      return Q.pose({ r: 1, l: 0 }, soft(STRETCHED, { ...STRETCHED, ...ARM }, u), soft(STRETCHED, { ...STRETCHED, ...LEG }, u), { spine: [e, e, e, e, e * 0.7], neck: [e * 0.6, e * 0.6, e * 0.6] });
    };
    Q.balance(() => pose(0.5), 'r');
    for (const u of [0, 0.25, 0.5, 0.75, 1]) { const r = pose(u); log(`${u}: ${Q.text(r)}; локоть ${xyz(b.joint('forearm_r'))}, колено ${xyz(b.joint('shin_l'))}, кисть ${xyz(b.joint('hand_r'))}, стопа ${xyz(b.joint('foot_l'))}`); }
    return cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: 0.5 }, { id: 'down', dur: 1.8 }, { id: 'touch', dur: 0.6 }, { id: 'up', dur: 1.6 }]), pose, gear: () => [mat(-0.12, 1.83, 0.7)],
      levels: { abs: 1, obliques: 0.6, 'gluteus_maximus@l': 0.8, lower_back: 0.45, iliacus: 0.4, psoas_major: 0.4, 'back_deltoids@r': 0.3, serratus_anterior: 0.3 },
    });
  },

  // Упор на прямых руках: колени по очереди быстро идут к груди, ноги меняются в воздухе
  'mountain-climber': (fig, log) => {
    const C = climber(fig, log), { b } = C, IN = { thigh: V(-0.06, -0.5, 0.86), shin: V(0.02, -0.17, -0.98), point: 34 };
    const pose = (u) => C.pose({ r: u, l: 1 - u }, IN, { high: 0.475 + 0.035 * 4 * u * (1 - u), out: 0.3 });
    for (const u of [1, 0.75, 0.5, 0.25, 0]) log(`${u}: ${C.text(pose(u))}`);
    const step = 8 / 15, wait = 4 / 15;
    return cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: wait }, { id: 'down', dur: step }, { id: 'touch', dur: wait }, { id: 'up', dur: step }]), pose, gear: () => [mat(-0.5)],
      levels: { quadriceps: 0.9, iliacus: 0.8, psoas_major: 0.8, abs: 0.9, obliques: 0.5, front_deltoids: 0.5, serratus_anterior: 0.4, triceps: 0.3, gluteal: 0.35, calves: 0.3 },
    });
  },

  // То же медленно и с поворотом таза: колено тянется к противоположному локтю
  'cross-body-mountain-climber': (fig, log) => {
    const C = climber(fig, log), { b } = C, IN = { thigh: V(0.8, -0.36, 0.72), shin: V(-0.45, -0.28, -0.85), point: 34 };
    const rhythm = taking([{ id: 'up', dur: 1.0 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 1.0 }, { id: 'touch', dur: 0.2 }], { first: 1 });
    const pose = (t) => { const r = rhythm.u(t, 'r'), l = rhythm.u(t, 'l'), k = Math.max(r, l); return C.pose({ r, l }, IN, { high: 0.455 + 0.035 * k + 0.03 * 4 * k * (1 - k), out: 0.6, turn: 26 * (r - l), bow: 3 * k }); };
    for (const t of [0, 0.7, 0.9, 1.1, 1.4]) log(`${t}: ${C.text(pose(t))}; колено ${xyz(b.joint('shin_r'))}, локоть ${xyz(b.joint('forearm_l'))}`);
    return cycle(b, log, {
      rhythm, pose: (u, t) => { pose(t); }, gear: () => [mat(-0.5)],
      levels: { abs: 1, obliques: 1, iliacus: 0.5, psoas_major: 0.5, quadriceps: 0.45, front_deltoids: 0.45, serratus_anterior: 0.4, triceps: 0.3 },
    });
  },

  // На предплечье и на колене: тело прямое от колен до головы; отдых — опустить бедро
  'knee-side-plank': (fig, log) => {
    const b = new Body(fig), pose = kneeSide(b, log);
    return cycle(b, log, {
      rhythm: tempo(HOLD), pose: (u, t) => { pose(u, 0.4 * breath(t)); }, gear: () => [mat(-0.42, 1.6, 0.9)],
      levels: { rectus_abdominis: 0.45, 'external_oblique@l': 1, 'internal_oblique@l': 1, 'external_oblique@r': 0.45, 'internal_oblique@r': 0.45, 'gluteus_medius@l': 0.6, 'deltoid_lateral@l': 0.4 },
    });
  },

  // Васиштхасана: из планки тело поворачивается на прямую левую руку, правая тянется вверх
  'yoga-side-plank': (fig, log) => {
    const P = highPlank(fig, log, { hand: { x: 0.17, yaw: 5 }, foot: { x: 0.05 } }), place = openSide(P, log, { spine: PLANK.spine });
    return cycle(P.b, log, {
      rhythm: tempo([{ id: 'hold', dur: 3 }, { id: 'down', dur: 2.4 }, { id: 'touch', dur: 0.6 }, { id: 'up', dur: 2.4 }]), pose: (u, t) => { place(u, 0.4 * breath(t)); }, gear: () => [mat(-0.52)],
      levels: { rectus_abdominis: 0.5, 'external_oblique@l': 1, 'internal_oblique@l': 1, 'external_oblique@r': 0.5, 'internal_oblique@r': 0.5, 'gluteus_medius@l': 0.5, 'deltoid_lateral@l': 0.6, 'deltoid_anterior@l': 0.45, 'triceps@l': 0.35, 'deltoid_lateral@r': 0.3 },
    });
  },

  // Лёжа, руки вверх, колени над тазом; противоположные рука и нога уходят к полу и возвращаются
  'dead-bug': (fig, log) => {
    const L = supine(fig, log), { b } = L;
    const rhythm = taking([{ id: 'up', dur: 1.5 }, { id: 'top', dur: 0.5 }, { id: 'down', dur: 1.3 }, { id: 'touch', dur: 0.3 }], { sides: ['l', 'r'], first: 1 });
    const pose = (t) => { for (const s of SIDES) { const k = rhythm.u(t, s); L.arm(s, k); L.leg(other(s), { thigh: lerp(90, 5, k), shin: lerp(0, 3, k), x: lerp(0.085, 0.075, k), point: lerp(20, 30, k) }); } };
    pose(0); log(`рука над ковриком ${cm(b.gap(b.patch('рука', /^(upper_arm|forearm|radius|hand|index|middle|ring|little|thumb).*_l$/), Y, F))} см, нога ${cm(b.gap(b.patch('нога', /^(shin|foot|toes).*_r$/), Y, F))} см; ${liftsText(b, F)}`);
    return cycle(b, log, {
      rhythm, pose: (u, t) => { pose(t); }, gear: () => [mat(-0.02, 1.95, 0.7)],
      levels: { ...CORE, iliacus: 0.45, psoas_major: 0.45, rectus_femoris: 0.35, front_deltoids: 0.2 },
    });
  },

  // Руки всё время вверху, колени согнуты под прямым углом; одна нога опускается до касания пяткой пола
  'dead-bug-heel-tap': (fig, log) => {
    const L = supine(fig, log), { b } = L, heel = b.patch('стопа', /^(foot|toes)_r/), to = (a) => ({ thigh: a, shin: a - 90, x: 0.085, point: 8 });
    const low = root((a) => { L.leg('r', to(a)); return (b.gap(heel, Y, F) + 0.002) * 1000; }, 42, 43, 1e-3);
    log(`пятка на коврике: бедро под ${low.toFixed(1)}° к полу, колено ${b.leg.r.shin.flexion.toFixed(0)}°; ${liftsText(b, F)}`);
    const rhythm = taking([{ id: 'up', dur: 1.5 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 1.3 }, { id: 'touch', dur: 0.3 }], { sides: ['r', 'l'], first: 1 });
    const pose = (t) => { for (const s of SIDES) { L.arm(s, 0); L.leg(s, to(lerp(90, low, rhythm.u(t, s)))); } };
    return cycle(b, log, {
      rhythm, pose: (u, t) => { pose(t); }, gear: () => [mat(0, 1.9, 0.7)],
      levels: { ...CORE, iliacus: 0.45, psoas_major: 0.45, rectus_femoris: 0.3 },
    });
  },
};
