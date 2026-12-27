// Наклон под вес над собой: корпус уходит в сторону от руки с гирей и поворачивается к ней грудью, свободная рука тянется к полу (бент-пресс, мельница).
// Стопы стоят на месте, центр тяжести с гирей — над ними, гиря держится над опорой, пока тело уходит под неё.
import * as THREE from 'three';
import { openHand } from './hands.mjs';
import { cycle } from './cycle.mjs';
import { palm } from './still-press.mjs';
import { shifted } from './swings.mjs';
import { arm } from './dbpress.mjs';
import { Doll, V, Y, cm, deg, fitTrunk, flipQ, hoist, lerp, look, mix, posed, prop, rad, restSpin, ride, rideQ, rideV, round, s5 } from './dbpress-rig.mjs';

const p3 = (v) => v.toArray().map(cm).join(' '), whole = (l) => l.map((v) => v.toFixed(0)).join('/');

/**
 * feet — { r, l } как у Body.step; share — вес гири в долях веса тела; hips — высота таза [стоя, на полпути, внизу]; touch — куда ставится левая ладонь от левого плеча, м;
 * press — рука начинает согнутой у плеча и выпрямляется, пока тело уходит вниз (бент-пресс); без него она всё время прямая (мельница).
 */
export function underWeight(fig, log, { hold, kg = 16, share = 0.2, feet, hips = [0.857, 0.81, 0.735], over = [-0.02, -0.04, -0.055], levels, press = true, wrist = -3, bend = 6, twist = -44, times, first = 0 }) {
  const b = new Doll(fig, hold), H = openHand(fig, { spread: 5, curl: [6, 8, 8] }), J = (n) => b.joint(n), L = () => J('upper_arm_l'), R = () => J('upper_arm_r'), bell = () => b.hand('r').hold;
  const girdle = (r, l) => { Object.assign(b.arm.r, { protraction: r[0], elevation: r[1] }); Object.assign(b.arm.l, { protraction: l[0], elevation: l[1] }); };
  const mid = (b.arch(feet.r) + b.arch(feet.l)) / 2, low = H.lift - 0.003;
  b.fingers.l = H.fingers;
  let legs = null;
  /** Стопы на полу, центр тяжести с гирей — над серединой опоры (dx — насколько в сторону). */
  const settle = (y, dx = 0) => { for (let i = 0; i < 3; i++) { const h = b.hips(); b.shift.y += y - h.y; legs = b.steps(feet); const c = b.com([[share, bell()]]); b.shift.x += dx - c.x; b.shift.z += mid - c.z; } legs = b.steps(feet); };
  const keys = [], key = (name, r) => { const k = { name, q: b.turn(), spine: b.bends, neck: b.nod, hips: b.hips(), L: L(), R: R(), bell: bell(), blades: ['r', 'l'].flatMap((s) => [b.arm[s].protraction, b.arm[s].elevation]) }; log(`${name}: таз ${p3(k.hips)}, спина ${whole(k.spine)}, шея ${whole(k.neck)}, плечи л ${p3(k.L)} п ${p3(k.R)}, гиря ${p3(bell())}, колени ${legs.map((l) => l.knee.toFixed(0)).join('/')}, грудь ${b.facing('spine_05').toArray().map((v) => v.toFixed(2)).join(' ')}, верх ${b.facing('spine_05', Y).toArray().map((v) => v.toFixed(2)).join(' ')}${r ? `, невязка ${r.cost.toFixed(1)}` : ''}`); keys.push(k); return k; };
  const up = (turn) => { hoist(b, 'r', { axis: palm(turn), wrist, bend, first: !b.ready }); b.ready = true; };

  // стоя, рука с гирей наверху
  girdle([3, 5], [0, 0]); b.hipsAt(V(0, hips[0], 0));
  b.trunk({ q: posed(V(0, 1, 0), V(0, 0, 1)), spine: [0, 0, 0], neck: [0, 0, 0] });
  for (let i = 0; i < 3; i++) { up(28); settle(hips[0], over[0]); }
  key('стоя');
  // внизу: плечи друг над другом, левая рука достаёт до пола
  const fit = (spec, y, dx, turn) => { let r = spec; for (let i = 0; i < 4; i++) { r = { ...spec, ...fitTrunk(b, { ...spec, q: r.q, spine: r.spine, between: () => settle(y, dx) }) }; up(turn); settle(y, dx); } return r; };
  let r = fit({ q: posed(V(0.45, 0.72, 0.42), V(0.12, -0.5, 0.86)), spine: [10, 6, twist * 0.6], keep: [0.25, 0.5], limits: [[-10, 40], [-30, 34], [-48, 48]], goals: () => [(L().y - (0.5 + low + 0.5) / 1) * 300, (R().y - L().y - 0.26) * 300, (R().x - L().x + 0.24) * 100, (b.facing('spine_05', Y).x - 0.5) * 30] }, hips[1], over[1], 10);
  look(b, bell()); key('на полпути', r);
  r = fit({ q: posed(V(0.62, 0.36, 0.62), V(0.1, -0.86, 0.5)), spine: [14, 10, twist], keep: [0.25, 0.5], limits: [[-10, 40], [-30, 34], [-48, 48]], goals: () => [(L().y - low - 0.505) * 1000, (R().y - L().y - 0.34) * 400, (R().x - L().x + 0.06) * 150, (R().z - L().z) * 150, (b.facing('spine_05', Y).x - 0.5) * 80] }, hips[2], over[2], -8);
  look(b, bell()); key('ладонь на полу', r);

  // ---------- путь ----------
  const chan = (get) => ride(keys.map((k, i) => { const v = i / 2, c = get(k), n = get(keys[i ? 1 : 1]), z = i === 0 ? n.map((x, j) => (x - c[j]) * 2) : i === 2 ? c.map((x, j) => (x - n[j]) * 2) : undefined; return z ? [v, c, z] : [v, c]; }));
  const unit = (q, was) => { const l = q.toArray(); return was && l.reduce((t, x, i) => t + x * was[i], 0) < 0 ? l.map((x) => -x) : l; }, quats = keys.reduce((l, k) => [...l, unit(k.q, l.at(-1))], []);
  const Q = chan((k) => quats[keys.indexOf(k)]), bends = chan((k) => k.spine), nod = chan((k) => k.neck), blades = chan((k) => k.blades), high = chan((k) => [k.hips.y]), side = chan((k) => [over[keys.indexOf(k)]]);
  const trunk = (v) => { b.trunk({ q: new THREE.Quaternion(...Q(v)).normalize(), spine: bends(v), neck: nod(v) }); const g = blades(v); girdle(g.slice(0, 2), g.slice(2)); };
  const long = keys[2].bell.y - keys[2].R.y, down = V(0, -1, 0);
  // левая рука: висит под плечом и опускается вместе с ним, внизу ладонь ложится на пол
  const flat = flipQ(H.turn(Y, V(-0.45, 0, 0.9)));
  trunk(0); b.aim('l', { u: V(0.24, -1, -0.02), m: V(-0.25, 0, 1), bend: 16, twist: 4 }); b.arm.l.fixed = undefined;
  const w0 = b.world(), hang = { p: b.joint('hand_l', w0).sub(b.joint('upper_arm_l', w0)), q: new THREE.Quaternion().setFromRotationMatrix(w0[b.id('hand_l')]) };
  const floor = V(0.02, low - keys[2].L.y, 0.03), handP = rideV([[0, hang.p], [0.55, V(0.09, -0.49, 0.1)], [1, floor]]), handQ = rideQ([[0, hang.q], [0.6, mix(hang.q, flat, 0.35)], [1, flat]]);
  // правая рука: th — угол плеча от «вниз» до «вверх», lat — в какую сторону отведён локоть. Предплечье держится отвесно, у плеча чуть наклонено к груди, вверху кисть — точно над плечевым суставом
  const UPPER = 0.2708, FORE = 0.327, LOW = 38, TOP = 168, inside = (a, z, x) => s5(Math.min(1, Math.max(0, (x - a) / (z - a))));
  const hand = (S, th, lat) => {
    const n = lat.clone().normalize(), si = Math.sin(rad(th)), u = n.clone().multiplyScalar(si).addScaledVector(Y, -Math.cos(rad(th))), tilt = -UPPER * si * inside(105, TOP, th) - 0.06 * (1 - inside(LOW, 85, th));
    return { p: S.clone().addScaledVector(u, UPPER).addScaledVector(n, tilt).addScaledVector(Y, Math.sqrt(FORE ** 2 - tilt ** 2)), pole: u };
  };
  const RACK = V(-0.55, 0, 0.83), SIDE = V(-0.9, 0, -0.42), PRESS = V(-0.93, 0, 0.36), turn = { rack: 72, low: -15, top: 28 };
  let rackY = null;
  /** v — насколько тело ушло вниз; mode: under — тело уходит под гирю, а та держится на своей высоте; over — рука прямая; rack — гиря опускается к плечу (w: 1 — наверху, 0 — у плеча). */
  const place = (v, mode, w = 1) => {
    trunk(v);
    let r, l;
    for (let i = 0; i < 3; i++) {
      settle(high(v)[0], side(v)[0]);
      const S = R();
      let th = TOP, lat = SIDE.clone().lerp(PRESS, 1 - v), a = lerp(turn.top, turn.low, v);
      if (mode === 'under') {
        const y = lerp(rackY ?? S.y, keys[2].R.y + long, v), k = inside(0, 0.45, v);
        th = v <= 0 ? LOW : v >= 1 ? TOP : Math.min(TOP, Math.max(LOW, deg(Math.acos(Math.min(1, Math.max(-1, (S.y + FORE * 0.985 - y) / UPPER))))));
        lat = RACK.clone().lerp(SIDE, k); a = lerp(turn.rack, turn.low, inside(0, 0.9, v));
      } else if (mode === 'rack') { th = lerp(LOW, TOP, w); lat = RACK.clone().lerp(PRESS, inside(0, 0.6, w)); a = lerp(turn.rack, turn.top, w); }
      const g = hand(S, th, lat);
      r = arm(b, 'r', { p: g.p, axis: palm(a), pole: g.pole, wrist, k: lerp(160, 60, inside(100, TOP, th)) }, { iters: b.warm ? 40 : 120 });
      l = prop(b, 'l', { p: L().add(handP(v)), q: handQ(v), pole: V(0.3, 0.1, -1) });
    }
    return { r, l };
  };
  // начало: гиря у плеча
  trunk(0); { const g = hand(L().multiply(V(-1, 1, 1)), LOW, RACK); b.aimAt('r', g.p.clone().add(V(0, -0.075, 0)), g.pole, 10); }
  for (let i = 0; i < 6; i++) place(0, 'rack', 0);
  rackY = b.hand('r').hold.y;
  const legsOf = [['hold0', 0.35], ['down', 2.6], ['hold', 0.5], ['up', 2.0], ['top', 0.5], ['touch', 1.7]], from = {}, D = {};
  let t0 = 0; for (const [id, d] of legsOf) { from[id] = t0; D[id] = d; t0 += d; }
  const total = round(t0), k = (id, t) => s5(Math.min(1, Math.max(0, (t - from[id]) / D[id])));
  const phases = [['touch', 0, from.down], ['down', from.down, from.hold], ['hold', from.hold, from.up], ['up', from.up, from.top], ['top', from.top, from.touch], ['touch', from.touch, total]].map(([id, a, z]) => ({ id, from: round(a), to: round(z) }));
  const pose = (t) => (t < from.hold ? place(k('down', t), 'under') : t < from.up ? place(1, 'over') : t < from.top ? place(1 - k('up', t), 'over') : place(0, 'rack', 1 - k('touch', t)));
  const rows = [], rhythm = shifted({ total, phases, u: () => 0 }, first);
  for (let t = 0; t < total; t += 1 / 15) pose(t);
  b.warm = true;
  const res = cycle(b, log, { rhythm, levels, grips: 'r', gear: () => [{ kind: 'kettlebell', kg, hold: 'r', spin: restSpin(b, kg, log) }], pose: (_, t) => { const s = (t + first) % total, r = pose(s), h = b.hand('r'), f = h.wrist.clone().sub(h.elbow).normalize(); rows.push(`${s.toFixed(1)}с колени ${legs.map((l) => l.knee.toFixed(0)).join('/')} гиря ${p3(h.hold)} локоть ${b.arm.r.elbow.toFixed(0)} предплечье от отвеса ${deg(Math.acos(f.y)).toFixed(0)}° супинация ${b.arm.r.supination.toFixed(0)} кисть ${b.arm.r.hand.toFixed(0)}/${b.arm.r.deviation.toFixed(0)} ошибка ${r.r.error.toFixed(1)}${r.l.miss > 0.5 ? ` ЛЕВАЯ НЕ ДОСТАЁТ ${r.l.miss.toFixed(0)}` : ''}${Math.max(...legs.map((l) => l.miss)) > 0.5 ? ' НОГА НЕ ДОСТАЁТ' : ''}`); return {}; } });
  log('ход: ' + rows.slice(-Math.round(total * 15)).filter((_, i) => i % 5 === 0).join('\n     '));
  return res;
}
