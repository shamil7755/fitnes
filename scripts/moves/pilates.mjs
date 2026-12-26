// Пилатес, первая половина: сотня, скручивание вверх, круги ногой, подтягивание одной ноги, ножницы.
import { V, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Body, Y, Z, cm } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { dress, openHand, planted } from './lib/hands.mjs';
import { THUMB, clearance, holdShin, swap, upTo } from './lib/pilates-hold.mjs';
import { along, armLine, evenly, glide, peel, step } from './lib/pilates-roll.mjs';
import { CLOSED, POINT, armTo, floorReport, hold, lay, layText, leg, legDir, legFlat, overlap, trunkOf, trunkTo } from './lib/pilates-supine.mjs';

const MAT = { width: 0.66, thick: 0.015 };
const mat = (from, to) => ({ kind: 'mat', ...MAT, length: round(to - from), z: round((from + to) / 2) });
const CORE = { rectus_abdominis: 1, transversus_abdominis: 1, external_oblique: 0.6, internal_oblique: 0.6, iliacus: 0.5, psoas_major: 0.5, rectus_femoris: 0.5 };
/** Голова и плечи подняты, нижние углы лопаток ещё на коврике. */
const LIFTED = { spine: [2, 5, 9, 13, 15], neck: [8, 8, 7], down: [1, 1, 1, 1, 1, 1, 1, 0.8, 0, 0, 0, 0, 0] };

export const moves = {
  // Голова и плечи подняты, прямые ноги под 45°; прямые руки коротко пружинят вверх-вниз: пять раз на вдох, пять на выдох
  'pilates-hundred': (fig, log) => {
    const b = new Body(fig), top = MAT.thick, H = openHand(fig, { spread: -9, curl: [4, 5, 4] }, log), BEAT = 0.8, swing = 4.2;
    dress(b, H);
    for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: 6, elevation: -6 });
    // на вдохе рёбра чуть раскрываются, на выдохе корпус скручивается глубже
    const inhale = (lay(b, { ...LIFTED, top }), trunkOf(b));
    log(`вдох: ${layText(b, top)}, таз ${cm(b.hips().y)} см, плечи ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}, наклон ${b.pitch.toFixed(1)}°, изгиб ${b.spine.flexion.map((v) => v.toFixed(1)).join(' ')}`);
    const exhale = (lay(b, { ...LIFTED, spine: [2, 5, 9, 14, 16], top }), trunkOf(b));
    log(`выдох: ${layText(b, top)}, плечи ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}`);
    const legs = () => leg(b, 'r', { dir: legDir('r', 45, CLOSED.inward), bend: 3, pole: V(-1.41 * Math.sin(rad(CLOSED.turnout)), 1, -1) });
    legs();
    log(`ноги вместе, мм за середину: ${JSON.stringify(overlap(b))}`);
    const pose = (_, t) => {
      const total = 10 * BEAT, breath = (1 - Math.cos((t / total) * 2 * Math.PI)) / 2, press = Math.sin((t / BEAT) * 2 * Math.PI);
      trunkTo(b, exhale, inhale, breath);
      legs();
      const sh = b.joint('upper_arm_r'), a = rad(-5 + swing * press), l = 0.507, p = sh.clone().add(V(-Math.sin(rad(6)) * l, Math.sin(a) * l, Math.cos(a) * l));
      const r = armTo(b, 'r', { p, q: H.turn(V(0, Math.cos(a), -Math.sin(a)), V(-0.06, Math.sin(a), Math.cos(a))), pole: V(-1, 0.15, 0) });
      b.mirror('r', ['arm', 'leg']);
      return { r };
    };
    b.aimAt('r', b.joint('upper_arm_r').add(V(-0.05, -0.04, 0.5)), V(-1, 0.15, 0), -80);
    const res = cycle(b, log, { rhythm: tempo([{ id: 'hold', dur: 5 * BEAT }, { id: 'up', dur: 5 * BEAT }]), pose, levels: CORE, gear: () => [mat(-0.95, 0.85)] });
    log(`${b.text()}, запястье ${b.hand('r').wrist.toArray().map(cm).join(' ')}`);
    floorReport(b, res.frames.filter((_, i) => i % 12 === 0), top, log);
    return res;
  },

  // Из положения лёжа корпус позвонок за позвонком скручивается вверх и тянется к стопам; пятки всё время на коврике
  'pilates-roll-up': (fig, log) => {
    const b = new Body(fig), top = MAT.thick, H = openHand(fig, { spread: -9, curl: [4, 5, 4] });
    dress(b, H);
    const { poses, lying } = peel(b, { top, curve: [11, 14, 15, 14, 12], neck: [8, 8, 7], sit: -7, ...CLOSED }, log);
    const line = (w) => armLine(188.4 - 96.4 * step(w, 0, 0.3) - 75 * step(w, 0.12, 0.5) - 47 * step(w, 0.4, 1), lerp(9, 1, step(w, 0, 0.3)));
    const body = (w) => {
      for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: lerp(0, 10, step(w, 0.2, 0.6)), elevation: lerp(8, 0, step(w, 0, 0.3)) });
      along(b, poses, w); hold(b, lying);
    };
    const arms = (w) => {
      const { dir, back, pole } = line(w), sh = b.joint('upper_arm_r'), l = 0.508;
      const r = armTo(b, 'r', { p: sh.addScaledVector(dir, l), q: H.turn(back, dir), pole });
      b.mirror('r', ['arm']);
      return r;
    };
    body(1);
    b.aimAt('r', b.joint('upper_arm_r').addScaledVector(line(1).dir, 0.5), line(1).pole, -90);
    arms(1);
    const rhythm = tempo([{ id: 'top', dur: 0.6 }, { id: 'down', dur: 3.6 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 3.6 }]);
    const way = evenly((w) => { body(w); const sh = b.joint('upper_arm_r'); return [[1, sh], [1.5, sh.clone().addScaledVector(line(w).dir, 0.6)], [0.4, b.joint('head')]]; });
    const share = (t) => { const p = rhythm.phases.find((k) => t < k.to - 1e-9) ?? rhythm.phases.at(-1), x = (t - p.from) / (p.to - p.from); return p.id === 'top' ? 1 : p.id === 'touch' ? 0 : p.id === 'up' ? x : 1 - x; };
    const pose = (_, t) => { const w = way(share(t)); body(w); return { r: arms(w) }; };
    const res = cycle(b, log, { rhythm, pose, levels: CORE, gear: () => [mat(-1.3, 1.02)] });
    floorReport(b, res.frames.filter((_, i) => i % 6 === 0), top, log);
    return res;
  },

  // Правая нога смотрит в потолок и рисует круги: через середину, вниз, наружу и вверх; таз и левая нога не двигаются
  'pilates-leg-circles': (fig, log) => {
    const b = new Body(fig), top = MAT.thick, H = openHand(fig, { spread: -5, curl: [0, 1, 2] }), T = 3.6, R = 12.5, low = 78;
    dress(b, H);
    for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: -2, elevation: -4 });
    // круг описывает вся нога из тазобедренного сустава: phi = 0 — вертикально вверх, дальше к другой ноге, вниз и наружу
    const circle = (phi) => {
      const c = legDir('r', low), up = V(0, Math.cos(rad(low)), -Math.sin(rad(low))), r = Math.tan(rad(R));
      return leg(b, 'r', { dir: c.addScaledVector(up, r * Math.cos(phi)).add(V(r * Math.sin(phi), 0, 0)), bend: 3, pole: V(-0.12, 0.3, -1) });
    };
    const flat = { top, down: [1, 1, 1, 0.8, 0.8, 0.8, 1, 1, 1, 0.8, 0.3, 0.1, 1], spine: [0, 2, 3, 1, -3], rest: true };
    lay(b, flat);
    const lying = legFlat(b, 'l', { top, inward: 1.2, turnout: 6 });
    circle(0);
    lay(b, flat);
    legFlat(b, 'l', { top, inward: 1.2, turnout: 6 });
    log(`лёжа: ${layText(b, top)}; левая нога: колено ${lying.knee.toFixed(1)}°, бедро над ковриком ${lying.thigh.toFixed(0)} мм`);
    // руки вдоль тела, ладони прижаты к коврику
    const sh = b.joint('upper_arm_r'), p = V(-0.265, top + H.lift - 0.002, sh.z + 0.492), q = H.turn(Y, V(-0.1, 0, 1)), pole = V(-1, -0.05, 0);
    b.aimAt('r', p, pole, -80);
    const r = planted(b, 'r', { p, q, pole, wrist: -10 });
    b.mirror('r', ['arm']);
    log(`руки: ошибка ${r.error.toFixed(1)}, кисть довёрнута на ${r.tilt.toFixed(0)}°, локоть ${b.hand('r').elbow.toArray().map(cm).join(' ')}, ${b.text()}`);
    // сверху нога идёт медленнее, но не останавливается
    const pose = (_, t) => { const x = t / T; circle(2 * Math.PI * x - 0.6 * Math.sin(2 * Math.PI * x)); };
    const res = cycle(b, log, { rhythm: tempo([{ id: 'top', dur: 0.4 }, { id: 'down', dur: 1.6 }, { id: 'up', dur: 1.6 }]), pose, levels: { ...CORE, iliacus: 0.3, psoas_major: 0.3, rectus_femoris: 0.3, 'iliacus@r': 0.6, 'psoas_major@r': 0.6, 'rectus_femoris@r': 0.6, 'adductor_longus@r': 0.4, 'adductor_magnus@r': 0.4 }, gear: () => [mat(-0.95, 1.05)] });
    floorReport(b, res.frames.filter((_, i) => i % 6 === 0), top, log);
    return res;
  },

  // Одно колено подтянуто руками к груди, другая нога вытянута; ноги меняются, голова и плечи всё время подняты
  'pilates-single-leg-stretch': (fig, log) => {
    const b = new Body(fig), top = MAT.thick, KEEP = 0.6, CHANGE = 1.4, n = Math.round((KEEP + CHANGE) * 2 * 15), H = openHand(fig, { spread: -4, curl: [12, 14, 10] });
    lay(b, { ...LIFTED, spine: [2, 5, 11, 16, 17], top });
    const base = trunkOf(b), trunk = () => trunkTo(b, base);
    for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: 14, elevation: -2 });
    log(`корпус: ${layText(b, top)}, плечи ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}`);
    // e — насколько нога вытянута: 0 — колено у груди, голень вдоль пола, 1 — прямая нога под 43°
    const BENT = { thigh: 126, shin: 2 }, LONG = { thigh: 45, shin: 42 };
    const away = (b, s, e) => {
      const th = rad(lerp(BENT.thigh, LONG.thigh, e)), sh = rad(lerp(BENT.shin, LONG.shin, e)), side = s === 'r' ? 1 : -1, hip = b.joint('thigh_' + s);
      const p = hip.add(V(side * lerp(0.012, 0.035, e), 0.4223 * Math.sin(th) + 0.3995 * Math.sin(sh), 0.4223 * Math.cos(th) + 0.3995 * Math.cos(sh)));
      const r = b.legTo(s, { p, q: b.turn(), pole: V(-0.08 * side, 1, -1) });
      b.leg[s].foot = POINT.foot; b.leg[s].toes = POINT.toes;
      return r;
    };
    // хваты: ближняя к ноге рука — у лодыжки, другая — у колена (считается правой рукой на левой ноге)
    away(b, 'l', 1);
    log(`колено согнуто на ${away(b, 'r', 0).knee.toFixed(0)}°`);
    const outer = holdShin(b, { leg: 'r', s: 0.23, out: V(-0.6, 0.8, 0), pole: V(-1, 0.1, -0.2), turn: 0.4, slant: 20, tilt: 0.4, starts: [60] }, log);
    away(b, 'r', 1); away(b, 'l', 0);
    const inner = holdShin(b, { leg: 'l', s: 0.075, out: V(-0.4, 0.9, 0), pole: V(-1, 0.15, -0.1), turn: 0.4, slant: 42, tilt: 0.1, starts: [60] }, log);
    // ход: сколько вытянута правая нога в момент t
    const h = n / 2, phase = (i) => { const j = ((i % n) + n) % n, half = j < h ? 0 : 1; return [half, Math.max(0, (j - half * h) / 15 - KEEP) / CHANGE]; };
    const part = (x, a, c) => Math.min(1, Math.max(0, (x - a) / (c - a))), change = (x) => glide(part(x, 0.13, 0.87), 0.4); // руки отпускают раньше, чем пойдут ноги, и ложатся, когда нога пришла
    const out = (i) => { const [half, x] = phase(i); return half ? 1 - change(x) : change(x); };
    const put = swap(b, {
      n, trunk, away, spread: { ...H.fingers, ...THUMB }, leg: (b, i) => away(b, 'r', out(i)),
      hand: (i) => {
        const [half, x] = phase(i), e = change(x), [from, to] = half ? [inner, outer] : [outer, inner];
        // кисти проходят над грудью: та, что идёт к лодыжке, — раньше и ближе к ногам, та, что к колену, — следом
        return {
          from, to, k: glide(x, 0.4), open: step(Math.min(x, 1 - x), 0, 0.3), free: [upTo(e, 0.08), upTo(1 - e, 0.08)],
          via: half ? [V(-0.05, 0.14, -0.05), V(-0.12, 0.08, -0.05)] : [V(-0.12, 0.08, -0.07), V(-0.05, 0.14, -0.05)], pole: half ? V(-1, 0.15, -0.1) : V(-1, 0.1, -0.2),
        };
      },
    }, log);
    const res = cycle(b, log, { rhythm: tempo([{ id: 'hold', dur: KEEP }, { id: 'up', dur: CHANGE }, { id: 'hold', dur: KEEP }, { id: 'up', dur: CHANGE }]), warm: false, pose: (_, t) => put(Math.round(t * 15)), levels: CORE, gear: () => [mat(-0.95, 0.85)] });
    floorReport(b, res.frames.filter((_, i) => i % 6 === 0), top, log);
    clearance(b, res.frames, log);
    return res;
  },

  // Прямые ноги меняются, как ножницы: верхнюю две руки держат за голень и дважды мягко тянут к себе, нижняя вытянута над ковриком
  'pilates-scissors': (fig, log) => {
    const b = new Body(fig), top = MAT.thick, KEEP = 1.2, CHANGE = 1.6, n = Math.round((KEEP + CHANGE) * 2 * 15), H = openHand(fig, { spread: -4, curl: [12, 14, 10] });
    lay(b, { ...LIFTED, spine: [2, 5, 11, 16, 17], top });
    const base = trunkOf(b), trunk = () => trunkTo(b, base);
    for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: 16, elevation: 0 });
    // e — насколько нога опущена: 0 — смотрит в потолок и чуть к лицу, 1 — низко над ковриком; меньше нуля — подтянута руками
    const HIGH = 105, LOW = 14, PULL = 5 / (HIGH - LOW);
    const away = (b, s, e) => { const a = lerp(HIGH, LOW, e); return leg(b, s, { dir: legDir(s, a, 1), bend: 4, pole: V((s === 'r' ? -1 : 1) * 0.07, Math.cos(rad(a)), -Math.sin(rad(a))) }); };
    away(b, 'l', 1); away(b, 'r', 0);
    const outer = holdShin(b, { leg: 'r', s: 0.1, out: V(-1, 0, 0), pole: V(-1, -0.5, 0.1), thumb: -1, turn: 0.3, slant: 20, tilt: 0.3 }, log);
    away(b, 'r', 1); away(b, 'l', 0);
    const inner = holdShin(b, { leg: 'l', s: 0.1, out: V(-1, 0, 0), pole: V(-1, -0.5, 0.1), thumb: -1, turn: 0.3, slant: 20, tilt: 0.3 }, log);
    const h = n / 2, phase = (i) => { const j = ((i % n) + n) % n, half = j < h ? 0 : 1, t = (j - half * h) / 15; return [half, Math.max(0, t - KEEP) / CHANGE, Math.min(1, t / KEEP)]; };
    const part = (x, a, c) => Math.min(1, Math.max(0, (x - a) / (c - a))), change = (x) => glide(part(x, 0.04, 0.96), 0.5);
    // верхняя нога за удержание дважды подтягивается к лицу
    const out = (i) => { const [half, x, y] = phase(i); return half ? 1 - change(x) : change(x) - PULL * Math.sin(2 * Math.PI * y) ** 2; };
    const put = swap(b, {
      n, trunk, away, span: 1, spread: { ...H.fingers, ...THUMB }, leg: (b, i) => away(b, 'r', out(i)),
      hand: (i) => {
        const [half, x] = phase(i), e = out(i), f = out(i + h), [from, to, a, c] = half ? [inner, outer, f, e] : [outer, inner, e, f];
        return {
          from, to, k: glide(x, 0.4), open: step(Math.min(x, 1 - x), 0, 0.3), free: [a < 0 ? a : upTo(a, 0.04), upTo(c, 0.04)],
          via: [V(-0.12, 0, -0.06), V(-0.12, 0, -0.06)], pole: V(-1, -0.5, 0.1),
        };
      },
    }, log);
    const res = cycle(b, log, { rhythm: tempo([{ id: 'hold', dur: KEEP }, { id: 'up', dur: CHANGE }, { id: 'hold', dur: KEEP }, { id: 'up', dur: CHANGE }]), warm: false, pose: (_, t) => put(Math.round(t * 15)), levels: CORE, gear: () => [mat(-0.95, 0.95)] });
    floorReport(b, res.frames.filter((_, i) => i % 6 === 0), top, log);
    clearance(b, res.frames, log);
    return res;
  },
};
