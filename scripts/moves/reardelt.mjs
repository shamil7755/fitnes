// Задняя дельта с гантелями и штангой: разводки лёжа на скамье, тяги с локтями в стороны, протяжки, подъёмы рук буквами Y, T, W, L.
import { V, lerp, rad } from './lib/kit.mjs';
import { Body } from './lib/body.mjs';
import { stand } from './lib/base.mjs';
import { onDesk, deskGear } from './lib/chainbench.mjs';
import { KNURL, dumbbells } from './lib/elbow.mjs';
import { gripFor } from './lib/grip.mjs';
import { chestDown } from './lib/raises-chest.mjs';
import { only } from './lib/still-raises.mjs';
import { FLAT, SLIGHT, benchOf, browOn, flat, inTrunk, legOf, onPost, rear } from './lib/reardelt.mjs';
import { fly, road } from './lib/sideraise.mjs';

const held = (fig, log, slant = 8, r = KNURL) => ({ ...gripFor(fig, r, slant, log), slant });
/** Задняя часть плеч работает, середина спины сводит лопатки. */
const REAR = { deltoid_posterior: 1, trapezius_middle: 0.55, rhomboids: 0.5, infraspinatus: 0.4, teres_minor: 0.4 };

/** Разводка: повтор начинается наверху — это кадр для картинки; top — пауза там. */
function flies(b, log, { way = rear(), top = 1, up = 1.4, down = 2, one = false, levels = REAR, kg = 8, begin = 60, gear = [], fit }) {
  return fly(b, log, {
    road: road([{ id: 'up', dur: up, way, a: 0, b: 1 }, { id: 'top', dur: top, way, a: 1 }, { id: 'down', dur: down, way, a: 1, b: 0 }, { id: 'touch', dur: 0.3, way, a: 0 }], up), hang: way(0), lead: [[way, 0, 1]], begin, one, fit,
    levels: one ? only(levels) : levels, gear: (frames) => [...dumbbells(kg, one ? { only: 'r' } : {})(b, frames), ...gear],
  });
}

/** Грудью на горизонтальной скамье: лицо смотрит в пол за её краем. */
function onFlat(fig, log, slant) {
  const b = flat(new Body(fig, held(fig, log, slant)), FLAT, { edge: -0.05, neck: [-4, -4, -4] }, log), z = -0.05 - FLAT.back;
  return { b, bench: benchOf(FLAT, z), post: legOf(FLAT, z) };
}
/** Грудью на скамье с небольшим наклоном: колени на сиденье. */
function onSlight(fig, log) {
  const b = new Body(fig, held(fig, log));
  b.setArms({ flexion: 75, abduction: 6, elbow: 14, supination: -80, protraction: 10 });
  chestDown(b, { ...SLIGHT, rise: 0 }, { over: 0.03, neck: [-5, -5, -5] }, log);
  return { b, bench: benchOf(SLIGHT), post: legOf(SLIGHT) };
}
/** Свободная рука держится за ножку скамьи. */
function holdPost(b, post, log) {
  b.grasp(held(b.fig, null, 18), ['l']);
  onPost(b, { x: post.x, z: post.z, y: post.top - 0.075, start: [-90, -45, 0, 45] }, log);
}

export const moves = {
  // Скамья 30°, носки в полу. Внизу гантели в одну линию, по дороге кисти поворачиваются большими пальцами к голове
  'n595': (fig, log) => {
    const S = { top: 0.41, width: 0.27, thick: 0.07, back: 0.72, seat: 0.36, rise: 4, tilt: 30 }, b = new Body(fig, held(fig, log)), T = inTrunk(S.tilt);
    b.setArms({ flexion: 60, abduction: 6, elbow: 14, supination: -90, protraction: 10 });
    onDesk(b, S, { over: 0.05, neck: [-5, -5, -5], feet: { x: 0.4, yaw: 14, heel: 50, knee: 5 } }, log);
    const feet = T(0, -1, 0), way = rear({ low: T(0.12, 0, -1), out: T(1, 0.02, 0), axis: (k, d, go) => { const f = rad(lerp(0, 98, k)); return go.clone().multiplyScalar(Math.cos(f)).addScaledVector(feet, Math.sin(f)); } });
    return flies(b, log, { way, top: 0.6, up: 1.6, down: 2.2, begin: [-90, -45, 0, 45], gear: [deskGear(S)] });
  },

  // Обе руки, скамья приподнята на 15°
  'n233': (fig, log) => { const { b, bench } = onSlight(fig, log); return flies(b, log, { gear: [bench] }); },

  // Одна рука, другая держится за ножку скамьи
  'n231': (fig, log) => {
    const { b, bench, post } = onSlight(fig, log);
    holdPost(b, post, log);
    return flies(b, log, { one: true, gear: [bench] });
  },

  // Скамья горизонтальная и высокая
  'n457': (fig, log) => { const { b, bench } = onFlat(fig, log); return flies(b, log, { gear: [bench] }); },

  'n455': (fig, log) => {
    const { b, bench, post } = onFlat(fig, log);
    holdPost(b, post, log);
    return flies(b, log, { one: true, gear: [bench] });
  },

  // Стоя, корпус параллелен полу, лоб касается верхнего края спинки
  'n80': (fig, log) => {
    const b = new Body(fig, held(fig, log)), load = V(0, 0.4, 0.3);
    b.setArms({ flexion: 78, elbow: 14, supination: -80 });
    for (let i = 0; i < 3; i++) { stand(b, { feet: { x: 0.14, z: 0, yaw: 10 }, hip: 0.825, lean: 83, spine: [0, 0, -1, -1, -1], neck: [-3, -3, -3], load: [[0.12, load]] }, i > 1 ? log : null); load.z = b.joint('upper_arm_r').z; }
    const bench = browOn(b, { top: 0.42, width: 0.27, thick: 0.07, tilt: 45, seat: 0.36, rise: 4 }, {}, log);
    return flies(b, log, { levels: { ...REAR, lower_back: 0.3, hamstring: 0.2 }, gear: [bench] });
  },
};
