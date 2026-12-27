// Ремень на стопе: лёжа на животе — над плечами к обеим кистям, лёжа на спине — прямая нога в сторону, оба конца в правой руке.
// Мир: y вверх, пол y = 0; правая сторона — x < 0, работает правая нога. Углы — в градусах, длины — в метрах.
import * as THREE from 'three';
import { V, deg, lerp, rad, round } from './kit.mjs';
import { Body, SIDES, X, Y, along, at, cm, elbowTo, flip, flipQ, spin, xyz } from './body.mjs';
import { ring } from './bands-ring.mjs';
import { lay } from '../../../src/body/gear/bands.ts';
import { kneeling } from './base.mjs';
import { armTo } from './flow-limbs.mjs';
import { gripFor } from './grip.mjs';
import { openHand } from './hands.mjs';
import { prone, sinkHips } from './pilates4-prone.mjs';
import { F, SHIN, THIGH, footTurn, legSpan } from './yoga-floor.mjs';
import { bisect, inside, say, table } from './yoga4.mjs';
import { floorText, layLeg, lieDown } from '../stretch2.mjs';

/** Локоть не ниже коврика: ошибка для подбора руки. */
const upOnMat = (h, k = 900) => Math.min(0, h.elbow.y - F - 0.047) * k;
const mix = (a, u) => (Array.isArray(a[0]) ? a[0].map((v, i) => lerp(v, a[1][i], u)) : lerp(a[0], a[1], u));

/** Длина ремня между кулаками: towel, r, l — пути в этом кадре. */
const lengthOf = (g, { towel, r, l }) => { const hand = (v) => ({ p: V(...v.slice(0, 3)), q: new THREE.Quaternion(...v.slice(3)) }); return lay({ over: [{ fist: 'r' }, { track: 'towel', skin: g.skin }, { fist: 'l' }], width: g.width, thick: g.thick, rest: 9 }, { at: { towel }, grip: hand(r), gripL: hand(l) }).length; };
/** Кожа стопы под ремнём: above — от пальцев к голеностопу до середины ремня, м. */
function wrapFoot(b, { above, reach = 0.034 }) {
  const wrap = ring(b, 'r', 'foot', { above, reach });
  wrap.skin.r = wrap.skin.r.map((row) => row.map((v) => round(v + 2.5, 10))); // ремень лежит на коже, а не в ней
  return { ...wrap, mid: () => V(...wrap.pose(b.world()).slice(0, 3)) };
}

/**
 * Лёжа на животе: левая нога на коврике, правое колено согнуто, ремень огибает подъём стопы и идёт над спиной к обеим кистям у головы.
 * lie — корпус (см. prone): грудь и таз лежат; thigh — подъём бедра над горизонталью, knee — сгиб колена [начало, конец], point — носок от голени;
 * fist — { x, y, z: [начало, конец] }: где кулаки, z — впереди плеч; elbow — куда смотрит правый локоть.
 */
export function proneStrap(fig, { lie: c, thigh, knee, point = 34, fist, elbow, above = 0.075, width = 0.038, thick = 0.0028, tail = 0.14 }, log) {
  const b = new Body(fig), { grip, offset } = gripFor(fig, 0.009, 0, log), put = prone(b, { apart: 0.085 });
  b.grasp({ grip, offset });
  const chest = b.patch('грудь спереди', /^(spine_0[2345]|clavicle|scapula)/, (p, n) => n[2] > 0.2), skin = b.patch('колено r снизу', /^(shin(_ease\d)?|thigh_ease2)_r$/), front = b.patch('бедро r целиком', /^thigh(_ease\d)?_r$/);
  for (let i = 0; i < 3; i++) { sinkHips(b, put, c, 0.006); c.pitch = bisect((p) => { c.pitch = p; put(c); return b.gap(chest, Y, F) + 0.008; }, 76, 98); put(c); }
  let l;
  const leg = (u) => {
    const h = b.joint('thigh_r'), e = rad(mix(thigh, u)), s = mix(thigh, u) + mix(knee, u), K = h.clone().add(V(-0.012, Math.sin(e), -Math.cos(e)).multiplyScalar(THIGH)), A = K.clone().add(V(0.02, Math.sin(rad(s)), -Math.cos(rad(s))).multiplyScalar(SHIN)), foot = (d) => spin(X, s).multiply(kneeling(fig, d));
    l = b.legTo('r', { p: A, q: foot(point), toes: foot(point - 6), pole: K.clone().sub(h.clone().add(A).multiplyScalar(0.5)) });
  };
  const body = (u, air = 0) => { put({ ...c, spine: c.spine.map((v, i) => v - (i > 1 ? 0.35 * air : 0)) }); leg(u); };
  thigh[0] = bisect((e) => { thigh[0] = e; body(0); return Math.min(b.gap(skin, Y, F) + 0.004, b.gap(front, Y, F) + 0.015); }, -14, 6); // сначала бедро и колено лежат на коврике
  body(1);
  const wrap = wrapFoot(b, { above }), S = b.joint('upper_arm_r'), end = V(-fist.x, fist.y, S.z + fist.z[1]);
  const L = wrap.mid().distanceTo(end);
  // ремень не тянется: где кулаки — решает его длина, а высота и ширина заданы
  const place = (u, iters = 60) => {
    const f = wrap.mid(), y = lerp(fist.y0 ?? fist.y, fist.y, u), out = {};
    for (const s of SIDES) {
      const k = s === 'r' ? -1 : 1, x = k * fist.x, z = f.z + Math.sqrt(L * L - (y - f.y) ** 2 - (end.x - f.x) ** 2), p = V(x, y, z), dir = p.clone().sub(f).setX(-k * 0.1).normalize(), e = s === 'r' ? elbow : flip(elbow);
      const r = b.reach(s, (h) => [at(h.hold, p, 2000), along(h.dir, dir, 8), elbowTo(h, e, 60), upOnMat(h)], { iters, wrist: 0, stiff: 3, lim: { hand: [-40, 40], deviation: [-22, 25], supination: [-170, 0] } });
      out[s] = p; out[s + 'e'] = r.error; out[s + 'bend'] = deg(b.hand(s).dir.angleTo(p.clone().sub(f)));
    }
    return out;
  };
  for (const s of SIDES) { const k = s === 'r' ? 1 : -1; b.aimAt(s, V(k * end.x, end.y, end.z), V(k * elbow.x, elbow.y, elbow.z), 35); }
  place(1, 250);
  const pose = (u, air = 0) => { body(u, air); const { r, l: left } = place(u); return { at: { r, l: left }, tracks: { towel: wrap.pose(b.world()) } }; };
  const gear = (_, tracks) => {
    let most = 0, least = 9;
    tracks.towel.forEach((towel, i) => { const n = lengthOf({ skin: wrap.skin, width, thick }, { towel, r: tracks.grip[i], l: tracks.gripL[i] }); most = Math.max(most, n); least = Math.min(least, n); });
    log(`ремень между кулаками: ${cm(least)}–${cm(most)} см`);
    return [{ kind: 'mat', width: 0.7, length: 1.95, thick: F, z: -0.06 }, { kind: 'footstrap', skin: wrap.skin, width, thick, rest: round(least), tail }]; // по самой короткой длине: ремень нигде не провисает
  };
  const show = () => { for (const u of [1, 0.75, 0.5, 0.25, 0]) {
    body(u); const o = place(u, 120), w = b.world();
    log(`u ${u}: таз ${say(b.hips())}, плечо ${say(b.joint('upper_arm_r'))}, голова ${say(b.joint('head'))}, правое колено ${say(b.joint('shin_r'))} ${l.knee.toFixed(0)}°, над ковриком ${cm(b.gap(skin, Y, F))}, стопа ${say(b.joint('foot_r'))}, кулак ${xyz(o.r)}, перегиб ремня ${o.rbend.toFixed(0)}°, локоть ${say(b.joint('forearm_r'))}, ошибки ${o.re.toFixed(1)} ${o.le.toFixed(1)}, локоть ${say(b.joint('forearm_r'))}, ${b.text('r')}, ремень ${cm(lengthOf({ skin: wrap.skin, width, thick }, { towel: wrap.pose(w), r: b.grip('r', w), l: b.grip('l', w) }))}`);
    log('   коврик: ' + floorText(b)); log('   кожа: ' + inside(b, ['кисть r/голова', 'предплечье r/голова', 'предплечье r/плечо r', 'стопа r/корпус', 'голень r/бедро r', 'кисть r/кисть l']));
  } };
  return { b, pose, gear, show };
}

/**
 * Лёжа на спине: левая нога прямая на коврике, правая прямая уходит в сторону, ремень огибает подушечку стопы, оба конца — в правом кулаке у плеча; левая рука лежит в стороне ладонью вниз.
 * open — угол правой ноги от прямого «вниз» в сторону, lift — подъём над полом [начало, растяжение], knee — её сгиб; hand — где кулак в растяжении (от середины вбок, вверх, вдоль от плеча);
 * near — куда от плеча приходит ремень, пока он ослаблен; elbow — куда смотрит локоть: он лежит на полу.
 */
export function sideStrap(fig, { open, lift, knee, point = -4, hand, elbow, near = [-0.05, 0.05, 0.1], width = 0.038, thick = 0.0028, tail = 0.15 }, log) {
  const b = new Body(fig), { grip, offset } = gripFor(fig, 0.009, 0, log), H = openHand(fig, { spread: 3, curl: [3, 6, 4] });
  b.grasp({ grip, offset }, ['r']); b.fingers.l = H.fingers;
  const shape = (u) => { b.spine = { flexion: [1, 1, 0, -2, -2] }; Object.assign(b.arm.r, { protraction: mix([10, 0], u), elevation: mix([-2, 4], u) }); Object.assign(b.arm.l, { protraction: -2, elevation: 0 }); };
  let heel, l;
  const legs = (u) => {
    l = layLeg(b, 'l', { x: 0.11, z: heel, bend: 6 });
    heel ??= l.z;
    const h = b.joint('thigh_r'), a = rad(mix(open, u)), e = rad(mix(lift, u)), d = V(-Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)), up = Y.clone().addScaledVector(d, -d.y).normalize(), t = rad(point);
    const toe = up.clone().multiplyScalar(Math.cos(t)).addScaledVector(d, Math.sin(t)), top = d.clone().negate().multiplyScalar(Math.cos(t)).addScaledVector(up, Math.sin(t));
    const r = b.legTo('r', { p: h.clone().addScaledVector(d, legSpan(fig, mix(knee, u))), q: footTurn(fig, toe, top), pole: up });
    return { r, d };
  };
  const lying = table(6, (u) => { shape(u); legs(u); return lieDown(b, -0.36); });
  heel = undefined;
  const body = (u) => { shape(u); const [pitch, neck, y, z] = lying(u); b.pitch = pitch; b.neck = { flexion: neck }; b.shift.set(0, y, z); return legs(u); };
  body(1);
  const wrap = wrapFoot(b, { above: 0.034 }), S1 = b.joint('upper_arm_r'), end = V(-hand[0], hand[1], S1.z + hand[2]), L = wrap.mid().distanceTo(end), d1 = end.clone().sub(wrap.mid()).normalize();
  const place = (u, iters = 60) => {
    const f = wrap.mid(), S = b.joint('upper_arm_r'), d0 = S.clone().add(V(...near)).sub(f).normalize(), d = d0.lerp(d1, u).normalize(), p = f.clone().addScaledVector(d, L), dir = d.clone().negate();
    const r = b.reach('r', (h) => [at(h.hold, p, 2000), along(h.dir, dir, 8), elbowTo(h, elbow, 60), upOnMat(h)], { iters, wrist: 0, stiff: 3, lim: { hand: [-40, 40], deviation: [-22, 25], supination: [-170, 10] } });
    return { r: p, re: r.error, bend: deg(b.hand('r').dir.angleTo(dir)) };
  };
  // левая рука лежит на коврике в стороне, ладонью вниз
  const SL = b.joint('upper_arm_l'), a = rad(52), q = flipQ(H.turn(Y, V(-Math.sin(a), 0, Math.cos(a)))), free = V(SL.x + 0.48 * Math.sin(a), F + H.lift - 0.001, SL.z + 0.48 * Math.cos(a)), left = () => armTo(b, 'l', { p: free, q, pole: V(0.2, 0.25, -1) });
  b.aimAt('r', end, elbow, 30);
  place(1, 250);
  const mirrored = (v) => [-v[0] + 0, v[1], v[2], v[3], -v[4], -v[5], v[6]];
  const pose = (u) => { body(u); left(); const { r } = place(u); return { at: { r }, tracks: { towel: wrap.pose(b.world()) } }; };
  const gear = (_, tracks) => {
    let most = 0, least = 9;
    tracks.towel.forEach((towel, i) => { const n = lengthOf({ skin: wrap.skin, width, thick }, { towel, r: tracks.grip[i], l: mirrored(tracks.grip[i]) }); most = Math.max(most, n); least = Math.min(least, n); });
    log(`ремень от кулака до кулака: ${cm(least)}–${cm(most)} см`);
    return [{ kind: 'mat', width: 0.7, length: 1.85, thick: F, z: round(b.hips().z - 0.02, 1e3) }, { kind: 'onestrap', skin: wrap.skin, width, thick, rest: round(least), tail }];
  };
  const show = () => { for (const u of [1, 0.75, 0.5, 0.25, 0]) {
    const { r } = body(u), e = left(), o = place(u, 120), w = b.world();
    log(`u ${u}: таз ${say(b.hips())}, плечо ${say(b.joint('upper_arm_r'))}, правая стопа ${say(b.joint('foot_r'))}, колено ${r.knee.toFixed(0)}°, не достаёт ${r.miss.toFixed(1)}, кулак ${xyz(o.r)}, ошибка ${o.re.toFixed(1)}, перегиб ремня ${o.bend.toFixed(0)}°, локоть ${say(b.joint('forearm_r'))}, ${b.text('r')}, левая ${e.bend.toFixed(0)}/${e.miss.toFixed(1)}, ремень ${cm(lengthOf({ skin: wrap.skin, width, thick }, { towel: wrap.pose(w), r: b.grip('r', w), l: mirrored(b.grip('r', w)) }))}`);
    log('   коврик: ' + floorText(b)); log('   кожа: ' + inside(b, ['кисть r/корпус', 'предплечье r/корпус', 'бедро r/бедро l', 'предплечье r/плечо r']));
  } };
  return { b, pose, gear, show };
}
