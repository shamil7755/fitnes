// Лэндмайн: дальний конец грифа закреплён в шарнире на полу, ноги толкают, руки дожимают; кисти ходят по дуге вокруг шарнира, корпус подаётся за грифом.
import { V, lerp, round, s5 } from './kit.mjs';
import { SIDES, Y, along, at, cm, elbowTo } from './body.mjs';
import { sink, tell } from './squat-body.mjs';
import { root } from './solve.mjs';
import { fast } from './swings.mjs';

const say = (p) => p.toArray().map(cm).join(' '), ease = (a, z, t) => s5(Math.min(1, Math.max(0, (t - a) / (z - a))));

/**
 * Взрывной толчок; на картинке — низ подседа. legs, arms, toes — [начало, конец] разгибания ног, рук и подъёма на носки, с; top — до какой секунды руки остаются прямыми, back — когда кисти вернулись к плечам, sit — [начало, конец] подседа: его конец — конец цикла.
 * Возвращает { total, phases, knee(t), arm(t), heel(t) }: доли 0…1 (knee: 1 — низ подседа; arm: 1 — руки прямые).
 */
export function burst({ legs = [0, 0.46], arms = [0.2, 0.8], toes = [0.24, 0.62], top = 1.25, back = 2.55, sit = [2.45, 3.4] } = {}) {
  const T = sit[1], x = (t) => ((t % T) + T) % T;
  return {
    total: T, phases: [{ id: 'up', from: 0, to: arms[1] }, { id: 'top', from: arms[1], to: top }, { id: 'down', from: top, to: back }, { id: 'touch', from: back, to: T }], u: () => 0,
    knee: (t) => 1 - ease(...legs, x(t)) + ease(...sit, x(t)), arm: (t) => ease(...arms, x(t)) - ease(top, back, x(t)), heel: (t) => ease(...toes, x(t)) - ease(top, lerp(top, back, 0.6), x(t)),
  };
}

/**
 * Толчок грифа в шарнире. pose(t) → { knee, arm, heel } — доли: knee — глубина подседа (1 — низ), arm — путь рук (1 — прямые), heel — подъём на носки.
 * hands: { r, l } — у каждой кисти { from — сколько от шарнира вдоль грифа, side — вбок от оси, м }; без l работает одна правая, а rest(b) ставит левую руку.
 * x: [внизу, вверху] — где кисти по ширине; rack: { up, out } — кисти у груди в подседе: выше и впереди плечевых суставов, м; от этого места считается шарнир. Когда человек встаёт, гриф по дуге уходит от груди вперёд. bend — остаток сгиба локтя наверху, °.
 * body: { knee: [стоя, в подседе], lean, over: [стоя, в подседе, руки прямые] — наклон корпуса, ° и насколько центр тяжести впереди середины стоп, м; heel — подъём пятки, °; neck, turn(k, e) — поворот корпуса, ° }.
 */
export function mine(b, log, { G, hands, x = [0, 0], rack, bend = 7, feet, body, poles, wrist = [-4, 0], girdle = [[0, 14], [-2, 3]], share = 0.16, rest = () => {}, pose, rhythm, levels, gear = () => [G], near }) {
  const sides = SIDES.filter((s) => hands[s]), stops = [body.knee, body.lean, body.over], mid = b.arch(feet), S = () => sides.reduce((v, s) => v.add(b.joint('upper_arm_' + s)), V(0, 0, 0)).divideScalar(sides.length);
  let y = 1.3, far = 0.56, z = mid - 0.05, P = V(x[0], 1.25, 0.25), worst = 0, miss = 0;
  /** Место кистей на дуге на высоте h и вбок w. */
  const arc = (w, h) => V(w, h, G.z - Math.sqrt(G.hold ** 2 - (h - G.y) ** 2 - (w - G.x) ** 2));
  const set = (k, e, heel, v) => {
    const mix = (p) => lerp(lerp(p[0], p[1], k), p[2] ?? p[0], e);
    const legs = sink(b, { feet: { ...feet, r: { ...feet.r, heel: body.heel * heel }, l: { ...feet.l, heel: body.heel * heel } }, knee: lerp(lerp(body.knee[0], body.knee[1], k), body.knee[2] ?? body.knee[0], e), z: v, lean: mix(body.lean) });
    return { legs, over: mix(body.over) };
  };
  /** Поза: сначала ноги и корпус, потом кисти на дуге и руки. free — шарнир ещё не поставлен, кисти просто у груди. */
  const place = (k, e, heel, iters = 40, free = false) => {
    let legs;
    for (const s of sides) Object.assign(b.arm[s], { protraction: lerp(...girdle[0], e), elevation: lerp(...girdle[1], e) });
    const n = body.neck ?? [0, 0, 0], turn = body.turn?.(k, e) ?? 0;
    b.yaw = turn * 0.4; b.spine = { flexion: 0, rotation: turn * 0.12 }; b.neck = { flexion: lerp(lerp(n[0], n[1], k), n[2], e), rotation: -turn * 0.3 };
    for (let i = 0; i < 2; i++) {
      z = root((v) => { const { over } = set(k, e, heel, v); return b.com([[share, P]]).z - mid - over; }, z, z + 0.004, 1e-6, 40);
      legs = set(k, e, heel, z).legs; rest(b);
      const c = S();
      if (free) P = V(x[0], c.y + rack.up, c.z + rack.out);
      else {
        const low = arc(x[0], c.y + rack.up), r = lerp(low.distanceTo(c), far, e), w = lerp(x[0], x[1], e);
        if (e < 1e-6) y = low.y; else y = root((h) => arc(w, h).distanceTo(c) - r, Math.max(y, low.y), Math.max(y, low.y) + 0.01, 1e-6, 40);
        P = arc(w, y);
      }
      const hinge = V(G.x, G.y, G.z), d = free ? V(0, 0.55, -0.83).normalize() : P.clone().sub(hinge).normalize(), right = Y.clone().cross(d).normalize(), axis = d.clone().negate(), out = {};
      for (const s of sides) {
        const h = hands[s], q = (free ? P.clone().addScaledVector(d, h.from - G.hold) : hinge.clone().addScaledVector(d, h.from)).addScaledVector(right, (s === 'r' ? 1 : -1) * h.side), po = poles(e, k); if (s === 'l') po.x *= -1;
        if (place.first) { b.aimAt(s, q.clone().add(V(0, -0.07, -0.03)), po, 0); }
        const r = b.reach(s, (a) => [at(a.hold, q, 4000), along(a.dir, axis, 40), elbowTo(a, po, 40)], { iters, wrist: lerp(...wrist, e), lim: { hand: [-38, 36], deviation: [-32, 32] } });
        out[s] = q; if (i) worst = Math.max(worst, r.error);
      }
      place.first = false; place.at = out;
    }
    miss = Math.max(miss, ...legs.map((l) => l.miss));
    return { at: place.at, tracks: { mine: P.toArray().map((v) => round(v)) } };
  };
  place.first = true;
  b.steps(feet);
  for (let i = 0; i <= 10; i++) place(i / 10, 0, 0, i ? 60 : 200, true);
  for (let i = 0; i < 4; i++) place(1, 0, 0, 120, true);
  // шарнир стоит там, откуда гриф приходит к груди в подседе
  G.z = round(P.z + Math.sqrt(G.hold ** 2 - (P.y - G.y) ** 2 - (P.x - G.x) ** 2));
  for (let i = 10; i >= 0; i--) place(i / 10, 0, 0, 60);
  // длина прямых рук
  for (let i = 1; i <= 20; i++) place(0, i / 20, i / 20, 60);
  for (let i = 0; i < 30; i++) { place(0, 1, 1, 60); far += Math.max(-0.02, Math.min(0.02, (Math.min(...sides.map((s) => b.arm[s].elbow)) - bend) * 0.0015)); }
  worst = miss = 0;
  const trunk = b.patch('корпус и ноги', /^(spine|pelvis|thigh|shin|neck|head)/);
  for (const [k, e, heel] of [[0, 0, 0], [0.5, 0, 0], [1, 0, 0], [0.5, 0, 0], [0, 0, 0], [0, 0.25, 0.3], [0, 0.5, 0.6], [0, 0.75, 1], [0, 1, 1]]) {
    for (let i = 0; i < 4; i++) place(k, e, heel, 80);
    const c = S(), hinge = V(G.x, G.y, G.z), d = P.clone().sub(hinge).normalize(), tip = hinge.clone().addScaledVector(d, 2.2);
    tell(b, log, `подсед ${k}, руки ${e}`, feet, [[share, P]]);
    let gap = Infinity; const skin = b.surface(trunk); for (let i = 0; i < skin.length; i += 3) gap = Math.min(gap, Math.hypot(skin[i] - tip.x, skin[i + 1] - tip.y, skin[i + 2] - tip.z));
    log(`   кисти ${say(P)} (от плеч ${say(P.clone().sub(c))}), гриф к полу ${(Math.asin(d.y) * 180 / Math.PI).toFixed(0)}°, конец грифа до тела ${cm(gap)} см, ${sides.map((s) => `${s}: ${b.text(s)}`).join(' | ')}`);
  }
  // к началу цикла руки приходят по шагам
  const p0 = pose(0);
  for (let i = 0; i <= 12; i++) place(p0.knee * i / 12, p0.arm * i / 12, p0.heel * i / 12, 60);
  worst = miss = 0;
  const res = fast(b, log, { rhythm, levels, gear, pose: (_, t) => { const p = pose(t); return place(p.knee, p.arm, p.heel); } });
  log(`шарнир в ${say(V(G.x, G.y, G.z))}, ошибка подбора до ${worst.toFixed(1)}${miss > 0.5 ? `, НОГА НЕ ДОСТАЁТ ${miss.toFixed(0)} мм` : ''}`);
  near?.(res);
  return res;
}
