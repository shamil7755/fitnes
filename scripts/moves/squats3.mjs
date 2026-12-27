// Приседания с необычным грузом: гриф у горла без хвата, с упоров, на коленях, штанга позади и между ног, гири, гантели, блин, пояс, трэп-гриф, тренажёры.
import { V, round, tempo } from './lib/kit.mjs';
import { Body, SIDES, cm, sign } from './lib/body.mjs';
import { PLAIN, QUADS, barSquat, caged, rise } from './lib/barsquat.mjs';
import { cycle } from './lib/cycle.mjs';
import { dress, openHand } from './lib/hands.mjs';
import { halve } from './lib/lunge-kit.mjs';
import { back, weight } from './lib/lunges3-bar.mjs';
import { onKnees } from './lib/prone.mjs';
import { apart, barOnBack, stance, tell } from './lib/squat-body.mjs';
import { arc, atThroat, behind, clear, loaded, mix, rad, say } from './lib/squats3.mjs';

export const moves = {
  // Гриф лежит на передних дельтах у самого горла, руки вытянуты вперёд и его не держат
  'n282': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: -4, curl: [4, 6, 4] }), feet = stance({ x: 0.19, yaw: 22, knee: 28 }), lean = [17, 2], plates = [10], up = [2, 4];
    dress(b, H); b.spine = { flexion: back(-1) }; b.neck = { flexion: -5 };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 16, elevation: 5 });
    b.hipsAt(V(0, 0.87, 0)); b.steps(feet);
    const arms = (u) => { b.pitch = mix(lean, u); const a = rad(mix(up, u)); for (const s of SIDES) b.aim(s, { u: V(sign(s) * 0.05, Math.sin(a), Math.cos(a)), m: V(0, 1, -0.2), bend: 5, twist: -80 }); };
    // руки поднимаются относительно груди, дельты приподнимают гриф: его место на груди — для каждой глубины своё
    const id = b.id('spine_05'), spot = (u) => { arms(u); b.pitch = 0; const g = atThroat(b); log(`u ${u}: гриф выше плеч на ${cm(g.up)}, впереди на ${cm(g.fore)}, до шеи ${cm(g.neck)} см`); return g.bar.applyMatrix4(b.world()[id].clone().invert()).toArray(); };
    const way = arc(spot(0), spot(0.5), spot(1));
    let now = 1;
    const bar = () => V(...way(now)).applyMatrix4(b.world()[id]);
    return loaded(b, log, {
      feet, pose: { lean, knee: [137, 8], neck: [-7, -4], over: [0.03, 0.035] }, arms: (u) => { now = u; arms(u); }, mass: () => [[weight(plates) / 72, bar()]], rhythm: rise(0.3, 1.4, 0.5, 2.1),
      levels: { ...PLAIN, gluteus_maximus: 0.85, lower_back: 0.3, front_deltoids: 0.35, abs: 0.3 }, gear: [{ kind: 'barbell', plates }],
      out: () => { const p = bar(); return { tracks: { bar: [round(p.y), round(p.z)] } }; },
    });
  },

  // Страховочные штанги рамы стоят у мёртвой точки: гриф ложится на них, и через две секунды человек встаёт с места
  'n1293': (fig, log) => {
    const move = barSquat(fig, log, {
      feet: stance({ x: 0.2, yaw: 22, knee: 28 }), plates: [20], rhythm: rise(2, 1.1, 0.5, 2.2),
      pose: { lean: [39, 10], knee: [104, 8], neck: [-7, -2], over: [0.004, -0.012] },
    });
    return caged(move, { stop: round(Math.min(...move.extra.bar.map(([y]) => y)) - 0.014) }, log);
  },

  // На коленях в силовой раме: таз уходит назад до касания голеней, потом корпус снова выпрямляется
  'n405': (fig, log) => {
    const b = new Body(fig, { slant: 18 }), plates = [15], half = 0.33, T = 0.016, lean = [38, 5], neck = [-7, -2];
    b.spine = { flexion: back(-1) }; b.neck = { flexion: -2 }; b.hipsAt(V(0, 0.87, 0)); b.pitch = 8;
    const bar = barOnBack(b, { half }, log), K = onKnees(b, { floor: T, half: 0.13, z: 0 });
    const seat = b.patch('buttocks', /^(pelvis|thigh)/, (p, n) => n[2] < -0.2 && p[1] > 0.76 && p[1] < 1), calf = b.patch('heels', /^(shin|foot)/, (p, n) => n[2] < 0.3 && p[1] < 0.4);
    /** Самое малое расстояние от ягодиц до голеней и пяток, мм. */
    const near = () => { const w = b.world(), S = b.surface(seat, w), C = b.surface(calf, w); let m = Infinity; for (let i = 0; i < S.length; i += 3) for (let k = 0; k < C.length; k += 3) m = Math.min(m, (S[i] - C[k]) ** 2 + (S[i + 1] - C[k + 1]) ** 2 + (S[i + 2] - C[k + 2]) ** 2); return Math.sqrt(m) * 1000; };
    let low = -55;
    const pose = (u) => { b.pitch = mix(lean, u); b.neck = { flexion: mix(neck, u) }; return K.set(mix([low, 2], u)); };
    for (let a = -40; a > -72; a -= 0.5) { low = a; pose(0); if (near() < 4) break; }
    for (const u of [1, 0.5, 0]) { const leg = pose(u), p = bar(); log(`u ${u}: колено ${leg.knee.toFixed(0)}°, таз ${say(b.hips())}, гриф ${say(p)}, центр тяжести z ${cm(b.com([[weight(plates) / 72, p]]).z)}, ягодицы до голеней ${near().toFixed(0)} мм`); }
    const move = cycle(b, log, {
      rhythm: tempo(rise(0.4, 1.4, 0.5, 2)), levels: { gluteus_maximus: 1, hamstring: 0.5, lower_back: 0.5, rectus_femoris: 0.3, vastus_lateralis: 0.3, vastus_medialis: 0.3 },
      gear: () => [{ kind: 'barbell', plates }, { kind: 'mat', width: 0.86, length: 1, thick: T, z: -0.22 }],
      pose: (u) => { pose(u); const p = bar(); return { at: { r: V(-half, p.y, p.z) }, tracks: { bar: [round(p.y), round(p.z)] } }; },
    });
    return caged(move, { front: 0.36, rear: -0.86 }, log);
  },

  // Штанга на прямых руках позади ног: гриф обходит ягодицы и внизу оказывается за голенями
  'n50': (fig, log) => {
    const b = new Body(fig, { slant: 10 }), feet = stance({ x: 0.17, yaw: 16, knee: 21 }), plates = [15], half = 0.26;
    b.spine = { flexion: back(-1) }; b.hipsAt(V(0, 0.87, 0)); b.pitch = 5; b.steps(feet);
    const B = behind(b, log, { half, feet, share: 0.25, girdle: { protraction: [-14, -8], elevation: [-10, -10] }, pose: { lean: (u) => 38 - 33 * u ** 1.4, knee: (u) => 122 - 114 * u, neck: (u) => -9 + 7 * u, over: (u) => -0.05 + 0.035 * u } });
    for (const u of [1, 0.75, 0.5, 0.25, 0.1, 0]) { const r = B.pose(u); tell(b, log, `u ${u}`, feet, [[0.25, B.where()]]); log(`  гриф до ног ${r.gap.toFixed(1)} мм, ошибка ${r.error.toFixed(1)}, ${b.text()}`); clear(b, log); }
    return cycle(b, log, { rhythm: tempo(rise(0.3, 1.5, 0.4, 2.2)), levels: { ...QUADS, gluteus_maximus: 0.6, abductors: 0.45, forearm: 0.35, lower_back: 0.3, trapezius_upper: 0.25, hamstring: 0.25 }, gear: () => [{ kind: 'barbell', plates }], pose: (u) => { const { at, tracks } = B.pose(u); return { at, tracks }; } });
  },
};
