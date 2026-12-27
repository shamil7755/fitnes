// Пресс в висе и в упоре: руки стоят на месте, двигаются таз и ноги. Вис с любым направлением рукояти, упор на предплечьях, упор на прямых руках.
import * as THREE from 'three';
import { V, deg, lerp, rad, round, s5 } from './kit.mjs';
import { Body, SIDES, Y, Z, along, at, cm, elbowTo, facing, spin, xyz } from './body.mjs';
import { gripFor } from './grip.mjs';
import { footTurn } from './asana-pose.mjs';

export const sum = (a) => a.reduce((s, v) => s + v, 0);
/** Плавная доля отрезка [a, b] при ходе k. */
export const part = (k, a, b) => s5(Math.min(1, Math.max(0, (k - a) / (b - a))));
const turnOf = (m) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(m));

/**
 * Корпус, лопатки и шея по описанию: chest — наклон груди от отвеса (вперёд — плюс), spine — пять сгибов от поясницы вверх; таз получается сам.
 * Бёдра в legs задают от отвеса, поэтому возвращается наклон таза: его прибавляют к сгибу бедра.
 */
export function trunk(b, { chest = 0, spine = [0, 0, 0, 0, 0], neck = [0, 0, 0], pro = 0, up = 0 }) {
  b.pitch = chest - sum(spine); b.spine = { flexion: spine }; b.neck = { flexion: neck };
  for (const s of SIDES) Object.assign(b.arm[s], { protraction: pro, elevation: up });
  return b.pitch;
}

/**
 * Запомнить, где сейчас грудь. Возвращённая функция после любой смены таза и поясницы ставит корпус так, что грудь снова там же:
 * руки на опоре не сдвигаются, а таз подворачивается и поворачивается под неподвижной грудью.
 */
export function anchored(b, name = 'spine_05') {
  const id = b.id(name), w0 = b.world(), q0 = turnOf(w0[id]), p0 = b.joint(name, w0), e = new THREE.Euler();
  return () => {
    e.setFromQuaternion(q0.clone().multiply(turnOf(b.world()[id]).invert()).multiply(b.turn()), 'YXZ');
    b.yaw = deg(e.y); b.pitch = deg(e.x); b.roll = -deg(e.z);
    const p = b.joint(name);
    b.shift.add(p0).sub(p);
  };
}

const long = (b, n) => b.rig.joints[b.id(n)].offset.length();
/**
 * Нога в воздухе по углам в мире: swing — бедро от отвеса вперёд, °; knee — сгиб колена; to — куда она отведена в плане, ° (плюс — влево, к x > 0);
 * close — на сколько сведена к другой ноге, °; point — на сколько оттянут носок. Колено смотрит вперёд и вверх в плоскости ноги.
 */
export function legBy(b, s, { swing, knee = 2, to = 0, close = 0, point = 32 }) {
  const a = V(Math.sin(rad(to)), 0, Math.cos(rad(to))), side = a.clone().cross(Y).multiplyScalar(s === 'r' ? 1 : -1).normalize(); // side — наружу
  const ray = (g) => a.clone().multiplyScalar(Math.sin(rad(g))).addScaledVector(Y, -Math.cos(rad(g))), face = (g) => a.clone().multiplyScalar(Math.cos(rad(g))).addScaledVector(Y, Math.sin(rad(g)));
  const t = ray(swing).addScaledVector(side, -Math.tan(rad(close))).normalize(), d = ray(swing - knee).addScaledVector(side, -Math.tan(rad(close))).normalize(), f = face(swing - knee), k = rad(point);
  const p = b.joint('thigh_' + s).addScaledVector(t, long(b, 'shin_r')).addScaledVector(d, long(b, 'foot_r'));
  const toe = f.clone().multiplyScalar(Math.cos(k)).addScaledVector(d, Math.sin(k)), up = d.clone().multiplyScalar(-Math.cos(k)).addScaledVector(f, Math.sin(k));
  return b.legTo(s, { p, q: footTurn(b, s, up, toe), pole: face(swing) });
}

/**
 * Вис на прямых руках, рукоять смотрит вдоль axis (правая, от большого пальца к мизинцу). posture(b, u) — поза без рук и места.
 * place(u) ставит тело: его высоту задаёт сгиб локтя straight, а центр тяжести стоит под кистями.
 */
export function hangOn(fig, { hold, P, axis, pole, straight = 6, posture, lim = [-40, 40] }) {
  const b = new Body(fig, hold);
  const place = (u, times = 3, iters = 30) => {
    posture(b, u);
    let r;
    const hang = () => {
      const q = P.clone();
      r = b.reach('r', (h, [d]) => [at(h.hold, q.setY(P.y + d)), along(h.dir, axis), elbowTo(h, pole, 160), (h.a.elbow - straight) * 3], { extra: [[0, -0.4, 0.4]], iters, lim: { hand: lim } });
      b.mirror('r', ['arm']);
      b.shift.y -= r.extra[0];
    };
    for (let i = 0; i < times; i++) { hang(); b.shift.z -= b.com().z; }
    hang();
    return r;
  };
  posture(b, 0);
  b.aim('r', { u: V(-0.12, 1, 0.05).normalize(), m: pole.clone().negate().setY(0), bend: 8, twist: 0 });
  b.mirror('r', ['arm']);
  b.shift.y = P.y - 0.59 - b.joint('upper_arm_r').y;
  return { b, P, place };
}

/**
 * Упор на предплечьях: они лежат на подушках (top — верх, half — середина подушки от середины тела), кисти держат почти отвесные рукояти радиуса r,
 * плечи стоят над локтями и не проваливаются. back — плоскость спинки (z): спина прижата к ней. legs(b) — ноги, от них зависит только кожа таза.
 * Возвращает тело, место рукояти и готовые числа для снаряда: grip, lean, from, to.
 */
export function elbowRest(fig, log, { top = 1.34, half = 0.235, back = 0, r = 0.0165, body = {}, legs }) {
  const b = new Body(fig, { ...gripFor(fig, r, 4, log), slant: 4 }), axis = V(0, -1, -0.12).normalize(), ey = top + 0.043, over = 0.262;
  trunk(b, { up: 2, ...body });
  legs?.(b);
  b.shift.y = ey + over - b.joint('upper_arm_r').y;
  b.rest(b.patch('spineback', /^(spine_0[2345]|scapula)/, (p, n) => n[2] < -0.3 && Math.abs(p[0]) < 0.14), Z, back, 0.016);
  b.aim('r', { u: V(-0.2, -1, 0.1).normalize(), m: V(0, 0, 1), bend: 88, twist: 0 });
  let e;
  for (let i = 0; i < 5; i++) {
    e = b.reach('r', (h) => [(h.elbow.y - ey) * 1000, (h.elbow.x + half + 0.01) * 1000, (h.wrist.y - ey - 0.004) * 1000, (h.wrist.x + half) * 1000, along(h.dir, axis, 40)], { iters: 150, lim: { hand: [-30, 30] } });
    const h = b.hand('r');
    b.shift.y += (over - (h.shoulder.y - h.elbow.y)) * 0.5;
  }
  b.mirror('r', ['arm']);
  const h = b.hand('r');
  log?.(`руки на подушках: ошибка ${e.error.toFixed(1)}, локоть ${xyz(h.elbow)}, кисть ${xyz(h.hold)}, плечо ${xyz(h.shoulder)}, таз ${xyz(b.hips())}, ${b.text()}`);
  return { b, P: h.hold.clone(), G: { top, half, r, grip: [round(h.hold.x), round(h.hold.y), round(h.hold.z)], lean: round(Math.atan2(-h.dir.z, -h.dir.y)), from: round(h.elbow.z - 0.075), to: round(h.wrist.z - 0.02) } };
}

/**
 * Упор на прямых руках: сустав правой кисти — в p, кисть повёрнута как q. Высоту тела задаёт сгиб локтя straight, °; если дано over,
 * центр тяжести встаёт в z = over (кисти — в z = p.z). twist — привычные поворот предплечья и отведение кисти, °: на разогнутой кисти они заменяют
 * друг друга, и без этого предплечье закручивается по ходу движения. Возвращает ошибку подбора и на сколько кисть довёрнута в запястье.
 */
export function pressed(b, { p, q, pole, straight = 2, over, wrist = 0, twist, lim }, { times = 3, iters = 30 } = {}) {
  let r;
  const t = p.clone(), arm = () => {
    r = b.reach('r', (h, [d]) => [at(h.wrist, t.setY(p.y + d)), facing(h.m, q, 10), elbowTo(h, pole, 40), (h.a.elbow - straight) * 3, twist ? [(h.a.supination - twist[0]) * 0.15, (h.a.deviation - twist[1]) * 0.15] : 0], { extra: [[0, -0.4, 0.4]], iters, wrist, stiff: 0.2, lim: { elbow: [-6, 150], ...lim } });
    b.mirror('r', ['arm']);
    b.shift.y -= r.extra[0];
  };
  for (let i = 0; i < times; i++) { arm(); if (over !== undefined) b.shift.z += over - b.com().z; }
  arm();
  const tilt = b.plant('r', q);
  b.mirror('r', ['arm']);
  return { error: r.error, tilt };
}
/** Поставить руки перед началом такого упора. */
export function propped(b, p, pole, twist = 0, height = 0.51) {
  b.shift.y += p.y + height - b.joint('upper_arm_r').y;
  b.aimAt('r', p, pole, twist);
  b.mirror('r', ['arm']);
}
export { Body, SIDES, THREE, V, Y, Z, cm, deg, lerp, rad, round, s5, spin, xyz };
