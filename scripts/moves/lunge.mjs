// Выпады вперёд и в сторону, зашагивания на платформу.
import { V, deg, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Body, SIDES, Y, cm, other, sign } from './lib/body.mjs';
import { stand } from './lib/base.mjs';
import { gripFor } from './lib/grip.mjs';
import { cycle } from './lib/cycle.mjs';
import { KNURL, dumbbells } from './lib/elbow.mjs';
import { dress, planted } from './lib/hands.mjs';
import { goblet } from './lib/lunge-goblet.mjs';
import { root } from './lib/solve.mjs';
import { along, course, flow, footAt, footing, halve, hangArms, instep, legLevels, loads, onPath, put, reachOf, stride, sway, turns } from './lib/lunge-kit.mjs';

/** Снизу вверх: короткая пауза, подъём, пауза, медленное опускание. */
const RISE = [{ id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.3 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.0 }];
/** Гантели в опущенных руках; корпус сдвинут в сторону, поэтому у каждой руки своя запись. */
const pair = (kg) => (b, frames) => dumbbells(kg, { spinL: b.upright('l', frames[0].world) })(b, frames);

/** Участок вокруг колена: по нему видно, сколько осталось до пола. */
const kneeOf = (b, s) => b.patch('knee_' + s, new RegExp(`^(shin|thigh)(_ease\\d)?_${s}`));
/** Ноги в этой позе словами: таз, колени, голеностопы (плюс — носок к голени). */
const legsText = (b) => {
  const w = b.world(), h = b.hips(w), side = (s) => {
    const k = b.joint('shin_' + s, w), a = b.joint('foot_' + s, w), t = b.joint('toes_' + s, w), hip = b.joint('thigh_' + s, w), u = k.clone().sub(hip), v = a.clone().sub(k), f = t.clone().sub(a);
    return `${s}: колено ${deg(u.angleTo(v)).toFixed(0)}° (${cm(k.y)} ${cm(k.z)}), голеностоп ${(63.5 - deg(v.angleTo(f))).toFixed(0)}° (${cm(a.y)} ${cm(a.z)})`;
  };
  return `таз ${h.toArray().map(cm).join(' ')}; ${SIDES.map(side).join('; ')}`;
};

export const moves = {
  // Подъём задней стопы лежит на скамье, почти весь вес — на передней ноге
  'bulgarian-split-squat': (fig, log) => {
    const b = new Body(fig, { ...gripFor(fig, KNURL, 6, log), slant: 6 }), F = 'l', B = 'r', kg = 12, top = 0.4, wide = 0.29;
    const foot = { x: 0.085, z: 0, yaw: 6 }, rear = { x: 0.115, z: -0.86 };
    // колено передней ноги, таз [высота, z], наклон корпуса, задняя стопа: [внизу, наверху]
    const T = { knee: [106, 12], hip: [[0.465, -0.285], [0.872, -0.105]], lean: [26, 9], spine: [1.5, 0.5], neck: [-6, -2.5], drop: [26, 41], curl: [6, 10], side: 0.045 };
    const at = (k, u) => lerp(T[k][0], T[k][1], u);
    b.step(F, foot);
    const ankle = b.joint('foot_' + F), low = V(0, ...T.hip[0]), high = V(0, ...T.hip[1]);
    const body = (u, first) => {
      b.pitch = at('lean', u); b.spine = { flexion: [0, 0, 1, 1, 1].map((v) => v * at('spine', u)) }; b.neck = { flexion: at('neck', u) };
      const h = onPath((t) => low.clone().lerp(high, t * 1.1 - 0.05), V(0, ankle.y, 0), reachOf(at('knee', u)));
      b.hipsAt(h.setX(sign(F) * T.side));
      const front = b.step(F, foot), back = instep(b, B, { ...rear, top, drop: at('drop', u), curl: at('curl', u) });
      const arms = hangArms(b, {}, first);
      return { front, back, arms };
    };
    const skin = b.patch('knee', new RegExp(`^(shin|thigh)(_ease\\d)?_${B}`)), gap = () => b.gap(skin, Y, 0);
    body(1, true);
    // опора стоит так далеко, чтобы внизу заднее колено было чуть выше пола
    rear.z = root((z) => { rear.z = z; body(0); return (gap() - 0.035) * 10; }, rear.z, rear.z - 0.02, 1e-4, 8);
    const edge = b.joint('foot_' + B).z - 0.042;
    const say = (u, name) => {
      const r = body(u), w = b.world(), c = b.com(loads(b, kg, w), w), h = b.hips(w), k = b.joint('shin_' + F, w), j = b.joint('shin_' + B, w), a = b.joint('foot_' + B, w), e = b.hand('r', w);
      const share = (c.z - a.z) / (b.arch(foot) - a.z);
      log(`${name}: таз ${cm(h.y)} ${cm(h.z)}, переднее колено ${r.front.knee.toFixed(0)}° (${cm(k.y)} ${cm(k.z)}), заднее ${r.back.knee.toFixed(0)}° (${cm(j.y)} ${cm(j.z)}), до пола ${cm(gap())} см, задний голеностоп ${cm(a.y)} ${cm(a.z)}, не хватает ${r.back.miss.toFixed(0)} мм`);
      log(`   центр тяжести ${cm(c.x)} ${cm(c.z)}: на передней ноге ${(share * 100).toFixed(0)}%; плечо ${e.shoulder.toArray().map(cm).join(' ')}, гантель ${e.hold.toArray().map(cm).join(' ')}, руки: ошибка ${r.arms.toFixed(1)}, ${b.text()}`);
    };
    log(`пальцы задней стопы z ${rear.z.toFixed(3)}, край скамьи ${edge.toFixed(3)}`);
    say(1, 'наверху'); say(0.5, 'посередине'); say(0, 'внизу');
    return cycle(b, log, {
      rhythm: tempo(RISE), grips: 'rl', pose: (u) => { body(u); },
      levels: legLevels({ quads: 1, glute: 0.9, medius: 0.5, hams: 0.4, inner: 0.35 }, F),
      gear: (frames) => [...pair(kg)(b, frames), { kind: 'bench', top, width: wide, length: 1.15, thick: 0.075, from: -0.575, alone: true, at: [0.14, round(edge - wide / 2), 90] }],
    });
  },

  // Шаг вперёд, колени под прямым углом, толчок обратно; ноги меняются
  'dumbbell-lunge': (fig, log) => {
    const b = new Body(fig, { ...gripFor(fig, KNURL, 6, log), slant: 6 }), kg = 12, foot = { x: 0.1, z: 0, yaw: 6 };
    const rhythm = turns([{ id: 'touch', dur: 0.2 }, { id: 'up', dur: 2.1 }, { id: 'top', dur: 0.2 }, { id: 'down', dur: 2.3, next: true }]);
    const spine = (u) => ({ flexion: [0, 0, 1, 1, 1].map((v) => v * lerp(0.3, 1, u)) }), mass = () => b.com(loads(b, kg)), gap = (s) => b.gap(kneeOf(b, s), Y, 0);
    const T = { heel: 60, hip: 0.495, lean: [2, 7], shin: 0.115 };
    hangArms(b, {}, true);
    for (let i = 0; i < 3; i++) { stand(b, { feet: foot, hip: 0.872, lean: T.lean[0], spine: spine(0).flexion, neck: -0.5, load: loads(b, kg) }, i > 1 ? log : null); hangArms(b); }
    const c0 = mass();
    // низ: заднее колено чуть выше пола — отсюда место таза; голень впереди почти отвесная — отсюда длина шага
    b.pitch = T.lean[1]; b.spine = spine(1);
    const low = halve((y) => { b.hipsAt(V(0, y, T.hip)); put(b, 'r', footAt(fig, foot, T.heel)); return gap('r') - 0.035; }, 0.44, 0.6);
    const long = halve((z) => { put(b, 'l', footAt(fig, { ...foot, z })); return T.shin - (b.joint('shin_l').z - z); }, 0.7, 1.05);
    hangArms(b);
    const c1 = mass();
    log(`низ: таз ${cm(low)} см, шаг ${cm(long)} см, центр тяжести z ${cm(c0.z)} → ${cm(c1.z)}; ${legsText(b)}`);
    // шагающая стопа: пятка вверх, отрыв носком, перенос, касание пяткой, вся стопа на полу
    const air = [0.13, 0.6], tilt = flow([[0, 0], [0.16, 26], [0.37, 6], [0.55, -12], [0.74, 0]]), knee = [[0.19, 63], [0.5, 59], [0.82, 31]];
    // куда человек давит на пол: в шаге — на опорную стопу, от пятки к носку, после касания передняя нога тормозит тело
    const push = { x: [[0.07, 0.09], [0.505, 0.09], [0.74, 0]], z: [[0.02, 0.03], [0.3, 0.17], [0.495, 0.18], [0.575, 0.78], [0.68, 0.78], [0.78, c1.z]] };
    const cx = sway(along(rhythm, push.x, (W) => sign(other(W))), rhythm.total, 2.5), cz = sway(along(rhythm, push.z), rhythm.total, 2.5);
    const y = flow([[0, 0.872], [0.3, 0.842], [0.555, 0.77], [1, low]]);
    // центр тяжести с гантелями относительно таза: наклон корпуса и вынесенная нога сдвигают его вперёд
    const off = { x: flow([[0, 0.002], [0.3, 0.008], [1, 0]]), z: flow([[0, 0.02], [0.3, 0.043], [0.52, 0.054], [1, 0.073]]) };
    const heel = flow([[0.16, 0], [0.58, 36], [1, T.heel]]), lean = flow([[0, T.lean[0]], [1, T.lean[1]]]), turn = flow([[0, 0], [0.6, 4], [1, 3]]);
    // k — доля пути вниз, W — шагающая нога
    const now = (t) => { const { id, side: W } = rhythm.find(t); return { id, W, S: other(W), k: rhythm.down(t) }; };
    const trunk = (t, { S, k } = now(t)) => {
      const c = sign(S);
      b.pitch = lean(k); b.spine = { ...spine(k), rotation: -c * turn(k) / 5 }; b.pelvis = { rotation: c * turn(k) }; b.neck = { flexion: lerp(-0.5, -2, k) };
      b.hipsAt(V(cx(t) + c * off.x(k), y(k), cz(t) - off.z(k)));
    };
    const go = Object.fromEntries(rhythm.phases.filter((p) => p.id === 'up' || p.id === 'down').map(({ id, side, from, to }) => {
      const hip = (k) => { trunk(id === 'down' ? from + k * (to - from) : to - k * (to - from), { S: other(side), k }); const h = b.joint('thigh_' + side); return side === 'r' ? h : h.setX(-h.x); };
      return [id + side, stride(fig, { from: foot, to: { ...foot, z: long }, tilt, air, hip, knee })];
    }));
    const body = (t) => {
      const { id, W, S, k } = now(t), pose = (go[id + W] ?? ((q) => footAt(fig, { ...foot, z: q ? long : 0 })))(k);
      trunk(t);
      const rear = put(b, S, footAt(fig, foot, heel(k))), front = put(b, W, pose), arms = hangArms(b);
      return { rear, front, arms };
    };
    const res = cycle(b, log, {
      rhythm, grips: 'rl', pose: (_, t) => { body(t); },
      levels: legLevels({ quads: 1, glute: 0.9, medius: 0.4, hams: 0.4, inner: 0.35, calf: 0.3 }),
      gear: (frames) => pair(kg)(b, frames),
    });
    footing(b, res.frames, kg, log);
    return res;
  },

  // Одна стопа всё время на платформе, другая шагает к ней с пола и обратно
  'step-up': (fig, log) => {
    const b = new Body(fig, { ...gripFor(fig, KNURL, 6, log), slant: 6 }), F = 'l', B = other(F), kg = 12, top = 0.4;
    const foot = { x: 0.1, z: 0, y: top, yaw: 6 }, floor = { x: 0.1, z: -0.42, y: 0, yaw: 6 };
    const rhythm = course([{ id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.9 }, { id: 'top', dur: 0.35 }, { id: 'down', dur: 2.1 }]);
    // q — доля пути вверх: 0 — одна стопа на полу, 1 — обе на платформе
    const lean = flow([[0, 16], [0.34, 27], [1, 3]]), y = flow([[0, 0.846], [0.36, 0.918], [0.68, 1.14], [1, top + 0.872]]), turn = flow([[0, 3], [1, 0]]);
    const spine = (q) => lerp(1, 0.3, q);
    const air = [0.31, 0.92], tilt = flow([[0.08, 0], [0.4, 56], [0.68, 14], [0.97, 0]]);
    const go = stride(fig, { from: floor, to: foot, tilt, air, lift: 0, via: { y: [[0.61, 0.525]], z: [[0.55, -0.255]] } });
    const front = footAt(fig, foot);
    const push = { x: [[0, 0], [0.26, 0], [0.36, 0.09], [0.86, 0.085], [1, 0]], z: [[0, -0.14], [0.03, -0.24], [0.24, -0.24], [0.36, 0], [0.8, 0.05], [1, 0.05]] };
    const cx = sway(along(rhythm, push.x.map(([q, v]) => [1 - q, v * sign(F)])), rhythm.total, 2.6), cz = sway(along(rhythm, push.z.map(([q, v]) => [1 - q, v])), rhythm.total, 2.6);
    const mass = () => b.com(loads(b, kg)), h = V(0, 0.846, -0.25);
    const body = (t, first) => {
      const q = rhythm.u(t), pose = go(q);
      b.pitch = lean(q); b.spine = { flexion: [0, 0, 1, 1, 1].map((v) => v * spine(q)), rotation: turn(q) / 5 }; b.pelvis = { rotation: -turn(q) }; b.neck = { flexion: lerp(-5, -1, q) };
      let l, r, arms;
      for (let i = 0; i < (first ? 8 : 4); i++) { b.hipsAt(h.setY(y(q))); l = put(b, F, front); r = put(b, B, pose); arms = hangArms(b, {}, first && !i); const m = mass(); h.x += cx(t) - m.x; h.z += cz(t) - m.z; }
      return { l, r, arms, q };
    };
    body(0, true);
    const res = cycle(b, log, {
      rhythm, grips: 'rl', pose: (_, t) => { body(t); },
      levels: legLevels({ quads: 1, glute: 0.9, medius: 0.5, hams: 0.4, inner: 0.3, calf: 0.3 }, F),
      gear: (frames) => [...pair(kg)(b, frames), { kind: 'stepbox', top, width: 0.56, depth: 0.42, at: [0, 0.125] }],
    });
    footing(b, res.frames, kg, log, { floors: [0, top] });
    return res;
  },

  // Широкий шаг в сторону: одна нога сгибается, вторая прямая; гантель стоит у груди на ладонях
  'side-lunge': (fig, log) => {
    const kg = 12, b = new Body(fig), C = goblet(fig, kg, {}, log), W = 'l', S = 'r';
    dress(b, C);
    const rhythm = course([{ id: 'touch', dur: 0.25 }, { id: 'up', dur: 2.2 }, { id: 'top', dur: 0.35 }, { id: 'down', dur: 2.3 }]);
    const stay = { x: 0.1, z: 0, yaw: 6 }, T = { hip: 0.58, knee: 95, straight: 9, lean: [3, 32], yaw: 14 };
    const lean = flow([[0, T.lean[0]], [0.5, lerp(...T.lean, 0.35)], [1, T.lean[1]]]);
    // корпус и гантель; k — доля пути вниз
    const trunk = (k) => { b.pitch = lean(k); b.spine = { flexion: [0, 0, 1, 1, 1].map((v) => v * lerp(0.6, 1.2, k)) }; b.neck = { flexion: lerp(0, -4.5, k) }; };
    let bell;
    const hold = () => { // гантель стоит у груди и наклоняется вместе с корпусом, но вдвое меньше
      const w = V(0, Math.cos(rad(b.pitch / 2)), Math.sin(rad(b.pitch / 2))), { q, from } = C.place(w), t = rad(b.pitch), c = [-0.15, 0.245];
      const m = SIDES.reduce((p, s) => p.add(b.joint('upper_arm_' + s)), V(0, 0, 0)).multiplyScalar(0.5).add(V(0, c[0] * Math.cos(t) - c[1] * Math.sin(t), c[0] * Math.sin(t) + c[1] * Math.cos(t)));
      const r = planted(b, 'r', { p: m.clone().add(from), q, pole: V(-0.3, -1, 0), wrist: -40, lim: { hand: [-85, 60], deviation: [-20, 30] } });
      b.mirror('r', ['arm']);
      bell = m;
      return { ...r, track: C.track(m, w) };
    };
    const load = () => [[kg / 72, bell]], over = b.arch(stay);
    // стоя
    trunk(0);
    const h = V(0, 0.872, 0), first = footAt(fig, stay);
    b.hipsAt(h); b.aimAt('r', b.joint('upper_arm_r').add(V(0.1, -0.1, 0.18)), V(-0.3, -1, 0), 0);
    for (let i = 0; i < 6; i++) { b.hipsAt(h); put(b, S, first); put(b, W, first); hold(); h.z += over - b.com(load()).z; }
    const knee0 = put(b, S, first).knee;
    // внизу: вторая нога прямая — отсюда место таза; колено рабочей согнуто на T.knee — отсюда ширина шага
    trunk(1);
    h.set(0.55, T.hip, h.z - 0.1);
    let wide = 0.85, knee, arms, out = 0.4;
    const far = (joint, foot, bend) => { const dy = joint.y - foot.y, dz = joint.z - foot.z; return Math.sqrt(reachOf(bend) ** 2 - dy * dy - dz * dz); };
    for (let i = 0; i < 14; i++) {
      b.hipsAt(h);
      const s = footAt(fig, stay).p, w = footAt(fig, { ...stay, x: wide, yaw: T.yaw });
      h.x += s.x + far(b.joint('thigh_' + S), s, T.straight) - b.joint('thigh_' + S).x;
      wide = b.joint('thigh_' + W).x + far(b.joint('thigh_' + W), w.p, T.knee);
      put(b, S, first); knee = put(b, W, w, V(out, 0, 1)); arms = hold();
      out += (wide + 0.015 - b.joint('shin_' + W).x) * 3; // колено — над стопой
      h.z += over - b.com(load()).z;
    }
    const c1 = b.com(load());
    log(`внизу: таз ${h.toArray().map(cm).join(' ')}, шаг ${cm(wide)}, колено ${knee.knee.toFixed(0)}°, ${legsText(b)}`);
    log(`   центр тяжести ${cm(c1.x)} ${cm(c1.z)}: на рабочей ноге ${((c1.x + stay.x) / (wide + stay.x) * 100).toFixed(0)}%; колено x ${cm(b.joint('shin_' + W).x)}, вынос ${out.toFixed(2)}; руки: ошибка ${arms.error.toFixed(1)}, довёрнуто ${arms.tilt.toFixed(0)}°, ${b.text()}`);
    // путь: рабочая стопа отрывается, тело само уходит вбок и встаёт на неё; вторая нога почти прямая — она и задаёт высоту таза
    const there = { ...stay, x: wide, yaw: T.yaw }, air = [0.07, 0.59], tilt = flow([[0, 0], [0.2, 13], [0.42, 6], [0.59, 6], [0.84, 0]]);
    const go = stride(fig, { from: stay, to: there, tilt, air, lift: 0.06, via: { x: [[0.5, -0.32]] } }), pole = flow([[0.1, 0], [1, out]]), straight = flow([[0, knee0], [0.35, 17], [0.6, 14], [1, T.straight]]);
    // куда человек давит на пол: на стоящую ногу, пока вторая в воздухе, потом — на рабочую
    const push = [[0, 0], [0.06, -0.1], [0.42, -0.09], [0.55, 0.77], [0.72, 0.77], [0.89, 0.587], [1, 0.587]];
    const cx = sway(along(rhythm, push), rhythm.total, 2.1);
    const body = (t) => {
      const k = rhythm.down(t), pose = go(k);
      let s, w, r;
      trunk(k);
      for (let i = 0; i < 4; i++) {
        b.hipsAt(h);
        const a = b.joint('thigh_' + S);
        h.y += first.p.y + Math.sqrt(reachOf(straight(k)) ** 2 - (a.x - first.p.x) ** 2 - (a.z - first.p.z) ** 2) - a.y;
        b.hipsAt(h); s = put(b, S, first); w = put(b, W, pose, V(pole(k), 0, 1)); r = hold();
        const c = b.com(load()); h.x += cx(t) - c.x; h.z += over - c.z;
      }
      return { s, w, r, k };
    };
    h.set(0, 0.872, h.z);
    
    const res = cycle(b, log, {
      rhythm, pose: (_, t) => ({ tracks: { bell: body(t).r.track } }),
      levels: { ...legLevels({ quads: 1, glute: 0.9, medius: 0.4, hams: 0.4, inner: 1 }, W), [`abductors@${S}`]: 0.5 },
      gear: () => [{ kind: 'dumbbell', kg, r: KNURL }],
    });
    footing(b, res.frames, kg, log, { load: (world) => [[kg / 72, V(...res.extra.tracks.bell[res.frames.findIndex((f) => f.world === world)].slice(0, 3))]] });
    return res;
  },
};
