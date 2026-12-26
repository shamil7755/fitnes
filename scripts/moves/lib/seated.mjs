// Тренажёры сидя: сведение рук («бабочка») и жим от груди. Рукоять ведёт рычаг, рука идёт за ней.
import { Man, V, deg, elbowTo, lerp, rad, round } from './kit.mjs';
import { gripFor } from './grip.mjs';

const cm = (v) => (v * 100).toFixed(1);
const LEGS = { start: [68, 12, 0, 75, 0, 0, 0], lim: [[20, 110], [0, 45], [-45, 45], [40, 120], [-20, 25], [-30, 30], [-18, 22]] };

/** Человек сел: спина прижата к спинке, стопы на полу, голова держится сама. Плечевые суставы — в z = 0. */
function onSeat(fig, { seat, tech, arm }, log) {
  const { grip, offset } = gripFor(fig, tech.handle, tech.slant, log);
  const man = new Man(fig, {
    common: { ...grip, spine: { flexion: tech.spine } }, slant: tech.slant, hold: offset, depress: tech.depress, free: true, lim: tech.lim,
    arm: { deviation: 0, hand: tech.wrist, protraction: tech.scapula[0], ...arm },
  });
  const lie = { top: seat.top, width: seat.width, sink: tech.sink, tilt: seat.tilt, seat: seat.rise, head: tech.neck };
  let feet;
  for (let i = 0; i < 4; i++) { man.lie(lie); feet = man.foot({ ...LEGS, ...tech.feet, sink: tech.sink.foot }); }
  const w = man.world(), s = fig.joint(w, 'upper_arm_r');
  log('ноги:', feet.text);
  log(`посадка: плечи на ${cm(s.y)} см, между ними ${cm(-2 * s.x)} см, сгиб сиденья z ${man.hinge.toFixed(3)}, колени на ${cm(fig.joint(w, 'shin_r').y)} см`);
  return man;
}

/** Сиденье и спинка для приложения: встают под человека местом сгиба. */
const seatGear = (man, s) => ({ top: s.top, z: round(man.hinge), width: s.width, thick: s.thick, tilt: s.tilt, back: s.back, seat: s.seat, rise: s.rise });

/**
 * «Бабочка»: рычаг поворачивается вокруг отвесной оси над плечом, рукоять отвесная.
 * Угол рычага: 0 — рука прямо вперёд, 90° — точно в сторону.
 */
export function pecDeck(fig, log, { seat, tech, rhythm, levels }) {
  const man = onSeat(fig, { seat, tech, arm: { flexion: 80, abduction: 60, rotation: 0, elbow: tech.elbow, supination: -90 } }, log);
  const sh = man.fig.joint(man.world(), 'upper_arm_r');
  const px = tech.pivot.x, pz = tech.pivot.z, y = sh.y + tech.low;
  const at = (a, R) => V(-px - Math.sin(a) * R, y, pz + Math.cos(a) * R);
  // локоть отставлен назад-наружу и чуть вниз: предплечье почти на одной высоте с плечом
  const goal = (a, R, prev) => ({ at: at(a, R), axis: V(0, -1, 0), prev, wrist: tech.wrist, rest: (r) => elbowTo(r, V(-Math.cos(a), -tech.drop, -Math.sin(a)), 250) });
  const girdle = (arm, u) => ({ ...arm, protraction: lerp(tech.scapula[0], tech.scapula[1], u) });
  // длина рычага: чтобы на полпути локоть был согнут как задумано
  const open = rad(tech.open), mid = open / 2;
  const m = man.reach(girdle(man.arm, 0.5), (a, [r]) => ({ ...goal(mid, r), more: () => [(a.elbow - tech.elbow) * 2] }), { extra: [[0.56, 0.4, 0.7]] });
  const R = round(m.extra[0], 1e3), shut = Math.asin((tech.gap - px) / R);
  log(`рычаг ${cm(R)} см, рукояти на ${cm(y)} см от пола; угол ${tech.open}° → ${deg(shut).toFixed(0)}°, ошибка ${m.error.toFixed(2)} |`, man.text(m.arm));
  let prev = m.arm;
  for (let k = 1; k <= 8; k++) { const a = lerp(mid, open, k / 8); prev = man.reach(girdle(prev, 0.5 - k / 16), () => goal(a, R, prev)).arm; }
  const lever = [], bend = [];
  const frames = man.repeat(rhythm, (time, u) => {
    const a = lerp(open, shut, u), was = prev;
    prev = man.reach(girdle(prev, u), () => goal(a, R, was), { iters: 40 }).arm;
    lever.push(round(a)); bend.push(prev.elbow);
    return { arm: prev, at: at(a, R) };
  }, log);
  const w = frames[0].world, s = fig.joint(w, 'upper_arm_r'), e = fig.joint(w, 'forearm_r'), last = frames.reduce((a, b, i) => (lever[i] < lever[a] ? i : a), 0), f = frames[last];
  log(`локоть ${Math.min(...bend).toFixed(0)}…${Math.max(...bend).toFixed(0)}°; руки в стороны: локоть позади плеч на ${cm(-e.z)} см, ниже плеча на ${cm(s.y - e.y)} см; рукояти ${(at(open, R).x * -200).toFixed(0)} → ${(at(shut, R).x * -200).toFixed(0)} см друг от друга`);
  log('руки в стороны |', man.text(frames[0].arm)); log('руки вместе |', man.text(f.arm));
  return {
    man, frames, tempo: rhythm,
    extra: { lever, levels, gear: [{ kind: 'pecdeck', seat: seatGear(man, seat), pivot: [px, pz], arm: R, hand: round(y), r: tech.handle, from: round(open) }] },
  };
}

/** Жим от груди: рычаги висят на оси над головой, рукояти поперёк тела на высоте середины груди. Угол рычага: 0 — отвесно вниз, вперёд — плюс. */
export function chestPress(fig, log, { seat, tech, rhythm, levels }) {
  const man = onSeat(fig, { seat, tech, arm: { flexion: 20, abduction: 60, rotation: 0, elbow: 95, supination: -150 } }, log);
  const { y: ay, z: az } = tech.axle, sh = man.fig.joint(man.world(), 'upper_arm_r');
  const R = round(ay - (sh.y + tech.low), 1e3); // рукоять при отвесном рычаге
  const at = (a, half) => V(-half, ay - R * Math.cos(a), az + R * Math.sin(a));
  const goal = (a, half, soft, prev) => ({ at: at(a, half), prev, wrist: tech.wrist, axis: V(-1, 0, 0), rest: ({ elbow, wrist }) => [(elbow.y - wrist.y - tech.lift) * 120 * soft] });
  const girdle = (arm, u) => ({ ...arm, protraction: lerp(tech.scapula[0], tech.scapula[1], u) });
  // рукояти у груди: предплечья смотрят прямо вперёд, если глядеть сверху, — так находится ширина хвата
  const from = Math.asin((tech.start - az) / R);
  const s = man.reach(girdle(man.arm, 0), (a, [h]) => ({ ...goal(from, h, 1), more: (r) => [(r.elbow.x - r.wrist.x) * 300] }), { extra: [[0.36, 0.25, 0.48]] });
  const half = round(s.extra[0], 1e3);
  {
    const w = man.world(s.arm), p = fig.joint(w, 'upper_arm_r'), e = fig.joint(w, 'forearm_r'), u = e.clone().sub(p);
    log(`рычаг ${cm(R)} см; у груди: рукояти в ${(half * 200).toFixed(0)} см друг от друга, на ${cm(at(from, half).y)} см от пола, z ${at(from, half).z.toFixed(3)}, угол ${deg(from).toFixed(0)}°, локти ${deg(Math.acos(-u.y / u.length())).toFixed(0)}° к корпусу, позади плеч на ${cm(-e.z)} см, ошибка ${s.error.toFixed(2)} |`, man.text(s.arm));
  }
  // руки вперёд: шаг за шагом, пока локти почти не выпрямятся
  let t = s, to = from;
  while (t.arm.elbow > 40 && to < 1) { const was = t.arm; to += 0.05; t = man.reach(girdle(was, Math.min(1, (to - from) / 0.6)), () => goal(to, half, 0.6, was)); }
  t = man.reach(girdle(t.arm, 1), (a, [k]) => ({ ...goal(k, half, 0.2), more: () => [(a.elbow - tech.lockout) * 0.5] }), { extra: [[to, 0, 1]] });
  to = t.extra[0];
  log(`руки вперёд: угол ${deg(to).toFixed(0)}°, рукояти на ${cm(at(to, half).y)} см от пола, ход ${cm(at(to, half).z - at(from, half).z)} см, ошибка ${t.error.toFixed(2)} |`, man.text(t.arm));
  let prev = rhythm.u(0) > 0.5 ? t.arm : s.arm;
  const lever = [];
  const frames = man.repeat(rhythm, (time, u) => {
    const a = lerp(from, to, u), was = prev;
    prev = man.reach(girdle(prev, u), () => goal(a, half, 1 - 0.8 * u, was), { iters: 40 }).arm;
    lever.push(round(a));
    return { arm: prev, at: at(a, half) };
  }, log);
  return {
    man, frames, tempo: rhythm,
    extra: { lever, levels, gear: [{ kind: 'chestpress', seat: seatGear(man, seat), axle: [ay, az], arm: R, half, r: tech.handle, from: round(from) }] },
  };
}
