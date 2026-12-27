// Лёжа на животе, руки над полом: прямые или согнутые, вместе с лопатками; ноги лежат или тоже подняты.
// Голова — к +z, лицом вниз, верх коврика — F. Углы рук — для правой, левая — отражение.
import { V, lerp, rad, round, s5 } from './kit.mjs';
import { SIDES, X, Y, along, at, cm, elbowTo } from './body.mjs';
import { armTo, wristOf } from './flow-limbs.mjs';
import { F, between, gapOf } from './yoga-floor.mjs';

const UPPER = 0.2708, FORE = 0.2476;

/** Направление над полом: a — от головы (0) через сторону (90) к ногам (180), e — подъём над горизонталью, °. */
export const ray = (a, e = 0) => V(-Math.sin(rad(a)) * Math.cos(rad(e)), Math.sin(rad(e)), Math.cos(rad(a)) * Math.cos(rad(e)));

/**
 * Рука на весу. up и fore — [a, e] плеча и предплечья (см. ray), roll — 0: большой палец вверх, 90: ладонь к полу, tip — кончики пальцев выше предплечья, °,
 * blade — [protraction, elevation] лопатки. Возвращает put(описание) → сгиб локтя и поворот предплечья.
 */
export function wing(b, hand) {
  for (const s of SIDES) b.fingers[s] = hand.fingers;
  return ({ up, fore, roll, tip = 0, blade }) => {
    const u = ray(...up), f = ray(...fore), w = u.clone().multiplyScalar(UPPER).addScaledVector(f, FORE), c = Math.cos(rad(roll)), s = Math.sin(rad(roll));
    const back = V(-Math.cos(rad(fore[0])), 0, -Math.sin(rad(fore[0]))).multiplyScalar(c).addScaledVector(Y, s), dir = ray(fore[0], fore[1] + tip);
    Object.assign(b.arm.r, { protraction: blade[0], elevation: blade[1] });
    const r = armTo(b, 'r', { p: (S) => S.clone().add(w), q: hand.turn(back, dir), pole: u.clone().addScaledVector(w, -u.dot(w) / w.lengthSq()) }, { straight: -8 });
    b.mirror('r', ['arm']);
    return r;
  };
}

/** Круг из положений: steps — [{ id, dur, at }], at — положение в конце отрезка. Возвращает ритм и at(t). Подсветка ровная: в круге есть удержание. */
export function course(steps) {
  let from = 0;
  const list = steps.map((s, i) => ({ ...s, was: steps.at(i - 1).at, from: round(from), to: round(from += s.dur) })), total = round(from);
  return {
    rhythm: { total, u: () => 1, phases: list.map((p) => ({ id: p.id, from: p.from, to: p.to })) },
    at(t) { const x = ((t % total) + total) % total, p = list.find((k) => x < k.to) ?? list.at(-1); return p.was === p.at ? p.at : between(p.was, p.at, s5((x - p.from) / (p.to - p.from))); },
  };
}

/** Тот же ритм, но круг начинается на shift секунд позже: на картинке в списке — середина движения. */
export function later({ total, phases, u }, shift) {
  const cut = phases.flatMap((p) => (shift > p.from + 1e-6 && shift < p.to - 1e-6 ? [{ ...p, to: shift }, { ...p, from: shift }] : [p])), at = (x) => round((x - shift + total) % total);
  const list = cut.map((p) => ({ ...p, from: at(p.from), to: at(p.from) + round(p.to - p.from) })).sort((a, b) => a.from - b.from).map((p) => ({ ...p, to: round(p.to) }));
  return { total, phases: list, u: (t, s) => u(t + shift, s) };
}

/**
 * Подняты и грудь, и ноги: на коврике живот, таз и верх бёдер. form — { pitch, spine, neck, thigh, shin, foot }.
 * Возвращает put(apart, more): apart — бёдра в стороны, °, more — добавка к сгибам спины (дыхание).
 */
export function aloft(b, { pitch, spine, neck, thigh, shin = 2, foot = -54, toes = -5.5 }, sink = 0.0065) {
  const front = b.patch('живот и бёдра', /^(pelvis|spine|thigh)/, (p, n) => n[2] > 0.3 && p[1] > 0.45 && p[1] < 1.3);
  return (apart, more = 0) => {
    b.pitch = pitch; b.spine = { flexion: spine.map((v) => v + more) }; b.neck = { flexion: neck };
    for (const s of SIDES) b.leg[s] = { thigh: { flexion: thigh, abduction: apart }, shin: { flexion: shin }, foot: { dorsiflexion: foot }, toes: { extension: toes } };
    b.shift.set(0, 0, 0);
    b.rest(front, Y, F, sink);
    b.shift.z -= b.hips().z;
  };
}

/**
 * Полотенце натянуто между кулаками и идёт под лицом: far, mid, near — его середина у вытянутых рук, под лицом и у груди, half — от середины до кулака; pole — куда смотрит локоть [далеко, близко],
 * blade — лопатка [далеко, близко]. put(u) ставит обе руки и возвращает место правого кулака; report(u) — просветы до лица, груди и пола.
 */
export function taut(b, { half, far, mid, near, pole, blade }, log) {
  const path = (u) => { const v = 1 - u; return far.clone().multiplyScalar(v * v).addScaledVector(mid, 2 * u * v).addScaledVector(near, u * u).setX(-half); };
  const axis = X.clone().negate();
  let first = true, last;
  const put = (u, iters) => {
    const p = path(u), side = pole[0].clone().lerp(pole[1], u);
    Object.assign(b.arm.r, { protraction: lerp(blade[0][0], blade[1][0], u), elevation: lerp(blade[0][1], blade[1][1], u) });
    if (first) b.aimAt('r', p.clone().add(V(0, 0.01, -0.07)), side, 0);
    last = b.reach('r', (h) => [at(h.hold, p), along(h.dir, axis), elbowTo(h, side, 60)], { iters: first ? 200 : iters });
    b.mirror('r', ['arm']);
    first = false;
    return p;
  };
  const report = (u) => {
    const p = put(u, 120), w = b.world(), near2 = (name, re) => { const P = b.surface(b.patch(name, re), w); let m = 9; for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i]) < half - 0.08) m = Math.min(m, Math.hypot(P[i + 1] - p.y, P[i + 2] - p.z)); return m; };
    log(`u ${u}: кулак ${p.toArray().map(cm).join(':')}, ошибка ${last.error.toFixed(2)}, ${b.text()}; ось полотенца до лица и шеи ${cm(near2('голова и шея', /^(head|neck)/))} см, до груди ${cm(near2('грудь', /^(spine|clavicle|scapula)/))} см; кулаки над полом ${cm(b.gap(b.patch('кисть над полом', /^(hand|thumb|index|middle|ring|little).*_r$/), Y, 0, w))} см, руки ${cm(b.gap(b.patch('локоть над полом', /^(forearm|upper_arm)(_ease\d)?_r$/), Y, 0, w))} см, лоб ${cm(gapOf(b, 'голова', w))} см, стопы ${cm(b.gap(b.patch('стопа над полом', /^(foot|toes)_r$/), Y, 0, w))} см`);
  };
  return { put, report };
}

/** Строка для проверки: где кисти, голова и ноги над ковриком, как согнуты локоть и запястье. */
export function hovering(b, log, what, r) {
  const w = b.world(), palm = b.patch('кисть над полом', /^(hand|thumb|index|middle|ring|little).*_r$/), arm = b.patch('локоть над полом', /^(forearm|upper_arm)(_ease\d)?_r$/), limb = b.patch('стопа над полом', /^(foot|toes)_r$/);
  log(`${what}: над полом, см — кисть ${cm(b.gap(palm, Y, 0, w))}, рука ${cm(b.gap(arm, Y, 0, w))}, лоб ${cm(gapOf(b, 'голова', w))}, грудь ${cm(gapOf(b, 'грудь', w))}, стопа ${cm(b.gap(limb, Y, 0, w))}; плечо ${b.joint('upper_arm_r', w).toArray().map(cm).join(':')}, запястье ${b.joint('hand_r', w).toArray().map(cm).join(':')}, локоть ${r.bend.toFixed(0)}°, предплечье ${r.supination.toFixed(0)}°, запястье ${wristOf(b, 'r').map((v) => v.toFixed(0)).join('/')}°`);
}
export { F, UPPER, FORE, lerp };
