// Домашние упражнения с утяжелителями: манжеты на лодыжках, нога, которая в покое лежит на мешочках с песком, разгибание голени на стуле.
import * as THREE from 'three';
import { V, deg, lerp, rad, round } from './kit.mjs';
import { SIDES, Y, cm } from './body.mjs';
import { cuffOn } from './kick-cuff.mjs';
import { onLap } from './neck3.mjs';
import { sit } from './base.mjs';

/**
 * Утяжелители (снаряд ankleweights из src/body/gear/womfree.ts): sides — на каких ногах, up — середина пояса над голеностопным суставом, high — его высота,
 * thick — толщина мешочков, kg — вес одного. worlds — несколько поз: форма ноги под поясом чуть меняется вместе со стопой, пояс облегает её во всех.
 * Возвращает снаряд, его пути по кадрам tracks(world) и low(s, world) — самую низкую точку мешочков, м.
 */
export function weights(fig, worlds, { sides = SIDES, up = 0.088, high = 0.1, thick = 0.021, kg = 1 } = {}, log) {
  const cuffs = sides.map((side) => ({ side, c: cuffOn(fig, worlds, { side, up, high, rows: 5, cols: 24 }) })), v = V(0, 0, 0), q = new THREE.Quaternion();
  log?.(`утяжелители: форма ноги под поясом меняется на ${(Math.max(...cuffs.map(({ c }) => c.spread)) * 1000).toFixed(1)} мм`);
  return {
    gear: { kind: 'ankleweights', cuffs: cuffs.map(({ side, c }) => ({ side, skin: c.gear.skin })), high, thick, kg },
    tracks: (w) => Object.fromEntries(cuffs.map(({ side, c }) => [side === 'r' ? 'weightR' : 'weightL', c.track(w)])),
    low(s, w) {
      const { c } = cuffs.find(({ side }) => side === s), t = c.track(w), skin = c.gear.skin, out = s === 'r' ? -1 : 1;
      let y = Infinity;
      q.set(t[3], t[4], t[5], t[6]);
      // мешочки к краям пояса сходят на нет: по высоте берётся их средняя часть
      for (const k of [-0.36, 0, 0.36]) skin[Math.round((k + 0.5) * (skin.length - 1))].forEach((r, i, row) => { const a = i / row.length * 2 * Math.PI, R = r + thick; y = Math.min(y, v.set(out * R * Math.sin(a), k * high, R * Math.cos(a)).applyQuaternion(q).y + t[1]); });
      return y;
    },
  };
}

/**
 * Сесть на обычный стул (снаряд neckchair): спина прямая и касается спинки, ладони лежат на бёдрах. chair — размеры стула (где он стоит, считается здесь),
 * deep — глубина сиденья, feet — стопы (см. Body.step), palms — для onLap из neck3.mjs. Возвращает готовый стул.
 */
export function onChair(b, log, { chair, deep = 0.42, feet, lean = -8, spine = [1, 1, 1, 1, 0], neck = 1.5, press = 0.004, sink = 0.028, palms = {} }) {
  const back = b.patch('спина у спинки', /^(spine|scapula)/, (p, n) => n[2] < -0.3), foot = chair.top - chair.thick - 0.011, slope = 0.075 / (chair.back - foot), low = chair.back - 0.17;
  let from = -0.17;
  for (let i = 0; i < 3; i++) {
    sit(b, { top: chair.top, lean, spine, neck, feet, seat: [from, from + deep], half: chair.half - 0.01, sink });
    const P = b.surface(back);
    let m = Infinity; // спинка наклонена: её передняя сторона на высоте y — в z = from − 0.03 + (верх − y)·slope
    for (let k = 0; k < P.length; k += 3) if (P[k + 1] > low && P[k + 1] < chair.back && Math.abs(P[k]) < chair.half - 0.02) m = Math.min(m, P[k + 2] + 0.03 - (chair.back - P[k + 1] + 0.01) * slope);
    from = m + press;
  }
  sit(b, { top: chair.top, lean, spine, neck, feet, seat: [from, from + deep], half: chair.half - 0.01, sink }, log);
  const hands = SIDES.map((s) => onLap(b, s, palms, log));
  for (const h of hands) h.start(0);
  for (const h of hands) h.put(0, 80);
  log(`на стуле: сиденье от ${from.toFixed(3)} до ${(from + deep).toFixed(3)}, ладони на бёдрах мимо на ${hands.map((h) => h.state.miss.toFixed(1)).join(' и ')} мм, ${b.text()}`);
  return { ...chair, from: round(from), to: round(from + deep) };
}

/** Прямая нога лежит на боку: голеностоп опускается, пока мешочки утяжелителя не лягут на коврик. put(a) ставит ногу под углом a к полу, low() — самая низкая точка. */
export function settle(put, low, floor, a = 0, sink = 0.004) {
  for (let i = 0; i < 8; i++) { put(a); a -= deg((low() - floor + sink) / 0.74); }
  put(a);
  return a;
}
export { Y, cm, deg, lerp, rad, round };
