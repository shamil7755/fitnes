// Сгибания на блоке двумя руками: трос с прямой или изогнутой рукоятью, лёжа на спине у нижнего и у верхнего блока.
import { V, round } from './kit.mjs';
import { SIDES, Y, cm, toLine } from './body.mjs';
import { elbowOnly, square } from './base.mjs';
import { barEnd, shortest, wheelOf } from './cable.mjs';
import { root } from './solve.mjs';
import { lieDown, matGear } from './supine.mjs';

/** Стойка с рукоятью: самая короткая длина троса — по кадрам. mid(рука) — середина рукояти, если рука держит её не на одной линии с серединой. */
export const onCable = (C, mid = (h) => h.hold) => (b, frames) => ({ ...C, rope: shortest(C, frames.map((f) => barEnd(C, mid(b.hand('r', f.world))))) });

/** Сколько от троса и от прямой рукояти до тела за весь повтор, см (минус — внутри). */
export function cableClear(C, b, frames, log, { half = 0.25, r = 0.0145 } = {}) {
  const parts = { голова: /^(head|neck)/, туловище: /^(spine|clavicle|scapula|pelvis)/, ноги: /^(thigh|shin|foot)/ }, w = wheelOf(C), text = [];
  for (const [name, re] of Object.entries(parts)) {
    const best = { трос: Infinity, рукоять: Infinity }, when = {};
    frames.forEach((f, i) => {
      if (i % 2) return;
      const P = b.surface(b.patch('clear ' + name, re), f.world), { hold } = b.hand('r', f.world), c = V(0, hold.y, hold.z);
      for (const [k, gap] of [['трос', toLine(P, c, w).gap - 0.005], ['рукоять', toLine(P, c.clone().setX(-half), c.clone().setX(half)).gap - r]]) if (gap < best[k]) { best[k] = gap; when[k] = f.t; }
    });
    text.push(`${name}: трос ${cm(best.трос)} (${when.трос.toFixed(1)} с), рукоять ${cm(best.рукоять)} (${when.рукоять.toFixed(1)} с)`);
  }
  log(`до тела, см — ${text.join('; ')}`);
}

/**
 * Лечь спиной на коврик ногами к стойке: ноги почти прямые, стопы отвесно упираются подошвами в упоры на её раме.
 * foot — { x, z, yaw, up }: пятка от середины, вдоль, носок наружу и наклон стопы. Возвращает z упора и снаряды: коврик и упоры.
 */
export function atFootrest(b, { floor = 0.012, foot }, log) {
  let knee = 0;
  const legs = () => { for (const s of SIDES) { const at = b.heelOn(s, { ...foot, y: floor }); knee = b.legTo(s, { ...at, pole: V(0, 1, 0) }).knee; } };
  lieDown(b, floor, legs, {}, log);
  legs();
  const P = b.surface(b.patch('soles', /^(foot|toes)/));
  let far = -Infinity, high = 0;
  for (let i = 0; i < P.length; i += 3) { far = Math.max(far, P[i + 2]); high = Math.max(high, P[i + 1]); }
  const z = round(far - 0.004);
  log(`ноги: сгиб колена ${knee.toFixed(0)}°, подошвы в z ${z}, носки ${cm(high)} см от пола, плечи ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}`);
  return { z, mat: matGear(round(z - 0.04 - 0.95), { length: 1.9, width: 0.7, thick: floor }) };
}

/** Плечо лежит вдоль корпуса: локоть касается коврика. side — насколько он отведён; arm(u, m) — рука в самом разогнутом положении. Возвращает u и m. */
export function elbowsDown(b, { floor, side, press = 0.003, arm }, log) {
  const tip = b.patch('elbow r', /^(upper_arm|forearm)(_ease\d)?_r$/), way = (y) => V(-side, y, 1).normalize();
  const miss = (y) => { const u = way(y), m = square(u, Y); b.aim('r', arm(u, m)); for (let i = 0; i < 2; i++) elbowOnly(b, 'r', arm(u, m)); return (b.gap(tip, Y, floor) + press) * 100; };
  const y = root(miss, -0.2, -0.25, 1e-3, 14), u = way(y);
  miss(y);
  b.mirror('r', ['arm']);
  const h = b.hand('r');
  log(`локоть на коврике: ${h.elbow.toArray().map(cm).join(' ')}, рукоять ${h.hold.toArray().map(cm).join(' ')}, плечо опущено на ${(-Math.asin(u.y) * 57.3).toFixed(0)}°`);
  return { u, m: square(u, Y) };
}
