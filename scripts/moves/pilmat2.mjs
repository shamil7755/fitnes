// Пилатес на коврике, вторая часть: на боку, на коленях, на животе и стоя.
import { V, lerp, tempo } from './lib/kit.mjs';
import { Body, cm, xyz } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { bothWays } from './lib/breath-circles.mjs';
import { pace } from './lib/pilates2-mat.mjs';
import { floorText, legAlong, legDown, lieOnArm, matGear, palmAhead, ray } from './lib/sidelying.mjs';
import { around, bisect, feetApart, legsApart, pageArm, sweep, together, waistText } from './lib/pilmat2-side.mjs';

const RAD = Math.PI / 180;

export const moves = {
  // ---------- лёжа на боку ----------
  // Прямые ноги сомкнуты и вместе приподнимаются над ковриком; внизу до него не доходят, таз и корпус стоят
  'n100243': (fig, log) => {
    const b = new Body(fig), legs = together(b);
    lieOnArm(b, { legs: () => legs(0), reach: 10, bend: 16 }, log);
    const put = palmAhead(b, {}, log), foot = b.patch('нижняя нога целиком', /^(shin(_ease\d)?|foot|toes)_l$/), gap = () => { const P = b.surface(foot); let m = Infinity; for (let i = 1; i < P.length; i += 3) m = Math.min(m, P[i]); return m - 0.012; };
    const low = bisect((a) => { legs(a); return gap() - 0.028; }, -4, 6), high = low + 15.5;
    for (const u of [0, 0.5, 1]) { const less = legs(lerp(low, high, u)); log(`${u}: нижняя нога под ${lerp(low, high, u).toFixed(1)}°, верхняя на ${less.toFixed(1)}° ниже, над ковриком ${cm(gap())} см, голеностопы ${xyz(b.joint('foot_l'))} | ${xyz(b.joint('foot_r'))}, между стопами ${feetApart(b)} мм, просвет под талией ${waistText(b)} мм; ${floorText(b)}`); }
    return cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: 0.7 }, { id: 'down', dur: 2 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.6 }]),
      levels: { 'external_oblique@r': 1, 'internal_oblique@r': 1, rectus_abdominis: 0.8, 'external_oblique@l': 0.6, 'internal_oblique@l': 0.6, 'adductor_magnus@l': 1, 'adductor_longus@l': 1, 'adductor_brevis@l': 1, 'gracilis@l': 1, 'adductor_magnus@r': 0.8, 'adductor_longus@r': 0.8, 'gracilis@r': 0.8, 'gluteus_medius@r': 0.6, 'gluteus_minimus@r': 0.6, 'quadratus_lumborum@r': 0.35 },
      pose: (u) => { legs(lerp(low, high, u)); put(); }, gear: () => [matGear(0.1, 2.02)],
    });
  },

  // Верхняя нога на высоте таза рисует стопой небольшие круги: два вперёд, два обратно; таз не качается
  'n100252': (fig, log) => {
    const b = new Body(fig), low = () => legDown(b, { ahead: 2, bend: 2, foot: -14 }), SIZE = 7.2, MID = { ahead: 2, up: 7 };
    // a: 0 — нога впереди, 90 — выше всего, 180 — позади, 270 — ниже всего
    const circle = (a) => { const x = MID.ahead + SIZE * Math.cos(a * RAD); return legAlong(b, 'r', { dir: ray(x, MID.up + SIZE * Math.sin(a * RAD)), bend: 3, foot: -34, turn: 6, pole: ray(x + 90) }); };
    lieOnArm(b, { legs: () => { low(); circle(90); } }, log);
    const put = palmAhead(b, {}, log), { rhythm, angle } = bothWays({ turns: 2, each: 1.75, rest: 0.3, ramp: 0.16 });
    for (const a of [90, 180, 270, 0]) { circle(a); log(`${a}°: стопа ${xyz(b.joint('foot_r'))}, до нижней ноги ${legsApart(b)} мм; ${floorText(b)}`); }
    log(`просвет под талией ${waistText(b)} мм`);
    return cycle(b, log, {
      rhythm, levels: { 'gluteus_medius@r': 1, 'gluteus_minimus@r': 1, 'gluteus_maximus@r': 0.8, 'tensor_fasciae_latae@r': 0.5, 'piriformis@r': 0.5, 'deep_hip_rotators@r': 0.5, 'obliques@l': 0.25 },
      pose: (_, t) => { circle(90 + angle(t)); put(); }, gear: () => [matGear(0.12, 2)],
    });
  },

  // Верхняя нога «крутит педаль» на высоте таза: прямая вперёд, согнулась, согнутая ушла назад, выпрямилась позади
  'n100253': (fig, log) => {
    const b = new Body(fig), low = () => legDown(b, { ahead: 8, bend: 3, foot: -16 });
    const P = [{ id: 'down', dur: 1.7 }, { id: 'touch', dur: 0.95 }, { id: 'up', dur: 1.8 }, { id: 'hold', dur: 0.95 }], rhythm = pace(P), T = rhythm.total, [t1, t2, t3] = rhythm.phases.slice(1).map((p) => p.from);
    // t = 0 — колено согнуто впереди; дальше бедро уходит назад, пятка идёт к ягодице, нога выпрямляется и прямой возвращается вперёд
    const hip = around([[0, 73], [t1, -10], [t2, -15], [t3, 66]], T), knee = around([[0, 92], [t1 * 0.75, 116], [t2, 3], [t3 - 0.15, 3]], T), foot = around([[0, -26], [t1, -40], [t2, -44], [t3 - 0.4, -8]], T);
    const pedal = (t) => sweep(b, { ahead: hip(t), knee: knee(t), up: 1.5, foot: foot(t) });
    lieOnArm(b, { legs: () => { low(); pedal(0); } }, log);
    const put = palmAhead(b, {}, log);
    for (let i = 0; i < 9; i++) { const t = (i * T) / 9; pedal(t); log(`${t.toFixed(2)} с: бедро ${hip(t).toFixed(0)}°, колено ${knee(t).toFixed(0)}° ${xyz(b.joint('shin_r'))}, стопа ${xyz(b.joint('foot_r'))}, до нижней ноги ${legsApart(b)} мм`); }
    log(`просвет под талией ${waistText(b)} мм`);
    return cycle(b, log, {
      rhythm, levels: { 'gluteus_maximus@r': 1, 'gluteus_medius@r': 1, 'gluteus_minimus@r': 0.8, 'hamstring@r': 0.35, 'iliacus@r': 0.35, 'psoas_major@r': 0.35, 'rectus_femoris@r': 0.35, 'obliques@l': 0.25 },
      pose: (_, t) => { pedal(t); put(); }, gear: () => [matGear(0.12, 2)],
    });
  },

  // Колени согнуты и лежат на месте; верхняя рука, как страница, раскрывается в другую сторону, грудь и взгляд идут за ней
  'n100269': (fig, log) => {
    const b = new Body(fig), P = pageArm(b, {}, log);
    return cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: 0.8 }, { id: 'down', dur: 2.7 }, { id: 'touch', dur: 0.5 }, { id: 'up', dur: 2.7 }]),
      levels: { chest: 1, rhomboids: 0.6, trapezius_middle: 0.6, external_oblique: 0.5, 'deltoid_posterior@r': 0.5 },
      pose: (u) => void P.pose(u), gear: () => [{ ...matGear(0.05, 1.75), width: 1.2 }, P.pillow],
    });
  },
};
