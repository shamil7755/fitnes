// Девил-пресс: грудь у пола между гантелями → упор лёжа → стопы прыжком вперёд → гантели назад между ног → одним махом над головой → к плечам, к бёдрам, на пол → стопы назад.
// Пока гантели стоят на полу, кисти неподвижны, над ними держатся плечи, а таз и ноги — от плеч. Когда гантели в руках, центр тяжести человека вместе с ними идёт над стопами, а рукояти — по дуге вокруг плеч.
import { held } from './cablats1.mjs';
import { KNURL } from './elbow.mjs';
import { armTo } from './flow-limbs.mjs';
import { BELL_Y, gripAt, withBells } from './handstand-plank.mjs';
import { OnHands, V, X, bones, cm, curve, deg, ease, film, lerp, palm, rad, root, s5 } from './handstand.mjs';
import { FPS, foot, legLength, onBall } from './jumps-air.mjs';

const KG = 16, M = KG / 75, SHARE = [0.22, 0.24, 0.22, 0.18, 0.14], at = (n) => n / FPS;
const BELL = { x: 0.225, z: 0.42, yaw: 7 }, FRONT = { x: 0.26, z: 0, yaw: 16, wide: 14 }, BACK = { x: 0.12, yaw: 5, wide: 1 }, PLANK = { heel: 63, knee: 5, line: 2, over: 0.005, bend: 6 }, LOWER = { heel: 86, gap: 0.004 };
const SOFT = 0.56, LONG = 0.589; // от плеча до рукояти: почти прямая рука и прямая
/** Моменты: выжался, стопы ушли вперёд, стопы у гантелей, гантели оторвались, гантели дальше всего сзади, над головой, пошли вниз, у плеч, у бёдер, на полу, стопы ушли назад, упор лёжа, тело выпрямилось, грудь у пола. */
const AT = { press: at(6), plank: at(25), forth: at(29), near: at(40), lift: at(46), deep: at(59), over: at(88), go: at(101), rack: at(117), side: at(135), put: at(159), off: at(164), land: at(175), settle: at(180), total: at(201) };

export function devilPress(fig, log) {
  const T = AT.total, b = new OnHands(fig, { hand: palm(fig, null, 8), floor: 0 }), y = BELL_Y[KG], down = V(0, -1, 0);
  b.grasp(held(fig, log, KNURL, 6));
  const trunk = (pitch, spine, neck, blades = [6, -2]) => { b.pitch = pitch; b.yaw = b.twist = 0; b.spine = { flexion: SHARE.map((k) => k * spine) }; b.neck = { flexion: neck }; b.blades(...blades); };
  const chestAt = (p, z) => { const c = b.chest(); b.shift.y += p - c.y; b.shift.z += z - c.z; b.shift.x -= c.x; };
  const front = (f, out) => { const h = b.hips(), d = V(0, onBall(b, f).p.y + (f.up ?? 0) - h.y, f.z - h.z).normalize(); return V(-Math.sin(rad(out)), d.z * Math.cos(rad(out)), -d.y * Math.cos(rad(out))); };
  const leg = (f) => { const r = foot(b, 'r', { floor: 0, ...f, pole: front(f, f.yaw + (f.wide ?? 1)) }); b.mirror('r', ['leg']); return { ...r, heel: f.heel }; };
  const load = () => ['r', 'l'].map((s) => [M, b.hand(s).hold]);

  // ---------- руки на стоящих гантелях ----------
  const C0 = V(-BELL.x, y, BELL.z), A0 = V(Math.sin(rad(BELL.yaw)), 0, -Math.cos(rad(BELL.yaw))), spot = gripAt(b, 'r', { c: C0, axis: A0, dir: down }), W = spot.p, B = bones(fig, 'arm', 'r');
  const LONGARM = V(-0.45, 0.1, -1).normalize(), LOW = V(-0.5, 1, -0.3).normalize();
  const onBells = () => { const r = armTo(b, 'r', { ...spot, pole: (S) => LONGARM.clone().lerp(LOW, ease(B.bend(W.distanceTo(S)), 10, 100)) }, { straight: 1 }); b.mirror('r', ['arm']); return r; };

  // ---------- упор лёжа и грудь у пола ----------
  let zBack = -0.85, pitch0 = 70, heel0 = PLANK.heel;
  const line = (p, z) => { trunk(p, -2, -6); const a = onBall(b, { ...BACK, z, floor: 0, heel: PLANK.heel }).p, slope = rad(90 - p + PLANK.line), l = legLength(b, PLANK.knee); b.hipsAt(V(0, a.y + l * Math.sin(slope), a.z + l * Math.cos(slope))); };
  for (let i = 0; i < 5; i++) {
    pitch0 = root((p) => { line(p, zBack); return (onBells().S.distanceTo(W) - B.span(PLANK.bend)) * 100; }, pitch0, pitch0 + 1, 1e-4);
    line(pitch0, zBack); zBack += W.z + PLANK.over - onBells().S.z;
  }
  line(pitch0, zBack); onBells();
  const Q = b.chest();
  /** Плечи в [p, z], корпус и ноги — одной линией до стоящих подушечек: line — излом в тазу (плюс — таз выше), knee — сгиб коленей. Наклон и пятка находятся сами. */
  let tip = pitch0;
  const straight = (p, z, { line: k, knee, spine, neck, blades }) => {
    const l = legLength(b, knee), f = (a) => {
      trunk(a, spine, neck, blades); chestAt(p, z);
      const h = b.joint('thigh_r');
      heel0 = root((e) => (onBall(b, { ...BACK, z: zBack, floor: 0, heel: e }).p.distanceTo(h) - l) * 100, heel0, heel0 + 1, 1e-6);
      const v = h.clone().sub(onBall(b, { ...BACK, z: zBack, floor: 0, heel: heel0 }).p);
      return deg(Math.atan2(v.z, v.y)) - a + k;
    };
    tip = root(f, tip, tip + 0.3, 1e-5); f(tip);
    return { pitch: tip, heel: heel0 };
  };
  const flat = { line: -1, knee: 4, spine: -4, neck: -5, blades: [-8, -4] };
  let LOWZ = W.z + 0.14, yLow = 0.2;
  // грудь касается пола, стопы перекатились не слишком далеко вперёд
  for (let i = 0; i < 4; i++) { yLow = root((p) => { straight(p, LOWZ, flat); return (b.gapOf() - LOWER.gap) * 100; }, yLow + 0.01, yLow, 1e-4); LOWZ = root((z) => straight(yLow, z, flat).heel - LOWER.heel, LOWZ, LOWZ - 0.002, 1e-3); }
  const low = straight(yLow, LOWZ, flat);
  onBells();
  log(`упор лёжа: корпус ${pitch0.toFixed(1)}°, подушечки ${cm(zBack)}, плечи ${cm(Q.y)} ${cm(Q.z)}, запястье ${cm(W.y)} ${cm(W.z)}; у пола: корпус ${low.pitch.toFixed(1)}°, пятка ${low.heel.toFixed(0)}°, плечи ${cm(yLow)} ${cm(LOWZ)}, грудь над полом ${cm(b.gapOf())}, лицо ${cm(b.gapOf('face'))}, локоть ${b.arm.r.elbow.toFixed(0)}° в ${b.joint('forearm_r').toArray().map(cm).join(' ')}`);

  // ---------- корпус ----------
  const spine = curve([[0, flat.spine, 0], [AT.press, flat.spine, 0], [AT.plank, -2], [AT.forth, 0], [AT.near, 9], [AT.lift, 8], [AT.deep, 3], [AT.over - 0.35, -3], [AT.over, -4, 0], [AT.go, -4, 0], [AT.rack, -3], [AT.side, 0], [AT.put, 9], [AT.off, 10], [AT.land, 0], [AT.settle, -2]], T);
  const neck = curve([[0, flat.neck, 0], [AT.press, flat.neck, 0], [AT.plank, -6], [AT.forth, -7], [AT.near, -16], [AT.lift, -17], [AT.deep, -15], [AT.over - 0.35, -3], [AT.over, 0, 0], [AT.go, 0, 0], [AT.side, 0], [AT.put, -16], [AT.off, -17], [AT.land, -8], [AT.settle, -6]], T);
  const pro = curve([[0, flat.blades[0], 0], [AT.press, flat.blades[0], 0], [AT.plank, 7], [AT.near, 6], [AT.deep, 8], [AT.over - 0.3, 2], [AT.over, 0, 0], [AT.go, 0, 0], [AT.side, 0], [AT.put, 6], [AT.settle, 6]], T);
  const lift = curve([[0, flat.blades[1], 0], [AT.press, flat.blades[1], 0], [AT.plank, -2], [AT.deep, -5], [AT.over - 0.35, 2], [AT.over, 7, 0], [AT.go, 7, 0], [AT.rack, 0], [AT.side, -3], [AT.put, -2], [AT.settle, -2]], T);
  const looks = (t) => ({ spine: spine(t), neck: neck(t), blades: [pro(t), lift(t)] });

  // ---------- гантели на полу: время u идёт от постановки (AT.put) до отрыва (T + AT.lift) ----------
  const UP = { dy: 0.5, dz: -0.06, pitch: 76 }, DOWN = { dy: 0.5, dz: -0.05, pitch: 71 };
  const seen = (d, t, heel) => { const k = looks(t); trunk(d.pitch, k.spine, k.neck, k.blades); chestAt(W.y + d.dy, W.z + d.dz); leg({ ...FRONT, heel }); onBells(); const v = C0.clone().sub(b.joint('upper_arm_r')); return { hip: b.hips(), c: b.com(load()), r: Math.hypot(v.y, v.z), a: deg(Math.atan2(v.z, -v.y)), knee: b.leg.r.shin.flexion }; };
  const heel = curve([[AT.near, 38, -260], [AT.near + 0.17, 3], [AT.lift + 0.1, 0, 0], [AT.side + 0.3, 0, 0], [AT.put, 9], [AT.off, 40, 260]]);
  const s1 = seen(DOWN, AT.put, heel(AT.put)), s2 = seen(UP, AT.lift, heel(AT.lift));

  // ---------- гантели в руках ----------
  const swing = curve([[AT.lift, s2.a], [AT.lift + 0.13, -6], [AT.deep, -32, 0], [AT.deep + 0.27, 8], [AT.deep + 0.47, 52], [AT.deep + 0.67, 112], [AT.deep + 0.83, 158], [AT.over, 177, 0], [AT.go, 177, 0], [AT.rack, 116], [AT.rack + 0.22, 66], [AT.side, 23], [AT.side + 0.4, 21], [AT.put, s1.a]]);
  const far = curve([[AT.lift, s2.r], [AT.lift + 0.15, 0.57], [AT.deep, 0.574], [AT.deep + 0.24, 0.572], [AT.deep + 0.47, 0.48], [AT.deep + 0.67, 0.44], [AT.deep + 0.83, 0.53], [AT.over, 0.584, 0], [AT.go, 0.584, 0], [AT.go + 0.25, 0.42], [AT.rack, 0.25], [AT.rack + 0.22, 0.34], [AT.side, 0.565], [AT.put, s1.r]]);
  const side = curve([[AT.lift, BELL.x], [AT.lift + 0.2, 0.105], [AT.deep, 0.085, 0], [AT.deep + 0.27, 0.1], [AT.deep + 0.5, 0.16], [AT.over, 0.2, 0], [AT.go, 0.2, 0], [AT.rack, 0.205], [AT.side, 0.185], [AT.side + 0.45, 0.165], [AT.put, BELL.x]]);
  const pitch = { free: [[AT.lift, UP.pitch], [AT.deep, 65], [AT.deep + 0.27, 47], [AT.deep + 0.5, 12], [AT.over - 0.3, -1], [AT.over, 0, 0], [AT.go, 0, 0], [AT.rack, -1], [AT.side, 5], [AT.side + 0.33, 36], [AT.side + 0.6, 64], [AT.put, DOWN.pitch]] };
  const elbowOut = (a) => V(-0.45 - 0.45 * Math.min(1, Math.max(0, a / 180)), -0.9 * Math.sin(rad(a)), -0.9 * Math.cos(rad(a)));
  let fore = down.clone();
  const arm = (t) => {
    const a = swing(t), near = t < AT.over ? 1 - ease(t, AT.lift, AT.lift + 0.27) : ease(t, AT.put - 0.24, AT.put), hug = t < AT.over ? ease(t, AT.lift + 0.03, AT.lift + 0.33) : 1 - ease(t, AT.put - 0.4, AT.put - 0.03);
    let r;
    for (let i = 0; i < 4; i++) {
      const S = b.joint('upper_arm_r'), d = V(-side(t), S.y - far(t) * Math.cos(rad(a)), S.z + far(t) * Math.sin(rad(a))).lerp(C0, near).sub(S), l = d.length();
      d.multiplyScalar((l < SOFT ? l : SOFT + (LONG - SOFT) * (1 - Math.exp(-(l - SOFT) / (LONG - SOFT)))) / l);
      const axis = A0.clone().lerp(X.clone().cross(fore).normalize(), hug).normalize(), g = gripAt(b, 'r', { c: S.clone().add(d), axis, dir: down.clone().lerp(fore, 0.9 * hug).normalize() });
      r = armTo(b, 'r', { ...g, pole: LONGARM.clone().lerp(elbowOut(a).normalize(), hug) }, { straight: 1 });
      const w = b.world(); fore = b.joint('hand_r', w).sub(b.joint('forearm_r', w)).normalize();
    }
    b.mirror('r', ['arm']);
    return r;
  };
  const mid = b.arch({ z: 0, yaw: FRONT.yaw });
  const knee = curve([[AT.lift, s2.knee, -60], [AT.deep, 86, -40], [AT.deep + 0.27, 58], [AT.deep + 0.5, 15], [AT.deep + 0.67, 5, 0], [AT.go, 5, 0], [AT.rack, 17, 0], [AT.rack + 0.27, 7, 0], [AT.side, 12], [AT.side + 0.33, 58], [AT.side + 0.6, 96], [AT.put, s1.knee, 25]]);
  /** Таз на такой высоте, чтобы колени были согнуты на k °: стопы стоят. */
  const seat = (f, k) => { const h = b.joint('thigh_r'), p = onBall(b, { ...f, floor: 0 }).p, l = legLength(b, k); b.shift.y += p.y + Math.sqrt(l * l - (h.x - p.x) ** 2 - (h.z - p.z) ** 2) - h.y; };
  const mass = curve([[AT.lift, s2.c.z, -0.5], [AT.deep, mid - 0.015, 0], [AT.deep + 0.5, mid + 0.012], [AT.over, mid, 0], [AT.go, mid, 0], [AT.side, mid], [AT.put, s1.c.z, 0.3]]);

  // ---------- вместе ----------
  const hop = (k) => 0.07 * 16 * (k * (1 - k)) ** 2, share = (t, p, q) => Math.min(1, Math.max(0, (t - p) / (q - p)));
  const bodyLine = curve([[AT.land, 9, -60], [AT.settle, 1], [T, flat.line, 0], [T + AT.press, flat.line, 0], [T + AT.plank, 1], [T + AT.forth, 7, 70]]), bent = curve([[AT.land, 14, -60], [AT.settle, 6], [T, flat.knee, 0], [T + AT.press, flat.knee, 0], [T + AT.plank, 6], [T + AT.forth, 14, 100]]);
  let way = null, turn = null, hops = null;
  const free = (t) => { const k = looks(t); let l, r; trunk(turn(t), k.spine, k.neck, k.blades); for (let i = 0; i < 7; i++) { r = arm(t); seat({ ...FRONT, heel: heel(t) }, knee(t)); l = leg({ ...FRONT, heel: heel(t) }); b.shift.z += mass(t) - b.com(load()).z; } seat({ ...FRONT, heel: heel(t) }, knee(t)); l = leg({ ...FRONT, heel: heel(t) }); return { ...l, arm: r }; };
  const onLine = (u) => { const k = looks(u % T), r = straight(way.y(u), way.z(u), { line: bodyLine(u), knee: bent(u), ...k }); return { ...r, ...leg({ ...BACK, z: zBack, heel: r.heel }) }; };
  const planted = (u) => {
    let l;
    if (u >= AT.land && u <= T + AT.forth) l = onLine(u);
    else {
      const k = looks(u % T); trunk(turn(u % T), k.spine, k.neck, k.blades); chestAt(way.y(u), way.z(u));
      if (u <= AT.off) l = leg({ ...FRONT, heel: heel(u) });
      else if (u >= T + AT.near) l = leg({ ...FRONT, heel: heel(u - T) });
      else {
        const go = u < AT.land, k1 = go ? share(u, AT.off, AT.land) : share(u, T + AT.forth, T + AT.near), w = go ? s5(k1) : 1 - s5(k1);
        l = leg({ x: lerp(FRONT.x, BACK.x, w), z: lerp(FRONT.z, zBack, w), yaw: lerp(FRONT.yaw, BACK.yaw, w), wide: lerp(FRONT.wide, 1, w), heel: hops[go ? 0 : 1](u), up: hop(k1), loose: 0.4 * 16 * (k1 * (1 - k1)) ** 2 });
      }
    }
    return { ...l, arm: onBells() };
  };
  // скорости на стыках берутся у соседнего отрезка
  const e = 1 / 480, slope = (g, u) => (g(u + e) - g(u - e)) / (2 * e);
  turn = curve(pitch.free);
  const still = (t) => { for (let i = 0; i < 3; i++) free(t); return b.chest(); }, speed = (t, d) => { const p = still(t), q = still(t + d); return [(q.y - p.y) / d, (q.z - p.z) / d]; };
  const v2 = speed(AT.lift, 1 / 120), v1 = speed(AT.put, -1 / 120), H = Q.y, Z = Q.z;
  way = {
    y: curve([[AT.put, W.y + DOWN.dy, v1[0]], [AT.off, W.y + 0.486], [at(169.5), W.y + 0.498], [AT.land, H - 0.012], [AT.settle, H - 0.004, -0.12], [T, yLow, 0], [T + AT.press, yLow, 0], [T + AT.plank, H - 0.004, 0.1], [T + AT.forth, H - 0.008], [T + at(34.5), W.y + 0.498], [T + AT.near, W.y + 0.49], [T + AT.lift, W.y + UP.dy, v2[0]]]),
    z: curve([[AT.put, W.z + DOWN.dz, v1[1]], [AT.off, W.z + 0.01], [at(169.5), W.z + 0.035], [AT.land, Z + 0.004], [AT.settle, Z, 0], [T, LOWZ, 0], [T + AT.press, LOWZ, 0], [T + AT.plank, Z + 0.004], [T + AT.forth, Z + 0.012], [T + at(34.5), W.z + 0.04], [T + AT.near, W.z], [T + AT.lift, W.z + UP.dz, v2[1]]]),
  };
  const P = (u) => onLine(u).pitch, K = (u) => onLine(u).heel, a1 = P(AT.land), a2 = slope(P, AT.land + e), k1 = K(AT.land), k2 = slope(K, AT.land + e), c1 = P(T + AT.forth), c2 = slope(P, T + AT.forth - e), d1 = K(T + AT.forth), d2 = slope(K, T + AT.forth - e);
  turn = curve([[AT.forth, c1, c2], [at(34.5), 86], [AT.near, 80], ...pitch.free, [AT.off, 75], [at(169.5), 86], [AT.land, a1, a2]]);
  hops = [curve([[AT.off, 40, 260], [at(169.5), 74], [AT.land, k1, k2]]), curve([[T + AT.forth, d1, d2], [T + at(34.5), 73], [T + AT.near, 38, -260]])];

  // показ начинается с позы, которая на картинке: упор на гантелях, грудь в десяти сантиметрах от пола
  const START = at(13), rows = [], pose = (x) => {
    const t = (x + START) % T;
    const l = t >= AT.put || t <= AT.lift ? planted(t >= AT.put ? t : t + T) : free(t), h = b.hand('r').hold, c = b.com(load());
    rows.push(`${x.toFixed(2)} (${t.toFixed(2)}): корпус ${b.pitch.toFixed(0)}°, таз ${cm(b.hips().y)} ${cm(b.hips().z)}, колено ${l.knee.toFixed(0)}°${l.miss > 0.5 ? ` НОГА НЕ ДОСТАЁТ ${l.miss.toFixed(0)}` : ''}, пятка ${l.heel.toFixed(0)}°, грудь над полом ${cm(b.gapOf())}, ц.т. с гантелями ${cm(c.z)}, рукоять ${h.toArray().map(cm).join(' ')}, локоть ${b.arm.r.elbow.toFixed(0)}°${l.arm.miss > 0.5 ? ` РУКА НЕ ДОСТАЁТ ${l.arm.miss.toFixed(0)}` : ''}, предплечье ${b.arm.r.supination.toFixed(0)}`);
  };
  const plan = [['up', START, AT.plank], ['forth', AT.plank, AT.lift], ['swing', AT.lift, AT.deep], ['drive', AT.deep, AT.over], ['top', AT.over, AT.go], ['lower', AT.go, AT.side], ['down', AT.side, AT.put], ['back', AT.put, AT.settle], ['down', AT.settle, T], ['touch', T, T + AT.press], ['up', T + AT.press, T + START]];
  const res = film(b, log, {
    dur: T, fps: FPS, pose, phases: plan.map(([id, p, q]) => ({ id, dur: q - p })), gear: () => [],
    levels: { deltoid_anterior: 1, deltoid_lateral: 0.7, hamstring: 0.9, gluteal: 0.9, chest: 0.5, triceps: 0.6, quadriceps: 0.6, lower_back: 0.5 },
  });
  rows.filter((_, i) => i % 5 === 0).forEach((r) => log(r));
  return withBells(b, res, { kg: KG });
}
