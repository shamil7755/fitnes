// Тренажёр для отжиманий сидя: рычаг качается на оси за башней с грузом, рукояти у бёдер идут вниз.
import { onBench } from './base.mjs';
import { Body, SIDES, along, at, cm, elbowTo, xyz } from './body.mjs';
import { cycle } from './cycle.mjs';
import { gripFor } from './grip.mjs';
import { V, lerp, rad, round } from './kit.mjs';

/** Ось рычага вдоль z: сразу за задней стойкой башни — те же размеры, что в station() из src/body/gear/machines.ts. */
const behind = (S) => S.z - S.back * Math.cos(rad(S.tilt)) - S.thick * Math.sin(rad(S.tilt)) - 0.085 - 0.414 - 0.08;

/**
 * seat — сиденье и спинка, sit — { sink, spine, head, feet }: посадка; half — рукоять от середины, ahead — на сколько она впереди плечевого сустава, когда рычаг стоит ровно, м;
 * tilt — на сколько ° передний конец рукояти выше линии рычага; bend — [вверху, внизу]: сгиб локтей, °; up — [вверху, внизу]: подъём лопаток; pole — куда смотрит правый локоть.
 * u = 0 — рукояти вверху, 1 — руки почти выпрямлены.
 */
export function leverDip(fig, log, { seat, sit, r = 0.0165, slant = 10, half, ahead = 0.02, tilt = 14, bend = [94, 26], up = [3, -7], wrist = -14, pole = V(-0.16, 0, -1), rhythm, levels }) {
  const b = new Body(fig, { ...gripFor(fig, r, slant, log), slant });
  onBench(b, { bench: seat, ...sit }, log);
  const S = { ...seat, z: round(b.hinge) }, za = round(behind(S)), back = () => { const h = b.hand('r'), c = h.shoulder.clone().sub(h.elbow), f = h.wrist.clone().sub(h.elbow); return 180 - c.angleTo(f) * 57.3; };
  const girdle = (u) => { for (const s of SIDES) b.arm[s].elevation = lerp(...up, u); };
  b.setArms({ flexion: -30, abduction: 14, rotation: 0, elbow: 70, supination: -90, hand: wrist });
  girdle(0);
  const sh = b.joint('upper_arm_r'), arm = round(sh.z + ahead - za);
  let ya = sh.y - 0.5, e;
  /** Рука держит рукоять рычага, который поднят на угол a. */
  const hold = (a, u, iters = 60) => {
    girdle(u);
    const p = V(-half, ya + Math.sin(a) * arm, za + Math.cos(a) * arm), c = a + rad(tilt), axis = V(0, -Math.sin(c), -Math.cos(c));
    e = b.reach('r', (h) => [at(h.hold, p, 3000), along(h.dir, axis), elbowTo(h, pole, 160)], { wrist, iters, lim: { hand: [-40, 32] } });
    b.mirror('r', ['arm']);
    return p;
  };
  /** Угол рычага, при котором локоть согнут на want: чем выше рукоять, тем он больше. */
  const angle = (want, u, lo, hi) => { for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; hold(m, u, 50); if (back() > want) hi = m; else lo = m; } return (lo + hi) / 2; };
  let low = -0.1, high = 0.1;
  for (let i = 0; i < 4; i++) { // ось — посередине хода: рукояти идут почти отвесно
    for (let j = 0; j <= 8; j++) hold(lerp(high, low, j / 8), j / 8, 40);
    low = angle(bend[1], 1, low - 0.09, low + 0.09);
    for (let j = 8; j >= 0; j--) hold(lerp(high, low, j / 8), j / 8, 40);
    high = angle(bend[0], 0, high - 0.09, high + 0.09);
    const mid = ya + ((Math.sin(low) + Math.sin(high)) / 2) * arm;
    if (i < 3) { ya = mid; const c = (high - low) / 2; low = -c; high = c; }
  }
  ya = round(ya);
  const tell = (name, a, u) => { const p = hold(a, u, 120), h = b.hand('r'); log(`${name}: рычаг ${(a * 57.3).toFixed(1)}°, рукоять ${xyz(p)}, плечо ${xyz(h.shoulder)}, локоть ${xyz(h.elbow)}, запястье ${xyz(h.wrist)}, сгиб ${back().toFixed(0)}°, ошибка ${e.error.toFixed(1)}\n     ${b.text()}`); };
  tell('внизу', low, 1);
  for (let i = 11; i >= 0; i--) hold(lerp(high, low, i / 12), i / 12, 60);
  tell('вверху', high, 0);
  log(`ось рычага ${cm(ya)} см от пола, z ${cm(za)}, до рукояти ${cm(arm)} см`);
  return cycle(b, log, {
    rhythm, levels, pose: (u) => { const a = lerp(high, low, u); return { at: { r: hold(a, u) }, tracks: { lever: round(a, 1e5) } }; },
    gear: () => [{ kind: 'dippress', seat: S, axle: [ya, za], arm, half, tilt, r, from: round(high + 0.012, 1e5) }],
  });
}
