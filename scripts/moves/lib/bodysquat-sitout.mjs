// Сит-аут из упора лёжа: из планки тело разворачивается на прямую левую руку, согнутая правая нога ставится на пол за спиной, правая рука идёт вверх. Потом то же другой стороной.
import * as THREE from 'three';
import { V, rad, tempo } from './kit.mjs';
import { Body, SIDES, Y, cm, spin, xyz } from './body.mjs';
import { openSide } from './deadbug-side.mjs';
import { armMix, mat, twoHands } from './deadbug-prone.mjs';
import { otherSide } from './crunches.mjs';
import { armTo, bones, legBy } from './flow-limbs.mjs';
import { loop, onBall } from './jumps-air.mjs';
import { ease } from './plyo-body.mjs';
import { between, straight, tiptoe } from './prone.mjs';
import { apart } from './squat-body.mjs';
import { F, SHIN, THIGH, arc, armSpan, elbowBack, palmDown, shape } from './yoga-floor.mjs';

const PLANK = { spine: [1, 1, 1, 1, 1], neck: [-3, -3, -3], protraction: 9, elevation: -4 };
/** Планка на прямых руках: ладони под плечами, тело прямое (то же, что highPlank в deadbug.mjs, без его особых случаев). */
function highPlank(fig, log, { hand, foot, sole = 64, bend = 1, soft = 3 }) {
  const b = new Body(fig), hands = twoHands(fig, log), palm = palmDown(hands.H, { ...hand, z: 0 }), up = V(0, 0.58, 0), pole = elbowBack(90, 25);
  let toe = tiptoe(fig, { z: -1.3, floor: F, ...foot }), leg, arm;
  shape(b, PLANK);
  const hold = () => { for (let i = 0; i < 2; i++) { leg = between(b, { up, toe, thigh: 0, knee: soft }); arm = armMix(b, 'r', hands, palm, pole, null, 0); b.fingers.l = b.fingers.r; b.mirror('r', ['arm']); } };
  b.pitch = 76;
  b.setArms({ flexion: 80, abduction: 10, rotation: 0, elbow: 8, supination: -120 });
  for (let i = 0; i < 10; i++) {
    hold();
    const S = b.joint('upper_arm_r');
    up.y += palm.p.y + Math.sqrt(armSpan(fig, bend) ** 2 - (S.x - palm.p.x) ** 2 - (S.z - palm.p.z) ** 2) - S.y;
    toe = tiptoe(fig, { floor: F, ...foot, z: toe.ball.z + b.joint('foot_r').z - toe.on(sole).p.z });
  }
  hold();
  log(`планка: наклон ${b.pitch.toFixed(1)}°, подошва ${leg.lift.toFixed(0)}°, колено ${leg.knee.toFixed(1)}°, от прямой, мм ${JSON.stringify(straight(b))}, таз ${xyz(b.hips())}; локоть ${arm.bend.toFixed(1)}°, не достаёт ${arm.miss.toFixed(2)} мм`);
  return { b, hands, palm, pole, toe };
}

/**
 * STEP — куда ставится правая стопа (x — в сторону спины, z — от ладоней, yaw — насколько носок отвёрнут от направления «от головы»), rot — насколько колено развёрнуто наружу, twist — насколько таз раскрыт сильнее плеч, over — насколько бедро и голень поднимаются, перенося ногу через другую.
 */
export function sitOut(fig, log, { STEP = { x: 0.43, z: -0.82, yaw: 14, heel: 4 }, rot = 60, twist = 20, over = [0.2, [0.62, 0.45, -0.6]] } = {}) {
  const FPS = 24, R = [{ id: 'hold', dur: 0.75 }, { id: 'down', dur: 1.125 }, { id: 'touch', dur: 0.25 }, { id: 'up', dur: 1.125 }];
  const P = highPlank(fig, log, { hand: { x: 0.17, yaw: 5 }, foot: { x: 0.09 } }), { b } = P, { rig } = b;
  const turn = openSide(P, log, { spine: PLANK.spine }), hipId = rig.joints[b.id('thigh_r')].parent, footId = b.id('foot_r'), toesId = b.id('toes_r'), shinId = b.id('shin_r');
  const to = onBall(b, { x: -STEP.x, z: STEP.z, yaw: 180 - STEP.yaw, heel: STEP.heel, floor: F }), goal = { p: to.p, q: to.q, toes: to.tip(0) }, sole = b.patch('правая стопа', /^(foot|toes)_r/);
  const turnOf = (m) => new THREE.Quaternion().setFromRotationMatrix(m), local = () => ({ foot: rig.compose(footId, b.leg.r.foot).normalize(), toes: rig.compose(toesId, b.leg.r.toes).normalize() });
  const upper = b.patch('правая голень и стопа', /^(shin|foot|toes)(_ease\d)?_r/), lower = b.patch('левая нога', /^(thigh|shin|foot|toes)(_ease\d)?_l/);
  let L0 = null, L1 = null, wide = 0;
  // таз раскрывается на a ° сильнее плеч: позвоночник скручивается, а грудь, руки и нижняя стопа остаются где были
  const solved = b.turn; b.turn = () => solved().multiply(spin(Y, -wide));
  const open = (a) => {
    const w = b.world(), Q = (n) => turnOf(w[b.id(n)]), C = b.joint('spine_05', w), axis = (what, s) => bones(fig, what, s).e.clone().applyQuaternion(Q(`${what === 'arm' ? 'upper_arm' : 'thigh'}_${s}`));
    const hands = SIDES.map((s) => { const p = b.joint('hand_' + s, w), dir = p.clone().sub(b.joint('upper_arm_' + s, w)).normalize(); return { s, p, q: Q('hand_' + s), pole: dir.cross(axis('arm', s)) }; });
    const foot = { p: b.joint('foot_l', w), q: Q('foot_l'), toes: Q('toes_l'), axis: axis('leg', 'l') };
    wide = a; b.spine.rotation = a / 5;
    const was = b.joint('spine_05'); b.shift.add(C).sub(was);
    for (const h of hands) armTo(b, h.s, h, { straight: -8 });
    return legBy(b, 'l', foot, b.world()[hipId]);
  };
  const pose = (u, k, air = 0, times) => { wide = 0; turn(u, air, times); const l = open(twist * ease(k)); return { left: l.miss, ...stepping(k) }; };
  const way = (a, m, c, k) => arc(arc(a, m, k), arc(m, c, k), k), OVER = { thigh: V(0.02, over[0], -1), shin: V(...over[1]) }; // OVER — куда нога отклоняется посреди пути, чтобы пройти над другой: колено сгибается, пятка идёт за спину
  let from = null, till = null;
  const bone = () => { const w = b.world(), H = b.joint('thigh_r', w), K = b.joint('shin_r', w), A = b.joint('foot_r', w); return { thigh: K.clone().sub(H).normalize(), shin: A.sub(K).normalize() }; };
  /** Правая нога на доле k пути от носка в планке до пола за спиной: сначала поднимается пятка, потом нога проходит над другой и опускается за спину. */
  const stepping = (k) => {
    const w = b.world(), H = b.joint('thigh_r', w);
    let p, pole;
    const Q = turnOf(w[hipId]), ahead = V(0, 0, 1).applyQuaternion(Q); // куда смотрит таз: туда же — колено почти прямой ноги
    if (from && k < 1) {
      const t = way(from.thigh, OVER.thigh, till.thigh, k), h = way(from.shin, OVER.shin, till.shin, k), K = t.clone().multiplyScalar(THIGH);
      p = K.clone().addScaledVector(h, SHIN).add(H).lerp(goal.p, ease((k - 0.6) / 0.4));
      const l = p.clone().sub(H).normalize(); pole = arc(ahead, K.addScaledVector(l, -K.dot(l)), ease((k - 0.08) / 0.34));
    } else {
      const a = rad(rot);
      p = goal.p.clone(); pole = V(-Math.sin(a), 0, Math.cos(a)).applyQuaternion(Q);
      if (till) { const l = p.clone().sub(H).normalize(), K = till.thigh.clone(); pole = K.addScaledVector(l, -K.dot(l)).normalize(); }
    }
    let r;
    const put = () => {
      r = b.legTo('r', { p, q: goal.q, toes: goal.toes, pole });
      if (!L0) return;
      const stand = local(), n = ease((k - 0.72) / 0.28); // в воздухе стопа идёт за голенью, к касанию ложится плашмя
      b.leg.r.foot = { quat: L0.foot.clone().slerp(L1.foot, ease(k)).slerp(stand.foot, n) }; b.leg.r.toes = { quat: L0.toes.clone().slerp(L1.toes, ease(k * 1.4)).slerp(stand.toes, n) };
    };
    put();
    return { ...r, H, p };
  };
  { turn(0, 0, 5); const own = local(), start = bone(); pose(1, 1, 0, 5); const l = local(); till = bone(); from = start; L0 = own; L1 = l; }
  log(`нога в планке: бедро ${xyz(from.thigh)}, голень ${xyz(from.shin)}; за спиной: ${xyz(till.thigh)}, ${xyz(till.shin)}`);
  const say = (u, k) => { const r = pose(u, k), w = b.world(), K = b.joint('shin_r', w), A = b.joint('foot_r', w); return `${u} ${k}: таз ${xyz(b.hips())}, правое бедро ${xyz(r.H)}, колено ${xyz(K)} сгиб ${r.knee.toFixed(0)}°, голеностоп ${xyz(A)}, наклон голени ${((Math.acos((K.y - A.y) / K.distanceTo(A)) * 180) / Math.PI).toFixed(0)}°, стопа над ковриком ${cm(b.gap(sole, Y, F))}${r.miss > 0.5 ? ` НЕ ДОСТАЁТ ${r.miss.toFixed(0)} мм` : ''}${r.left > 0.5 ? ` левая мимо ${r.left.toFixed(0)}` : ''}, ц.т. ${xyz(b.com())}`; };
  for (const [u, k] of [[1, 1], [0.8, 0.95], [0.6, 0.7], [0.4, 0.45], [0.2, 0.2], [0.05, 0.05], [0, 0]]) log(say(u, k));
  const len = R.reduce((s, p) => s + p.dur, 0), [h, d, t0] = R.map((p) => p.dur), part = (x) => [ease(x), ease((x - 0.02) / 0.86)]; // тело и нога: стопа встаёт на пол чуть раньше, чем закончился разворот
  const state = (t) => (t < h ? [1, 1] : t < h + d ? part(1 - (t - h) / d) : t < h + d + t0 ? [0, 0] : part((t - h - d - t0) / R[3].dur));
  const rows = [], one = loop(b, log, {
    fps: FPS, rhythm: tempo(R), gear: () => [mat(-0.5, 1.95, 1.04)],
    levels: { rectus_abdominis: 1, external_oblique: 1, internal_oblique: 1, front_deltoids: 0.55, deltoid_lateral: 0.5, gluteus_maximus: 0.5, gluteus_medius: 0.5, triceps: 0.3 },
    pose: (t) => { const [u, k] = state(t), r = pose(u, k, t < h ? 0.4 * Math.sin((Math.PI * t) / h) ** 2 : 0); rows.push(`${t.toFixed(2)} до другой ноги ${apart(b, upper, lower).gap.toFixed(0)} мм, тело ${u.toFixed(2)} нога ${k.toFixed(2)}: колено ${r.knee.toFixed(0)}°, стопа над ковриком ${cm(b.gap(sole, Y, F))}${r.miss > 0.5 ? ` НЕ ДОСТАЁТ ${r.miss.toFixed(0)} мм` : ''}`); return {}; },
  });
  rows.slice(-one.frames.length).filter((_, i) => i % 3 === 0).forEach((r) => log(r));
  // вторая половина — та же дорога другой стороной; стык — посреди планки, где тело стоит ровно
  const two = otherSide(fig, one), cut = Math.round((h + d + t0 / 2) * FPS), A = one.frames, B = two.frames;
  return { frames: [...A.slice(0, cut), ...B.slice(cut), ...B.slice(0, cut), ...A.slice(cut)], tempo: tempo([...R, ...R]), extra: one.extra };
}
