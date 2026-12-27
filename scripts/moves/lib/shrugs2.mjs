// Шраги и тяжёлые становые: руки свободно висят, пока поднимаются плечи; выталкивание грифа плечами в машине Смита; тело, у ног которого идёт толстый гриф.
import { V, lerp, round } from './kit.mjs';
import { Body, SIDES, along, cm, elbowTo } from './body.mjs';
import { cycle } from './cycle.mjs';
import { SOFT } from './gait.mjs';
import { OVER } from './hang.mjs';
import { SHAFT } from './hinge-bar.mjs';
import { apart } from './squat-body.mjs';

/** Плавно от 0 до 1, пока x идёт от a до b. */
const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/**
 * Шраги без веса: лопатка поднимается и поворачивается, а руки остаются висеть вдоль тела, кисти расслаблены. b — Girdle, уже стоящий; low и high — плечевой пояс внизу и наверху.
 * arm — куда смотрит плечо [внизу, наверху]: наверху плечевые суставы ближе друг к другу, и рука отходит чуть дальше, чтобы кисть шла вверх, не задевая бедро; fore — предплечье,
 * palm — направление «от большого пальца к мизинцу», bend — сгиб локтя, °.
 */
export function bareShrug(b, log, { low, high, arm: way, fore: f, palm: p, bend = 9, rhythm, levels }) {
  const [fore, palm] = [f, p].map((v) => v.clone().normalize());
  const pose = (u, iters = 60) => {
    b.girdle(low, high, u);
    const arm = way[0].clone().lerp(way[1], u).normalize();
    b.reach('r', (h) => [along(h.elbow.clone().sub(h.shoulder).normalize(), arm, 40), along(h.wrist.clone().sub(h.elbow).normalize(), fore, 40), along(h.dir, palm, 12), (h.a.elbow - bend) * 3], { iters });
    b.mirror('r', ['arm']);
    return {};
  };
  pose(0, 200);
  const from = b.joint('upper_arm_r');
  for (const u of [0.25, 0.5, 0.75, 1]) pose(u);
  const to = b.joint('upper_arm_r');
  log(`плечи поднялись на ${cm(to.y - from.y)} см, сошлись на ${cm(to.x - from.x)} см, ${b.text()}`);
  const hand = b.patch('кисть', /^(hand|index|middle|ring|little|thumb).*_r$/), leg = b.patch('бок', /^(thigh|pelvis)(_ease\d)?(_r)?$/, (q) => q[0] < 0);
  for (const u of [1, 0.5, 0]) { pose(u); const g = apart(b, hand, leg), h = b.hand('r'); log(`u ${u}: от кисти до бедра ${g.gap.toFixed(0)} мм у ${g.where.toArray().map(cm).join(' ')}, запястье ${h.wrist.toArray().map(cm).join(' ')}`); }
  return cycle(b, log, { rhythm, levels, pose, gear: () => [] });
}
/** Кисть, которая просто висит: пальцы согнуты вдвое меньше, чем при ходьбе, и не упираются в бедро. */
const HANGING = Object.fromEntries(Object.entries(SOFT).map(([name, a]) => [name, name.startsWith('thumb') ? a : { ...a, flexion: a.flexion * 0.55 }]));
/** Расслабленные кисти и опущенные вдоль тела руки. */
export function looseArms(b) {
  for (const s of SIDES) b.fingers[s] = HANGING;
  return b.setArms({ flexion: 0, abduction: 9, rotation: 0, elbow: 12, supination: -80, hand: 0 });
}

/**
 * Лёжа на спине под грифом, который ходит строго отвесно: сначала чуть согнутые руки выпрямляются, потом плечи отрываются от скамьи и поднимают гриф ещё выше.
 * low и high — лопатка внизу и наверху: [вперёд, вверх к ушам], °; bend — сгиб локтя [внизу, наверху]; half — от середины грифа до кисти, z — где он ходит.
 */
export function railPunch(b, log, { low, high, bend, half, z, wrist = -8, pole = V(-1, 0, 0.6), rhythm, levels, gear }) {
  const solve = (u, iters = 50) => {
    const push = step(0.15, 1, u), long = step(0, 0.85, u);
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(low[0], high[0], push), elevation: lerp(low[1], high[1], push) });
    const r = b.reach('r', (h) => [(h.hold.x + half) * 1000, (h.hold.z - z) * 1000, along(h.dir, OVER), (h.a.elbow - lerp(bend[0], bend[1], long)) * 4, elbowTo(h, pole, 60)], { wrist, iters, lim: { hand: [-32, 32] } });
    b.mirror('r', ['arm']);
    return r;
  };
  // подбор начинается с грифа у груди, как в жиме: у прямой руки кисть могла бы взяться не той стороной
  for (const s of SIDES) Object.assign(b.arm[s], { protraction: low[0], elevation: low[1] });
  b.aim('r', { u: V(-0.8, -0.3, 0.5).normalize(), m: V(0, 1, 0.1), bend: 95, twist: -90 });
  for (let i = 0; i <= 12; i++) b.reach('r', (h) => [(h.hold.x + lerp(0.36, half, i / 12)) * 1000, (h.hold.y - h.shoulder.y - lerp(0.32, 0.55, i / 12)) * 1000, (h.hold.z - lerp(0.12, z, i / 12)) * 1000, along(h.dir, OVER)], { wrist, iters: 80 });
  let r;
  for (let i = 0; i < 3; i++) r = solve(0, 150);
  const say = (name) => { const h = b.hand('r'); log(`${name}: гриф ${h.hold.toArray().map(cm).join(' ')}, плечо ${h.shoulder.toArray().map(cm).join(' ')}, ошибка ${r.error.toFixed(2)}, ${b.text()}`); return h; };
  const a = say('внизу');
  for (let i = 1; i <= 12; i++) r = solve(i / 12);
  const c = say('наверху');
  log(`плечо поднялось на ${cm(c.shoulder.y - a.shoulder.y)} см, гриф — на ${cm(c.hold.y - a.hold.y)} см`);
  return cycle(b, log, { rhythm, levels, gear, pose: (u) => { solve(u, 40); const h = b.hand('r'); return { at: { r: V(-half, h.hold.y, z) }, tracks: { bar: [round(h.hold.y), round(z)] } }; } });
}

/** Тело для становой с грифом толще обычного: lib/hinge-bar.mjs считает просвет до ног для грифа 28 мм, поэтому кожа ног для него сдвинута вперёд на разницу радиусов. */
export class Thick extends Body {
  constructor(fig, own, r) { super(fig, own); this.more = r - SHAFT; }
  surface(part, world) {
    const P = super.surface(part, world);
    if (part !== this.part.front) return P;
    const Q = Float32Array.from(P);
    for (let i = 2; i < Q.length; i += 3) Q[i] += this.more;
    return Q;
  }
}
