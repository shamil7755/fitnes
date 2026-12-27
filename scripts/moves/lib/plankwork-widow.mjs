// «Чёрная вдова»: из упора на прямых руках колено идёт под животом к противоположной руке, касается предплечья и скользит по нему к локтю, а спина округляется.
// Ладони и опорный носок стоят на месте; колено ведётся по коже предплечья: где оно, решают длина бедра и толщина ноги и руки.
import { V, lerp } from './kit.mjs';
import { Body, SIDES, cm, other, xyz } from './body.mjs';
import { into } from './stretch2-skin.mjs';
import { minimize, root } from './solve.mjs';
import { armSpan, elbowBack, legSpan, palmDown } from './yoga-floor.mjs';
import { THIGH, armMix, side, sideQ, twoHands } from './deadbug-prone.mjs';
import { TALL, kneeThrough, midway, mixAll, tallPlank, wristOf } from './plankwork.mjs';

/**
 * near и end — тело, когда колено коснулось предплечья и когда дошло до локтя: { spine, neck, protraction, elevation, high — таз над полом, lead — плечи впереди ладоней, turn — поворот таза, side — таз вбок к опорной ноге }.
 * from и to — где колено касается руки: 0 — запястье, 1 — локоть. Возвращает pose(k, g): k — { r, l }: нога поднята (0…1), g — { r, l }: колено прошло по руке (0…1).
 */
export function widow(fig, log, { near, end, from = 0.62, to = 1, sole = 52, early = 0.02, shin = V(-0.36, -0.17, -0.92), press = 0.0015, hike = 0.055, wide = 0.235 }) {
  const b = new Body(fig), hands = twoHands(fig, log), palm = palmDown(hands.H, { x: 0.185, yaw: 5, z: 0 }), pole = elbowBack(90, 25), far = armSpan(fig, 3), LEG = legSpan(fig, 5);
  b.fingers.r = b.fingers.l = hands.H.fingers;
  const P = tallPlank(b, { palm, sole, lead: 0 }, log), flat = { ...TALL, high: P.hips.y, lead: P.up.z, turn: 0, side: 0 };
  const seen = {};
  const trunk = (o, turn, x) => { // turn — поворот таза, x — таз вбок
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: o.protraction, elevation: o.elevation });
    b.neck = { flexion: o.neck }; b.pelvis = { rotation: turn };
    // грудь скручена обратно ровно настолько, чтобы обе руки остались прямыми
    const put = ([p, yaw, sx, y, z, back]) => { b.pitch = p; b.yaw = yaw; b.shift.set(sx / 100, y / 100, z / 100); b.spine = { flexion: o.spine, rotation: back / 5 }; };
    for (let i = 0; i < 2; i++) {
      const m = minimize([b.pitch, b.yaw, b.shift.x * 100, b.shift.y * 100, b.shift.z * 100, seen.back ?? -turn], (v) => {
        put(v);
        const W = b.world(), R = b.joint('upper_arm_r', W), L = b.joint('upper_arm_l', W), h = b.hips(W);
        return [(R.distanceTo(palm.p) - far) * 1000, (L.distanceTo(side('l', palm.p)) - far) * 1000, ((R.z + L.z) / 2 - o.lead) * 1000, (h.y - o.high) * 1000, ((R.x + L.x) / 2 - x * 0.3) * 1000, (h.x - x) * 1000];
      }, [], { iters: 20, h: 1e-3 });
      put(m.x); seen.back = m.x[5]; seen.error = Math.sqrt(m.cost);
      for (const s of SIDES) seen['рука ' + s] = armMix(b, s, hands, palm, pole, null, 0);
    }
  };
  const spotOf = (s) => { const H = b.joint('thigh_' + s), a = root((v) => (H.distanceTo(side(s, P.toe.on(v).p)) - LEG) * 100, 62, 64, 1e-6), o = P.toe.on(a); return { p: side(s, o.p), q: sideQ(s, o.q), toes: sideQ(s, o.toes), a }; };
  /** Колено ноги s на руке другой стороны: h — где на предплечье, r — от его оси до оси колена. Возвращает направление бедра (для правой ноги). */
  const knee = (s, h, r) => {
    const o = other(s), W = b.joint('hand_' + o), E = b.joint('forearm_' + o), H = b.joint('thigh_' + s), a = E.clone().sub(W).normalize(), A = W.clone().lerp(E, h), d = H.clone().sub(A), n = d.clone().addScaledVector(a, -d.dot(a)), e1 = n.clone().normalize(), e2 = a.clone().cross(e1);
    // |A + r(cos e1 + sin e2) − H| = бедро
    const c = (d.lengthSq() + r * r - THIGH ** 2) / (2 * r * n.length());
    seen.reach = d.length(); seen.c = c;
    const t = Math.acos(Math.min(1, Math.max(-1, c))) * (s === 'r' ? 1 : -1) * (seen.way ?? 1);
    const K = A.addScaledVector(e1, r * Math.cos(t)).addScaledVector(e2, r * Math.sin(t));
    return { dir: side(s, K.clone().sub(H)), K };
  };
  const skin = (s) => { const o = other(s); return into(b, b.patch('рука ' + o, new RegExp(`^(forearm|radius|upper_arm)(_ease\\d)?_${o}$`)), b.patch('нога ' + s, new RegExp(`^(thigh|shin)(_ease\\d)?_${s}$`), (p) => p[1] > 0.3 && p[1] < 0.75)).mm; };
  // сколько от оси предплечья до оси колена, когда кожа касается кожи: для пяти мест на пути
  let gaps = null;
  const gapAt = (g) => { if (!gaps) return seen.r ?? 0.085; const i = Math.min(3, Math.floor(g * 4)); return lerp(gaps[i], gaps[i + 1], g * 4 - i); };
  /** k — нога поднята, g — где колено на руке, s — какая нога, w — куда заранее перенесён вес (1 — влево). */
  const pose = (k, g, s, w = 0) => {
    const goal = mixAll(near, end, g), o = mixAll(flat, goal, k), way = s === 'r' ? 1 : -1, res = {};
    o.high += (hike + 0.6 * (end.high - goal.high)) * midway(k); // колено проходит над полом, а таз на это время чуть поднимается
    trunk(o, goal.turn * k ** 4 * way, o.side * way + early * w * (1 - k));
    for (const e of SIDES) {
      const spot = spotOf(e), up = e === s ? k : 0, to1 = up > 0 ? { thigh: knee(e, lerp(from, to, g), gapAt(g)).dir, shin, point: 32 } : null;
      if (up > 0) { res.reach = seen.reach; res.c = seen.c; }
      res['нога ' + e] = { ...kneeThrough(b, e, spot, to1, up, { wide }), sole: spot.a };
    }
    return res;
  };
  const flex = (s) => { const w = b.world(), up = V(0, 1, 0).transformDirection(w[b.id('pelvis')]), d = b.joint('shin_' + s, w).sub(b.joint('thigh_' + s, w)).normalize(); return (Math.acos(-up.dot(d)) * 180) / Math.PI; };
  const text = (s, r) => `корпус ${b.pitch.toFixed(0)}/${b.yaw.toFixed(0)}, таз ${xyz(b.hips())}, плечи ${xyz(b.joint('upper_arm_r'))} | ${xyz(b.joint('upper_arm_l'))}, бедро согнуто на ${flex(s).toFixed(0)}°, колено ${xyz(b.joint('shin_' + s))}, стопа ${xyz(b.joint('foot_' + s))}, кожа до руки ${skin(s).toFixed(1)} мм; локти ${SIDES.map((e) => `${seen['рука ' + e].bend.toFixed(1)}${seen['рука ' + e].miss > 0.05 ? ` НЕ ДОСТАЁТ ${seen['рука ' + e].miss.toFixed(1)}` : ''}`).join(' | ')}, опорная подошва ${r['нога ' + other(s)].sole.toFixed(0)}°, колено ${r['нога ' + other(s)].knee.toFixed(0)}°, до оси руки ${cm(r.reach ?? 0)}`;
  pose(0, 0, 'r'); for (const k of [0.25, 0.5, 0.75, 1]) pose(k, 0, 'r');
  const found = [];
  for (let i = 0; i <= 4; i++) {
    const g = i / 4, miss = (r) => { seen.r = r; pose(1, g, 'r'); const d = skin('r'); return d > 90 ? 30 : d + press * 1000; };
    let r = seen.r ?? 0.085;
    for (let n = 0; n < 7; n++) { const d = miss(r); if (Math.abs(d) < 0.15) break; r -= Math.max(-0.012, Math.min(0.012, (d / 1000) * 0.85)); }
    found.push(r); seen.r = r;
    log(`колено на руке ${g}: ${text('r', pose(1, g, 'r'))}, от оси до оси ${cm(r)} см, c ${seen.c.toFixed(3)}, запястье ${wristOf(b, 'l').map((v) => v.toFixed(0)).join('/')}`);
  }
  gaps = found;
  return { b, pose, text, skin };
}
