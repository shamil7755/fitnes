// Пилатес на животе: лебедь с раскачиванием и лук, который качается. Лицом вниз, голова — к +z; верх коврика — F.
import { V, lerp, rad } from './kit.mjs';
import { Body, SIDES, X, Y, cm, spin, xyz } from './body.mjs';
import { armTo, wristOf } from './flow-limbs.mjs';
import { dress, openHand } from './hands.mjs';
import { cushion, rolling } from './pilates2-mat.mjs';
import { root } from './solve.mjs';
import { F, arc, armSpan } from './yoga-floor.mjs';
import { bow } from './yoga3-holds.mjs';

/** Чем тело лежит на коврике: живот, грудь и бёдра спереди. */
const FRONT = [/^(pelvis|spine|clavicle|scapula|thigh)/, (p, n) => n[2] > -0.3 && p[1] > 0.42 && Math.abs(p[0]) < 0.2];
const mix = (a, c, k) => a.map((v, i) => lerp(v, c[i], k)), soft = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const both = (b, leg) => { for (const s of SIDES) b.leg[s] = structuredClone(leg); };

/**
 * Готовая поза едет целиком: все суставы — как в кадре frame, меняются только наклон b.pitch (° вперёд от того, что в кадре) и место b.shift.
 * Возвращает Body, с которым работают cushion, rolling и cycle.
 */
export function rigid(fig, { q }) {
  const own = Object.create(fig), at = fig.rig.index.get('root'), MARK = {}, b = new Body(own);
  b.pitch = 0;
  own.pose = (angles, shift) => {
    if (angles !== MARK) return fig.pose(angles, shift);
    const p = q.map((x) => x.clone());
    p[at].premultiply(spin(X, b.pitch));
    return { q: p, world: fig.rig.world(p, shift) };
  };
  b.angles = () => MARK;
  return b;
}

/** Лук качается по животу вперёд и назад, форма не меняется. swing — размах в каждую сторону, °. set(k): 0 — откатился назад, грудь выше всего, 1 — качнулся вперёд, ноги выше всего. */
export function rockingBow(fig, { swing = 13, middle = 0 } = {}, log) {
  const b = rigid(fig, bow(fig, () => {}).frames[0]), bed = cushion(b, { part: b.patch('перед', ...FRONT), top: F, volume: 1.2e-5 });
  const lean = (k) => { b.pitch = middle - swing + 2 * swing * k; };
  b.shift.set(0, 0, 0);
  const z = rolling(b, bed, lean, 120), mid = z(0.5);
  lean(0.5); bed.settle();
  const z0 = b.hips().z, set = (k) => { lean(k); b.shift.set(0, 0, z(k) - mid - z0); return bed.settle(); };
  const chest = b.patch('грудь', /^(spine_0[45]|clavicle|scapula|head|neck)/, (p, n) => n[2] > 0), low = b.patch('колено и бедро', /^(thigh|shin)(_ease\d)?_r/, (p) => p[1] < 0.6 && p[1] > 0.3);
  for (const k of [0, 0.25, 0.5, 0.75, 1]) { const r = set(k); log?.(`${k}: наклон ${b.pitch.toFixed(0)}°, коврик вдавлен на ${(r.deep * 1000).toFixed(0)} мм, опора z ${cm(r.z)}, над ковриком: грудь ${cm(b.gap(chest, Y, F))}, колени ${cm(b.gap(low, Y, F))} см, таз ${xyz(b.hips())}, голова ${xyz(b.joint('head'))}`); }
  return { b, set };
}

/**
 * Лебедь с раскачиванием. pose(k, free): k — 0 «лебедь» на прямых руках, 1 — качнулся вперёд, прямые ноги выше всего; free — 0 ладони стоят на коврике, 1 — руки вытянуты вперёд.
 * Тело катится по животу без скольжения, поэтому каждый раз возвращается к своим ладоням.
 */
export function swanDive(fig, { pitch = [74, 110], spine = [[-11, -12, -12, -11, -10], [-9, -10, -10, -9, -8]], neck = [[-3, -3, -3], [-3, -4, -4]], thigh = -18, wide = 0.06, bend = 5, ahead = 12 } = {}, log) {
  const b = new Body(fig), H = openHand(fig, { spread: 1, thumb: { thumb_01: { flexion: -14, abduction: -9, rotation: 0 } } }), bed = cushion(b, { part: b.patch('перед', ...FRONT), top: F, volume: 1.2e-5 }), toes = b.patch('носки', /^(foot|toes)/);
  dress(b, H);
  let low = -14; // в «лебеде» носки лежат на коврике
  const shape = (k) => {
    b.pelvis = { flexion: lerp(...pitch, k) }; b.spine = { flexion: mix(...spine, k) }; b.neck = { flexion: mix(...neck, k) };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(-6, 4, k), elevation: lerp(-7, 9, k) });
    both(b, { thigh: { flexion: lerp(low, thigh, soft(k * 1.6)), abduction: 1, rotation: 3 }, shin: { flexion: 3 }, foot: { dorsiflexion: -52 }, toes: { extension: -14 } });
  };
  b.setArms({ flexion: 60, abduction: 12, elbow: 10 });
  low = root((f) => { low = f; shape(0); b.shift.set(0, 0, 0); bed.settle(); return (b.gap(toes, Y, F) + 0.002) * 1000; }, low, low + 0.5, 1e-2);
  b.shift.set(0, 0, 0);
  const z = rolling(b, bed, shape, 160);
  shape(0); b.shift.set(0, 0, 0); bed.settle();
  const z0 = b.hips().z, body = (k) => { shape(k); b.shift.set(0, 0, z(k) - z0); return bed.settle(); };
  // ладони: чуть шире плеч, руки в «лебеде» прямые
  const far = armSpan(fig, bend), P = V(0, F + H.lift, 0), q0 = H.turn(Y, V(-0.06, 0, 1)), pole0 = V(-0.35, 0, -1), pole1 = V(-0.9, -0.45, 0), reach = armSpan(fig, 3);
  body(0);
  const plant = () => { const S = b.joint('upper_arm_r'); P.set(S.x - wide, P.y, S.z + Math.sqrt(Math.max(0, far ** 2 - (S.y - P.y) ** 2 - wide ** 2))); return armTo(b, 'r', { p: P, q: q0, pole: pole0 }, { straight: -4 }); };
  for (let i = 0; i < 5; i++) plant();
  b.mirror('r', ['arm']);
  const a = rad(ahead), d1 = V(-0.1, Math.sin(a), Math.cos(a)).normalize(), n1 = V(-0.55, 0.8, 0).addScaledVector(d1, 0.55 * d1.x - 0.8 * d1.y).normalize(), q1 = H.turn(n1, d1);
  const arms = (free) => { // рука идёт вокруг плеча: от опоры вперёд, в середине чуть согнута
    const r = armTo(b, 'r', {
      p: (S) => { const w = P.clone().sub(S), l = w.length(); return free <= 0 ? P : S.clone().addScaledVector(arc(w, d1, free), lerp(l, reach, free) - 0.05 * Math.sin(Math.PI * free) ** 2); },
      q: q0.clone().slerp(q1, soft(free * 1.15)), pole: arc(pole0, pole1, free),
    }, { straight: -4 });
    b.mirror('r', ['arm']);
    return r;
  };
  const pose = (k, free) => { const r = body(k); return { ...r, arm: arms(free) }; };
  const hand = b.patch('кисть низ', /^(hand|index|middle|ring|little|thumb)(_0\d)?_r$/), text = (k, free) => { const r = pose(k, free); return `таз ${b.pelvis.flexion.toFixed(0)}°, коврик ${(r.deep * 1000).toFixed(0)} мм, опора z ${cm(r.z)}, плечо ${xyz(b.joint('upper_arm_r'))}, кисть ${xyz(b.joint('hand_r'))}, над ковриком ${cm(b.gap(hand, Y, F))} см, локоть ${r.arm.bend.toFixed(0)}° мимо ${r.arm.miss.toFixed(1)}, запястье ${wristOf(b, 'r').map((v) => v.toFixed(0)).join('/')}, супинация ${r.arm.supination.toFixed(0)}; носки ${cm(b.gap(toes, Y, F))} см, голова ${xyz(b.joint('head'))}`; };
  log?.(`бёдра в «лебеде» ${low.toFixed(1)}°, ладони ${xyz(P)}`);
  return { b, pose, text };
}
