// Казачий присед: стопы всё время стоят широко, таз уходит глубоко к одной из них, вторая нога прямая и опирается на пятку носком вверх.
import { V, lerp, s5 } from './kit.mjs';
import { cm, flip, flipQ, other, sign } from './body.mjs';
import { cycle } from './cycle.mjs';
import { minimize } from './solve.mjs';
import { flow, footing, legLevels, reachOf, turns } from './lunge-kit.mjs';
import { chest, floorOf, kneeRow, pose } from './lunges2-step.mjs';

/** half — голеностоп от середины; T: [стоя, внизу]: knee — рабочее колено, straight — прямая нога, lean, neck; up — насколько поднят носок прямой ноги; out — куда смотрит рабочее колено, °. */
export function cossack(fig, log, { b, hands, half, yaw, T, rhythm: list, levels }) {
  const rhythm = turns(list), F = { x: half, z: 0, yaw }, arch = b.arch(F), h = V(0, 0.76, -0.05), rows = [], toe = flow([[0.3, 0], [0.92, T.up], [1, T.up]]);
  const mix = (k, q) => lerp(T[k][0], T[k][1], q);
  let miss = 0;
  // W — нога, на которую приседает; q — доля пути вниз
  const body = (W, q) => {
    const S = other(W), c = sign(W), fw = pose(fig, F), fs = pose(fig, F, -toe(q));
    b.pitch = mix('lean', q); b.spine = { ...b.spine, flexion: chest(lerp(-0.3, 0.6, q)) }; b.neck = { flexion: mix('neck', q) };
    const side = (s, v) => (s === 'r' ? v.clone() : flip(v)), leg = (s, f, pole) => b.legTo(s, { p: side(s, f.p), q: s === 'r' ? f.q : flipQ(f.q), pole: side(s, pole), toes: f.toes ? (s === 'r' ? f.toes : flipQ(f.toes)) : null });
    const far = (s, f, k) => (b.joint('thigh_' + s).distanceTo(side(s, f.p)) - reachOf(k)) * 1000;
    const a = lerp(yaw, T.out, q) * Math.PI / 180, up = toe(q) / 90;
    let l, m;
    for (let i = 0; i < 4; i++) {
      const r = minimize([c * h.x, h.y], ([x, y]) => { b.hipsAt(V(c * x, y, h.z)); return [far(W, fw, mix('knee', q)), far(S, fs, mix('straight', q))]; }, [[-0.1, 0.7], [0.2, 1]], { iters: 20 });
      h.x = c * r.x[0]; h.y = r.x[1];
      b.hipsAt(h);
      l = [leg(W, fw, V(-Math.sin(a), 0, Math.cos(a))), leg(S, fs, V(-0.5, 1.6 * up, 1))]; hands.set();
      m = b.com(hands.load());
      // прямая нога стоит на пятке, поэтому опора у неё ближе к голеностопу
      if (i < 3) h.z += lerp(lerp(arch, -0.02, Math.min(1, up * 2)), arch, (c * m.x + half) / (2 * half)) - m.z;
    }
    miss = Math.max(miss, l[0].miss, l[1].miss);
    rows.push(W === 'r' ? [l[0].knee, l[1].knee] : [l[1].knee, l[0].knee]);
    return { l, m, W };
  };
  b.pitch = T.lean[0]; b.hipsAt(h); body('l', 0);
  for (const q of [0, 0.5, 1]) { const { l, m } = body('l', q), k = b.joint('shin_l'), a = b.joint('foot_l'); log(`q ${q}: таз ${h.toArray().map(cm).join(' ')}, колени ${l.map((x) => x.knee.toFixed(0)).join(' и ')}°, на рабочей ноге ${((m.x + half) / (2 * half) * 100).toFixed(0)}%, колено ${k.toArray().map(cm).join(' ')}, голень к отвесу ${(Math.acos((k.y - a.y) / k.distanceTo(a)) * 180 / Math.PI).toFixed(0)}°, стопа к голени ${JSON.stringify(b.rig.angles?.(b.id('foot_l'), b.leg.l.foot.quat) ?? '')}`); }
  h.set(0, 0.76, -0.05);
  const res = cycle(b, log, { rhythm, pose: (_, t) => { body(rhythm.find(t).side, s5(rhythm.down(t))); return {}; }, levels: legLevels(levels), gear: () => [] });
  kneeRow(rows.slice(-res.frames.length), log);
  if (miss > 0.5) log(`НОГА НЕ ДОСТАЁТ ${miss.toFixed(1)} мм`);
  footing(b, res.frames, 0, log, { load: hands.load }); floorOf(b, res.frames, log);
  return res;
}
