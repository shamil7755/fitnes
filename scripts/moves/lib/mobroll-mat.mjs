// Движения на коврике: круг коленом и скольжение пяткой лёжа на спине, согнутые колени на сторону, отжимание корпуса ладонями лёжа на животе.
import { V, deg, lerp, rad } from './kit.mjs';
import { Body, SIDES, X, Y, Z, cm, xyz } from './body.mjs';
import { footTurn } from './asana-pose.mjs';
import { dress, openHand } from './hands.mjs';
import { F, onBack } from './breath-floor.mjs';
import { bisect, table } from './rollers.mjs';
import { alongside } from './supine.mjs';
import { layLeg } from '../stretch2.mjs';
import { F as THIN, MAT as YOGA, arc, armSpan, flatLeg, gapOf, palmDown, props, shape, touches } from './yoga-floor.mjs';

export { bisect, table };
const THIGH = 0.4223, SHIN = 0.3995;

/** Нога на весу по направлениям в мире: d — бедро, e — голень, point — носок от себя, °. */
export function legAlong(b, s, d, e, point = 22) {
  const h = b.joint('thigh_' + s), u = d.clone().normalize(), v = e.clone().normalize(), K = h.clone().addScaledVector(u, THIGH), A = K.clone().addScaledVector(v, SHIN), t = u.clone().addScaledVector(v, -u.dot(v)).normalize(), k = rad(point);
  return b.legTo(s, { p: A, q: footTurn(b, s, v.clone().multiplyScalar(-Math.cos(k)).addScaledVector(t, Math.sin(k)), t.clone().multiplyScalar(Math.cos(k)).addScaledVector(v, Math.sin(k))), pole: K.clone().sub(h.clone().add(A).multiplyScalar(0.5)) });
}

/**
 * Лёжа на спине, левая нога лежит прямо, правое колено согнуто над тазом и рисует круг. circle — [середина круга: угол бедра к полу, в сторону; раствор круга], °; a — место на круге: 0 — у груди, 90 — снаружи, 180 — от себя, 270 — внутри.
 * Возвращает { b, L, pose(a) }.
 */
export function kneeCircle(fig, log, { circle = [93, 10, 17], drop = 0.12, shapes = [{ seat: -4, loin: 6, ribs: 2 }], arms: how = {} } = {}) {
  let a = 0, z;
  const [mid, side, wide] = circle;
  const legs = (b) => {
    const l = layLeg(b, 'l', { x: 0.115, z, bend: 7, point: 24, roll: 10 }), f = rad(mid + wide * Math.cos(rad(a))), o = rad(side + wide * Math.sin(rad(a))), d = V(-Math.sin(o), Math.cos(o) * Math.sin(f), Math.cos(o) * Math.cos(f));
    return { l, r: legAlong(b, 'r', d, V(0.05 - d.x * 0.45, -drop, 1), 24) };
  };
  const L = onBack(fig, { legs, shapes }, log), { b } = L;
  z = legs(b).l.z; // дальше левая пятка стоит на месте
  L.trunk(0);
  const arms = alongside(b, F, how, log);
  const pose = (at) => { a = at; const r = L.trunk(0); arms(); return r; };
  L.report(0);
  for (const at of [0, 90, 180, 270]) { const { l, r } = pose(at); log(`${at}°: колено ${xyz(b.joint('shin_r'))} согнуто на ${r.knee.toFixed(0)}, голеностоп ${xyz(b.joint('foot_r'))}; левое колено ${l.knee.toFixed(0)}/${l.miss.toFixed(0)}, таз ${xyz(b.hips())}`); }
  return { b, L, pose };
}

/**
 * Лёжа на спине: пятка правой ноги скользит по коврику к ягодице и обратно, левая нога лежит прямо. bend — сгиб колена у прямой и у согнутой ноги, °.
 * Стопа при этом постепенно ложится на коврик всей подошвой. Возвращает { b, L, pose(u) }: u = 1 — пятка у ягодицы.
 */
export function heelSlide(fig, log, { bend = [6, 116], x = [0.115, 0.1], yaw = [10, 5], shapes = [{ seat: -4, loin: 6, ribs: 2 }], arms: how = {} } = {}) {
  let now = 0, z = null, span = null, point = 26;
  const reach = (k) => Math.sqrt(THIGH ** 2 + SHIN ** 2 + 2 * THIGH * SHIN * Math.cos(rad(k)));
  /** Правая нога: пятка на коврике, голеностоп в far от тазобедренного сустава по прямой. Наклон стопы — от наклона голени, угол в голеностопе один и тот же. */
  const right = (b, u, zA) => {
    const h = b.joint('thigh_r'), side = lerp(...x, u), out = lerp(...yaw, u), pole = V(-0.12, 1, 0);
    let up = 60, r, p, o;
    for (let i = 0; i < 9; i++) {
      o = b.heelOn('r', { x: side, z: 0, y: F, yaw: out, up, sink: 0.003 }); p = V(o.p.x, o.p.y, zA ?? h.z + Math.sqrt(reach(bend[u ? 1 : 0]) ** 2 - (o.p.x - h.x) ** 2 - (o.p.y - h.y) ** 2));
      r = b.legTo('r', { p, q: o.q, pole }); const k = b.joint('shin_r'); up = Math.max(0, 90 - point - deg(Math.atan2(k.y - p.y, p.z - k.z)));
    }
    return { ...r, z: p.z, up, heel: p.z - o.p.z };
  };
  const legs = (b) => { const l = layLeg(b, 'l', { x: 0.115, z: z ?? undefined, bend: 6, point: 24, roll: 10 }); return { l, r: right(b, now, span ? lerp(...span, now) : null) }; };
  const L = onBack(fig, { legs: (b) => legs(b), shapes }, log), { b } = L;
  // у согнутой ноги подошва лежит целиком: под это подбирается угол в голеностопе
  now = 1; L.trunk(1); point = bisect((k) => { point = k; const r = right(b, 1); const K = b.joint('shin_r'), A = b.joint('foot_r'); return k - (90 - deg(Math.atan2(K.y - A.y, A.z - K.z))) + (r.up > 0 ? 0 : 1e-6); }, 5, 50);
  const near = right(b, 1).z; now = 0; L.trunk(0); const far = right(b, 0).z; z = legs(b).l.z; span = [far, near];
  const arms = alongside(b, F, how, log);
  const pose = (u) => { now = u; const r = L.trunk(u); arms(); return r; };
  L.report(0); L.report(1);
  for (const u of [0, 0.1, 0.25, 0.5, 0.75, 1]) { const { l, r } = pose(u); log(`u ${u}: колено ${r.knee.toFixed(0)}/${r.miss.toFixed(1)} ${xyz(b.joint('shin_r'))}, голеностоп ${xyz(b.joint('foot_r'))}, подошва поднята на ${r.up.toFixed(0)}°, носок от себя ${point.toFixed(0)}°, пятка ${r.heel.toFixed(3)}; левое ${l.knee.toFixed(0)}/${l.miss.toFixed(0)}; голень над ковриком ${cm(b.gap(b.patch('голень r', /^(shin|thigh)(_ease\d)?_r$/), Y, F))}`); }
  return { b, L, pose };
}

/**
 * Лёжа на животе, ладони под плечами: руки выпрямляются и поднимают грудь, таз и ноги остаются на коврике. bend — сгиб локтя наверху, palm — [от середины, от плеч к стопам], м.
 * Прогиб наверху подбирается так, чтобы руки были почти прямыми. Возвращает { b, pose(u) }.
 */
export function pressUp(fig, log, { bend = 9, palm: [px, back] = [0.225, 0.03], high = { pitch: 76, spine: [-11, -12, -12, -11, -8], neck: [-2, -3, -3], protraction: -4, elevation: -6 } } = {}) {
  const b = new Body(fig), H = openHand(fig, { spread: 5 }, log), front = b.patch('таз спереди', /^(pelvis|thigh)/, (p, n) => n[2] > 0.1 && p[1] > 0.6), chest = b.patch('грудь спереди', /^(spine_0[2345]|clavicle|scapula)/, (p, n) => n[2] > 0.2);
  dress(b, H);
  const LOW = { pitch: 80, spine: [0, 1, 3, 5, 6], neck: [2, 2, 2], protraction: 4, elevation: 2 }, mix = (u) => Object.fromEntries(Object.keys(LOW).map((k) => [k, Array.isArray(LOW[k]) ? LOW[k].map((v, i) => lerp(v, high[k][i], u)) : lerp(LOW[k], high[k], u)]));
  let last, y = 0.115;
  const lie = (c, times = 3) => { shape(b, c); b.pitch = c.pitch; for (let i = 0; i < times; i++) { b.hipsAt(V(0, y, 0)); last = flatLeg(b, 'r', { last }); b.mirror('r', ['leg']); if (i < times - 1) y -= b.gap(front, Y, THIN) + 0.008; } };
  LOW.pitch = bisect((p) => { LOW.pitch = p; lie(LOW); return -(b.gap(chest, Y, THIN) + 0.01); }, 70, 96, 18); lie(LOW, 6);
  { const n = bisect((k) => { LOW.neck = [k, k, k]; shape(b, LOW); return -(gapOf(b, 'голова') + 0.003); }, -14, 14, 18); lie(LOW, 4); log(`лёжа: наклон ${LOW.pitch.toFixed(1)}°, шея ${n.toFixed(1)}° на сустав, таз ${xyz(b.hips())}`); }
  const s0 = b.joint('upper_arm_r'), palm = palmDown(H, { x: px, z: s0.z - back, yaw: 3 }), foot0 = b.joint('foot_r').z, far = armSpan(fig, bend);
  touches(b, log, 'лёжа');
  // прогиб: насколько поднялись плечи, решают прямые руки
  const base = { ...high, spine: [...high.spine] };
  const k = bisect((q) => { high.spine = base.spine.map((v) => v * q); high.pitch = 90 + (base.pitch - 90) * q; lie(high, 4); return b.joint('upper_arm_r').distanceTo(palm.p) - far; }, 0.5, 1.7, 16);
  log(`прогиб наверху ${(-high.spine.reduce((a, v) => a + v, 0)).toFixed(0)}° (доля ${k.toFixed(2)}), таз наклонён на ${high.pitch.toFixed(1)}°`);
  // высота таза по коже — заранее, чтобы кадры не дрожали
  const rows = table(10, (u) => { lie(mix(u), 6); return [y, last.knee, last.y, foot0 - b.joint('foot_r').z]; });
  const poles = [V(-0.12, 0.75, -1), V(-0.12, 0.05, -1)];
  const body = (u) => { const c = mix(u), v = rows(u); shape(b, c); b.pitch = c.pitch; b.hipsAt(V(0, v[0], 0)); flatLeg(b, 'r', { last: { knee: v[1], y: v[2] }, times: 1 }); b.mirror('r', ['leg']); b.shift.z += v[3]; };
  body(0); b.aimAt('r', palm.p, poles[0], -60);
  const pose = (u, iters) => { body(u); return props(b, palm, arc(poles[0], poles[1], u), { iters }); };
  for (const u of [0, 0.2, 0.4, 0.6, 0.8, 1]) { const r = pose(u, 120); log(`u ${u}: плечи ${xyz(b.joint('upper_arm_r'))}, локоть ${xyz(b.joint('forearm_r'))}, таз ${xyz(b.hips())}, голеностоп ${xyz(b.joint('foot_r'))}, ошибка ${r.error.toFixed(1)}, доворот ${r.tilt.toFixed(0)}°, мимо ${(b.joint('hand_r').distanceTo(palm.p) * 1000).toFixed(1)}, ${b.text()}`); touches(b, log, `u ${u}`); }
  return { b, pose };
}

/** Повёрнутая голова лежит затылком на коврике: turn — на сколько ° лицо смотрит в сторону (плюс — влево от человека) при w = 1. put(w) — после того как поставлен корпус. */
export function headAside(b, turn, SHARE = [0.29, 0.34, 0.37]) {
  const head = b.patch('вся голова', /^head/);
  return (w) => { const rot = SHARE.map((k) => k * turn * w), was = [...b.neck.flexion], set = (n) => { b.neck = { flexion: was.map((v) => v + n), rotation: rot }; }; const n = bisect((k) => { set(k); return b.gap(head, Y, F) + 0.003; }, -12, 16, 14); set(n); return n; };
}
export { SIDES, X, YOGA, Z, F };
