// Отжимания с перелётом через гирю: одна ладонь на полу, другая на дужке; толчок перебрасывает тело на другую сторону, руки в воздухе меняются местами.
// Считается половина повтора — от нижней точки справа от гири до нижней точки слева; вторая половина — её отражение. Время — в секундах, верх полёта — посередине перелёта.
import { curve } from './jumps-air.mjs';
import { bones } from './flow-limbs.mjs';
import { round } from './kit.mjs';
import { MAT, Prone, V, clock, cm, ease, elbow, film, flip, lerp, mirrored, palm, placed } from './pushfloor.mjs';
import { handle, sideways } from './pushgear.mjs';

const mix = (a, d, k) => Object.fromEntries(Object.entries(a).map(([n, v]) => [n, Object.fromEntries([...new Set([...Object.keys(v), ...Object.keys(d[n] ?? {})])].map((ax) => [ax, lerp(v[ax] ?? 0, d[n]?.[ax] ?? 0, k)]))]));

/**
 * bell — { low, r }: дно под рукоятью и радиус рукояти, м; far — на сколько тело сбоку от гири, low и high — высота плеч внизу и в верхней точке полёта, tilt — поворот корпуса внизу (плечо у гири выше), °.
 * Кадры (fps 30): push — от нижней точки до верха полёта, sink — от него до нижней точки, touch — пауза; off — за сколько кадров до верха полёта ладонь уходит с пола, on — через сколько после него ложится на гирю.
 */
export function overKettle(fig, log, { kg, bell, far = 0.28, wide = 0.56, low = 0.385, high = 0.79, tilt = 16, at: [zFloor, zBell] = [1.09, 1.17], frames: { push = 18, sink = 25, touch = 4, off = 11, on = 5 } = {}, g = 6, open = 0.08, levels }) {
  const fps = 30, H = palm(fig, log, 10), K = handle(fig, log, { r: bell.r, slant: 12, axis: V(0, 0, -1), tilt: 32 }), b = new Prone(fig, { hand: H, feet: { x: 0.092 } }), span = bones(fig, 'arm', 'r').span(9), top = V(0, MAT + bell.low, zBell);
  const floor = placed(H, wide, zFloor), grip = K.on(top), s = (n) => n / fps, tA = s(push), T = s(push + sink + touch), t1 = -s(off), t2 = s(on), end = tA + s(sink);
  // тело: к отрыву второй ладони разгоняется, дальше летит по параболе, приземляется так же и мягко уходит вниз
  const air = high - (g * t2 * t2) / 2, vy = g * t2, vx = 0.75, half = vx * t2;
  const height = curve([[0, low, 0], [tA - t2, air, vy, -g], [tA + t2, air, -vy, -g], [end, low, 0], [T, low, 0]]), side = curve([[0, -far, 0], [tA - t2, -half, vx], [tA + t2, half, vx], [end - 0.08, far, 0], [T, far, 0]]), roll = curve([[0, tilt, 0], [tA, 0], [end - 0.08, -tilt, 0], [T, -tilt, 0]]), blades = curve([[0, -10, 0], [tA, 10, 0], [end, -10, 0], [T, -10, 0]]);
  // правая ладонь: уходит с пола, облетает дужку сверху и ложится на неё; tau — время от верхней точки полёта
  const lift = curve([[0, floor.p.y, 0], [0.28, floor.p.y + 0.17], [0.7, grip.p.y + 0.055], [1, grip.p.y, 0]]);
  // пальцы: в полёте расслаблены, к дужке подходят почти прямыми и обхватывают её, когда ладонь уже легла; кончики сгибаются чуть раньше, чтобы не задеть шар
  const curl = (k, tau) => lerp(k < 0.5 ? 0.35 * ease(k, 0.05, 0.4) : lerp(0.35, open, ease(k, 0.5, 0.8)), 1, ease(tau, t2 - 0.05, t2 + 0.07));
  const fingers = (k, tau) => { const early = mix(H.fingers, K.fingers, curl(k, tau + 0.03)), f = mix(H.fingers, K.fingers, curl(k, tau)); for (const n in f) if (/^[^t].*_0[23]/.test(n)) f[n] = early[n]; return f; };
  const hand = (tau) => {
    const k = Math.min(1, Math.max(0, (tau - t1) / (t2 - t1))), e = ease(k, 0.04, 0.94), p = floor.p.clone().lerp(grip.p, e);
    p.y = lift(k);
    return { k, p, q: floor.q.clone().slerp(grip.q, ease(k, 0.12, 0.85)), ahead: floor.ahead, fingers: fingers(k, tau) };
  };
  const how = (k) => { const straight = elbow(lerp(38, 30, k), lerp(0.05, 0.1, k)), bent = elbow(lerp(42, 34, k), 0.75); return { straight, bent }; };
  const pose = (t) => {
    const y = height(t), tau = t - tA, R = hand(tau), L = hand(-tau);
    b.blades(blades(t), -4);
    sideways(b, { x: side(t), y, phi: lerp(53, 72, (y - low) / (high - low)), twist: roll(t) });
    for (const [s, h] of [['r', R], ['l', L]]) {
      // свободная кисть не отстаёт от плеча дальше, чем пускает почти прямая рука
      const S = b.joint('upper_arm_' + s), o = s === 'r' ? S : flip(S), far = h.p.distanceTo(o);
      if (h.k > 0 && h.k < 1 && far > span) h.p.sub(o).multiplyScalar(span / far).add(o);
      b.fingers[s] = h.fingers; b.prop(s, h, how(h.k));
    }
    return { R, L, y };
  };
  const track = [0, round(top.y), round(top.z), 0, round(Math.SQRT1_2, 1e5), 0, round(Math.SQRT1_2, 1e5)];
  log(`плечи: внизу ${cm(low)}, отрыв второй ладони ${cm(air)}, верх ${cm(high)}; обе ладони в воздухе ${(2 * t2).toFixed(2)} с, скорость вбок ${vx} м/с, вверх ${vy.toFixed(2)} м/с`);
  for (const t of [0, tA + t1, (tA + t1 + tA - t2) / 2, tA - t2, tA, tA + t2, tA - t1, end]) { const { R, L } = pose(t); log(`${t.toFixed(2)} с, кисти ${R.k.toFixed(2)} ${L.k.toFixed(2)} на высоте ${cm(R.p.y)} ${cm(L.p.y)}: ${b.text()}`); }
  const time = clock([['up', tA - t2], ['fly', 2 * t2], ['down', end - tA - t2], ['touch', s(touch)]], { first: tA, fps, half: true }), cut = Math.round((T - tA) * fps), turnOver = (l) => l.map((f) => mirrored(fig, f));
  return film(b, log, {
    fps, dur: T, phases: time.phases, levels, tracks: () => ({ bell: track }), pose: (t) => pose(time.k(t).t),
    // показ начинается с верхней точки полёта: после конца половины всё продолжается в другую сторону
    rest: (l) => { const a = l.slice(0, cut), c = l.slice(cut), all = [...a, ...turnOver(c), ...turnOver(a), ...c]; return all; },
    gear: () => { pose(0); return [{ kind: 'mat', width: 1.46, length: 1.6, thick: MAT, z: 0.64 }, { kind: 'kettlebell', kg, hold: 'bell' }]; },
  });
}
