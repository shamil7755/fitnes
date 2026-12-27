// Трицепс на блоках: разгибание, при котором может двигаться и корпус, и проверка, что трос идёт мимо тела.
import { V, lerp } from './kit.mjs';
import { SIDES, cm, toLine } from './body.mjs';
import { elbowOnly, stand } from './base.mjs';
import { cycle } from './cycle.mjs';
import { onWaist } from './calves3-hold.mjs';
import { wheelAt } from './pushdowns.mjs';

/** Карабин каната по двум рукам: на линии троса, обе пряди длиной long. */
export const ropeEnd = (C, h, long) => {
  const out = h.hold.clone().addScaledVector(h.dir, -0.05), mid = V(0, out.y, out.z), d = wheelAt(C).sub(mid).normalize();
  return { out, knot: mid.clone().addScaledVector(d, Math.sqrt(Math.max(0.0009, long * long - out.x * out.x))), end: mid.addScaledVector(d, Math.sqrt(Math.max(0.0009, long * long - out.x * out.x)) + 0.09) };
};
/** Где тело ближе всего к тросу: lines(рука) — отрезки { имя: [a, b] }; skin — какие части тела мерить. */
export function clear(b, frames, log, lines, skin = /^(spine|scapula|clavicle|pelvis|neck|head|upper_arm|thigh|shin)/) {
  const part = b.patch('clear ' + skin, skin), best = {};
  frames.forEach((f, i) => {
    if (i % 2) return;
    const P = b.surface(part, f.world);
    for (const [name, [p, q]] of Object.entries(lines(b.hand('r', f.world), f))) { const g = toLine(P, p, q); if (!(best[name]?.gap < g.gap)) best[name] = { ...g, t: f.t }; }
  });
  for (const [name, g] of Object.entries(best)) log(`${name}: до тела ${cm(g.gap)} см на ${g.t.toFixed(2)} с у точки ${g.where.toArray().map(cm).join(' ')}`);
}

/** Самое прямое положение руки: у elbowOnly сгиб отсчитывается от линии плеча, и у выпрямленной руки он не ноль, а примерно столько, °. */
export const STRAIGHT = 17;
/**
 * Разгибание руки, в котором каждый кадр ставит body(u, t) — корпус (может стоять) и arm(u, t) — правую руку, как в elbows; левая — отражение, а с only — остаётся, где была.
 * own — левая рука живёт по-своему: тогда arm(u, t, s) зовут для каждой стороны, в мировых координатах. check(frames, край) — что измерить в конце. Возвращает то же, что cycle.
 */
export function extend(b, log, { arm, body, rhythm, only = false, own = false, levels, gear, tracks, check }) {
  const sides = own ? SIDES : ['r'], u0 = rhythm.u(0, 'r');
  body?.(u0, 0);
  for (const s of sides) { const a0 = arm(u0, 0, s); b.aim(s, a0); for (let i = 0; i < 6; i++) elbowOnly(b, s, a0); }
  let worst = 0;
  const res = cycle(b, log, {
    rhythm, levels, grips: own ? 'rl' : 'r', gear,
    pose: (u, t) => {
      body?.(u, t);
      for (const s of sides) { const { error } = elbowOnly(b, s, arm(u, t, s)); worst = Math.max(worst, error); }
      if (!only && !own) b.mirror('r', ['arm']);
      return { tracks: tracks?.(u, t) };
    },
  });
  const edge = (k) => res.frames.reduce((p, f) => ((k ? rhythm.u(f.t, 'r') > rhythm.u(p.t, 'r') : rhythm.u(f.t, 'r') < rhythm.u(p.t, 'r')) ? f : p));
  for (const [k, name] of [[0, 'согнуты'], [1, 'прямые']]) for (const s of sides) { const h = b.hand(s, edge(k).world); log(`${name} ${s}: плечо ${h.shoulder.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, рукоять ${h.hold.toArray().map(cm).join(' ')}, ось ${h.dir.toArray().map((v) => v.toFixed(2)).join(' ')}`); }
  log(`самая большая ошибка подбора ${worst.toFixed(1)}, ${b.text()}`);
  check?.(res.frames, edge);
  return res;
}

/**
 * Стойка, в которой вес переходит с ноги на ногу: feet(u) — обе стопы { r, l } (пятка может подниматься), from и to — параметры stand (со своим over) для начала и конца.
 * Равновесие находится в каждом из них с руками у hands[i] (от плеча), между ними таз идёт по дуге. girdle(u) — лопатки. Возвращает body(u) и shoulder(u) — правый плечевой сустав.
 */
export function swaying(b, { feet, from, to, hands, girdle, dip = 0.012 }, log) {
  const ends = [from, to].map((pose, i) => {
    for (const s of SIDES) Object.assign(b.arm[s], girdle(i));
    for (let n = 0; n < 3; n++) { stand(b, { feet: feet(i), ...pose }, n === 2 ? log : undefined); b.aimAt('r', b.joint('upper_arm_r').clone().add(hands[i]), V(-0.4, -0.7, -0.6), 0); b.mirror('r', ['arm']); }
    return { hips: b.hips().clone(), pose };
  });
  const mix = (key, u) => { const [p, q] = ends.map((e) => [e.pose[key] ?? 0].flat()), out = Array.from({ length: Math.max(p.length, q.length) }, (_, i) => lerp(p[i] ?? p[0], q[i] ?? q[0], u)); return out.length > 1 ? out : out[0]; };
  const body = (u) => {
    b.pitch = mix('lean', u); b.spine = { ...b.spine, flexion: mix('spine', u) }; b.neck = { ...b.neck, flexion: mix('neck', u) };
    for (const s of SIDES) Object.assign(b.arm[s], girdle(u));
    b.hipsAt(ends[0].hips.clone().lerp(ends[1].hips, u).add(V(0, -dip * Math.sin(Math.PI * u), 0)));
    return b.steps(feet(u));
  };
  for (const u of [0, 0.5, 1]) { const legs = body(u), h = b.hips(); log?.(`перенос веса ${u}: таз ${cm(h.y)} ${cm(h.z)}, колени ${legs.map((l) => l.knee.toFixed(0)).join(' и ')}°, не хватает ноги ${legs.map((l) => l.miss.toFixed(1)).join(' и ')} мм`); }
  return { body, shoulder: (u) => { body(u); return b.joint('upper_arm_r').clone(); } };
}

/** Левая кисть на поясе. onWaist капризен к исходной позе, поэтому пробуется несколько мест: берётся первое, где основание ладони не висит над кожей. */
export function waist(b, log) {
  const was = { ...b.arm.l };
  let best = null;
  for (const how of [{}, { fore: 0.02 }, { up: 0.18 }, { fore: -0.03 }, { up: 0.15 }]) {
    const said = [];
    b.arm.l = { ...was };
    const hold = onWaist(b, 'l', how, (t) => said.push(t)), heel = Number(/heel (-?[\d.]+)/.exec(said.join(' '))[1]);
    if (!best || heel < best.heel) best = { heel, hold, said, arm: b.arm.l, fingers: b.fingers.l };
    if (heel < 11) break;
  }
  b.arm.l = best.arm; b.fingers.l = best.fingers;
  best.said.forEach((t) => log(t));
  return best.hold;
}

/** Сгиб локтя, при котором гриф подходит к участку тела part на gap (от оси грифа до кожи): spec(bend) — рука для elbowOnly, [lo, hi] — где искать. */
export function until(b, spec, part, gap, [lo, hi], log) {
  const at = (bend, n = 4) => { for (let i = 0; i < n; i++) elbowOnly(b, 'r', spec(bend)); const { hold } = b.hand('r'); return toLine(b.surface(part), V(-0.2, hold.y, hold.z), V(0.2, hold.y, hold.z)).gap - gap; };
  b.aim('r', spec(lo));
  at(lo, 8);
  for (let i = 0; i < 12; i++) { const mid = (lo + hi) / 2; if (at(mid) > 0) lo = mid; else hi = mid; }
  log?.(`гриф подходит к телу на ${cm(at(lo) + gap)} см при сгибе ${lo.toFixed(1)}°`);
  return lo;
}
