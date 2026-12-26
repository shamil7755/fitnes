// Упражнения лёжа: жим штанги, жим и разводка гантелей — на прямой и на наклонной скамье.
import { GRIP, Man, V, deg, elbowTo, lerp, rad, round } from './kit.mjs';
import { gripFor } from './grip.mjs';

const START = { flexion: 78, abduction: 16, rotation: -30, elbow: 12, supination: -140, deviation: 0 };
const cm = (v) => (v * 100).toFixed(1);

/** Человек лёг на скамью и поставил стопы на пол. Плечевые суставы — в z = 0. */
function onBench(fig, { bench, tech, hold, grip, free = true }, log) {
  const man = new Man(fig, {
    common: { ...grip, spine: { flexion: tech.arch } }, slant: tech.slant, hold, depress: tech.depress, free,
    arm: { ...START, hand: tech.wrist, protraction: tech.retract[1] },
  });
  const lie = { top: bench.top, width: bench.width, sink: tech.sink, tilt: bench.tilt, seat: bench.rise };
  const y = man.lie(lie);
  log(`туловище: наклон ${man.pitch.toFixed(1)}°, шея ${man.neck.toFixed(1)}° на сустав, корень y ${y.toFixed(3)}`);
  for (let i = 0; i < (bench.tilt ? 3 : 1); i++) { // на наклонной скамье ноги и посадка влияют друг на друга
    const feet = man.foot({ ...tech.feet, sink: tech.sink.foot });
    if (!i) log('ноги:', feet.text);
    man.lie(lie);
  }
  return man;
}

/** Скамья для приложения: наклонная встаёт под человека местом сгиба. */
const benchGear = (man, b, alone) => (b.tilt
  ? { kind: 'incline', top: b.top, z: round(man.hinge), width: b.width, thick: b.thick, tilt: b.tilt, back: b.back, seat: b.seat, rise: b.rise, ...(alone ? { adjust: true } : {}) }
  : { kind: 'bench', top: b.top, width: b.width, length: b.length, thick: b.thick, from: b.from, ...(alone ? { alone: true } : {}) });

/** Под каким углом плечо к корпусу и к горизонтали. */
function elbowText(man, a, goal) {
  const r = man.hand(a, goal), u = r.elbow.clone().sub(man.fig.joint(r.world, 'upper_arm_r')), t = rad(man.tilt);
  const along = u.z * Math.cos(t) - u.y * Math.sin(t); // вдоль туловища, к тазу
  return `локти ${deg(Math.atan2(Math.hypot(u.x, u.y * Math.cos(t) + u.z * Math.sin(t)), along)).toFixed(0)}° к корпусу, плечо ниже горизонтали на ${deg(Math.asin(-u.y / u.length())).toFixed(0)}°`;
}

/** Жим штанги: гриф касается груди на tech.touch ниже линии плеч и уходит вверх к плечевым суставам. */
export function barbellPress(fig, log, { bench, tech, rhythm, plates, rack, levels, free }) {
  const R = 0.014;
  const man = onBench(fig, { bench, tech, grip: GRIP, free }, log);
  const chest = fig.select(/^(spine|scapula|clavicle|upper_arm)/, (p, n) => n[2] > 0 && p[1] > 0.98 && p[1] < 1.36 && Math.abs(p[0]) < 0.24);
  /** На какой высоте центр грифа, если он лежит на груди в этом месте. */
  const chestY = (a, z) => {
    const P = man.surface(chest, a);
    let m = -Infinity, at = null;
    for (let i = 0; i < P.length; i += 3) { const dz = P[i + 2] - z; if (Math.abs(dz) < R) { const h = P[i + 1] + Math.sqrt(R ** 2 - dz * dz); if (h > m) { m = h; at = [P[i], P[i + 1], P[i + 2]]; } } }
    return { y: m, at };
  };
  // локоть под грифом: предплечье отвесно, если смотреть сбоку (tech.pole — ещё и куда он отведён, если хват узкий)
  const goal = (at, soft = 1, prev) => ({ at, prev, wrist: tech.wrist, rest: (r) => [(r.elbow.z - r.wrist.z) * 60 * soft, ...(tech.pole ? elbowTo(r, tech.pole, 60) : [])] });

  // низ: гриф на груди; ширина хвата такая, чтобы предплечья стояли отвесно (или задана: tech.half — от середины)
  let low = { ...START, hand: tech.wrist, flexion: 5, abduction: 60, rotation: -10, elbow: 90, protraction: tech.retract[0], ...tech.start }, half = 0.38, barLow = bench.top + (tech.rise ?? 0.3);
  for (let it = 0; it < 4; it++) {
    const s = man.reach(low, (a, [h]) => ({ ...goal(V(-h, barLow, tech.touch)), more: (r) => (tech.half ? [] : [(r.elbow.x - r.wrist.x) * 300]) }), { extra: [tech.half ? [tech.half, tech.half, tech.half] : [half, 0.25, 0.5]] });
    low = s.arm; half = s.extra[0];
    const c = chestY(low, tech.touch);
    if (it === 3) {
      log(`низ: хват ${(half * 200).toFixed(0)} см, центр грифа ${cm(barLow)} см от пола (грудь ${cm(c.y)}), ${elbowText(man, low, goal(V(-half, barLow, tech.touch)))}, ошибка ${s.error.toFixed(2)}`);
      log('   ', man.text(low), '| касание', c.at.map((v) => v.toFixed(3)).join(' '));
    } else barLow = c.y - 0.003;
  }
  // верх: локти почти прямые, гриф над плечами
  const t = man.reach(man.arm, (a, [h]) => ({ ...goal(V(-half, h, tech.over), 0.3), more: () => [(a.elbow - tech.lockout) * 0.5] }), { extra: [[barLow + 0.35, 0.6, 1.5]] });
  const top = t.arm, barTop = t.extra[0];
  log(`верх: гриф ${cm(barTop)} см от пола, ход ${((barTop - barLow) * 100).toFixed(0)} см, ошибка ${t.error.toFixed(2)}`);
  log('   ', man.text(top));

  let prev = top;
  const bar = [];
  const frames = man.repeat(rhythm, (time, u) => {
    // вверх гриф сначала уходит к плечам; при узком хвате (tech.curve) — почти отвесно вверх, а к плечам уже на прямых руках: локти остаются у корпуса
    const back = tech.curve ? u ** tech.curve : rhythm.rising(time) ? 1 - (1 - u) ** 1.35 : u;
    const at = V(-half, lerp(barLow, barTop, u), lerp(tech.touch, tech.over, back));
    const start = { ...prev, protraction: lerp(tech.retract[0], tech.retract[1], u) }, was = prev;
    prev = man.reach(start, () => goal(at, 0.3 + 0.7 * (1 - u), was), { iters: 40 }).arm;
    bar.push([at.y, at.z].map((v) => round(v)));
    return { arm: prev, at };
  }, log);
  return {
    man, frames, tempo: rhythm,
    extra: { bar, levels, gear: [benchGear(man, bench), { kind: 'rack', width: rack.width, z: rack.z, hook: round(barTop - rack.below) }, { kind: 'barbell', plates }] },
  };
}

/** Направление рукояти гантели от большого пальца к мизинцу: 0° — в одну линию поперёк тела, 90° — ладони друг к другу. */
const handleAxis = (a) => V(-Math.cos(rad(a)), 0, Math.sin(rad(a)));

/** Жим гантелей: внизу предплечья отвесно, вверху гантели сходятся и почти касаются. */
export function dumbbellPress(fig, log, { bench, tech, rhythm, kg, handle, levels }) {
  const { grip, offset } = gripFor(fig, handle, tech.slant, log);
  const man = onBench(fig, { bench, tech, grip, hold: offset }, log);
  const goal = (at, turn, soft = 1, prev) => ({ at, axis: handleAxis(turn), prev, wrist: tech.wrist, rest: ({ elbow, wrist }) => (elbow.z - wrist.z) * 60 * soft });
  // низ: предплечья стоят отвесно, если смотреть и спереди, и сбоку, — так находится ширина
  const s = man.reach({ ...START, hand: tech.wrist, flexion: -40, abduction: 45, rotation: 25, elbow: 97, supination: -110, protraction: tech.retract[0], ...tech.start },
    (a, [h]) => ({ ...goal(V(-h, tech.low.y, tech.low.z), tech.turn[0]), more: (r) => [(r.elbow.x - r.wrist.x) * 300] }), { extra: [[0.38, 0.25, 0.5]] });
  const low = s.arm, half = s.extra[0];
  log(`низ: рукояти в ${(half * 200).toFixed(0)} см друг от друга, ${elbowText(man, low, goal(V(-half, tech.low.y, tech.low.z), tech.turn[0]))}, ошибка ${s.error.toFixed(2)}`);
  log('   ', man.text(low));
  const t = man.reach(man.arm, (a, [h]) => ({ ...goal(V(-tech.together, h, tech.over), tech.turn[1], 0.3), more: () => [(a.elbow - tech.lockout) * 0.5] }), { extra: [[1.0, 0.6, 1.5]] });
  const top = t.arm, high = t.extra[0];
  log(`верх: рукояти ${cm(high)} см от пола, ошибка ${t.error.toFixed(2)}`);
  log('   ', man.text(top));

  let prev = top;
  const frames = man.repeat(rhythm, (time, u) => {
    // гантели идут по дуге: внизу почти отвесно вверх, ближе к верху — навстречу друг другу
    const at = V(-lerp(half, tech.together, u ** 1.7), lerp(tech.low.y, high, u), lerp(tech.low.z, tech.over, u));
    const start = { ...prev, protraction: lerp(tech.retract[0], tech.retract[1], u) }, was = prev;
    prev = man.reach(start, () => goal(at, lerp(tech.turn[0], tech.turn[1], u), 0.3 + 0.7 * (1 - u), was), { iters: 40 }).arm;
    return { arm: prev, at };
  }, log);
  return { man, frames, tempo: rhythm, extra: { grip: man.grips(frames), levels, gear: [benchGear(man, bench, true), { kind: 'dumbbells', kg, r: handle, spin: man.upright(frames[0]) }] } };
}

/**
 * Разводка гантелей: локти чуть согнуты и почти не меняют угол, руки идут по широкой дуге.
 * Двигается только плечо: положение задаётся углом руки к отвесу, ладони смотрят друг на друга.
 */
export function fly(fig, log, { bench, tech, rhythm, kg, handle, levels }) {
  const { grip, offset } = gripFor(fig, handle, tech.slant, log);
  const man = onBench(fig, { bench, tech, grip, hold: offset }, log);
  const sh = man.fig.joint(man.world(), 'upper_arm_r');
  /** Рукоять: рука открыта на tech.open° от отвеса, длина руки R получается из сгиба локтя. */
  const at = (u, R) => { const a = rad(lerp(tech.open[0], tech.open[1], u)); return V(sh.x - Math.sin(a) * R, sh.y + Math.cos(a) * R, lerp(tech.line[0], tech.line[1], u)); };
  // Рукоять вдоль тела; локоть смотрит в сторону: сгиб в плоскости дуги, а не вперёд.
  const goal = (u, R, prev) => {
    const bend = lerp(tech.elbow[0], tech.elbow[1], u), turn = rad(lerp(tech.turn[0], tech.turn[1], u));
    return {
      at: at(u, R), axis: V(-Math.sin(turn), 0, Math.cos(turn)), prev, wrist: tech.wrist,
      rest: ({ elbow, shoulder, wrist, a }) => [(a.elbow - bend) * 3, (elbow.z - (shoulder.z + wrist.z) / 2) * 60],
    };
  };
  const solve = (from, u, R, prev, iters) => man.reach(from, (a, [r]) => goal(u, r, prev), { extra: [[R, 0.4, 0.7]], iters });
  const t = solve({ ...START, hand: tech.wrist, protraction: tech.retract[1], elbow: 24, supination: -40, ...tech.start }, 1, 0.57);
  log(`верх: рука ${cm(t.extra[0])} см, ошибка ${t.error.toFixed(2)} |`, man.text(t.arm));
  let prev = t.arm, R = t.extra[0];
  // показ может начинаться с раскинутых рук: дойти до них по той же дуге
  for (let k = 1; k <= 12; k++) { const u = lerp(1, rhythm.u(0), k / 12), r = solve({ ...prev, protraction: lerp(tech.retract[0], tech.retract[1], u) }, u, R, prev, 40); prev = r.arm; R = r.extra[0]; }
  const frames = man.repeat(rhythm, (time, u) => {
    const r = solve({ ...prev, protraction: lerp(tech.retract[0], tech.retract[1], u) }, u, R, prev, 40);
    prev = r.arm; R = r.extra[0];
    return { arm: prev, at: at(u, R) };
  }, log);
  const low = frames.reduce((a, b) => (man.held(b.world).y < man.held(a.world).y ? b : a)), h = man.held(low.world);
  log(`низ: рукояти ${cm(h.y)} см от пола, ${(Math.abs(h.x) * 200).toFixed(0)} см друг от друга |`, man.text(low.arm));
  return { man, frames, tempo: rhythm, extra: { grip: man.grips(frames), levels, gear: [benchGear(man, bench, true), { kind: 'dumbbells', kg, r: handle, spin: man.upright(frames[0]) }] } };
}
