// Кардиотренажёры, на которых работают стоя: эллипс и степпер.
import { V, deg, lerp, rad, round } from './lib/kit.mjs';
import { Body, along, at, cm, elbowTo } from './lib/body.mjs';
import { gripFor } from './lib/grip.mjs';
import { linkage, turning } from './lib/ellipse-turn.mjs';

const hold = (total) => [{ id: 'hold', from: 0, to: total }];
/** Два шага за оборот: нога давит на педаль, перед концом хода отпускает, и вес переходит на другую. Доли — в шестнадцатых оборота, оборотов два. */
const press = (total) => [0, 1].flatMap((n) => [['up', 'l', 0, 5], ['top', 'l', 5, 6.5], ['down', 'r', 6.5, 8], ['up', 'r', 8, 13], ['top', 'r', 13, 14.5], ['down', 'l', 14.5, 16]]
  .map(([id, side, from, to]) => ({ id, side, from: round((n + from / 16) * total / 2), to: round((n + to / 16) * total / 2) })));

export const moves = {
  // Кривошип сзади, рычаги спереди: стопа и рукоять одной стороны ходят навстречу друг другу
  'elliptical': (fig, log) => {
    const G = {
      kind: 'elliptical', crank: [0.33, -0.9, 0.235], pivot: [1.04, 0.4], arm: 0.77, rod: 1.4, seat: 0.46, lift: 0.05, plate: 3, foot: 0.105,
      // рукоять на рычаге: от середины, вверх от оси и вперёд, когда низ рычага отвесный; lean — насколько верх рукояти отклонён вперёд и внутрь, °; r — радиус
      grip: { x: 0.25, up: 0.44, ahead: 0.165, lean: [7, 8], r: 0.0175 },
    };
    const link = linkage(G), slant = 8, b = new Body(fig, { ...gripFor(fig, G.grip.r, slant, log), slant });
    const heelAt = (f) => 16 * ((1 + Math.cos(f - rad(290))) / 2) ** 2;
    const foot = (s, f) => { const p = link(f); return b.step(s, { x: G.foot, z: p.z, y: p.y, yaw: 4, tip: p.tilt - G.plate, heel: heelAt(f) }); };
    const handle = (f) => { // рукоять правой руки: рычаг повёрнут на a, низ уходит вперёд — верх назад
      const { lever: a } = link(f), { x, up, ahead, lean: [l, i] } = G.grip, c = Math.cos(a), s = Math.sin(a), t = rad(l) - a;
      return { p: V(-x, G.pivot[0] + up * c + ahead * s, G.pivot[1] - up * s + ahead * c), axis: V(-Math.sin(rad(i)), -Math.cos(t) * Math.cos(rad(i)), -Math.sin(t) * Math.cos(rad(i))), a };
    };
    const [a0, a1] = [Math.min, Math.max].map((m) => m(...Array.from({ length: 72 }, (_, i) => link(i * Math.PI / 36).lever)));
    const notes = [];
    const right = (f) => {
      const sn = Math.sin(f), cs = Math.cos(f), { p, axis, a } = handle(f), back = (a - a0) / (a1 - a0); // 1 — рука у корпуса
      b.pitch = 5; b.yaw = 3.5 * sn; b.roll = 0.8 * cs;
      b.spine = { flexion: [1, 1, 1, 0, 0], rotation: -1.7 * sn, side_bend: -0.16 * cs }; b.neck = { flexion: -2, rotation: 1.6 * sn };
      for (const s of ['r', 'l']) { const k = s === 'r' ? back : 1 - back; Object.assign(b.arm[s], { protraction: lerp(9, -9, k), elevation: lerp(1, -3, k) }); }
      b.hipsAt(V(0.01 * cs, 1.134 + 0.006 * Math.cos(2 * f), 0.045));
      const legs = [foot('r', f), foot('l', f + Math.PI)], pole = V(-0.45, -1, 0.1).lerp(V(-0.4, -0.55, -1), back);
      const r = b.reach('r', (h) => [at(h.hold, p), along(h.dir, axis), elbowTo(h, pole, 160)], { wrist: 0, iters: 60, lim: { hand: [-40, 40] } });
      notes.push({ f, legs, r, back });
      return { at: p, tracks: { turn: [round(cs, 1e5), round(sn, 1e5)], swing: [round(a, 1e5), round(link(f + Math.PI).lever, 1e5)] } };
    };
    b.aimAt('r', handle(0).p.add(V(0, 0, -0.08)), V(-0.4, -1, -0.3), 0);
    const res = turning(b, log, {
      count: 24, turns: 2, from: 90, phases: hold, right, gear: () => [G],
      levels: { quadriceps: 1, gluteal: 0.9, hamstring: 0.6, calves: 0.5, soleus: 0.5, front_deltoids: 0.35, back_deltoids: 0.35, latissimus_dorsi: 0.35, trapezius_middle: 0.35, rhomboids: 0.35, triceps: 0.3, biceps: 0.3 },
    });
    for (const d of [0, 45, 90, 135, 180, 225, 270, 315]) {
      const r = right(rad(d)), n = notes.at(-1), h = b.hand('r'), w = h.world, hip = b.joint('thigh_r', w), knee = b.joint('shin_r', w), an = b.joint('foot_r', w);
      log(`φ ${String(d).padStart(3)}: бедро ${deg(Math.atan2(knee.z - hip.z, hip.y - knee.y)).toFixed(0)}°, колено ${n.legs[0].knee.toFixed(0)}° (не достаёт ${n.legs[0].miss.toFixed(0)}), голеностоп ${an.toArray().map(cm).join(' ')}, рукоять ${r.at.toArray().map(cm).join(' ')}, плечо ${h.shoulder.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, ошибка ${n.r.error.toFixed(1)}, ${b.text()}, цт z ${cm(b.com([], w).z)}`);
    }
    return res;
  },

  // Педали ходят вверх и вниз на параллельных рычагах: пока одна нога нажимает, другая поднимается
  'stair-climber': (fig, log) => {
    const G = {
      kind: 'stepper', hinge: [0.265, 0.69], arm: 0.42, gap: 0.062, pedal: [0.025, 0.255], foot: 0.11,
      rail: { x: 0.31, front: [1.2, 0.6], back: [0.96, -0.18], r: 0.0175 },
    };
    const top = Math.asin(0.1 / G.arm), slant = 10, b = new Body(fig, { ...gripFor(fig, G.rail.r, slant, log), slant });
    const beta = (f) => top * Math.cos(f); // угол рычагов: + — педаль вверху
    const plate = (f) => ({ y: G.hinge[0] + G.arm * Math.sin(beta(f)) + G.pedal[0], z: G.hinge[1] - G.arm * Math.cos(beta(f)) - G.pedal[1] });
    const heelAt = (f) => 12 * ((1 + Math.cos(f)) / 2) ** 2; // наверху пятка чуть отходит от педали
    const foot = (s, f) => b.step(s, { x: G.foot, ...plate(f), yaw: 5, heel: heelAt(f) });
    const [[yf, zf], [yb, zb]] = [G.rail.front, G.rail.back], slope = Math.atan2(yf - yb, zf - zb), zh = 0.18;
    const p = V(-G.rail.x, yb + (zh - zb) * Math.tan(slope), zh), axis = V(0, -Math.sin(slope), -Math.cos(slope)), pole = V(-0.5, -0.3, -1);
    const notes = [];
    const right = (f) => {
      const sn = Math.sin(f), cs = Math.cos(f);
      b.pitch = 7; b.yaw = 2 * cs; b.roll = 1.5 * cs;
      b.spine = { flexion: [1, 1, 0, 0, 0], rotation: -0.4 * cs, side_bend: -0.3 * cs }; b.neck = { flexion: -2.5 };
      for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: 0, elevation: -3 });
      b.hipsAt(V(-0.014 * sn, 1.055 + 0.005 * Math.cos(2 * f), 0));
      const legs = [foot('r', f), foot('l', f + Math.PI)];
      const r = b.reach('r', (h) => [at(h.hold, p), along(h.dir, axis), elbowTo(h, pole, 160)], { wrist: 0, iters: 60, lim: { hand: [-40, 40] } });
      notes.push({ f, legs, r });
      return { at: p, tracks: { step: [round(beta(f), 1e5), round(beta(f + Math.PI), 1e5)] } };
    };
    b.aimAt('r', p.clone().add(V(0, 0.06, -0.04)), pole, 0);
    const res = turning(b, log, {
      count: 24, turns: 2, from: 180, phases: press, right, gear: () => [G], // начало: правая педаль внизу, левая вверху — сбоку видны обе ноги
      levels: { gluteal: 1, quadriceps: 1, calves: 0.6, soleus: 0.6, hamstring: 0.45 },
    });
    for (const d of [0, 45, 90, 135, 180, 225, 270, 315]) {
      const r = right(rad(d)), n = notes.at(-1), h = b.hand('r'), w = h.world, hip = b.joint('thigh_r', w), knee = b.joint('shin_r', w), an = b.joint('foot_r', w);
      const thigh = deg(Math.atan2(knee.z - hip.z, hip.y - knee.y)), shin = deg(Math.atan2(knee.z - an.z, knee.y - an.y));
      log(`φ ${String(d).padStart(3)}: бедро ${thigh.toFixed(0)}°, колено ${n.legs[0].knee.toFixed(0)}° (не достаёт ${n.legs[0].miss.toFixed(0)}; ${knee.toArray().map(cm).join(' ')}), голень ${shin.toFixed(0)}°, стопа к голени ${(shin - heelAt(rad(d))).toFixed(0)}°, голеностоп ${an.toArray().map(cm).join(' ')}, рукоять ${r.at.toArray().map(cm).join(' ')}, плечо ${h.shoulder.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, ошибка ${n.r.error.toFixed(1)}, ${b.text()}, цт ${b.com([], w).toArray().map(cm).join(' ')}`);
    }
    return res;
  },
};
