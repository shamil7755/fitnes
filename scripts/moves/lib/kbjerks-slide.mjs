// Боковой выпад на скользящем диске: правая нога стоит и сгибается, левая прямая и едет в сторону на диске; гиря у груди.
import { cycle } from './cycle.mjs';
import { minimize } from './solve.mjs';
import { legLength } from './jumps-air.mjs';
import { V, lerp, rad, round, s5, tempo } from './kit.mjs';
import { cm, flip } from './body.mjs';

/**
 * hands — { mass(), hold(), track() } гири у груди (byHorns), kg — её вес. feet — { x: голеностоп от середины стоя, yaw, out: куда смотрит правое колено внизу, ° }.
 * T — [стоя, внизу]: knee — сгиб правого колена, straight — левого, lean, neck, spine, on — где тяжесть вбок, м (минус — к правой ноге). disc — { r, thick }.
 * Насколько уехал диск, находится само: левая нога остаётся прямой.
 */
export function slideLunge(fig, log, { b, hands, kg = 16, feet, T, disc, rhythm, levels, fit }) {
  const mix = (k, q) => lerp(T[k][0], T[k][1], q), load = () => [[kg / 72, V(...hands.mass())]], arch = b.arch({ z: 0, yaw: feet.yaw }), J = (n) => b.joint(n);
  const h = V(0, 0.86, -0.01), rows = [];
  let slide = feet.x, legs = null;
  const at = (q) => {
    b.pitch = mix('lean', q); b.spine = { ...b.spine, flexion: [0, 0, 1, 1, 1].map((k) => k * mix('spine', q)) }; b.neck = { flexion: mix('neck', q) };
    const yaw = lerp(feet.yaw, feet.out, q), pole = V(-Math.sin(rad(yaw)), 0, Math.cos(rad(yaw)));
    const F = { r: { x: feet.x, z: 0, yaw: feet.yaw, pole }, l: { x: slide, z: 0, y: disc.thick, yaw: feet.yaw, pole: flip(V(-Math.sin(rad(feet.yaw)), 0, Math.cos(rad(feet.yaw)))) } };
    for (let i = 0; i < 6; i++) {
      b.hipsAt(h); legs = b.steps(F);
      const c = b.com(load()), rf = J('foot_r'), lf = J('foot_l'), right = legLength(b, mix('knee', q)), left = legLength(b, mix('straight', q));
      h.x += mix('on', q) - c.x; h.z += arch + lerp(0, 0.004, q) - c.z;
      b.hipsAt(h);
      const r = J('thigh_r'), l = J('thigh_l');
      h.y += rf.y + Math.sqrt(Math.max(1e-6, right * right - (r.x - rf.x) ** 2 - (r.z - rf.z) ** 2)) - r.y;
      b.hipsAt(h);
      const m = J('thigh_l'); // диск — там, где левая нога прямая
      F.l.x = slide = m.x + Math.sqrt(Math.max(1e-6, left * left - (m.y - lf.y) ** 2 - (m.z - lf.z) ** 2));
    }
    b.hipsAt(h); legs = b.steps(F);
    return { F, m: b.com(load()) };
  };
  const foot0 = (() => { at(0); return b.joint('foot_l').z; })();
  for (const q of [0, 0.25, 0.5, 0.75, 1]) {
    const { m } = at(q), k = J('shin_r'), a = J('foot_r');
    log(`доля ${q}: таз ${h.toArray().map(cm).join(' ')}, колени ${legs.map((l) => l.knee.toFixed(0)).join('/')}°${legs.some((l) => l.miss > 0.5) ? ' НОГА НЕ ДОСТАЁТ' : ''}, правое колено ${k.toArray().map(cm).join(' ')} над стопой ${a.toArray().map(cm).join(' ')}, диск уехал на ${cm(slide - feet.x)} см, тяжесть ${cm(m.x)} ${cm(m.z - arch)}`);
  }
  for (const q of [0.75, 0.5, 0.25, 0]) at(q);
  const res = cycle(b, log, {
    rhythm: tempo(rhythm), levels,
    pose: (u, t) => {
      at(1 - u);
      const a = J('foot_l'), dir = V(Math.sin(rad(feet.yaw)), 0, Math.cos(rad(feet.yaw)));
      rows.push([t, slide, legs.map((l) => l.knee)]);
      return { at: { r: V(...hands.hold().slice(0, 3)) }, tracks: { bell: hands.track(), slide: [round(a.x + dir.x * 0.055), round(foot0 + dir.z * 0.055)] } };
    },
    gear: () => [{ kind: 'kettlebell', kg }, { kind: 'footglider', ...disc }],
  });
  log('ход: ' + rows.slice(-res.frames.length).filter((_, i) => i % 6 === 0).map(([t, x, k]) => `${t.toFixed(1)}с диск ${cm(x)} колени ${k.map((v) => v.toFixed(0)).join('/')}`).join(', '));
  if (fit) res.extra.fit = fit;
  return res;
}
export { minimize, s5 };
