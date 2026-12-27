// С предплечий на ладони по одной руке и так же обратно. Записывается половина повтора, вторая — её отражение: в следующий раз начинает другая рука.
import { curve } from './jumps-air.mjs';
import { near, stand } from './pushfloor-flow.mjs';
import { aloft, clock, ease, elbow, film, flip, lerp, level, mirrored } from './pushfloor.mjs';
import { mat } from './pushups.mjs';
import { sideways } from './pushgear.mjs';
import { root } from './solve.mjs';

const FPS = 15, part = (t, [a, d]) => Math.min(1, Math.max(0, (t - a) / (d - a)));

/**
 * b — тело, low — планка на предплечьях (предплечья лежат, ладони — в front), under — место ладоней под плечами. shift — на сколько плечи уходят вбок, пока переставляется первая и вторая рука, м;
 * T и D — подъём и спуск, hands — когда идёт первая и вторая рука, side и rise — узлы сдвига и подъёма (0 — плечи над предплечьями, 1 — руки прямые). show — с какого момента подъёма начинается показ.
 */
export function climb(b, log, { front, under, low, levels, T = 36 / FPS, D = 39 / FPS, hold = 4 / FPS, hands = [[0.22, 0.97], [1.27, 2]], shift = [0.05, -0.075], show = 15 / FPS }) {
  const { fig } = b;
  near(b, low, front); stand(b, low, front);
  const c = b.chest(), E = b.joint('forearm_r'), reach = b.info.l.S.distanceTo(flip(E)), side = curve([[0, 0, 0], [0.28, shift[0], 0], [0.88, shift[0], 0], [1.28, shift[1], 0], [1.98, shift[1], 0], [T, 0, 0]]), rise = curve([[0, 0, 0], [0.86, 0, 0], [1.32, 0.5], [1.95, 0.66], [T, 1, 0]]);
  const body = (x, y) => { b.blades(8, -4); sideways(b, { x, y, phi: lerp(low.phi, 68, Math.min(1, Math.max(0, (y - c.y) / 0.18))), line: low.line, knee: 3 }); };
  // рука: k — доля пути ладони из-под головы под плечо, down — насколько предплечье ещё лежит на полу (локоть тогда стоит на месте)
  const arm = (s, k, down) => {
    const S = b.joint('upper_arm_' + s), e = ease(k, 0.04, 0.96), up = 16 * k * k * (1 - k) * (1 - k), spot = aloft({ p: front.p.clone().lerp(under.p, e), q: front.q.clone().slerp(under.q, e), ahead: front.ahead.clone().lerp(under.ahead, e) }, { tilt: 10 * up, up: 0.04 * up });
    const floor = E.clone().sub(s === 'r' ? S : flip(S)).normalize(), away = elbow(lerp(8, 24, e), 0.05).normalize(), a = floor.angleTo(away), pole = floor.multiplyScalar(Math.sin(down * a)).addScaledVector(away, Math.sin((1 - down) * a)).normalize();
    return b.prop(s, spot, { straight: pole, bent: pole });
  };
  const top = level(b, (at) => body(0, at.y), { z: 1.27, spot: under, bend: 7 }).y;
  // пока одна рука переставляется, плечи стоят на высоте, при которой другое предплечье просто лежит на полу
  const rest = (x) => root((y) => { body(x, y); arm('l', 0, 1); return (b.info.l.S.distanceTo(flip(E)) - reach) * 100; }, c.y, c.y - 0.002, 1e-4);
  const up = (t) => {
    const x = side(t), u = rise(t), kr = part(t, hands[0]), kl = part(t, hands[1]);
    body(x, lerp(rest(x), top, u));
    arm('r', kr, 1 - ease(kr, 0, 0.75)); arm('l', kl, 1 - ease(u, 0, 0.3));
  };
  for (const t of [0, 0.3, 0.6, 0.97, 1.27, 1.65, 2, T]) { up(t); log(`${t.toFixed(2)} с, подъём ${rise(t).toFixed(2)}, центр тяжести внутри опоры на ${b.balance().toFixed(1)} см: ${b.text()}`); }
  const time = clock([['touch', hold], ['up', T], ['top', hold], ['down', D]], { first: hold + show, half: true }), back = [], cut = Math.round((time.total - hold - show) * FPS), turn = (l) => l.map((f) => mirrored(fig, f));
  return film(b, log, {
    dur: time.total, phases: time.phases, levels,
    // вниз — тот же путь назад, но первой опускается та рука, что и вставала первой: он записан в отражённом виде
    pose: (t) => { const k = time.k(t); back.push(k.id === 'down'); up(k.id === 'touch' ? 0 : k.id === 'top' ? T : k.id === 'up' ? k.x * T : (1 - k.x) * T); },
    rest: (l) => { const all = l.map((f, i) => (back[i] ? mirrored(fig, f) : f)), a = all.slice(0, cut), z = all.slice(cut); return [...a, ...turn(z), ...turn(a), ...z]; },
    gear: () => { up(0); return [mat(b, { from: -0.12, more: 0.02 })]; },
  });
}
