// PNF-растяжка: ритм из частей — растяжение, лёгкое усилие без движения, расслабление и более глубокая поза.
import { lerp, round, s5 } from './kit.mjs';
import { part } from './hamstretch.mjs';

const air = (k) => (k < 0.45 ? s5(k / 0.45) : 1 - s5((k - 0.45) / 0.55));

/**
 * t = 0 — первое растяжение, глубина first: держим, давим не двигаясь (фаза press), расслабляемся и на выдохе уходим до глубины 1 (relax), держим (deep), выходим и снова входим.
 * u(t) — глубина: 0 — исходное положение; breath(t) — вдох 0 → 1 → 0 во время удержаний; push(t) — усилие 0 → 1 → 0. give — на сколько вдох отпускает растяжение.
 */
export function pnf({ hold = 3, press = 2.6, relax = 1.9, deep = 2.4, out = 2.2, rest = 0.4, back = 2.4, first = 0.7, give = 0.05 } = {}) {
  let from = 0;
  const phases = [['hold', hold], ['press', press], ['relax', relax], ['deep', deep], ['down', out], ['touch', rest], ['up', back]].map(([id, dur]) => ({ id, from: round(from), to: round(from += dur) })), total = round(from);
  const now = (t) => { const x = ((t % total) + total) % total, p = phases.find((e) => x < e.to) ?? phases.at(-1); return [p.id, (x - p.from) / (p.to - p.from)]; };
  return {
    total, phases,
    u(t) {
      const [id, k] = now(t);
      return { hold: () => first * (1 - give * air(k)), press: () => first, relax: () => lerp(first, 1, s5(k)), deep: () => 1 - 0.6 * give * air(k), down: () => 1 - s5(k), touch: () => 0, up: () => first * s5(k) }[id]();
    },
    breath(t) { const [id, k] = now(t); return id === 'hold' || id === 'deep' ? air(k) : 0; },
    push(t) { const [id, k] = now(t); return id === 'press' ? part(k, 0, 0.28) * (1 - part(k, 0.78, 1)) : 0; },
  };
}
