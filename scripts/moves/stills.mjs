// Упражнения только с неподвижной картинкой: одна поза, без движения. Картинки — node scripts/moves/still.mjs <id …>
// Позу рассчитывают те же помощники, что и анимации; в приложении у них своя запись — src/body/stills.ts.
import { V, rad, tempo } from './lib/kit.mjs';
import { Body, along, cm, facing } from './lib/body.mjs';
import { onBench, square } from './lib/base.mjs';
import { cycle } from './lib/cycle.mjs';
import { KNURL } from './lib/elbow.mjs';
import { cup, dress } from './lib/hands.mjs';
import { solveMove as crossover } from './crossover.mjs';

const ONE = tempo([{ id: 'hold', dur: 0.2 }]);

/** Одна рука из одного положения, другая — из второго: кадры a и b готового движения с одинаковым корпусом. */
const mix = (fig, a, b) => ({ ...a, q: a.q.map((q, i) => (fig.rig.joints[i].name.endsWith('_l') ? b : a).q[i].clone()) });

export const moves = {
  // Поперёк скамьи: на ней только лопатки, таз на весу чуть ниже, прямые руки с гантелью уходят за голову
  'dumbbell-pullover-straight': (fig, log) => {
    const top = 0.43, b = new Body(fig), C = cup(fig, { spread: 0, curl: [0, 26, 18] }, log);
    dress(b, C);
    onBench(b, { bench: { top, width: 0.29 }, sink: { hips: 0.03, back: 0.012, head: 0, foot: 0.002 }, spine: [-2, -3, -3, -2, 0], feet: { x: 0.17, z: 0.83, yaw: 12 } }, log);
    b.neck.flexion = -6; // голова чуть свисает за край
    for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: 0, elevation: 10 });
    const up = rad(28), u = V(-0.05, Math.sin(up), -Math.cos(up)).normalize(), bend = 10, w = V(0, Math.sin(up), -Math.cos(up)), back = V(0, -Math.cos(up), -Math.sin(up));
    b.aim('r', { u, m: square(u, V(0.25, 1, 0)), bend, twist: -80 });
    const pose = () => {
      const { q, from } = C.place(w, back);
      const r = b.reach('r', (h) => [along(h.elbow.clone().sub(h.shoulder).normalize(), u, 40), h.a.elbow - bend, (h.wrist.x - from.x) * 1000, facing(h.m, q, 10)], { stiff: 0.1, lim: { hand: [-105, 60] } });
      const tilt = b.plant('r', q);
      b.mirror('r', ['arm']);
      return { tracks: { bell: C.track(b.hand('r').wrist.sub(from), w) }, r, tilt };
    };
    const { r, tilt } = pose(), h = b.hand('r');
    log(`локоть ${h.elbow.toArray().map(cm).join(' ')}, кисть ${h.wrist.toArray().map(cm).join(' ')}, ошибка ${r.error.toFixed(1)}, кисть довёрнута на ${tilt.toFixed(0)}°, ${b.text()}`);
    return cycle(b, log, {
      rhythm: ONE, pose, levels: { chest: 1, lats: 0.5, triceps: 0.35 },
      gear: () => [{ kind: 'dumbbell', kg: 16, r: KNURL }, { kind: 'bench', top, width: 0.29, length: 1.2, thick: 0.075, from: -0.6, alone: true, at: [0, 0.03, 90] }],
    });
  },

  // Левая рука держит рукоять перед собой, правая отведена в сторону
  'one-arm-crossover': (fig, log) => {
    const res = crossover(fig, log), us = res.frames.map((_, i) => res.tempo.u(i / 15)), open = us.indexOf(Math.min(...us)), shut = us.indexOf(Math.max(...us)), G = res.extra.grip;
    const one = mix(fig, res.frames[open], res.frames[shut]), L = Object.fromEntries(Object.entries(res.extra.levels).map(([k, v]) => [k + '@r', v]));
    return { ...res, frames: [one, one, one], tempo: ONE, extra: { ...res.extra, grip: Array(3).fill(G[open]), gripL: Array(3).fill(G[shut]), levels: L } };
  },
};
