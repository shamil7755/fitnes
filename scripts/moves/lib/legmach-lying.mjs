// Жимы ногами лёжа: стопы толкают гриф машины Смита над тазом или неподвижную платформу, от которой отъезжает каретка с человеком.
import { V, lerp, round, rad } from './kit.mjs';
import { Body, SIDES, X, Y, cm, spin, toLine } from './body.mjs';
import { cycle } from './cycle.mjs';
import { gripFor } from './grip.mjs';
import { dress, openHand } from './hands.mjs';
import { atBend, evenly, hold, ray } from './legs-sled.mjs';
import { footGap } from './legmach-sled.mjs';
import { MAT, palms } from '../posterior.mjs';

const say = (p) => p.toArray().map(cm).join(' '), clamp = (v) => Math.min(1, Math.max(0, v));

/**
 * Опустить затылок на подушку: top — её высота в месте сгиба (b.hinge после lie), tilt — наклон, sink — насколько вдавлена. Делением пополам: у секущих в Body.lie шея при округлённой спине срывается.
 * Возвращает угол шеи, ° на сустав.
 */
export function headDown(b, { top, tilt = 0, sink = 0.004, lo = -22, hi = 25 }) {
  const nape = b.patch('nape', /^(head|neck)/, (p, n) => n[2] < -0.1), n = V(0, Math.cos(rad(tilt)), Math.sin(rad(tilt))), d = V(0, top, b.hinge).dot(n);
  for (let i = 0; i < 24; i++) { b.neck.flexion = (lo + hi) / 2; if (b.gap(nape, n, d) + sink > 0) hi = b.neck.flexion; else lo = b.neck.flexion; }
  return b.neck.flexion;
}

/**
 * Жим ногами в машине Смита: человек лежит на коврике, гриф — под сводом стоп над тазом и ходит отвесно.
 * x — голеностоп от середины, yaw — носок наружу; bend — сгиб колена [внизу, наверху], tip — на сколько ° носки выше пяток [там же], over — гриф от таза к стопам, м.
 */
export function smithPress(fig, log, { x, yaw, bend, tip, over, under = 0.045, r = 0.014, press = 0.0015, spine, plates, rhythm, levels }) {
  const T = MAT.thick, b = new Body(fig), H = openHand(fig, { spread: 3 }, log), out = fig.meta && 28;
  dress(b, H);
  b.spine = { flexion: spine };
  for (const s of SIDES) { b.leg[s] = { thigh: { flexion: 125, abduction: 10 }, shin: { flexion: 95 }, foot: {}, toes: {} }; Object.assign(b.arm[s], { protraction: -2, elevation: -4 }); }
  b.lie({ top: T, width: 0.5, sink: { hips: 0.006, back: 0.004 }, head: 0 });
  log(`шея ${headDown(b, { top: T, sink: 0.003 }).toFixed(1)}° на сустав`);
  const hips = b.hips(), zb = round(hips.z + over, 1e3), hands = palms(b, H, { x: 0.3, z: hips.z - 0.03, pole: V(-1, -0.2, 0) });
  hands(); hands();
  // стопа: подошвой вверх, носки к голове; гриф лежит под сводом — на сколько он ниже голеностопа, находится по коже
  const sole = b.patch('sole', /^(foot|toes)_r/), pole = V(-0.32, 0.2, -1);
  let deep = 0.06, span = [0.7, 1.0];
  const tipAt = (y) => lerp(tip[0], tip[1], clamp((y - span[0]) / (span[1] - span[0])));
  const put = (y) => {
    const a = tipAt(y), q = spin(X, 180 + a).multiply(spin(Y, out - yaw)), n = Y.clone().applyQuaternion(spin(X, a)), toe = V(0, 0, -1).applyQuaternion(spin(X, a));
    const l = b.legTo('r', { p: V(-x, y, zb).addScaledVector(n, -deep).addScaledVector(toe, -under), q, pole });
    b.mirror('r', ['leg']);
    return l.knee;
  };
  for (let i = 0; i < 12; i++) { put(span[0]); deep += r - press - toLine(b.surface(sole), V(-0.3, span[0], zb), V(0, span[0], zb)).gap; }
  let low, high;
  for (let i = 0; i < 4; i++) { low = atBend(put, bend[0], 0.5, 1.15); high = atBend(put, bend[1], 0.5, 1.15); span = [low, high]; }
  const way = evenly(put, low, high);
  for (const [y, name] of [[low, 'внизу'], [(low + high) / 2, 'посередине'], [high, 'наверху']]) { const k = put(y); log(`${name}: гриф на ${cm(y)}, колено ${k.toFixed(0)}° у ${say(b.joint('shin_r'))}, голеностоп ${say(b.joint('foot_r'))}, таз ${say(b.hips())}, стопа к голени ${footTo(b).toFixed(0)}°, кожа до грифа ${cm(toLine(b.surface(sole), V(-0.3, y, zb), V(0, y, zb)).gap - r)}`); }
  log(`ладони: до ${hands.worst.toFixed(1)} мм, довёрнуты на ${hands.tilt.toFixed(0)}°, ${b.text()}; между стопами ${footGap(b).toFixed(1)} см`);
  return cycle(b, log, {
    rhythm, levels, gear: () => [
      { kind: 'mat', width: 0.7, length: 1.35, thick: T, z: round(hips.z - 0.42) },
      { kind: 'smithopen', z: zb, half: 0.6, height: 2.1, plates, stop: round(low - 0.095) },
    ],
    pose: (w) => { const y = way(w); put(y); return { tracks: { bar: [round(y), zb] } }; },
  });
}
/** Насколько стопа согнута к голени: 0 — прямой угол, плюс — носок на себя, °. */
export function footTo(b) {
  const k = b.joint('shin_r'), a = b.joint('foot_r'), t = b.joint('toes_r'), flat = b.fig.pose({}).world, rest = b.fig.joint(flat, 'toes_r').sub(b.fig.joint(flat, 'foot_r')).angleTo(V(0, 1, 0));
  return (rest - t.sub(a).angleTo(k.sub(a))) * 180 / Math.PI;
}

/**
 * Жим ногами лёжа: платформа стоит, человек на каретке отъезжает от неё вдоль почти ровных рельсов.
 * top и tilt — подушка: высота и на сколько ° изголовье выше; bend — сгиб колена [у платформы, вдали], tip — куда смотрят носки, ° к полу; up — голеностоп выше таза.
 */
export function lyingSled(fig, log, { x, yaw, bend, top = 0.62, tilt = 4, tip = 78, up = 0.1, rhythm, levels }) {
  const width = 0.34, r = 0.0165, b = new Body(fig, { ...gripFor(fig, r, 8, log), slant: 8 }), slope = Math.tan(rad(tilt));
  b.spine = { flexion: [3, 3, 2, 1, 0] };
  for (const s of SIDES) { b.leg[s] = { thigh: { flexion: 95, abduction: 8 }, shin: { flexion: 95 }, foot: {}, toes: {} }; Object.assign(b.arm[s], { protraction: 2, elevation: -2 }); }
  b.lie({ top, width, sink: { hips: 0.014, back: 0.012 }, tilt, head: 0 });
  log(`шея ${headDown(b, { top, tilt }).toFixed(1)}° на сустав`);
  const H = b.hips(), y = H.y + up, base = b.shift.clone(), pole = V(-0.22, 1, 0.1);
  const legs = (z) => { const l = b.step('r', { x, z, y, yaw, tip, pole }); b.mirror('r', ['leg']); return l.knee; };
  const plate = round(atBend(legs, bend[0], H.z + 0.15, H.z + 0.95));
  const put = (d) => { b.shift.copy(base); b.shift.z -= d; return legs(plate); }, high = atBend(put, bend[1], 0, 0.6), way = evenly(put, 0, high);
  put(0);
  const P = V(-0.29, top + 0.02, H.z - 0.02), lean = 72;
  const grip = hold(b, { p: P, axis: ray(lean).negate(), pole: V(-0.6, -1, -0.4) }, log);
  const T = b.surface(b.patch('shoulder', /^(clavicle|scapula|upper_arm|spine_0[45])/, (p) => p[0] < 0)), C = b.surface(b.patch('skull', /^head/));
  let edge = Infinity, crown = Infinity;
  for (let i = 0; i < T.length; i += 3) if (Math.abs(T[i] + 0.155) < 0.045 && T[i + 1] > top + 0.02) edge = Math.min(edge, T[i + 2]);
  for (let i = 2; i < C.length; i += 3) crown = Math.min(crown, C[i]);
  for (const [d, name] of [[0, 'у платформы'], [high / 2, 'посередине'], [high, 'вдали']]) { const k = put(d); log(`${name}: каретка на ${cm(d)}, колено ${k.toFixed(0)}° у ${say(b.joint('shin_r'))}, голеностоп ${say(b.joint('foot_r'))}, таз ${say(b.hips())}, стопа к голени ${footTo(b).toFixed(0)}°`); }
  log(`платформа z ${cm(plate)}, верх плеч ${cm(edge)}, макушка ${cm(crown)}, рукоять ${say(P)}, ошибка ${grip.error.toFixed(1)}, между стопами ${footGap(b).toFixed(1)} см`);
  const to = round(H.z + 0.1);
  return cycle(b, log, {
    rhythm, levels,
    pose: (w) => { const d = way(w); put(d); return { at: { r: P.clone().add(V(0, 0, -d)) }, tracks: { ride: [round(d)] } }; },
    gear: () => [{ kind: 'lyingsled', top: round(top + (b.hinge - to) * slope), tilt, width, thick: 0.07, from: round(crown - 0.05), to, roll: round(edge + 0.012), hand: [-P.x, round(P.y), round(P.z), lean], r, plate: [round(y), plate], tip, run: round(high) }],
  });
}
