// Сидя со скрещёнными голенями: стопы лежат наружным краем на коврике, каждая — под чужой голенью, ноги друг в друга не заходят.
import * as THREE from 'three';
import { V } from './kit.mjs';
import { SIDES, Y, spin } from './body.mjs';

/**
 * Ноги удобной посадки. Правая голень впереди левой; ankle — где голеностоп (x — за середину), knee — насколько колено приподнято (y направления pole),
 * foot — стопа: [носок от себя, подошва внутрь, голень повёрнута внутрь], °. Возвращает legs() — для sit() из still-yogab.mjs: таз — над z = 0, лицом к +z.
 */
export function easySeat(b, { r = { ankle: [0.046, 0.046, 0.343], knee: 0.265, foot: [-42, 31, 23] }, l = { ankle: [0.043, 0.042, 0.225], knee: 0.28, foot: [-47, 32, 20] } } = {}) {
  const own = SIDES.map((s) => {
    const { ankle: [x, y, z], knee, foot: [flex, inv, turn] } = s === 'r' ? r : l, m = s === 'r' ? 1 : -1;
    return { s, p: V(m * x, y, z), pole: V(-m, knee, 0.45), foot: spin(Y, m * turn).multiply(b.rig.compose(b.id('foot_' + s), { dorsiflexion: flex, inversion: inv }).normalize()) };
  });
  return () => own.map(({ s, p, pole, foot }) => { const k = b.legTo(s, { p, q: new THREE.Quaternion(), pole }); b.leg[s].foot = { quat: foot.clone() }; b.leg[s].toes = {}; return k; });
}
