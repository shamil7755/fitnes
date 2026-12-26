// Прыжки: скакалка, «звёздочка», бёрпи.
import * as THREE from 'three';
import { V, elbowSide, lerp, rad, round, s5, tempo } from './lib/kit.mjs';
import { Body, Y, along, at, cm, elbowTo } from './lib/body.mjs';
import { gripFor } from './lib/grip.mjs';
import { FPS, balance, curve, foot, hopper, leap, legText, loop, rise } from './lib/jumps-air.mjs';
import { burpee } from './lib/jumps-burpee.mjs';
import { ropeEnds, ropeLine } from '../../src/body/gear/jumps.ts';

/** Свободная кисть: в покое пальцы и так мягко согнуты, к мизинцу — чуть сильнее. */
const LOOSE = {
  index_01: { flexion: 0, spread: -1 }, index_02: { flexion: 4 }, index_03: { flexion: 3 },
  middle_01: { flexion: 2 }, middle_02: { flexion: 6 }, middle_03: { flexion: 4 },
  ring_01: { flexion: 4, spread: 1 }, ring_02: { flexion: 8 }, ring_03: { flexion: 5 },
  little_01: { flexion: 6, spread: 3 }, little_02: { flexion: 8 }, little_03: { flexion: 5 },
  thumb_01: { flexion: 3, abduction: 2 }, thumb_02: { flexion: 5 }, thumb_03: { flexion: 3 },
};

/** Икры в полную силу, передняя часть голени слабее. Мышцы названы по одной: в группе calves есть крошечный кусочек, который светится точкой у лодыжки. */
const CALVES = { gastrocnemius_medial: 1, gastrocnemius_lateral: 1, soleus: 1, fibularis_longus: 0.8, tibialis_anterior: 0.4, extensor_digitorum_longus: 0.4 };

export const moves = {
  // Маленькие прыжки на подушечках: шнур проходит под ногами в самой верхней точке прыжка
  'jump-rope': (fig, log) => {
    const N = 16, T = N / FPS, AIR = 0.25, JUMPS = 4, UNDER = 2, half = AIR / 2, sole = { x: 0.055, z: 0, yaw: 6 }, over = 0.1; // over — где центр тяжести по z: над подушечками
    const G = { kind: 'skiprope', length: 0, r: 0.0062, grip: 0.0135, tip: 0.1, lag: rad(12) }, turnAt = (t) => Math.PI + G.lag + (2 * Math.PI * t) / T; // t = 0 — середина полёта, шнур под ногами
    const b = new Body(fig, { ...gripFor(fig, G.grip, 4, log), slant: 4 });
    b.spine = { flexion: [1, 1, 1, 0, 0] }; b.neck = { flexion: -1 };
    b.pitch = 3;
    // руки у бёдер: локти у корпуса, предплечья вперёд и наружу, запястья ровные
    b.setArm('r', { flexion: -20, abduction: 8, rotation: 14, elbow: 56, supination: -4 }); b.mirror('r', ['arm']);
    const rest = b.hand('r'), pole = elbowSide(rest).normalize(), from = rest.hold.clone().sub(rest.shoulder);
    /** Кисти описывают маленькие круги и чуть опережают шнур: конец рукояти идёт за ним. */
    const arms = (turn) => {
      const out = V(0, Math.cos(turn + 0.4), Math.sin(turn + 0.4)), p = b.joint('upper_arm_r').add(from).addScaledVector(out, 0.02), dir = rest.dir.clone().addScaledVector(out, -0.14).normalize();
      const r = b.reach('r', (h) => [at(h.hold, p), along(h.dir, dir), elbowTo(h, pole, 160)], { lim: { hand: [-40, 40] } }), hold = b.hand('r').hold;
      b.mirror('r', ['arm']);
      return { ...r, p: hold, off: hold.distanceTo(p) * 1000 };
    };
    // высота центра тяжести при касании: колени чуть согнуты
    b.hipsAt(V(0, 0.9, over - 0.05));
    let lo = 0.95, hi = 1.1;
    for (let i = 0; i < 24; i++) { const y = (lo + hi) / 2, r = balance(b, V(0, y, over), () => { const f = foot(b, 'r', { ...sole, heel: 31 }); b.mirror('r', ['leg']); return f; }); if (r.knee > 23) lo = y; else hi = y; }
    const y0 = lo, height = curve([...leap(-half, AIR, y0 + 0.004, y0), [T / 2, y0 - 0.075, 0, 6]], T), lean = curve([[0, 2.5], [T / 2, 5]], T);
    log(`касание: центр тяжести на ${cm(y0)} см, прыжок на ${cm(rise(AIR))} см`);
    const jump = hopper(b, { period: T, flights: [{ off: -half, on: half, heel: [31, 38, 31], low: 5, knee: 23 }], com: (t) => V(0, height(t), over), place: () => sole, posture: (t) => { b.pitch = lean(t); } });
    const rows = [], res = loop(b, log, {
      rhythm: tempo([{ id: 'hold', dur: JUMPS * T }]), levels: { ...CALVES, quadriceps: 0.5, forearm: 0.4 }, gear: () => [G], grips: 'r',
      // повтор начинается чуть раньше середины полёта: стопы уже в воздухе, шнур опускается перед ними
      pose: (time) => {
        const t = time - UNDER / FPS, leg = jump(t), turn = turnAt(t), r = arms(turn);
        rows.push(`${time.toFixed(3)} ${legText(b, leg)}, низ ${cm(b.gap(b.patch('sole', /^(foot|toes)_r/), Y, 0))} | рука ${r.error.toFixed(2)}, мимо ${r.off.toFixed(2)} мм, кисть ${b.arm.r.hand.toFixed(1)} ${b.arm.r.deviation.toFixed(1)}, локоть ${b.arm.r.elbow.toFixed(0)}, супинация ${b.arm.r.supination.toFixed(0)}`);
        return { at: { r: r.p }, tracks: { rope: [round(Math.cos(turn), 1e5), round(Math.sin(turn), 1e5)] } };
      },
    });
    rows.slice(-N).forEach((r) => log(r));
    // длина шнура: чуть больше, чем до пола, — внизу он на мгновение ложится на него и проходит под обеими стопами
    const ends = (i) => { const g = res.extra.grip[i % N]; return ropeEnds({ grip: { p: V(...g), q: new THREE.Quaternion(...g.slice(3)) } }, G.tip); }, [e0, e1] = ends(UNDER);
    lo = 1.5; hi = 4;
    for (let i = 0; i < 30; i++) { G.length = (lo + hi) / 2; const low = Math.min(...ropeLine(e0, e1, G.length, turnAt(0), { lag: G.lag }).map((p) => p.y)); if (low > -0.04) lo = G.length; else hi = G.length; }
    G.length = round(G.length);
    // как близко шнур проходит от тела — и в кадрах, и между ними
    const body = b.patch('body', /^(?!hand|index|middle|ring|little|thumb)/), near = [];
    for (let i = 0; i < N * 4; i++) {
      jump(i / 4 / FPS - UNDER / FPS); arms(turnAt(i / 4 / FPS - UNDER / FPS));
      const P = b.surface(body), h = b.grip('r', b.world()), [c, d] = ropeEnds({ grip: { p: V(...h), q: new THREE.Quaternion(...h.slice(3)) } }, G.tip), line = ropeLine(c, d, G.length, turnAt(i / 4 / FPS - UNDER / FPS), { lag: G.lag, floor: G.r });
      let m = Infinity, q = null;
      for (let v = 0; v < P.length; v += 9) for (const l of line) { const k = Math.hypot(P[v] - l.x, P[v + 1] - l.y, P[v + 2] - l.z); if (k < m) { m = k; q = V(P[v], P[v + 1], P[v + 2]); } }
      near.push({ m: m - G.r, text: `${(i / 4).toFixed(2)}: ${cm(m - G.r)} см у ${q.toArray().map(cm).join(' ')}, край шнура ${line[36].toArray().map(cm).join(' ')}` });
    }
    near.sort((x, y) => x.m - y.m);
    log(`шнур ${G.length.toFixed(2)} м, рукояти на ${cm(e0.distanceTo(e1))} см друг от друга; ближе всего к телу в кадрах:\n  ${near.slice(0, 6).map((x) => x.text).join('\n  ')}`);
    return res;
  },

  // Прыжки «звёздочка»: ноги врозь — руки через стороны над головой, ноги вместе — руки вниз
  'jumping-jack': (fig, log) => {
    const T = 32 / FPS, AIR = 7 / FPS, CYCLES = 2, START = -5 / FPS, over = 0.085, WIDE = { x: 0.36, z: 0, yaw: 16 }, NEAR = { x: 0.075, z: 0, yaw: 7 };
    const b = new Body(fig, { grip: LOOSE });
    const lean = curve([[0, 5], [T / 4, 3], [T / 2, 5], [(3 * T) / 4, 3]], T), wide = (t) => Math.cos((2 * Math.PI * t) / T); // 1 — ноги врозь, руки вверху; -1 — ноги вместе, руки внизу
    /** Рука на высоте k: 0 — внизу у бедра, 1 — над головой. Ладонь внизу смотрит на бедро, над головой — вперёд и внутрь. */
    const arms = (k, drag) => {
      const a = rad(lerp(13, 166, k)), turn = b.turn(), mix = (p, q, r) => p.clone().multiplyScalar((1 - k) ** 2).addScaledVector(q, 2 * k * (1 - k)).addScaledVector(r, k * k);
      const u = V(-Math.sin(a), -Math.cos(a), lerp(0.03, 0.12, k)), m = mix(V(0.25, 0, 1), V(0, 0.5, 0.9), V(1, 0, 0.3));
      Object.assign(b.arm.r, { protraction: lerp(0, 3, k), elevation: lerp(-2, 9, k) });
      b.aim('r', { u: u.applyQuaternion(turn), m: m.applyQuaternion(turn), bend: 12 + 8 * k ** 3, twist: lerp(-6, 42, k * k) });
      Object.assign(b.arm.r, { hand: drag, deviation: 0 });
      b.mirror('r', ['arm']);
    };
    const posture = (t) => {
      const w = wide(t), k = (1 + w * (1 + 0.25 * (1 - w * w))) / 2, v = -Math.sin((2 * Math.PI * t) / T);
      b.pitch = lean(t); b.spine = { flexion: [0, 0, 0, -1, -1] }; b.neck = { flexion: -1.5 };
      arms(k, 9 * v);
    };
    const half = T / 4, flights = [{ off: half - AIR / 2, on: half + AIR / 2, heel: [28, 36, 30], low: 2, knee: 16 }, { off: 3 * half - AIR / 2, on: 3 * half + AIR / 2, heel: [28, 36, 30], low: 2, knee: 16 }];
    const place = (t) => { const x = ((t % T) + T) % T, k = x < 2 * half ? 1 - s5(Math.min(1, Math.max(0, (x - flights[0].off) / AIR))) : s5(Math.min(1, Math.max(0, (x - flights[1].off) / AIR))); return { x: lerp(NEAR.x, WIDE.x, k), z: 0, yaw: lerp(NEAR.yaw, WIDE.yaw, k) }; };
    // высота центра тяжести на опоре, при которой колени согнуты на knee °
    b.hipsAt(V(0, 0.88, over - 0.05));
    const height = (t, heel, knee) => { posture(t); let lo = 0.8, hi = 1.15; for (let i = 0; i < 24; i++) { const y = (lo + hi) / 2, r = balance(b, V(0, y, over), () => { const f = foot(b, 'r', { ...place(t), heel }); b.mirror('r', ['leg']); return f; }); if (r.knee > knee) lo = y; else hi = y; } return lo; };
    const [[off0, on0], [off1, on1]] = flights.map((f) => [height(f.off, f.heel[0], 20), height(f.on, f.heel[2], 22)]);
    const y = curve([[0, on1 - 0.064, 0, 7], ...leap(flights[0].off, AIR, off0, on0), [T / 2, on0 - 0.075, 0, 7], ...leap(flights[1].off, AIR, off1, on1)], T);
    log(`касание: врозь ${cm(on1)}, вместе ${cm(on0)} см; отрыв ${cm(off0)} и ${cm(off1)} см; полёт ${AIR.toFixed(3)} с, прыжок на ${cm(rise(AIR))} см`);
    const jump = hopper(b, { period: T, flights, com: (t) => V(0, y(t), over), place, posture });
    const rows = [], res = loop(b, log, {
      rhythm: tempo([{ id: 'hold', dur: CYCLES * T }]), levels: { ...CALVES, front_deltoids: 1, back_deltoids: 0.5, gluteus_medius: 0.7, abductors: 0.6 }, gear: () => [],
      // повтор начинается за миг до приземления: руки и ноги раскинуты звездой
      pose: (time) => { const t = time + START, leg = jump(t), h = b.hand('r'); rows.push(`${time.toFixed(3)} ${legText(b, leg)}, стопа x ${cm(place(t).x)}, низ ${cm(b.gap(b.patch('sole', /^(foot|toes)_r/), Y, 0))} | кисть ${h.hold.toArray().map(cm).join(' ')}, макушка ${cm(b.joint('head').y)}`); return {}; },
    });
    rows.slice(-Math.round(T * FPS)).forEach((r) => log(r));
    return res;
  },

  // Бёрпи — см. lib/jumps-burpee.mjs
  'burpee': (fig, log) => burpee(fig, log, LOOSE),
};
