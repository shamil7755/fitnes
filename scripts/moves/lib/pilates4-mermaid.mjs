// Сидя боком, «русалка»: обе ноги согнуты и лежат на коврике, стопы — с правой стороны; таз стоит, двигается корпус.
import { V, rad } from './kit.mjs';
import { Y, cm } from './body.mjs';
import { minimize } from './solve.mjs';
import { legSpan } from './yoga-floor.mjs';

const THIGH = 0.4223;
const flat = (az) => V(Math.sin(rad(az)), 0, Math.cos(rad(az))); // 0 — вперёд, 90 — влево

/**
 * Сесть: l и r — ноги: thigh — куда смотрит бедро (° от «вперёд», плюс — влево), knee — сгиб колена, foot — стопа к голени.
 * tilt — таз наклонён влево (опора — левая ягодица), pitch — вперёд. Левая голень лежит перед телом, правая — сбоку и сзади. Возвращает { hips, text }.
 */
export function sideSit(b, { top, tilt = 10, pitch = 0, l = { thigh: 45, knee: 125 }, r = { thigh: -65, knee: 110 }, foot = -38, sink = 0.004, seat = 0.014 }, log) {
  const pelvis = b.patch('сидит', /^(pelvis|thigh)/, (p) => p[1] > 0.62 && p[1] < 1), part = (n, re, s, how) => b.patch(`${n} ${s}`, new RegExp(`^(${re})(_ease\\d)?_${s}$`), how), KNEE = (p) => p[1] > 0.3 && p[1] < 0.5, turn = { l: -1, r: -1 };
  b.pitch = pitch; b.pelvis = { side_bend: tilt }; b.shift.set(0, 0, 0);
  const set = { l: { ...l, y: 0.06, a: 0.05 }, r: { ...r, y: 0.06, a: 0.05 } }, spot = {};
  const put = (s) => {
    const o = set[s], H = b.joint('thigh_' + s), u = flat(o.thigh), dy = top + o.y - H.y, K = H.clone().addScaledVector(u, Math.sqrt(THIGH ** 2 - dy ** 2)).setY(top + o.y);
    const span = legSpan(b.fig, o.knee), dz = top + o.a - (top + o.y);
    // голень горизонтальна: длина «таз — голеностоп» зависит от сгиба колена, направление — вправо от бедра
    let lo = 0, hi = 180;
    const at = (k) => K.clone().addScaledVector(flat(o.thigh + turn[s] * k), Math.sqrt(0.3997 ** 2 - dz ** 2)).setY(top + o.a);
    for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (at(m).distanceTo(H) > span) lo = m; else hi = m; }
    const A = at((lo + hi) / 2);
    b.legTo(s, { p: A, q: b.turn(), pole: K.clone().sub(H) });
    b.leg[s].foot = { dorsiflexion: o.foot ?? foot, inversion: o.inversion ?? 0 }; b.leg[s].toes = { extension: -6 };
    spot[s] = { K, A, off: b.joint('shin_' + s).distanceTo(K) * 1000 };
  };
  /** Стопа лежит краем: и пятка, и носок касаются коврика, а голень на него не давит. */
  const lay = (s) => {
    const o = set[s], heel = part('пятка', 'foot', s, (p) => p[2] < 0.1), toe = part('носок', 'foot|toes', s, (p) => p[2] > 0.17), calf = part('икра', 'shin', s, (p) => p[1] < 0.36);
    const r = minimize([o.a * 1000, o.foot ?? foot, o.inversion ?? 0], ([a, f, v]) => {
      Object.assign(o, { a: a / 1000, foot: f, inversion: v }); put(s);
      const w = b.world(), g = [heel, toe, calf].map((n) => b.gap(n, Y, top, w) * 1000);
      return [g[0] + 3, g[1] + 3, Math.min(0, g[2] + 9), (f - foot) * 0.05, v * 0.05];
    }, [[10, 120], [-55, 5], [-24, 34]], { h: 0.05, iters: 20 });
    Object.assign(o, { a: r.x[0] / 1000, foot: r.x[1], inversion: r.x[2] });
  };
  for (let i = 0; i < 12; i++) {
    b.shift.y -= b.gap(pelvis, Y, top) + seat;
    for (const s of ['l', 'r']) {
      put(s);
      const w = b.world();
      set[s].y -= (b.gap(part('колено', 'thigh|shin', s, KNEE), Y, top, w) + sink) * 0.7;
      put(s);
if (i % 3 === 2) lay(s);
      put(s);
    }
  }
  const say = (s) => `${s}: колено ${spot[s].K.toArray().map(cm).join(' ')}, голеностоп ${spot[s].A.toArray().map(cm).join(' ')}, стопа ${set[s].foot.toFixed(0)}/${set[s].inversion.toFixed(0)}°, мимо ${spot[s].off.toFixed(1)} мм, над ковриком, мм: ${['thigh', 'shin', 'foot|toes'].map((n) => (b.gap(part('низ ' + n, n, s), Y, top) * 1000).toFixed(0)).join('/')}`;
  log?.(`сидит боком: таз ${b.hips().toArray().map(cm).join(' ')}; ${say('l')}; ${say('r')}`);
  return { hips: b.hips() };
}
