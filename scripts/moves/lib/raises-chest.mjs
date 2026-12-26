// Лечь грудью на наклонную скамью, развёрнутую верхним краем вперёд: колени на сиденье, руки свободно висят.
import { V, rad } from './kit.mjs';
import { cm } from './body.mjs';
import { kneeling } from './base.mjs';
import { root } from './solve.mjs';

/**
 * bench — размеры скамьи { top, width, tilt, back, rise }, место сгиба подушек — в z = 0. over — на сколько плечевые суставы выше верхнего края спинки (вдоль неё).
 * Наклон таза подбирается так, чтобы грудь и живот были прижаты одинаково, на sink. Правая рука должна уже висеть: от неё зависит место плеч.
 */
export function chestDown(b, bench, { over = 0, sink = 0.014, spine = 0, neck = 0, knee = 0.082 } = {}, log) {
  const a = rad(bench.tilt), up = V(0, Math.cos(a), -Math.sin(a)), along = V(0, Math.sin(a), Math.cos(a)), hinge = V(0, bench.top, 0), edge = hinge.clone().addScaledVector(along, bench.back);
  const front = b.patch('chestDown', /^(pelvis|spine|scapula|clavicle)/, (p, n) => n[2] > 0.2 && Math.abs(p[0]) < bench.width / 2);
  const gap = (from, to) => { // просвет между телом и подушкой на отрезке от from до to ниже плеч
    const P = b.surface(front), s = b.joint('upper_arm_r').dot(along), e = edge.dot(up);
    let low = Infinity;
    for (let i = 0; i < P.length; i += 3) { const d = s - P[i + 1] * along.y - P[i + 2] * along.z; if (d > Math.max(from, over) && d < Math.min(to, over + bench.back)) low = Math.min(low, P[i + 1] * up.y + P[i + 2] * up.z - e); }
    return low;
  };
  const lay = (lean) => {
    b.pitch = 90 - bench.tilt + lean;
    for (let i = 0; i < 3; i++) { b.shift.addScaledVector(along, over - b.joint('upper_arm_r').sub(edge).dot(along)); b.shift.addScaledVector(up, -sink - gap(0, 1)); }
  };
  b.spine = { ...b.spine, flexion: spine }; b.neck = { ...b.neck, flexion: neck };
  lay(root((v) => { lay(v); return (gap(0, 0.27) - gap(0.33, 0.5)) * 100; }, 0, 3, 1e-3, 12));
  // колено лежит на сиденье, голень — вдоль него, стопа свисает за край
  const r = rad(bench.rise), n = V(0, Math.cos(r), Math.sin(r)), back = V(0, Math.sin(r), -Math.cos(r)), H = b.joint('thigh_r'), from = H.clone().sub(hinge), thigh = H.distanceTo(b.joint('shin_r')), high = from.dot(n) - 0.038;
  const K = hinge.clone().setX(-knee).addScaledVector(n, 0.038).addScaledVector(back, from.dot(back) + Math.sqrt(thigh ** 2 - high ** 2 - (H.x + knee) ** 2));
  const leg = b.legTo('r', { p: K.clone().addScaledVector(back, 0.399).addScaledVector(n, -0.012), q: kneeling(b.fig, 34), pole: V(0, -1, 0.5) });
  b.mirror('r', ['leg']);
  log?.(`грудью на скамье: наклон таза ${b.pitch.toFixed(1)}°, плечи ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}, таз ${b.hips().toArray().map(cm).join(' ')}, колено ${b.joint('shin_r').toArray().map(cm).join(' ')}, сгиб ${leg.knee.toFixed(0)}°, не хватает ${leg.miss.toFixed(0)} мм`);
}
