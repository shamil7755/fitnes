// Кроссовер с каретками на любой высоте: сведения, разведения и жим, когда каждую руку тянет свой трос.
import { V, deg, lerp, round } from './kit.mjs';
import { SIDES, along, at, cm, elbowTo, flip } from './body.mjs';
import { cycle } from './cycle.mjs';

/** Направление между a и b по дуге. */
export const arc = (a, b, k) => {
  const p = a.clone().normalize(), q = b.clone().normalize(), w = p.angleTo(q);
  return w < 1e-4 ? p : p.multiplyScalar(Math.sin((1 - k) * w)).addScaledVector(q, Math.sin(k * w)).divideScalar(Math.sin(w)).normalize();
};

/**
 * Руки на двух тросах. way(u, s) описывает правую руку (левая — отражение): { dir, elbow } — направление от плеча к рукояти и сгиб локтя (длина находится сама)
 * или { p, elbow? } — точка рукояти; pole — куда смотрит локоть, axis — примерное направление рукояти от большого пальца к мизинцу.
 * Рукоять всегда встаёт поперёк троса и предплечья: тогда скоба проходит по бокам запястья.
 * pulley — ролик для правой руки { x от середины, y, z }; cross — трос приходит с другой стороны; own — руки идут по-своему (на разной высоте).
 * shoulders — лопатки [u = 0, u = 1]: { protraction, elevation }.
 */
export function cables(b, log, { way, pulley, cross = false, own = false, shoulders, wrist = -4, stiff = 1, firm = 6, rhythm, levels, gear = [], body, picked, lim }) {
  const sides = own ? SIDES : ['r'], from = V(pulley.x * (cross ? 1 : -1), pulley.y, pulley.z), R = { r: 0.56, l: 0.56 }, last = {};
  const set = (u) => { for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(shoulders[0].protraction, shoulders[1].protraction, u), elevation: lerp(shoulders[0].elevation, shoulders[1].elevation, u) }); };
  set(0.5);
  const sh = b.joint('upper_arm_r');
  const goal = (u, s, r) => { const w = way(u, s, sh), side = (v) => (s === 'r' ? v : flip(v)); return { ...w, p: side(w.p ?? sh.clone().addScaledVector(w.dir, r)), pole: side(w.pole), axis: side(w.axis), from: side(from) }; };
  const place = (u, iters = 60, hold = firm) => {
    body?.(u);
    set(u);
    const ends = {};
    for (const s of sides) {
      const res = b.reach(s, (h, [r]) => {
        const g = goal(u, s, r), c = g.from.clone().sub(g.p).normalize(), f = g.p.clone().sub(h.elbow).normalize();
        return [at(h.hold, g.p), g.elbow === undefined ? 0 : (h.a.elbow - g.elbow) * 2, elbowTo(h, g.pole, 200), h.dir.dot(c) * 57, h.dir.dot(f) * 40, along(h.dir, g.axis, hold)];
      }, { extra: [[R[s], 0.3, 0.72]], wrist, stiff, iters, lim: { hand: [-32, 32], ...lim } });
      R[s] = res.extra[0];
      const g = goal(u, s, R[s]);
      ends[s] = g.p;
      last[s] = { error: res.error, rope: g.p.distanceTo(g.from), c: g.from.clone().sub(g.p).normalize() };
    }
    if (!own) { b.mirror('r', ['arm']); ends.l = flip(ends.r); }
    return ends;
  };
  // начало: рука, согнутая на полпути, потом шаг за шагом туда, где начинается повтор
  let best = Infinity, first;
  for (const twist of [60, 0, -60]) { // ладонь может лечь на рукоять с двух сторон: берётся та, где рука не вывернута
    for (const s of sides) { const g = goal(0.5, s, 0.5); b.aimAt(s, g.p.clone().lerp(b.joint('upper_arm_' + s), 0.16), g.pole, twist); R[s] = 0.56; }
    for (const k of [90, 40, 15, firm]) place(0.5, 200, k);
    const e = Math.max(...sides.map((s) => last[s].error));
    if (e < best) { best = e; first = { arm: { ...b.arm }, R: { ...R } }; }
  }
  Object.assign(b.arm, first.arm); Object.assign(R, first.R);
  const u0 = rhythm.u(0, 'r');
  for (let k = 0; k <= 12; k++) place(lerp(0.5, u0, k / 12), 120);
  let rope = Infinity;
  const res = cycle(b, log, {
    rhythm, levels, grips: own ? 'rl' : 'r', pose: (u) => { const ends = place(u, 40); for (const s of sides) rope = Math.min(rope, last[s].rope); return { at: ends }; },
    gear: () => [{ kind: 'pulleys', pulley: [pulley.x, pulley.y, round(pulley.z)], r: 0.0165, rope: round(rope), ...(cross ? { cross } : {}), ...(picked ? { picked } : {}) }, ...gear],
  });
  for (let i = 0; i <= 10; i++) place(lerp(u0, 0, i / 10));
  for (const k of [0, 0.5, 1]) {
    for (let i = 0; i < 5; i++) place(k ? k - 0.4 + i * 0.1 : 0);
    for (const s of sides) {
      const h = b.hand(s), f = h.wrist.clone().sub(h.elbow).normalize();
      log(`u ${k} ${s}: рукоять ${h.hold.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, ось ${h.dir.toArray().map((v) => v.toFixed(2)).join(' ')}, трос ${cm(last[s].rope)} см, к предплечью ${(180 - deg(f.angleTo(last[s].c))).toFixed(0)}°, ошибка ${last[s].error.toFixed(1)}, ${b.text(s)}`);
    }
  }
  return res;
}
