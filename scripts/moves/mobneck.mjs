// Шея, запястья, плечи: растяжка и подвижность.
import { V, lerp, round } from './lib/kit.mjs';
import { Body } from './lib/body.mjs';
import { stand } from './lib/base.mjs';
import { skull } from './lib/neck-skull.mjs';
import { tangent } from './lib/neck-hands.mjs';
import { behindBack, hold, loose, mix, onHead, stretch } from './lib/neck3.mjs';
import { akimbo } from './lib/still-glutes.mjs';
import { glide, head, lean, orbit, tipsOn, track } from './lib/mobneck.mjs';

const upright = (fig, log) => stand(new Body(fig), { feet: { x: 0.11, z: 0, yaw: 9 }, hip: 0.872 }, log);
const ALL = { sternocleidomastoid: 1, splenius: 0.8, semispinalis_capitis: 0.7, scalenes: 0.6, trapezius_upper: 0.5, levator_scapulae: 0.4 };

export const moves = {
  // Стоя: два пальца на подбородке ведут голову ровно назад, взгляд остаётся на месте
  'n1122': (fig, log) => {
    const S = skull(fig), b = upright(fig, log), OUT = [12, 3, -15], IN = [-12, -2, 17];
    const rhythm = track([{ id: 'hold', dur: 3.2, k: [1, 1] }, { id: 'down', dur: 1.5, k: [1, 0] }, { id: 'touch', dur: 0.6, k: [0, 0] }, { id: 'up', dur: 1.7, k: [0, 1] }]);
    const held = tipsOn(fig, S, { at: S.at(0, -0.044), dir: V(0.62, 0.68, -0.3) }, log);
    return head(b, log, {
      arms: [onHead(b, S, 'r', { held, pole: V(-0.7, -1, 0.3), start: 60, wrist: 20, girdle: { protraction: 4, elevation: 0 } }, log), loose(b, 'l')],
      rhythm, angles: (t) => { const k = rhythm.value(t); return { neck: { flexion: OUT.map((v, i) => lerp(v, IN[i], k)) }, spine: { flexion: [0, 0, 0, lerp(1, -1, k), lerp(3, -2, k)] } }; },
      levels: { neck: 1, sternocleidomastoid: 0.6, splenius: 0.6, semispinalis_capitis: 0.6 },
    });
  },

  // Стоя: грудь — левое плечо — назад — правое плечо — грудь. Картинка — голова у левого плеча
  'n1130': (fig, log) => {
    const b = upright(fig, log), T = 8.4, r = (v) => round(v), rhythm = { total: T, u: () => 1, phases: [{ id: 'up', from: 0, to: r(T / 2) }, { id: 'down', from: r(T / 2), to: T }] };
    return head(b, log, { arms: [loose(b, 'r'), loose(b, 'l')], rhythm, angles: (t) => lean(-(80 + (t / T) * 360)), levels: ALL });
  },

  // Стоя, кисти на поясе: самый большой круг — подбородок по ключице к плечу, взгляд вверх через плечо, лицо вверх и так же с другой стороны.
  // Один круг вправо, один влево. Картинка — лицо смотрит вверх через правое плечо
  'n1584': (fig, log) => {
    const b = upright(fig, log), C = 7, T = 2 * C, r = (v) => round(v);
    akimbo(b, log);
    let at = 0; while (glide(at / C) < 118 / 360) at += 0.01;
    const half = C / 2, cuts = [[at, half, 'up', 'r'], [half, C, 'down', 'r'], [C, C + half, 'up', 'l'], [C + half, T, 'down', 'l'], [T, T + at, 'up', 'r']];
    const rhythm = { total: T, u: () => 1, phases: cuts.map(([a, z, id, side]) => ({ id, side, from: r(a - at), to: r(z - at) })) };
    const angle = (t) => { const x = (((t + at) % T) + T) % T; return x < C ? 360 * glide(x / C) : -360 * glide((x - C) / C); };
    return head(b, log, { rhythm, angles: (t) => orbit(angle(t)), levels: ALL });
  },

  // Стоя: голова повёрнута влево и наклонена, левая ладонь на затылке держит её, правая рука за спиной
  'n1128': (fig, log) => {
    const S = skull(fig), b = upright(fig, log);
    const neck = (u) => ({ neck: { rotation: mix([[14, 14, 14], [15, 15, 14]], u), flexion: mix([[0, 0, 0], [13, 12, 10]], u), side_bend: mix([[0, 0, 0], [3, 3, 2]], u) }, spine: { flexion: mix([[0, 0, 0, 0, 0], [0, 0, 0, 1, 3]], u) } });
    return stretch(b, S, log, {
      neck, arms: [
        onHead(b, S, 'l', { at: S.at(146, 0.085), dir: tangent(146, 76), spread: [-2, -0.5, 1, 2], pole: [V(-1, 0.1, 0.5), V(-1, 0.15, 0.35)], wrist: -20, girdle: { elevation: 7, protraction: [0, 4] } }, log),
        behindBack(b, 'r', { girdle: { elevation: [-2, -6] } }, log),
      ], levels: { 'levator_scapulae@r': 1, 'trapezius_upper@r': 0.7, 'splenius@r': 0.7 }, gear: [], rhythm: hold(1.8, 1.8),
    });
  },
};
