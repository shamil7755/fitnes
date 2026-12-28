// Сгибания с гантелями, часть первая: скамья Скотта (две руки, одна рука с развёрнутым корпусом), наклонная скамья, стоя и на двух тросах.
import { V, lerp, round, tempo } from './lib/kit.mjs';
import { Body, X, taking } from './lib/body.mjs';
import { ezAxis, ezBar, inclineGear, onBench, onThigh, square, stand } from './lib/base.mjs';
import { onWaist } from './lib/cablecurls-hold.mjs';
import { atPad, bench as scottBench, padUnder } from './lib/cablecurls-pad.mjs';
import { dumbbells } from './lib/elbow.mjs';
import { row } from './lib/row.mjs';
import { frontOf } from './lib/skulls.mjs';
import { BI, CURL, HAMMER, apart, bellToPad, curling, dropping, ease, hang, held, right } from './lib/dbcurls1.mjs';
import { behind, scott } from './lib/dbcurls1-pad.mjs';
import { kong } from './lib/dbcurls1-kong.mjs';
import { STANCE } from './biceps.mjs';

const OVER = -80; // разворот кисти хватом сверху
/** Скамья под гантели — такая же, как в подъёме гантелей на наклонной скамье. */
const BENCH = { top: 0.41, width: 0.27, thick: 0.07, tilt: 56, back: 0.88, seat: 0.36, rise: 4 };
const LYING = { bench: BENCH, sink: { hips: 0.012, back: 0.01, head: 0.004, seat: 0.018 }, spine: [-1, -1, 0, 1, 1], head: 3 };
const inclined = (body) => ({ ...inclineGear(body, BENCH), kind: 'curlincline' });

/** Две гантели на скамье Скотта: twist(k, t) — разворот кистей, bend(k) — сгиб локтей. */
function onPad(fig, log, { slant = 12, side, twist, wrist = () => 2, range = [20, 124], levels = BI, rhythm = tempo(CURL), kg = 10 }) {
  const { b, u, m } = atPad(fig, log, side === undefined ? {} : { out: side });
  b.grasp(held(fig, slant, log));
  const arm = (k, t) => { const w = twist(k, t); return { u, m, bend: lerp(range[0], range[1], k), twist: w, wrist: wrist(w) }; };
  let pad;
  const res = curling(fig, log, { b, rhythm, arm, levels, gear: () => [], near: (_, frames) => {
    pad = scottBench(padUnder(b, frames, log));
    log(`гантель над подушкой: ${bellToPad(b, frames, { ...pad, top: V(0, pad.pad[0], pad.pad[1]) }, kg)}, между гантелями не меньше ${Math.min(...frames.map((f) => Number(apart(b, f.world, kg))))} см`);
  } });
  res.extra.gear = [...dumbbells(kg)(b, res.frames), pad];
  return res;
}

export const moves = {
  // ---------- скамья Скотта ----------
  // Ладони вверх, обе руки сразу
  'n836': (fig, log) => onPad(fig, log, { twist: () => 88, range: [18, 118] }),

  // «Молотки»: ладони друг к другу
  'n560': (fig, log) => onPad(fig, log, { slant: 6, side: -0.05, twist: () => 4, wrist: () => 0, range: [21, 112], levels: HAMMER }),

  // Вниз — ладонями вниз, внизу кисти разворачиваются, вверх — ладонями вверх, наверху разворачиваются обратно
  'n879': (fig, log) => {
    const rhythm = tempo([{ id: 'down', dur: 2.2 }, { id: 'touch', dur: 1.3 }, { id: 'up', dur: 1.4 }, { id: 'top', dur: 1.7 }]), [, touch, , top] = rhythm.phases;
    const twist = (k, t) => (t < touch.from ? OVER : t < touch.to ? lerp(OVER, 88, ease(t - touch.from, 0.08, 1.22)) : t < top.from ? 88 : lerp(88, OVER, ease(t - top.from, 0.15, 1.3)));
    return onPad(fig, log, { slant: 10, side: -0.1, rhythm, twist, wrist: (w) => Math.min(0, w * 0.1), range: [20, 118], levels: { ...BI, brachioradialis: 1, forearm: 0.6 } });
  },

  // Удержание: предплечья чуть выше горизонтали, гриф почти стоит на месте
  'n1634': (fig, log) => {
    const G = { x: 0.108, y: 0.026, slope: 0.4483 }, { b, u, m, out } = atPad(fig, log), rhythm = tempo([{ id: 'hold', dur: 3.6 }, { id: 'down', dur: 1.9 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.7 }]), hold = rhythm.phases[0].to;
    const bend = (k, t) => lerp(18, 76, k) + (t < hold ? 1.1 * Math.sin(Math.PI * 4 * t / hold) * Math.sin(Math.PI * t / hold) : 0); // руки чуть дрожат от усилия
    const spec = (k, t) => { const a = bend(k, t), o = out(a); return { u, m, bend: a, twist: 65, axis: ezAxis(o, G.slope), half: G.x, wrist: 2, o }; };
    const res = curling(fig, log, {
      b, rhythm, levels: BI, grips: '', arm: spec, track: ({ hold: p }, k, t) => ({ bar: ezBar(p, spec(k, t).o, G.y).map((v) => round(v)) }), gear: () => [],
      body: (k, t) => { b.spine = { flexion: [2, 2, 2, 2, 2].map((v, i) => v - (t < hold && i > 1 ? 0.45 * Math.sin(Math.PI * 2 * t / hold) ** 2 : 0)) }; },
    });
    res.extra.gear = [{ kind: 'ezbar', plates: [5, 2.5], flip: true }, scottBench(padUnder(b, res.frames, log))];
    return res;
  },

  // Корпус развёрнут к работающей руке: плечо повёрнуто внутрь
  'n1418': (fig, log) => scott(fig, log, {
    yaw: -18, turn: -3, dx: 0.05, lean: 25, spine: [0, 2, 4, 5, 6], neck: [-7, -8, -8], look: 10, edge: 0.205, protraction: 31, steep: 9, bend: [20, 108], twist: (k) => lerp(88, 74, ease(k, 0.4, 1)), feet: { r: { x: 0.22, z: 0.27, yaw: 26 }, l: { x: 0.2, z: 0.33, yaw: 6 } },
    free: { x: 0.2, along: 0.15 }, rhythm: tempo(CURL),
  }),
  // Корпус развёрнут от работающей руки: плечо повёрнуто наружу
  'n1419': (fig, log) => scott(fig, log, {
    yaw: 14, turn: 4, dx: -0.05, lean: 13, look: -4, feet: { r: { x: 0.2, z: 0.33, yaw: 4 }, l: { x: 0.22, z: 0.27, yaw: 28 } },
    free: { x: 0.18, along: 0.11, into: 0.6, down: 0.8, pole: V(1, 0.4, 0.05) }, rhythm: tempo(CURL),
  }),

  // Стоя за спинкой наклонной скамьи
  'n781': (fig, log) => behind(fig, log, {
    bench: { ...BENCH, width: 0.3, tilt: 52, back: 0.86 }, x: -0.09, feet: { x: 0.36, z: 0, yaw: 20 }, lean: 20, spine: [1, 1, 1, 1, 1], neck: [-3, -3, -3], look: -3, steep: 9, edge: 0.185,
    free: { x: 0.08, along: 0.05, into: 0.85, down: 0.5 }, rhythm: tempo(CURL),
  }),

  // ---------- наклонная скамья ----------
  // По очереди: ладонь по пути разворачивается вверх
  'n11': (fig, log) => {
    const b = onBench(new Body(fig, held(fig, 12, log)), { ...LYING, feet: { x: 0.24, z: 0.72, yaw: 18 } }, log), u = hang(0.16, 0);
    const rhythm = taking([{ id: 'up', dur: 1.6 }, { id: 'top', dur: 0.6 }, { id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.2 }], { first: 1 });
    return curling(fig, log, {
      b, rhythm, turns: true, grips: 'rl', levels: BI, arm: (k) => { const bend = lerp(8, 126, k), out = ease(bend, 8, 52) * (1 - ease(bend, 62, 112)); return { u, m: square(u, V(-0.12 - 0.14 * out, 0, 1)), bend, twist: lerp(4, 88, ease(bend, 28, 118)), wrist: 2 }; }, // мимо бедра гантель идёт чуть в стороне, ладонь разворачивается, когда голова гантели его уже прошла
      gear: (body, frames) => [...dumbbells(10, { spinL: body.upright('l', frames[0].world) })(body, frames), inclined(body)],
    });
  },

  // Ладони наружу, гантели идут в стороны и вверх: наверху — «двойной бицепс»
  'n347': (fig, log) => {
    const b = onBench(new Body(fig, held(fig, 12, log)), { ...LYING, feet: { x: 0.24, z: 0.72, yaw: 18 } }, log);
    return curling(fig, log, {
      b, rhythm: tempo(CURL.map((p) => (p.id === 'up' ? { ...p, dur: 1.5 } : p))), levels: BI, arm: (k) => { const u = hang(lerp(0.24, 0.5, k), lerp(0, 0.04, k)); return { u, m: square(u, V(-1, 0, 0.42)), bend: lerp(10, 122, k), twist: 88, wrist: 2 }; },
      gear: (body, frames) => [...dumbbells(8)(body, frames), inclined(body)],
    });
  },

  // ---------- стоя ----------
  // Обе гантели у груди, наклонены друг к другу; одна опускается и возвращается, другая ждёт
  'n1351': (fig, log) => {
    const b = stand(new Body(fig, held(fig, 6, log)), { ...STANCE, load: [[0.2, V(0, 1.1, 0.2)]] }, log), rhythm = dropping([{ id: 'down', dur: 1.8 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.3 }, { id: 'top', dur: 0.4 }], { first: 1 });
    return curling(fig, log, {
      b, rhythm, turns: true, grips: 'rl', levels: HAMMER,
      arm: (k) => { const u = hang(lerp(0.2, 0.17, k), lerp(0.03, 0.2, k)); return { u, m: square(u, V(lerp(0.05, 0.1, ease(k, 0.2, 1)), 0, 1)), bend: lerp(16, 112, k), twist: lerp(2, -22, ease(k, 0.3, 1)), wrist: 0 }; },
      near: (at) => log(`между гантелями у груди: ${apart(b, at(1).world, 12)} см`), gear: (body, frames) => dumbbells(12, { spinL: body.upright('l', frames[0].world) })(body, frames),
    });
  },

  // Гантели скользят вверх вдоль тела, локти уходят назад
  'n1198': (fig, log) => {
    const b = stand(new Body(fig, { ...held(fig, 14, log), lim: { supination: [-175, 20], deviation: [-28, 32] } }), { ...STANCE, load: [[0.25, V(0, 1, 0.13)]] }, log), half = 0.25, top = 1.19, front = frontOf(b, 0.066, { half: 0.18 });
    return row(b, log, {
      far: V(-half, 0.8, 0), out: V(0, -1, 0), path: (v, f) => { const y = lerp(f.y, top, v); return { p: V(-half, y, front(y)), axis: X }; },
      pole: [V(-0.25, -0.1, -1), V(-0.15, -0.2, -1)], twist: 90, wrist: [2, 2], stiff: 4, protraction: [2, -10], elevation: [0, 0], straight: 14,
      rhythm: tempo(CURL), grips: 'r', gear: (frames) => dumbbells(12)(b, frames), levels: { ...BI, deltoid_posterior: 0.35 },
    });
  },

  // Плечо отведено в сторону и стоит параллельно полу, другая кисть на поясе
  'n1424': (fig, log) => {
    const b = stand(new Body(fig, held(fig, 12, log)), { ...STANCE, feet: { x: 0.15, z: 0, yaw: 11 }, lean: 0, load: [[0.1, V(-0.55, 1.4, 0.2)]] }, log), u = V(-0.93, -0.05, 0.36).normalize(), m = square(u, V(0, 1, 0));
    Object.assign(b.arm.r, { protraction: 2, elevation: 5 });
    b.spine = { ...b.spine, side_bend: 0.7 }; b.neck = { flexion: 1, rotation: -7 };
    onWaist(b, log);
    return curling(fig, log, {
      b, only: true, rhythm: tempo([{ id: 'top', dur: 0.6 }, { id: 'down', dur: 2.4 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.3 }]), levels: { ...right(BI), 'deltoid_lateral@r': 0.35, 'deltoid_anterior@r': 0.3 },
      arm: (k) => ({ u, m, bend: lerp(12, 130, k), twist: 88, wrist: 2 }), gear: dumbbells(8, { only: 'r' }),
    });
  },

  // Наклон, плечо висит отвесно и не двигается; другая рука опирается на бедро
  'n759': (fig, log) => {
    const b = stand(new Body(fig, held(fig, 12, log)), { feet: { x: 0.26, z: 0, yaw: 20 }, hip: 0.75, lean: 50, spine: [2, 3, 3, 3, 2], neck: [-6, -6, -6], load: [[0.12, V(-0.1, 0.8, 0.35)]] }, log);
    onThigh(b, 'l', { k: 0.74, up: V(0.12, 0.7, 0.7), pole: V(1, 0.1, -0.5), slant: 0 }, log);
    Object.assign(b.arm.r, { protraction: 12 });
    const u = V(-0.14, -1, 0.03).normalize(), m = square(u, V(0.62, 0, 0.78));
    return curling(fig, log, { b, only: true, rhythm: tempo(CURL), levels: right(BI), arm: (k) => ({ u, m, bend: lerp(10, 128, k), twist: 88, wrist: 2 }), gear: dumbbells(12, { only: 'r' }) });
  },

  // ---------- кроссовер ----------
  // Ролики внизу по бокам: кисти по очереди идут к середине груди большими пальцами вперёд
  'n1350': (fig, log) => kong(fig, log),
};
