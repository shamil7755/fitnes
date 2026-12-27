// Шея, запястья, плечи: растяжка и подвижность.
import { V, lerp, round, tempo } from './lib/kit.mjs';
import { Body, Y, cm } from './lib/body.mjs';
import { square, stand } from './lib/base.mjs';
import { cycle } from './lib/cycle.mjs';
import { dress, openHand } from './lib/hands.mjs';
import { MAT, allFours, breath, elbowBack, palmDown, shape, shinDown } from './lib/yoga-floor.mjs';
import { FLAT } from './lib/quadruped.mjs';
import { lay, touch } from './lib/stretch-touch.mjs';
import { STANCE } from './biceps.mjs';
import { gymBridge, wallTurn } from './lib/mobneck-floor.mjs';
import { behindBar, pronePull, sleeper } from './lib/mobneck-shoulders.mjs';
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

  // Правая рука вперёд ладонью вверх, пальцы к полу: левая кисть тянет их к себе и отпускает
  'n1685': (fig, log) => {
    const b = stand(new Body(fig), STANCE, log), dir = V(0.38, -0.2, 1).normalize(), up = square(dir, Y), pole = V(0.8, -1, 0), WRIST = [-38, -72];
    b.neck = { rotation: 4, flexion: 3 };
    b.fingers.r = openHand(fig, { spread: 1, curl: [4, 6, 5] }).fingers;
    Object.assign(b.arm.r, { protraction: 6, elevation: -2 });
    b.setArm('l', { flexion: 60, abduction: 5, elbow: 50, supination: -90 });
    Object.assign(b.arm.l, { protraction: 20, elevation: -2 });
    const arm = (u, t) => {
      const air = -0.4 * breath(t);
      b.spine = { rotation: -3, flexion: [0, 0, 0, air, air] };
      for (let i = 0; i < 2; i++) b.aim('r', { u: dir, m: up, bend: 5, twist: 90 });
      b.arm.r.hand = lerp(WRIST[0], WRIST[1], u);
    };
    arm(1, 0);
    const h = b.hand('r'), mid = b.joint('middle_01_r'), tip = b.joint('middle_03_r'), to = mid.clone().lerp(tip, 0.75).addScaledVector(h.palm, 0.012), across = V(-1, -0.15, 0).addScaledVector(h.palm, h.palm.x);
    const hand = lay(b, 'l', { host: /^(hand|index|middle|ring|little).*_r$/, hold: 'hand_r', to, n: h.palm.clone(), dir: across, pole, wrist: 20, stiff: 1, flex: [20, 25], thumb: [0, 25, 10], near: [0.4, 0.3, 0.3] }, log);
    const pose = (u, t, iters = 40) => { arm(u, t); return touch(b, 'l', hand, { pole, iters }); };
    for (const u of [0, 0.5, 1]) { const r = pose(u, 0, 80); log(`u ${u}: правая кисть ${b.joint('hand_r').toArray().map(cm).join(' ')}, левая: ошибка ${r.error.toFixed(1)}, доворот ${r.tilt.toFixed(0)}°, ${b.text('l')}`); }
    return cycle(b, log, { rhythm: hold(1.6, 1.8), pose: (u, t) => { pose(u, t); }, levels: { 'flexor_carpi_radialis@r': 1, 'palmaris_longus@r': 1, 'flexor_carpi_ulnaris@r': 1, 'flexor_digitorum_superficialis@r': 1, 'pronator_teres@r': 0.6, 'biceps_brachii_long@r': 0.5, 'biceps_brachii_short@r': 0.5 }, gear: () => [] });
  },

  // На четвереньках: ладони прижаты, прямые руки качаются над запястьями вперёд и назад. Картинка — плечи впереди ладоней
  'n1680': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 4 }, log), palm = palmDown(H, { x: 0.19, z: 0.235, yaw: 4 }), spot = shinDown(fig, { x: 0.1, z: -0.235 }), SWAY = [-0.24, 0.23];
    dress(b, H); shape(b, FLAT); b.pitch = 80; b.hipsAt(V(0, 0.47, -0.235));
    const rhythm = tempo([{ id: 'top', dur: 0.4 }, { id: 'down', dur: 2.1 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 2.1 }]);
    const pose = (u, times = 2) => allFours(b, { palm, spot, bend: 4, sway: lerp(SWAY[0], SWAY[1], u), pole: elbowBack(90, 25), times, arm: { rest: (h) => [h.a.deviation * 0.7] } }); // кисть согнута под прямым углом: отклонение и поворот предплечья здесь одно и то же, поэтому отклонение держится у нуля
    b.aimAt('r', palm.p, elbowBack(90, 25), -60); b.mirror('r', ['arm']);
    for (const u of [0.5, 0, 0.25, 0.5, 0.75, 1]) { const r = pose(u, 6), h = b.hand('r'), f = h.wrist.clone().sub(h.elbow); log(`u ${u}: плечи впереди запястий на ${cm(h.shoulder.z - palm.p.z)} см, предплечье от отвеса ${(Math.atan2(-f.z, -f.y) * 180 / Math.PI).toFixed(0)}°, таз ${cm(b.hips().z)}, ошибка ${r.error.toFixed(1)}, доворот ${r.tilt.toFixed(0)}°, колено мимо ${r.legs.off.toFixed(1)} мм, ${b.text()}`); }
    return cycle(b, log, { rhythm, pose: (u) => { pose(u); }, levels: { flexor_carpi_radialis: 1, palmaris_longus: 1, flexor_carpi_ulnaris: 1, flexor_digitorum_superficialis: 1, extensor_digitorum: 0.5, extensor_carpi_radialis_longus: 0.5, extensor_carpi_ulnaris: 0.5, deltoid_anterior: 0.3 }, gear: () => [{ kind: 'mat', ...MAT, z: -0.12 }] });
  },

  // Перекладина за спиной: прямые руки держат её, колени сгибаются, вес тела растягивает плечи спереди
  'n1571': behindBar,
  // На правом боку: левая ладонь мягко опускает правое предплечье к полу, локоть стоит на месте
  'n1449': sleeper,
  // На животе: прямые руки впереди, локти идут к рёбрам, лопатки сводятся
  'n1262': pronePull,
  'n1219': gymBridge,
  'n1600': wallTurn,
};
