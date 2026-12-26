// Штанга на груди: гриф лежит на передних дельтах у самой шеи, руки скрещены, кисти прижимают его сверху.
import { GRIP, V, rad } from './kit.mjs';
import { SIDES, along, at, cm, sign, toLine } from './body.mjs';
import { apart, onChest } from './squat-body.mjs';

/** Ложбинка между дельтой и шеей: место, где гриф лежит ниже всего. Корпус при этом стоит прямо. */
export function shelf(b, { r = 0.014, skin = -0.002 } = {}) {
  const S = b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5), P = b.surface(b.patch('front', /^(spine|scapula|clavicle|upper_arm)/, (p) => p[1] > 1.1));
  let best = null;
  for (let z = 0.06; z < 0.1; z += 0.002) {
    let y = 0.11;
    for (let i = 0; i < 60; i++) { const g = toLine(P, V(-0.24, S.y + y, S.z + z), V(0.24, S.y + y, S.z + z)).gap - r - skin; if (g < 0.0003) break; y -= g * 0.9; }
    if (!best || y < best.y) best = { y, z };
  }
  return { S, bar: V(0, S.y + best.y, S.z + best.z), up: best.y, fore: best.z };
}

/**
 * Ладонь лежит на грифе наискось, пальцы свешиваются за него: slant — насколько наискось, °; curl — сгиб пальцев [основание, середина, кончик];
 * low — где гриф проходит под ладонью: от запястья к пальцам, м. Гриф касается кожи: на сколько он отстоит от ладони, находится сам.
 */
export function drape(fig, { slant = 45, curl = [24, 30, 18], low = 0.08, side = -0.02, spread = [2, 0, -3, -6], thumb, r = 0.014, skin = -0.001 }) {
  const grip = structuredClone(GRIP), palm = fig.meta.anchors.palm_r, out = V(...palm.back).negate().normalize();
  ['index', 'middle', 'ring', 'little'].forEach((f, i) => { curl.forEach((c, k) => { grip[`${f}_0${k + 1}`] = { flexion: Array.isArray(c) ? c[i] : c, ...(k ? {} : { spread: spread[i] }) }; }); });
  Object.assign(grip, thumb ?? { thumb_01: { flexion: 4, abduction: 14, rotation: 0 }, thumb_02: { flexion: 12 }, thumb_03: { flexion: 16 } });
  const dir = V(...palm.along).applyAxisAngle(V(...palm.back).normalize(), rad(slant)).normalize(), part = fig.select(/^(hand|index|middle|ring|little)(_0\d)?_r$/);
  const { world } = fig.pose(grip), inv = world[fig.rig.index.get('hand_r')].clone().invert(), { P } = fig.surface(world, part), v = V(0, 0, 0), base = V(side, -low, 0);
  // самая низкая высота оси над ладонью, при которой гриф не заходит в кожу: по каждой точке — где цилиндр её касается
  let lift = -Infinity;
  for (let i = 0; i < P.length; i += 3) {
    v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(inv).sub(base);
    v.addScaledVector(dir, -v.dot(dir));
    const h = v.dot(out), d2 = v.lengthSq() - h * h, q = (r + skin) ** 2 - d2;
    if (q > 0) lift = Math.max(lift, h + Math.sqrt(q));
  }
  return { grip, offset: base.addScaledVector(out, lift).toArray(), slant };
}

/**
 * Скрещенные руки: правая кисть лежит на грифе у левого плеча, левая — у правого, предплечья одно над другим.
 * hx — кисть от середины грифа; elbow — где локти от середины плеч { r, l } (x — наружу своей стороны), rise — насколько запястья выше плеч.
 * Возвращает место грифа (функция кадра).
 */
export function crossed(b, { hx = 0.1, elbow, rise, wrist = 0, turn = 30 }, log) {
  let g, e = {};
  for (let i = 0; i < 5; i++) { // дельта меняет форму вслед за рукой, поэтому гриф и руки — по очереди
    g = shelf(b);
    for (const s of SIDES) {
      const k = -sign(s), P = V(k * hx, g.bar.y, g.bar.z), E = elbow[s].clone().setX(-k * elbow[s].x).add(V(0, g.S.y, g.S.z));
      if (!i) b.aimAt(s, V(k * 0.06, g.bar.y + 0.05, g.bar.z + 0.07), V(-k * 0.5, 0, 1), 0);
      e[s] = b.reach(s, (h) => [at(h.hold, P, 20000), along(h.dir, V(k, 0, 0), turn), at(h.elbow, E, 300), (h.wrist.y - g.S.y - rise[s]) * 600], { wrist, iters: 150, lim: { hand: [-60, 60], deviation: [-30, 38] } });
    }
  }
  const from = (p) => p.clone().sub(g.S).toArray().map(cm).join(' '), arm = (s) => b.patch('fore_' + s, new RegExp(`^(forearm|radius|hand|index|middle|ring|little|thumb).*_${s}$`)), hand = (s) => b.patch('hand_' + s, new RegExp(`^(hand|index|middle|ring|little|thumb).*_${s}$`)), trunk = b.part.front; // участок из shelf()
  const gap = (re) => toLine(b.surface(b.patch('near' + re, re)), V(-0.24, g.bar.y, g.bar.z), V(0.24, g.bar.y, g.bar.z)), on = gap(/^(spine|scapula|clavicle|upper_arm)/), chin = gap(/^(neck|head)/);
  log?.(`гриф на дельтах: от плеч вверх ${cm(g.up)}, вперёд ${cm(g.fore)} см, касается у ${from(on.where)}; до шеи и подбородка ${cm(chin.gap - 0.014)} см (${from(chin.where)})`);
  for (const s of SIDES) {
    const h = b.hand(s), n = apart(b, hand(s), trunk);
    log?.(`рука ${s}: ошибка ${e[s].error.toFixed(1)}, промах ${(h.hold.distanceTo(V(-sign(s) * hx, g.bar.y, g.bar.z)) * 1000).toFixed(1)} мм, локоть ${from(h.elbow)}, запястье ${from(h.wrist)}, ось ${h.dir.toArray().map((v) => v.toFixed(2)).join(' ')}, ладонь ${h.palm.toArray().map((v) => v.toFixed(2)).join(' ')}, ${b.text(s)}; кисть до плеча ${n.gap.toFixed(0)} мм`);
  }
  const q = apart(b, arm('r'), arm('l'));
  log?.(`между предплечьями ${q.gap.toFixed(0)} мм у ${from(q.where)}`);
  return onChest(b, g.bar);
}
