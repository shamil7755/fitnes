// Сгибания со штангой и EZ-грифом: хват за внутренние изгибы, лента от концов грифа под стопу, скамьи, на которые ложатся грудью.
import * as THREE from 'three';
import { V, rad, round } from './kit.mjs';
import { SIDES, Y, cm, toLine } from './body.mjs';
import { elbowOnly, ezAxis, ezBar } from './base.mjs';
import { strap } from './bands-ring.mjs';
import { chestOn } from './rows-chest.mjs';
import { root } from './solve.mjs';

/** Хват EZ-грифа за внутренние изгибы: снизу (гриф перевёрнут: flip) и сверху — большие пальцы выше мизинцев. */
export const INNER = { under: { x: 0.108, y: 0.026, slope: 0.4483, twist: 65, flip: true }, over: { x: 0.108, y: -0.026, slope: -0.4483, twist: -65 } };

/** Рука на EZ-грифе: bend(k) — сгиб локтя, lean — на сколько ° плечо наклонено вперёд от отвеса. Возвращает arm и track для curling. */
export function ezHold(G, { u, m, bend, lean = 0, wrist = 2 }) {
  const out = (k) => { const a = rad(bend(k) + lean + 3); return V(0, Math.sin(a), Math.cos(a)); };
  const axis = (o) => (G.twist > 0 ? ezAxis(o, G.slope) : V(-1, 0, 0).addScaledVector(o, G.slope).normalize());
  return {
    arm: (k) => ({ u, m, bend: bend(k), twist: G.twist, axis: axis(out(k)), half: G.x, wrist }),
    track: ({ hold }, k) => ({ bar: ezBar(hold, out(k), G.y).map((v) => round(v)) }),
  };
}
/** Прямой гриф для приложения: высота и место вдоль тела. */
export const straight = ({ hold }) => ({ bar: [round(hold.y), round(hold.z)] });

/** Сколько от грифа до головы, туловища и бёдер за весь повтор, см (минус — внутри). */
export function barClear(b, frames, bars, log, { half = 0.3, r = 0.014 } = {}) {
  const parts = { голова: /^(head|neck)/, туловище: /^(spine|clavicle|scapula|pelvis)/, ноги: /^(thigh|shin)/ }, text = [];
  for (const [name, re] of Object.entries(parts)) {
    let best = { gap: Infinity };
    frames.forEach((f, i) => { if (i % 2) return; const [y, z] = bars[i], { gap, where } = toLine(b.surface(b.patch('clear ' + name, re), f.world), V(-half, y, z), V(half, y, z)); if (gap < best.gap) best = { gap, where, t: f.t }; });
    text.push(`${name} ${cm(best.gap - r)} (${best.t.toFixed(1)} с, ${best.where.toArray().map(cm).join(' ')})`);
  }
  log(`от грифа до тела, см: ${text.join('; ')}`);
}

/**
 * Лента-петля: перекинута через концы грифа (поле extra.bar) и в две полосы проходит под сводом одной стопы.
 * x — где она на грифе, foot — [середина стопы по x, по z], gap — полосы от этой середины.
 */
export function underOneFoot(move, { x, foot: [fx, fz], gap, width = 0.026 }, log) {
  const q = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -Math.PI / 2).toArray().map((v) => round(v, 1e5)); // ось опоры — вдоль грифа
  const on = (s) => move.extra.bar.map(([y, z]) => [s * x, y, z, ...q]), tracks = { ...move.extra.tracks, bandR: on(-1), bandL: on(1) }, under = (k) => ({ at: [fx, 0.004, fz + k * gap], half: 0.052 });
  move.extra.tracks = tracks;
  move.extra.gear.push(strap('loop', [{ track: 'bandR', r: 0.0147 }, under(1), { track: 'bandL', r: 0.0147 }, under(-1)], { width, thick: 0.0045, tight: 1.08 }).gear(tracks, log));
  return move;
}

/**
 * Лечь животом на прямую скамью: верх груди, плечи и голова — за её краем edge (по z), прямые ноги лежат на ней же, стопы свисают с другого конца.
 * Плечевые суставы — в z = 0. (Так же лежат в neck.mjs, но там это не вынесено.)
 */
export function faceDown(b, { top, width, edge, sink = 0.014, apart = 4, knee = 4, foot = -38 }, log) {
  const half = width / 2, up = b.joint('upper_arm_r').y; // пока фигура стоит
  const chest = b.patch('face chest', /^(spine_0[345]|scapula|clavicle)/, (p, n) => n[2] > 0.2 && Math.abs(p[0]) < half && p[1] < up + edge - 0.01 && p[1] > up - 0.26);
  const belly = b.patch('face belly', /^(pelvis|spine_01|thigh)/, (p, n) => n[2] > 0.2 && Math.abs(p[0]) < half && p[1] > 0.78 && p[1] < 1), quads = b.patch('face thighs', /^thigh/, (p, n) => n[2] > 0.2 && p[1] > 0.5 && p[1] < 0.74);
  const lean = (p) => { b.pitch = 90 + p; return b.gap(belly, Y, 0) - b.gap(chest, Y, 0); };
  b.shift.set(0, 0, 0);
  lean(root(lean, 0, 4));
  b.shift.y += top - sink - b.gap(chest, Y, 0);
  b.shift.z -= b.joint('upper_arm_r').z;
  const legs = (t) => { for (const s of SIDES) b.leg[s] = { thigh: { flexion: t, abduction: apart, rotation: 4 }, shin: { flexion: knee }, foot: { dorsiflexion: foot }, toes: { extension: -6 } }; return b.gap(quads, Y, top - sink); };
  legs(root(legs, 0, 4));
  log(`лежит на животе: наклон ${b.pitch.toFixed(1)}°, плечи ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}, колени ${b.joint('shin_r').toArray().map(cm).join(' ')}, голеностоп ${b.joint('foot_r').toArray().map(cm).join(' ')}`);
  return b;
}

/**
 * Скамья Скотта с обратной посадкой: грудь на скате, плечи свешены через верх, локти лежат на крутой стороне.
 * pad — { slope, length, steep, drop, width, thick }: скат под грудью [наклон к полу, длина] и крутая сторона [наклон, длина]; верхнее ребро — на высоте top, в z = 0.
 * Насколько плечи выше ребра, подбирается так, чтобы руки легли на крутую сторону. feet — стопы (z — от таза), seat — { tilt, sink, width, from, length } сиденья: from — его задний край от таза.
 */
export function backwards(b, { pad, top, arm, spine, neck, feet, seat, press = 0.006, sink = 0.012 }, log) {
  const edge = V(0, top, 0), p = rad(pad.steep), n = V(0, Math.cos(p), Math.sin(p)), d = V(0, -Math.sin(p), Math.cos(p)), back = b.patch('triceps', /^(upper_arm|forearm).*_r$/);
  const deep = (world) => { const P = b.surface(back, world); let low = Infinity; for (let i = 0; i < P.length; i += 3) { const y = P[i + 1] - edge.y, z = P[i + 2], l = y * d.y + z * d.z; if (l > 0.05 && l < pad.drop - 0.015) low = Math.min(low, y * n.y + z * n.z); } return low; };
  const lay = (over, say = () => {}) => { chestOn(b, { edge, slope: pad.slope, width: pad.width * 0.7, length: pad.length }, { over, sink, spine, neck }, say); b.aim('r', arm(1)); for (let i = 0; i < 2; i++) elbowOnly(b, 'r', arm(1)); b.mirror('r', ['arm']); return (deep() + press) * 100; };
  const over = root(lay, 0.15, 0.17, 1e-3, 12);
  lay(over, log);
  b.steps({ ...feet, z: b.hips().z + feet.z });
  // сиденье — под ягодицами, чуть наклонено вперёд
  const a = rad(seat.tilt), up = V(0, Math.cos(a), Math.sin(a)), H = b.hips(), P = b.surface(b.patch('sit', /^(pelvis|thigh)/, (q) => q[1] > 0.5 && q[1] < 1.0));
  let low = Infinity;
  const from = H.z + seat.from, under = (z0, z1) => { let m = Infinity; for (let i = 0; i < P.length; i += 3) if (P[i + 2] > z0 && P[i + 2] < z1 && Math.abs(P[i]) < seat.width / 2) m = Math.min(m, P[i + 1] * up.y + P[i + 2] * up.z); return m; };
  low = under(from, from + seat.length);
  const z = from + seat.length / 2, y = (low + seat.sink - z * up.z) / up.y, lies = [0, 1, 2, 3, 4].map((i) => cm(under(from + (i * seat.length) / 5, from + ((i + 1) * seat.length) / 5) - low - seat.sink));
  log(`обратная посадка: плечи выше ребра на ${cm(over)} см, сиденье ${cm(y)} см от пола, z ${z.toFixed(3)}, тело над ним от заднего края к переднему ${lies.join(' ')} см; колени ${b.joint('shin_r').toArray().map(cm).join(' ')}, сгиб ${b.leg.r.shin.flexion.toFixed(0)}°`);
  return { gear: { kind: 'curlreverse', top: [round(top), 0], ...pad, seat: [round(y), round(z), seat.tilt, seat.width, seat.length] }, deep };
}
