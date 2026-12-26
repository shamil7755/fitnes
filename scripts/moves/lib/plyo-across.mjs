// Прыжок вперёд двумя ногами, разворот на месте четырьмя шагами и такой же прыжок обратно: через скамью, в длину.
import { V, tempo } from './kit.mjs';
import { Body, Y, cm, spin } from './body.mjs';
import { curve, leap, loop } from './jumps-air.mjs';
import { LOOSE, ease, hullOf, mover, nearBox, swingArm, tracks, trunk, under } from './plyo-body.mjs';

/**
 * length — от места толчка до места приземления (по голеностопам), air — полёт, с; lead — насколько центр тяжести впереди стоп при отрыве, lag — насколько позади при касании, м;
 * knee и pitch — колени и наклон корпуса в подседе (dip), при отрыве (off), в полёте (air), при касании (land) и в самом низу (low); arm — куда поднимаются руки;
 * keys — ноги в полёте (как у mover); from — с какой секунды полёта начинается показ; solid — через что прыгают (для проверки).
 */
export function across(fig, log, { length: L, air: A, lead, lag, from, floor = 0, stance: S, knee, pitch, arm, keys, levels, gear, solid }) {
  const LOW = A + 0.26, UP = A + 0.84, TURN = A + 0.85, DONE = TURN + 1.24, H = Math.round((DONE + 0.62) * 30) / 30, DIP = H - 0.35, b = new Body(fig, { grip: LOOSE });
  const turn = curve([[TURN - 0.04, 0, 0], [DONE - 0.04, 180, 0]]), psi = (t) => (t < TURN - 0.04 ? 0 : t > DONE - 0.04 ? 180 : turn(t));
  const body = tracks({
    pitch: [[DIP - H, pitch.dip, 0], [0, pitch.off ?? 14, -60], [A / 2, pitch.air, 0], [A, pitch.land], [LOW, pitch.low, 0], [UP, 3, 0], [DONE, 3, 0]],
    spine: [[DIP - H, 14, 0], [0, -5], [A / 2, 16], [A, 18], [LOW, 18, 0], [UP, 0, 0], [DONE, 0, 0]],
    neck: [[DIP - H, -28, 0], [0, -8], [A / 2, -14], [A, -16], [LOW, -26, 0], [UP, 0, 0], [DONE, 0, 0]],
    look: [[TURN - 0.2, 0, 0], [TURN + 0.35, 34, 0], [DONE - 0.3, 20], [DONE + 0.05, 0, 0]],
  }, H);
  const hand = tracks({
    a: [[DONE, -3, 0], [DIP + 0.02, -58, 0], [H - 0.01, 66], [H + 0.16, arm.top, 0], [H + A, arm.land], [H + LOW, 36, 0], [H + UP + 0.05, -3, 0]],
    out: [[DONE, 9, 0], [DIP, 14, 0], [H + 0.16, 12, 0], [H + LOW, 18, 0], [H + UP + 0.05, 9, 0]],
    bend: [[DONE, 14, 0], [DIP, 20, 0], [H + 0.16, 30, 0], [H + LOW, 40, 0], [H + UP + 0.05, 14, 0]],
    inward: 0.2, twist: [[DIP, 0], [H + 0.16, 18], [H + LOW, 12], [H + UP, 0, 0]],
  }, H);
  const swayOf = curve([[TURN - 0.05, 0, 0], [TURN + 0.15, -0.035], [TURN + 0.45, 0.035], [TURN + 0.74, -0.035], [TURN + 1.04, 0.03], [DONE + 0.1, 0, 0]]), sway = (t) => (t < TURN - 0.05 || t > DONE + 0.1 ? 0 : swayOf(t));
  const posture = (t) => { trunk(b, { ...body(t), turn: psi(t) }); swingArm(b, 'r', hand(t)); b.mirror('r', ['arm']); };
  const land = (t) => (t > A + 0.2 ? 0 : curve([[A, 14, -170], [A + 0.09, 2, -18], [A + 0.17, 0, 0]])(t)), push = (t) => (t < H - 0.14 ? 0 : curve([[H - 0.14, 0, 0], [H, 48, 700]])(t));
  const lift = (t, on, off) => 14 * (1 - ease((t - on) / 0.12)) + 20 * ease((t - off + 0.12) / 0.12), at = [0, L / 2], step = { up: 0.06, heel: 24 }, fly = { keys }, own = { ...S, z: 0, floor, at };
  const t1 = TURN, plants = {
    l: [{ ...own, on: A, off: t1, heel: (t) => land(t) + 20 * ease((t - t1 + 0.12) / 0.12), swing: step }, { ...own, turn: 70, on: t1 + 0.3, off: t1 + 0.6, heel: (t) => lift(t, t1 + 0.3, t1 + 0.6), swing: step }, { ...own, turn: 180, on: t1 + 0.9, off: H, heel: (t) => lift(t, t1 + 0.9, 99) + push(t), swing: fly }],
    r: [{ ...own, on: A, off: t1 + 0.3, heel: (t) => land(t) + 20 * ease((t - t1 - 0.18) / 0.12), swing: step }, { ...own, turn: 115, on: t1 + 0.6, off: t1 + 0.9, heel: (t) => lift(t, t1 + 0.6, t1 + 0.9), swing: step }, { ...own, turn: 180, on: t1 + 1.2, off: H, heel: (t) => lift(t, t1 + 1.2, 99) + push(t), swing: fly }],
  };
  const v = (L - lead - lag) / A, ahead = curve([[A, -lag, v, 0], [LOW, 0.01 + lag * 0.1], [UP, 0.05, 0], [DONE, 0.05, 0], [DIP, 0.06, 0.05], [H, lead, v, 0]]);
  const place = (t, y) => (t < A ? V(0, y, -L / 2 + lead + v * t) : V(sway(t), 0, ahead(t)).applyQuaternion(spin(Y, psi(t))).add(V(0, y, L / 2)));
  let com = (t) => place(t, 1);
  const M = mover(b, { period: H, plants, com: (t) => com(t), posture, half: true, head: psi }), lv = (t, k, y) => M.level(t, k, place(t, y));
  b.hipsAt(V(0, 0.8, L / 2));
  const dip = lv(DIP, knee.dip, 0.8), y0 = lv(H - 1e-6, knee.off, 1), y1 = lv(A, knee.land, 0.95), low = lv(LOW, knee.low, 0.75), stand = lv(DONE + 0.1, 12, 0.97), up = ((y1 - y0) / A + 4.905 * A) ** 2 / 19.62;
  log(`круг ${H.toFixed(3)} с; центр тяжести: подсед ${cm(dip)}, отрыв ${cm(y0)}, касание ${cm(y1)}, низ ${cm(low)}, стоя ${cm(stand)}; прыжок вверх на ${cm(up)} см, вперёд ${v.toFixed(1)} м/с`);
  const y = curve([...leap(0, A, y0, y1), [LOW, low, 0, 7], [UP, stand, 0], [DONE + 0.05, stand, 0], [DIP, dip, 0, 9]], H);
  com = (t) => place(t, y(t));
  const legs = b.patch('legs', /^(thigh|shin|foot|toes|hand|forearm|index|middle|pelvis)/), rows = [], one = [{ id: 'up', dur: A - from }, { id: 'down', dur: LOW - A + 0.05 }, { id: 'top', dur: DONE - LOW - 0.05 }, { id: 'touch', dur: DIP - DONE }, { id: 'up', dur: H - DIP }, { id: 'up', dur: from }];
  const res = loop(b, log, {
    rhythm: tempo([...one, ...one]), levels, gear: () => gear,
    pose: (time) => {
      const t = time + from;
      M.solve(t);
      const n = solid ? nearBox(b.surface(legs), solid) : null;
      if (time < H) rows.push(`${time.toFixed(2)} ${M.text(t)}${n ? ` | до скамьи ${cm(n.m)}` : ''} | пол ${under(b, floor).toFixed(0)} мм`);
      return {};
    },
  });
  rows.slice(-Math.round(H * 30)).forEach((r) => log(r));
  res.extra.hull = hullOf(b, res.frames);
  return res;
}
