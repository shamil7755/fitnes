// Присед: стопы стоят, сгиб колена задан, а где при этом таз и насколько наклонён корпус — находит расчёт.
import { V, deg, lerp, rad } from './kit.mjs';
import { SIDES, at, along, cm, elbowTo, toLine } from './body.mjs';
import { axisOf, press } from './row.mjs';
import { OVER } from './hang.mjs';
import { root } from './solve.mjs';

/** Расстояние от тазобедренного сустава до голеностопа, если колено согнуто на k °. */
const legOf = (b) => { const shin = b.rig.joints[b.id('shin_r')], foot = b.rig.joints[b.id('foot_r')], e = shin.dof.find(([n]) => n === 'flexion')[1]; return (k) => foot.offset.clone().applyAxisAngle(e, rad(k)).add(shin.offset).length(); };

/** Стойка: x — голеностоп от середины, yaw — носки наружу, °, knee — куда смотрят колени, ° наружу: чуть сильнее носков, иначе при стопах шире таза колени уходят внутрь. */
export const stance = ({ x, z = 0, y = 0, yaw, knee = yaw, ...more }) => {
  const f = { x, z, y, yaw, ...more }, side = Math.sin(rad(knee)), fore = Math.cos(rad(knee));
  return { ...f, r: { ...f, pole: V(-side, 0, fore) }, l: { ...f, pole: V(side, 0, fore) } };
};

/**
 * Ноги согнуты в коленях на knee °: таз сам встаёт на такую высоту. feet — стопы (как в Body.steps), lean — наклон корпуса, °,
 * z — тазобедренные суставы вдоль. Возвращает то же, что steps.
 */
export function sink(b, { feet, knee, z, lean }) {
  b.pitch = lean;
  // нога не дотянулась до стопы — сначала опустить таз, иначе место голеностопа посчитается неверно
  for (let far = 1, i = 0; far && i < 8; i++) { far = Math.max(...b.steps(feet).map((l) => l.miss)); if (far) b.shift.y -= far / 1000 + 0.01; }
  const a = b.joint('foot_r'), d = legOf(b)(knee), dx = b.joint('thigh_r').x - a.x;
  b.hipsAt(V(0, a.y + Math.sqrt(Math.max(1e-6, d * d - dx * dx - (z - a.z) ** 2)), z));
  return b.steps(feet);
}

/**
 * Присед по доле u (0 — внизу, 1 — стоя); lean, knee, neck, over — пары [внизу, стоя]. what(b) — что держится над серединой стопы:
 * гриф (тогда он ходит почти отвесно) или центр тяжести; over — насколько впереди середины, м. feet — стопы или функция (u) → стопы, если они тоже двигаются.
 */
export function squatting(b, { feet, lean, knee, neck, over = [0, 0], what = (body) => body.com().z, extra }) {
  const at = typeof feet === 'function' ? feet : () => feet, mid = b.arch(at(1)), mix = (p, u) => lerp(p[0], p[1], u);
  let z = 0;
  return (u) => {
    b.neck = { flexion: mix(neck, u) };
    extra?.(u);
    const set = (v) => sink(b, { feet: at(u), knee: mix(knee, u), z: v, lean: mix(lean, u) });
    z = root((v) => { set(v); return what(b) - mid - mix(over, u); }, z, z + 0.004, 1e-6);
    return set(z);
  };
}

/** Точка, которая едет вместе с грудным отделом (гриф на плечах): запомнить её и находить в любом кадре. */
export const onChest = (b, p) => { const i = b.id('spine_05'), own = p.clone().applyMatrix4(b.world()[i].clone().invert()); return (w = b.world()) => own.clone().applyMatrix4(w[i]); };

/** Углы ноги и суставы — для проверки позы: load — [[доля от массы тела, точка], …]. */
export function tell(b, log, name, feet, load = []) {
  const H = b.joint('thigh_r'), K = b.joint('shin_r'), A = b.joint('foot_r'), T = b.joint('toes_r'), c = b.com(load).z - b.arch(feet), out = (p, q) => deg(Math.atan2(p.x - q.x, q.z - p.z));
  log(`${name}: таз ${cm(H.y)} ${cm(H.z)}, колено ${K.toArray().map(cm).join(' ')} (${b.leg.r.shin.flexion.toFixed(0)}°), бедро к полу ${deg(Math.asin((H.y - K.y) / H.distanceTo(K))).toFixed(0)}°, голень ${deg(Math.acos((K.y - A.y) / K.distanceTo(A))).toFixed(0)}°, колено наружу ${out(A, K).toFixed(0)}°, носок ${out(A, T).toFixed(0)}°, корпус ${b.pitch.toFixed(0)}°, центр тяжести от середины стопы ${cm(c)} см`);
}

/**
 * Гриф на верху спины: up — насколько он выше плечевых суставов вдоль корпуса, half — кисть от середины грифа, pole — куда смотрит локоть.
 * Гриф ложится на кожу, кисти берут его сверху; руки считаются один раз и дальше едут вместе с корпусом. Возвращает место грифа (функция кадра).
 */
export function barOnBack(b, { up = 0.042, half = 0.32, pole = V(-1.4, -1, -0.5), wrist = -8, protraction = -18, elevation = 4, skin = -0.002, r = 0.014 }, log) {
  for (const s of SIDES) Object.assign(b.arm[s], { protraction, elevation });
  const part = b.patch('shelf', /^(spine|scapula|clavicle|neck|upper_arm)/, (p) => p[1] > 1.1);
  let bar, e, g;
  for (let i = 0; i < 6; i++) { // плечи и лопатки чуть двигаются вслед за рукой, поэтому в несколько проходов
    const T = axisOf(b);
    bar = press(b, part, T.s.clone().setX(0).addScaledVector(T.down, -up).addScaledVector(T.front, -0.16), T.front, r + skin, 0.2);
    g = V(-half, bar.y, bar.z);
    if (!i) b.aimAt('r', g.clone().add(V(0, -0.05, 0.04)), pole, 0);
    e = b.reach('r', (h) => [at(h.hold, g), along(h.dir, OVER, 40), elbowTo(h, pole, 60)], { wrist, iters: 120, lim: { hand: [-60, 40] } });
    b.mirror('r', ['arm']);
  }
  const h = b.hand('r'), near = toLine(b.surface(part), V(-0.2, bar.y, bar.z), V(0.2, bar.y, bar.z));
  log?.(`гриф на спине: ${cm(bar.y)} ${cm(bar.z)}, касается кожи в точке ${near.where.toArray().map(cm).join(' ')}, до кожи ${cm(near.gap - r)} см; локоть ${h.elbow.toArray().map(cm).join(' ')}, запястье ${h.wrist.toArray().map(cm).join(' ')}, промах ${(h.hold.distanceTo(g) * 1000).toFixed(1)} мм, ошибка ${e.error.toFixed(1)}, ${b.text()}`);
  return onChest(b, bar);
}

/** Насколько участки тела заходят друг в друга, мм (минус — внутрь): ближайшая точка второго участка и её нормаль. */
export function apart(b, one, two, world = b.world()) {
  const A = b.surface(one, world), { P, N } = b.fig.surface(world, two);
  let worst = Infinity, where = null;
  for (let i = 0; i < A.length; i += 3) {
    let best = Infinity, k = 0;
    for (let j = 0; j < P.length; j += 3) { const d = (A[i] - P[j]) ** 2 + (A[i + 1] - P[j + 1]) ** 2 + (A[i + 2] - P[j + 2]) ** 2; if (d < best) { best = d; k = j; } }
    const s = (A[i] - P[k]) * N[k] + (A[i + 1] - P[k + 1]) * N[k + 1] + (A[i + 2] - P[k + 2]) * N[k + 2], v = Math.sign(s) * Math.sqrt(best);
    if (v < worst) { worst = v; where = V(A[i], A[i + 1], A[i + 2]); }
  }
  return { gap: worst * 1000, where };
}
