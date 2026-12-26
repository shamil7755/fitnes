// Хип-траст: лопатки лежат на крае скамьи (она стоит поперёк), корпус поворачивается вокруг этого края, стопы на полу.
// Край скамьи, обращённый к ступням, — в z = 0, сама она — дальше к −z; голова — к −z.
import { V, lerp, round } from './kit.mjs';
import { SIDES, X, Y, cm, spin } from './body.mjs';
import { cycle } from './cycle.mjs';
import { root } from './solve.mjs';
import { bend, bisect, mix, say } from './bridges-floor.mjs';

/** Скамья поперёк: верх подушки, глубина (вдоль тела), длина (вдоль x), радиус края. */
export const EDGE = { top: 0.4, deep: 0.3, long: 1.16, thick: 0.075, r: 0.024 };
export const across = (e = EDGE) => ({ kind: 'bench', top: e.top, width: e.deep, length: e.long, thick: e.thick, from: -e.long / 2, alone: true, at: [0, -e.deep / 2, 90] });

/**
 * lay(pitch, spine, neck): положить спину на край. spot — на какой высоте у стоящего человека место спины, которое лежит на краю (низ лопаток), м; sink — насколько спина вдавлена, м.
 */
export function onEdge(b, e = EDGE, { spot = 1.155, sink = 0.014, girdle = { protraction: 0, elevation: -3 } } = {}) {
  const { fig } = b, back = b.patch('спина на краю', /^(spine_0[2345]|scapula|clavicle)/, (p, n) => n[2] < -0.1 && p[1] > 1.02 && p[1] < 1.42 && Math.abs(p[0]) < 0.2);
  // место на коже по середине спины и куда там смотрит грудь — в осях своего позвонка
  let skin = 0;
  for (const i of back.ids) if (Math.abs(fig.rest.P[i * 3 + 1] - spot) < 0.012) skin = Math.min(skin, fig.rest.P[i * 3 + 2]);
  const bone = b.id('spine_04'), rest = fig.pose({}).world[bone].clone().invert(), own = V(0, spot, skin).applyMatrix4(rest), ahead = V(0, 0, 1).transformDirection(rest), cy = e.top - e.r, cz = -e.r;
  for (const s of SIDES) Object.assign(b.arm[s], girdle);
  /** Насколько спина не достаёт до скруглённого края (минус — вдавлена), м. */
  const gap = () => {
    const P = b.surface(back);
    let m = Infinity;
    for (let i = 0; i < P.length; i += 3) { const y = P[i + 1] - cy, z = P[i + 2] - cz; m = Math.min(m, (y > 0 && z > 0 ? Math.hypot(y, z) : Math.max(y, z)) - e.r); }
    return m;
  };
  return (pitch, spine, neck) => {
    b.pitch = pitch; b.spine = { flexion: spine }; b.neck = { flexion: neck };
    b.shift.set(0, 0, 0);
    const n = ahead.clone().transformDirection(b.world()[bone]), out = n.z > 0 ? n : Y.clone(); // куда край «смотрит» в месте касания
    const was = own.clone().applyMatrix4(b.world()[bone]);
    b.shift.set(0, cy, cz).addScaledVector(out, e.r).sub(was);
    for (let i = 0; i < 6; i++) { const g = gap() + sink; if (Math.abs(g) < 1e-5) break; b.shift.addScaledVector(out, -g); }
  };
}

/**
 * Хип-траст целиком. feet — { x, yaw, y }: место по z выбирается само, чтобы голень наверху стояла отвесно. bottom — ягодицы над полом внизу, м.
 * legs(u, step) — если ноги стоят по-разному; step(s) ставит стопу на пол. hands(b, u) → { tracks, at }. neck — сгиб шеи на сустав [внизу, наверху].
 */
export function thrust(fig, log, b, { edge = EDGE, feet, bottom = 0.06, spine = [[0, 0, 0, 0, 0], [0, 0, 0, 1, 2]], neck = [3, 9], spot, sink, girdle, legs, hands, after, ...rest }) {
  const put = onEdge(b, edge, { spot, sink, girdle }), seat = b.patch('hips', /^(pelvis|thigh|spine_01)/, (p, n) => n[2] < -0.2 && p[1] > 0.74 && p[1] < 1.0), stand = { ...feet, z: feet.z ?? 0.76 };
  const step = (s) => b.step(s, { pole: V(s === 'r' ? -0.12 : 0.12, 1, 0.5), ...stand });
  let last;
  const lay = (pitch, u) => { put(pitch, mix(spine[0], spine[1], u), lerp(neck[0], neck[1], u)); last = legs ? legs(u, step) : SIDES.map(step); };
  let low = -45, high = -92;
  for (let i = 0; i < 4; i++) {
    high = root((p) => { lay(p, 1); return bend(b); }, high, high - 2, 1e-3); hands?.(b, 1);
    if (feet.z === undefined) stand.z += b.joint('shin_r').z - b.joint('foot_r').z;
    low = bisect((p) => { lay(-p, 0); return b.gap(seat, Y, 0) - bottom; }, 15, 90) * -1; hands?.(b, 0);
  }
  for (const [name, pitch, u] of [['внизу', low, 0], ['наверху', high, 1]]) {
    lay(pitch, u); hands?.(b, u);
    log(`${name}: корпус ${(pitch + 90).toFixed(1)}°, излом ${bend(b).toFixed(1)}°, ноги ${JSON.stringify(last, (k, v) => (typeof v === 'number' ? round(v, 10) : v))}, таз ${say(b.hips())}, колено ${say(b.joint('shin_r'))}, голеностоп ${say(b.joint('foot_r'))}, плечо ${say(b.joint('upper_arm_r'))}, голова ${cm(b.joint('head').y)}, ${b.text()}`);
  }
  return cycle(b, log, { ...rest, pose: (u, t) => { lay(lerp(low, high, u), u); const h = hands?.(b, u) ?? {}, more = after?.(u, t) ?? {}; return { at: { ...h.at, ...more.at }, tracks: { ...h.tracks, ...more.tracks } }; } });
}
export { X, spin };
