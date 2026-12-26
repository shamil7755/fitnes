// Ходьба боком в полуприседе: два приставных шага вправо и два обратно. Какая стопа когда летит и где в это время центр тяжести, считает walk из bands-steps.mjs.
import { V, rad } from './kit.mjs';
import { SIDES, cm, sign } from './body.mjs';
import { inside, press, walk } from './bands-steps.mjs';

const FPS = 15;

/**
 * half — голеностоп от середины, когда стопы сведены; pace — длина шага, м; hip — высота таза; knee — куда наружу смотрят колени, °;
 * beat — время на одну стопу, с, swing — сколько из него она летит; ahead — на сколько начало цикла сдвинуто от середины первого шага, с.
 * free — насколько центр тяжести в движении может выйти за край опорной стопы, м: шаг быстрый, и тело успевает вернуться; давление на пол за край не выходит.
 * Возвращает { place(t), total, done(frames, log) }: place ставит таз и ноги, наклон корпуса и руки задаются снаружи.
 */
export function sideWalk(b, { half, pace, hip, yaw, knee, beat = 0.8, swing = 0.46, ahead = 0.1, lift = 0.045, z = 0, free = 0.1 }) {
  const total = beat * 8, order = [['r', -1], ['l', -1], ['r', -1], ['l', -1], ['l', 1], ['r', 1], ['l', 1], ['r', 1]], at = { r: -half + pace, l: half + pace };
  const feet = { r: [-at.r, z], l: [at.l, z] };
  const moves = order.map(([side, d], k) => { at[side] += d * pace; return { side, to: [side === 'r' ? -at.r : at.l, z], from: beat * (k + 0.5) - swing / 2, till: beat * (k + 0.5) + swing / 2 }; });
  const W = walk(b, { total, yaw, lift, tilt: 3, feet, moves, margin: -free }), poles = Object.fromEntries(SIDES.map((s) => [s, V(sign(s) * Math.sin(rad(knee)), 0, Math.cos(rad(knee)))]));
  const n = W.com.length, frame = (t) => (Math.round(t * FPS) + Math.round((beat / 2 + ahead) * FPS)) % n, stats = { knee: [], miss: 0 };
  const place = (t) => {
    const i = frame(t), f = W.feet(i / FPS), [cx, cz] = W.com[i];
    let L;
    const legs = () => { L = SIDES.map((s) => b.legTo(s, { ...f[s], pole: poles[s] })); };
    for (let k = 0; k < 6; k++) { b.shift.y += hip - b.hips().y; legs(); const c = b.com(); b.shift.x += cx - c.x; b.shift.z += cz - c.z; }
    b.shift.y += hip - b.hips().y; legs();
    for (const l of L) { stats.knee.push(l.knee); stats.miss = Math.max(stats.miss, l.miss); }
    return L;
  };
  const done = (frames, log) => {
    const off = W.com.map((_, i) => inside(W.poly[i], W.com[i])), push = W.com.map((_, i) => inside(W.poly[i], press(W.com, i)));
    log(`колени ${Math.min(...stats.knee).toFixed(0)}–${Math.max(...stats.knee).toFixed(0)}°, не достаёт ${stats.miss.toFixed(1)} мм; центр тяжести внутри опоры на ${(Math.min(...off) * 1000).toFixed(0)} мм, давление — на ${(Math.min(...push) * 1000).toFixed(0)} мм; таз по x ${cm(Math.min(...frames.map((f) => f.shift.x)))}…${cm(Math.max(...frames.map((f) => f.shift.x)))} см`);
  };
  return { place, total, done };
}
/** Отрезки цикла: вправо — up и top, обратно — down и touch. */
export const walkPhases = (total) => [{ id: 'up', dur: total / 2 - 0.4 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: total / 2 - 0.4 }, { id: 'touch', dur: 0.4 }];
