// Одна рука с гантелью на наклонной подушке: за скамьёй Скотта с развёрнутым корпусом и стоя за спинкой наклонной скамьи.
import { V, lerp, rad, round } from './kit.mjs';
import { Body, SIDES, cm, flip, flipQ } from './body.mjs';
import { elbowOnly, sit, square, stand } from './base.mjs';
import { dumbbells } from './elbow.mjs';
import { dress, openHand, planted } from './hands.mjs';
import { BI, bellToPad, curling, held, right } from './dbcurls1.mjs';

/** Оси подушки с наклоном slope к полу: n — от неё, d — вниз по скату. */
export const slant = (slope) => { const a = rad(slope); return { n: V(0, Math.cos(a), Math.sin(a)), d: V(0, -Math.sin(a), Math.cos(a)) }; };

/** Подушка под плечом правой руки: касается его снизу там, где она есть (ниже края на edge от сустава). poses — положения руки, для которых это верно. Возвращает верхний край (x = 0). */
export function padUnder(b, slope, edge, poses) {
  const { n, d } = slant(slope), part = b.patch('arm', /^(upper_arm|forearm|radius).*_r$/), S = b.joint('upper_arm_r');
  let low = Infinity;
  for (const p of poses) {
    elbowOnly(b, 'r', p);
    const P = b.surface(part);
    for (let k = 0; k < P.length; k += 3) if (P[k + 1] * d.y + P[k + 2] * d.z > S.dot(d) + edge) low = Math.min(low, P[k + 1] * n.y + P[k + 2] * n.z);
  }
  return S.clone().setX(0).addScaledVector(d, edge).addScaledVector(n, low + 0.008 - S.dot(n));
}
/** До куда вдоль подушки заходит туловище, см от верхнего края (больше нуля — вдавлено в её торец). */
export function overPad(b, top, slope, thick, [from, to]) {
  const { n, d } = slant(slope), P = b.surface(b.patch('trunk', /^(pelvis|spine|scapula|clavicle)/)), v = V(0, 0, 0);
  let far = -Infinity;
  for (let i = 0; i < P.length; i += 3) { const h = v.set(0, P[i + 1], P[i + 2]).sub(top.clone().setX(0)).dot(n); if (h < 0 && h > -thick && P[i] > from && P[i] < to) far = Math.max(far, v.dot(d)); }
  return cm(far);
}

/** Свободная левая ладонь лежит на подушке: x — запястье от середины тела, along — от верхнего края вниз, into — насколько пальцы смотрят внутрь. */
export function palmOnPad(b, { top, slope, x, along, into = 0.66, down = 0.75, pole = V(1, 0.1, -0.35), wrist = -10, curl, spread = 4 }, log) {
  const { n, d } = slant(slope), H = openHand(b.fig, { spread, ...(curl ? { curl } : {}) }, log), p = top.clone().addScaledVector(d, along).addScaledVector(n, H.lift - 0.004).setX(x), dir = d.clone().multiplyScalar(down).add(V(-into, 0, 0));
  dress(b, H, ['l']);
  b.aimAt('l', p, pole, -80);
  let r;
  for (let i = 0; i < 3; i++) r = planted(b, 'l', { p, q: flipQ(H.turn(n, flip(dir))), pole, wrist });
  log(`свободная ладонь: ошибка ${r.error.toFixed(1)}, кисть довёрнута на ${r.tilt.toFixed(0)}°, локоть ${b.joint('forearm_l').toArray().map(cm).join(' ')}, ${b.text('l')}`);
}

const PAD = { width: 0.56, length: 0.38, thick: 0.045 }, SEAT = 0.43;
/**
 * Одна рука на скамье Скотта, корпус развёрнут: yaw — таз, turn — каждый сустав спины (минус — вправо, к работающей руке), dx — сдвиг тела вбок по сиденью.
 * Рука лежит вдоль подушки, сгибается в отвесной плоскости: разворот корпуса и есть поворот плеча. twist(k) — разворот кисти, free — свободная ладонь (см. palmOnPad).
 */
export function scott(fig, log, { yaw = 0, turn = 0, dx = 0, lean = 13, spine = [2, 2, 2, 2, 2], neck = [-3, -3, -3], look = 0, feet = { x: 0.21, z: 0.31, yaw: 16 }, slope = 47, steep = 11, edge = 0.168, protraction = 21, elevation = 3, bend = [22, 130], twist = () => 88, free, kg = 10, rhythm }) {
  const b = new Body(fig, held(fig, 12, log));
  b.yaw = yaw; b.spine = { rotation: turn }; b.neck = { rotation: look };
  sit(b, { top: SEAT, z: 0, lean, spine, neck, feet }, log);
  b.shift.x += dx;
  const legs = b.steps(feet);
  log(`корпус развёрнут: колени ${legs.map((l) => l.knee.toFixed(0)).join(' и ')}°, не хватает ${legs.map((l) => l.miss.toFixed(0)).join(' и ')} мм`);
  for (const s of SIDES) Object.assign(b.arm[s], { protraction, elevation });
  const a = rad(slope + steep), u = V(0, -Math.sin(a), Math.cos(a)), m = square(u, V(0, 1, 0.35)), arm = (k) => ({ u, m, bend: lerp(bend[0], bend[1], k), twist: twist(k), wrist: 2 });
  b.aim('r', arm(1));
  const top = padUnder(b, slope, edge, [1, 0.8, 0.6, 0.4, 0.2, 0.1, 0].map(arm)), S = b.joint('upper_arm_r'), L = b.joint('upper_arm_l').sub(S);
  log(`подушка: верхний край ${cm(top.y)} см от пола, z ${top.z.toFixed(3)}, плечи развёрнуты на ${(Math.atan2(-L.z, L.x) * 57.3).toFixed(0)}°, правое плечо ${S.toArray().map(cm).join(' ')}, туловище заходит за край на ${overPad(b, top, slope, PAD.thick, [-PAD.width / 2, PAD.width / 2])} см`);
  palmOnPad(b, { top, slope, ...free }, log);
  return curling(fig, log, {
    b, only: true, arm, rhythm, levels: right(BI), near: (_, frames) => log(`гантель над подушкой: ${bellToPad(b, frames, { top, slope, ...PAD }, kg)}`),
    gear: (body, frames) => [...dumbbells(kg, { only: 'r' })(body, frames), { kind: 'preacher', seat: [SEAT, -0.02], pad: [round(top.y), round(top.z)], slope, ...PAD }],
  });
}

/**
 * Стоя за спинкой наклонной скамьи: плечо лежит на её передней стороне, грудь прижата к верхнему краю. bench — размеры скамьи (как у incline), x — её середина.
 * Высота стойки подбирается сама: подмышка должна оказаться над краем спинки.
 */
export function behind(fig, log, { bench, x, feet, lean, spine, neck, look = 0, steep, edge, protraction = 21, bend = [20, 128], free, kg = 10, rhythm }) {
  const b = new Body(fig, held(fig, 12, log)), slope = bench.tilt, want = bench.top + bench.back * Math.sin(rad(slope)), a = rad(slope + steep), u = V(0, -Math.sin(a), Math.cos(a)), m = square(u, V(0, 1, 0.35));
  const arm = (k) => ({ u, m, bend: lerp(bend[0], bend[1], k), twist: 88, wrist: 2 });
  for (const s of SIDES) Object.assign(b.arm[s], { protraction, elevation: 3 });
  b.neck = { rotation: look };
  let hip = 0.8, top;
  for (let i = 0; i < 5; i++) {
    stand(b, { feet, hip, lean, spine, neck }, i === 4 ? log : null);
    if (!i) b.aim('r', arm(1));
    top = padUnder(b, slope, edge, [1, 0.6, 0.3, 0].map(arm));
    if (i < 4) hip += want - top.y;
  }
  const z = top.z + bench.back * Math.cos(rad(slope)), S = b.joint('upper_arm_r');
  log(`тазобедренные суставы на ${cm(hip)} см, край спинки ${cm(top.y)} (нужно ${cm(want)}) z ${top.z.toFixed(3)}, плечо ${S.toArray().map(cm).join(' ')}, туловище заходит за край на ${overPad(b, top, slope, bench.thick, [x - bench.width / 2, x + bench.width / 2])} см, сгиб скамьи z ${z.toFixed(3)}`);
  palmOnPad(b, { top, slope, ...free }, log);
  return curling(fig, log, {
    b, only: true, arm, rhythm, levels: right(BI), near: (_, frames) => log(`гантель над спинкой: ${bellToPad(b, frames, { top, slope, length: bench.back, width: bench.width, x }, kg)}`),
    gear: (body, frames) => [...dumbbells(kg, { only: 'r' })(body, frames), { kind: 'spotbench', x, ...bench, z: round(z) }],
  });
}
