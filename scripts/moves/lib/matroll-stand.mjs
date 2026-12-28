// Пакет matroll: стойка на предплечьях у стены. Предплечья всё время лежат на коврике, к стене — спиной: удержание с пятками на стене, осторожный выход по одной ноге и мягкий мах обратно.
// Мир: y вверх, локти — в z = 0, ладони и стена — к +z; правая сторона — x < 0. Углы — в градусах, длины — в метрах.
import { SIDES, Y, cm, xyz } from './body.mjs';
import { side, sideQ } from './deadbug-prone.mjs';
import { armTo } from './flow-limbs.mjs';
import { OnHands, V, bones, curve, ease, film, lerp, palm, rad, root } from './handstand.mjs';

/**
 * Опора на предплечья: локти в [∓half, z = 0], предплечья смотрят прямо вперёд, ладони на полу. put(at, …) ставит корпус так, что середина плечевого пояса — в at.
 * over(a, put) — плечи над локтями, плечо наклонено вперёд на a °; hold() — поставить обе руки. Возвращает и точку локтя, и запястья.
 */
export function onForearms(b, H, { half = 0.17, floor = 0.012, sink = 0.004 }) {
  const { fig } = b, B = bones(fig, 'arm', 'r'), upper = B.a.length(), fore = B.c.length(), E = V(-half, floor + 0.043, 0), P = V(-half, floor + H.lift, 0), part = b.patch('предплечье', /^(forearm|radius|upper_arm)(_ease\d)?_r$/, (p) => p[1] < 1.12);
  const place = () => { P.z = Math.sqrt(fore ** 2 - (P.y - E.y) ** 2); };
  const hold = () => SIDES.map((s) => armTo(b, s, { p: side(s, P), q: sideQ(s, H.q), pole: (S) => side(s, E).clone().sub(S.clone().add(side(s, P)).multiplyScalar(0.5)) }));
  const over = (a, put) => {
    const at = V(0, E.y + upper * Math.cos(rad(a)), upper * Math.sin(rad(a)));
    for (let i = 0; i < 6; i++) {
      put(at); hold();
      const S = b.joint('upper_arm_r'), goal = Math.sqrt(upper ** 2 - (S.x - E.x) ** 2);
      at.y += E.y + goal * Math.cos(rad(a)) - S.y; at.z += goal * Math.sin(rad(a)) - S.z;
    }
    put(at);
    return at;
  };
  place();
  /** Уточнить высоту локтя, чтобы предплечье легло на пол, продавившись на sink. */
  const settle = (a, put) => { for (let i = 0; i < 4; i++) { over(a, put); hold(); E.y -= b.gap(part, Y, floor) + sink; place(); } return E; };
  return { E, P, hold, over, settle, part };
}

export function forearmStand(fig, log) {
  const T = { half: 0.17, wall: 0.5, floor: 0.012, hold: 3.6, lean: 14, foot: -26, phi: 60, left: { x: 0.085, z: -0.77, yaw: 4 }, right: { x: 0.09, z: -0.86, yaw: 4 } }, t0 = T.hold;
  const D = { split: t0 + 1, left: t0 + 1.8, both: t0 + 2.6, go: t0 + 3.2, push: t0 + 3.9, again: t0 + 4.7, end: t0 + 5.5 };
  const H = palm(fig, log, 0), b = new OnHands(fig, { hand: H, floor: T.floor }), way = (list) => curve(list, D.end), full = bones(fig, 'leg', 'r').span(2);
  const at = onForearms(b, H, T), heel = b.patch('пятки', /^foot_/), feet = b.patch('стопы', /^(foot|toes)_/);
  const shape = (d, w = 0) => ({ spine: [d * 2, d * 2 + w * 0.3, d, 0, -1 + d], neck: [lerp(-9, -4, d), lerp(-9, -5, d), lerp(-8, -5, d)] });
  // у стены: наклон — такой, чтобы пятки её касались
  const IN = { f: 0, len: full, side: -0.015 }, up = (p) => (a) => { b.blades(2, 14); b.body({ at: a, pitch: p, ...shape(0) }); for (const s of SIDES) b.ankleTo(s, { p: b.fromPolar(s, IN) }, { w: 0, foot: T.foot }); };
  at.settle(T.lean, up(195));
  const P0 = root((p) => { at.over(T.lean, up(p)); return (b.gap(heel, V(0, 0, -1), -T.wall) + 0.002) * 100; }, 195, 195.5, 1e-4);
  const K = {
    a: way([[0, T.lean, 0], [t0, T.lean, 0], [D.split, 9], [D.left, 2], [D.both, 0, 0], [D.go, 0, 0], [D.push, 2], [D.again, 9]]),
    pitch: way([[0, P0, 0], [t0, P0, 0], [D.split, 181], [D.left, 142], [D.both, 135, 0], [D.go, 135, 0], [D.push, 142], [D.again, 181]]),
  };
  const down = (t) => ease(t, t0 + 0.5, D.both) * (1 - ease(t, D.go, D.again));
  const trunk = (t) => {
    const calm = t < t0 ? ease(t, 0, 0.5) * (1 - ease(t, t0 - 0.5, t0)) : 0, w = Math.sin((t * 2 * Math.PI) / 1.8) * calm, d = down(t);
    b.blades(2, 14 - 4 * d);
    at.over(K.a(t), (p) => b.body({ at: p, pitch: K.pitch(t), ...shape(d, w) }));
    return w;
  };
  const soles = { l: b.sole('l', T.left, T.phi), r: b.sole('r', T.right, T.phi) };
  const stood = (s, t) => { trunk(t); return b.polar(s, soles[s].p); }, L1 = stood('l', D.left), L2 = stood('l', D.push), R1 = stood('r', D.both), R2 = stood('r', D.go);
  const keys = {
    l: [[0, IN], [t0, IN], [D.split, { f: 66, len: full - 0.006, side: -0.015 }], [D.left, L1], [D.push, L2], [D.again, { f: 52, len: full - 0.012, side: -0.015 }]],
    r: [[0, IN], [t0, IN], [D.split, { f: -14, len: full, side: -0.015 }], [D.left, { f: 6, len: full - 0.02, side: -0.015 }], [D.both, R1], [D.go, R2], [D.push, { f: 4, len: full - 0.02, side: -0.015 }], [D.again, { f: -14, len: full, side: -0.015 }]],
  };
  const flat = new Set([0, t0]), path = Object.fromEntries(SIDES.map((s) => [s, Object.fromEntries(['f', 'len', 'side'].map((k) => [k, way(keys[s].map(([t, v]) => (flat.has(t) ? [t, v[k], 0] : [t, v[k]])))]))]));
  const stand = { l: [D.left, D.push], r: [D.both, D.go] }, soft = 0.4;
  let arms;
  const pose = (t) => {
    trunk(t);
    for (const s of SIDES) {
      const [on, off] = stand[s], w = ease(t, on - soft, on) * (1 - ease(t, off, off + soft));
      const p = b.fromPolar(s, { f: path[s].f(t), len: Math.min(full, path[s].len(t)), side: path[s].side(t) });
      b.ankleTo(s, { p: p.lerp(soles[s].p, w), q: soles[s].q, toes: soles[s].toes }, { w, foot: T.foot });
    }
    arms = at.hold();
  };
  const say = (t) => `t ${t.toFixed(2)}: ${b.say()}\n     локоть над полом ${cm(b.gap(at.part, Y, T.floor))}, локти ${xyz(b.joint('forearm_r'))} (надо ${xyz(at.E)}), не хватает ${arms.map((r) => r.miss.toFixed(1)).join(' ')}; до стены ${cm(b.gap(feet, V(0, 0, -1), -T.wall))} см`;
  for (const t of [0, 1, D.split - 0.5, D.split, (D.split + D.left) / 2, D.left, D.both, D.go, D.push, (D.push + D.again) / 2, D.again, D.again + 0.4, D.end - 0.05]) { pose(t); log(say(t)); }
  return film(b, log, {
    dur: D.end, fps: 30, phases: [{ id: 'hold', dur: t0 }, { id: 'down', dur: D.both - t0 }, { id: 'touch', dur: D.go - D.both }, { id: 'up', dur: D.end - D.go }], pose, extra: { fit: [0, D.left, D.both] },
    levels: { deltoid_anterior: 1, deltoid_lateral: 0.8, trapezius_upper: 0.6, abs: 0.6, serratus_anterior: 0.35, triceps: 0.35, gluteus_maximus: 0.35, obliques: 0.35 },
    gear: () => [{ kind: 'wall', z: T.wall, turn: 0, width: 1.4, height: 2.1 }, { kind: 'mat', width: 0.72, length: 1.62, thick: T.floor, z: -0.36 }],
  });
}
