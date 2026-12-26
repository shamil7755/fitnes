// Шраги: руки висят почти прямые, работают только плечи — лопатки поднимаются к ушам и ведут за собой руки и всё, что в них.
import { V, lerp } from './kit.mjs';
import { Body, SIDES, along, cm, elbowTo } from './body.mjs';
import { cycle } from './cycle.mjs';

/** Тело, у которого лопатка ещё и поворачивается (arm.upward): одним подъёмом (elevation) плечо не поднять на 5–7 см. */
export class Girdle extends Body {
  angles() {
    const out = super.angles();
    for (const s of SIDES) out['scapula_' + s].upward = this.arm[s].upward ?? 0;
    return out;
  }
  /** Плечевой пояс между двумя положениями: у каждого угла лопатки своё число внизу и наверху. */
  girdle(low, high, u) {
    for (const s of SIDES) for (const k of ['elevation', 'upward', 'protraction']) this.arm[s][k] = lerp(low[k] ?? 0, high[k] ?? 0, u);
    return this;
  }
}

/**
 * Повтор: low и high — плечевой пояс внизу и наверху. where(h, u) — ошибки «рукоять на своём месте» (мм): всё, кроме высоты, —
 * высоту задаёт почти прямая рука (bend — сгиб локтя, °). axis(u, h) — направление рукояти, pole — куда смотрит локоть.
 * track(b, h, u) → { at, tracks }: где рукоять должна быть и числа для снаряда.
 */
export function shrug(b, log, { low, high, where, axis, pole, bend = 5, twist = -90, wrist = 0, stiff = 1, start, body, track, rhythm, levels, gear, grips = '', lim }) {
  const solve = (u, iters = 60) => {
    b.girdle(low, high, u);
    body?.(u);
    const r = b.reach('r', (h) => [where(h, u), along(h.dir, axis(u, h)), elbowTo(h, pole, 160), (h.a.elbow - bend) * 3], { wrist, stiff, iters, lim: { hand: [-32, 32], ...lim } });
    b.mirror('r', ['arm']);
    return r;
  };
  // начало: рука висит под плечом
  b.girdle(low, high, 0);
  body?.(0);
  b.aim('r', { u: start, m: V(0, 0, 1), bend: 12, twist });
  let r;
  for (let i = 0; i < 3; i++) r = solve(0, 150);
  const say = (name, e) => { const h = b.hand('r'); log(`${name}: рукоять ${h.hold.toArray().map(cm).join(' ')}, плечо ${h.shoulder.toArray().map(cm).join(' ')}, ошибка ${e.toFixed(2)}, ${b.text()}`); return h; };
  const a = say('внизу', r.error);
  for (let i = 1; i <= 8; i++) r = solve(i / 8);
  const c = say('наверху', r.error);
  log(`плечи поднялись на ${cm(c.shoulder.y - a.shoulder.y)} см, рукоять — на ${cm(c.hold.y - a.hold.y)} см`);
  return cycle(b, log, { rhythm, levels, gear, grips, pose: (u) => { solve(u, 40); return track(b, b.hand('r'), u); } });
}
