// Тренажёры для ног с блинами: жим ногами, подъём на носки в нём же, гакк-приседания.
import { lerp, round, tempo } from './lib/kit.mjs';
import { cm } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { HACK, PRESS, angle, atBend, evenly, propped, reclined } from './lib/legs-sled.mjs';

/** Жим: начинается внизу, с согнутых ног. */
const PUSH = [{ id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.4 }, { id: 'top', dur: 0.35 }, { id: 'down', dur: 2.1 }];
/** Начинается в конце усилия. */
const FROM_TOP = [{ id: 'top', dur: 0.5 }, { id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.25 }, { id: 'up', dur: 1.2 }];
const LEGS = { quadriceps: 1, gluteus_maximus: 0.55, adductor_magnus: 0.4, hamstring: 0.25, soleus: 0.25 };

/** Где ездит каретка в жиме: внизу колени согнуты на 93°, наверху не выпрямлены до конца. */
function press(fig, log) {
  const t = reclined(fig, log), { b } = t;
  const put = (r) => { const q = t.foot(r), l = b.step('r', { x: 0.15, z: q.z, y: q.y, yaw: 12, tip: t.tip }); b.mirror('r', ['leg']); return l.knee; };
  return { ...t, put, low: atBend(put, 93, 0.3, 0.95), high: atBend(put, 10, 0.3, 0.95) };
}
const legs = (b, log, name) => {
  const w = b.world(), [H, K, A, S] = ['thigh_r', 'shin_r', 'foot_r', 'upper_arm_r'].map((n) => b.joint(n, w)), f = angle(A, b.joint('toes_r', w));
  log(`${name}: бедро ${angle(H, K).toFixed(0)}°, голень ${angle(A, K).toFixed(0)}°, между бедром и корпусом ${(angle(H, S) - angle(H, K)).toFixed(0)}°, стопа ${f.toFixed(0)}°, колено ${K.toArray().map(cm).join(' ')}, голеностоп ${A.toArray().map(cm).join(' ')}`);
};

export const moves = {
  // Платформа едет по наклонным направляющим; таз и поясница не отрываются от подушек
  'leg-press': (fig, log) => {
    const { b, put, low, high, bar, P, gear } = press(fig, log), way = evenly(put, low, high);
    for (const [r, name] of [[low, 'внизу'], [high, 'наверху']]) { const k = put(r); legs(b, log, `${name}: колено ${k.toFixed(0)}°`); }
    log(`ход каретки ${cm(high - low)} см`);
    return cycle(b, log, {
      rhythm: tempo(PUSH), levels: LEGS, gear: () => gear(low, high + 0.08),
      pose: (w) => { const r = way(w), c = bar(r); put(r); return { at: { r: P }, tracks: { bar: [round(c.y), round(c.z)] } }; },
    });
  },

  // Тот же тренажёр: ноги почти прямые, на нижнем крае платформы только носки; колени не двигаются
  'leg-press-calf-raise': (fig, log) => {
    const { b, foot, tip, bar, P, gear, low, high } = press(fig, log);
    const down = PRESS.up - PRESS.high / 2 - 0.09; // голеностоп ниже края: на платформе остаётся подушечка стопы
    const put = (r, heel) => { const q = foot(r, down), l = b.step('r', { x: 0.115, z: q.z, y: q.y, yaw: 6, tip, heel }); b.mirror('r', ['leg']); return l.knee; };
    const ride = (heel) => atBend((r) => put(r, heel), 9, 0.4, 1.2);
    const lift = [-20, 34], r0 = ride(lift[0]), r1 = ride(lift[1]);
    for (const [h, r, name] of [[lift[0], r0, 'пятки внизу'], [lift[1], r1, 'пятки наверху']]) { put(r, h); legs(b, log, name); }
    log(`ход каретки ${cm(r1 - r0)} см, в жиме она доходит до ${cm(high - r0)} см от нижнего места`);
    return cycle(b, log, {
      rhythm: tempo(FROM_TOP), levels: { gastrocnemius_medial: 1, gastrocnemius_lateral: 1, soleus: 0.7 }, gear: () => gear(low, high + 0.08),
      pose: (w) => { const h = lerp(lift[0], lift[1], w) + 1e-6, r = ride(h), c = bar(r); put(r, h); return { at: { r: P }, tracks: { bar: [round(c.y), round(c.z)] } }; },
    });
  },

  // Спина лежит на каретке, стопы — на неподвижной платформе перед ней; каретка едет по наклонным направляющим
  'hack-squat': (fig, log) => {
    const { b, put, bar, P, gear } = propped(fig, log), low = atBend(put, HACK.bend, -0.15, 0.6), high = atBend(put, 10, -0.15, 0.6), way = evenly(put, low, high);
    for (const [r, name] of [[low, 'внизу'], [high, 'наверху']]) { const k = put(r); legs(b, log, `${name}: колено ${k.toFixed(0)}°`); }
    log(`ход каретки ${cm(high - low)} см`);
    return cycle(b, log, {
      rhythm: tempo(PUSH), levels: LEGS, gear: () => gear(low, high),
      pose: (w) => { const r = way(w), c = bar(r); put(r); return { at: { r: P(r) }, tracks: { bar: [round(c.y), round(c.z)] } }; },
    });
  },
};
