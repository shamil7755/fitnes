// Рывок в один кадр: решение для руки или ноги между двумя кадрами перескочило (сменилась опора, сторона, путь), и локоть или колено
// прыгает на сантиметр, хотя до и после стоит спокойно. Разница расходится на несколько кадров в обе стороны, поровну, а кисти и стопы
// остаются точно там, где были: после смешивания каждая рука и нога доводится до прежней кисти и стопы (plant).
// Если прыгает сама кисть или стопа и далеко (больше OWN мм или TURN°) — рывок остаётся как был: он виден в twitch.mjs, исправлять в решателе.
import * as THREE from 'three';

const one = new THREE.Quaternion(), deg = THREE.MathUtils.radToDeg, OWN = 8, TURN = 14;
const LIMBS = ['r', 'l'].flatMap((s) => [['upper_arm', 'forearm', 'radius', 'hand'], ['thigh', 'shin', 'shin', 'foot']].map((c) => c.map((n) => `${n}_${s}`)));
/** Доля поворота q, k от 0 до 1. */
const part = (q, k) => new THREE.Quaternion().slerp(q, k);
const step = (a, b) => { const q = b.clone().multiply(a.clone().invert()); return q.w < 0 ? q.set(-q.x, -q.y, -q.z, -q.w) : q; };
const fade = (u) => (u >= 1 ? 0 : (1 - u) ** 2 * (1 + 2 * u));
/** Повернуть q на долю w поворота d: w > 0 — вперёд, w < 0 — назад. */
const bend = (q, d, w) => { const t = part(d, Math.abs(w)); return q.premultiply(w < 0 ? t.invert() : t); };

/** Положения и повороты всех суставов в кадре. */
export function places(rig, q, shift) {
  const w = rig.world(q, shift);
  return { p: w.map((m) => new THREE.Vector3().setFromMatrixPosition(m)), q: w.map((m) => new THREE.Quaternion().setFromRotationMatrix(m)) };
}

/** Кадры, после которых что-то прыгает: [{ i, size, text }], по кадру — самое заметное. */
export function spikes(rig, S, fps, { mm = 6, angle = 3, times = 2, only } = {}) {
  const n = S.length, best = new Map(), list = only ?? S.map((_, i) => i);
  const look = (d, least, unit, name) => { for (const i of list) {
    const v = d(i); if (v <= least) continue;
    if (v > times * Math.max(d((i + n - 1) % n), d((i + 1) % n)) && !(best.get(i)?.size >= v / least)) best.set(i, { i, size: v / least, text: `${name} ${(i / fps).toFixed(2)} с — ${v.toFixed(unit === 'мм' ? 0 : 1)} ${unit}` });
  } };
  rig.joints.forEach((j, k) => {
    if (j.ease) return;
    look((i) => S[i].p[k].distanceTo(S[(i + 1) % n].p[k]) * 1000, mm, 'мм', j.name);
    look((i) => deg(S[i].q[k].angleTo(S[(i + 1) % n].q[k])), angle, '°', j.name);
  });
  return [...best.values()].sort((a, b) => b.size - a.size);
}

/** Довести руку или ногу до цели: сгиб — по расстоянию, поворот плеча или бедра — по направлению, кисть или стопа — как была. */
function plant(rig, q, shift, ids, T, put) {
  const [up, low, last, end] = ids, turn = (j, R, w) => { const P = rig.joints[j].parent < 0 ? one : w.q[rig.joints[j].parent]; q[j].premultiply(P.clone().invert().multiply(R).multiply(P)); };
  let far = 0;
  for (let k = 0; k < 4; k++) {
    let w = places(rig, put(q), shift);
    far = w.p[end].distanceTo(T.p) * 1000;
    if (far > 0.02) {
      const S = w.p[up], E = w.p[low], W = w.p[end], a = S.distanceTo(E), b = E.distanceTo(W), d = Math.min(a + b - 1e-5, Math.max(Math.abs(a - b) + 1e-4, S.distanceTo(T.p)));
      const u = S.clone().sub(E), v = W.clone().sub(E), n = u.clone().cross(v);
      if (n.length() > 1e-6) turn(low, new THREE.Quaternion().setFromAxisAngle(n.normalize(), Math.acos(THREE.MathUtils.clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1)) - u.angleTo(v)), w);
      w = places(rig, put(q), shift);
      turn(up, new THREE.Quaternion().setFromUnitVectors(w.p[end].clone().sub(S).normalize(), T.p.clone().sub(S).normalize()), w);
      w = places(rig, put(q), shift);
    }
    q[end].copy(w.q[last].clone().invert().multiply(T.q)).normalize();
    if (far <= 0.02) break;
  }
  return far;
}

/**
 * Сгладить рывки. poses — повороты суставов по кадрам, shifts — положение корня по кадрам; меняются на месте.
 * put(q) — досчитать в кадре суставы-доли (ease). Возвращает, что сделано и что осталось.
 */
export function heal(rig, poses, shifts, { fps = 15, seconds = 0.3, put = (q) => q, mm = 6, angle = 3 } = {}) {
  const n = poses.length, at = (i) => ((i % n) + n) % n, all = (i) => places(rig, put(poses[i]), shifts[i]), S = poses.map((_, i) => all(i)), done = [], left = [], tried = new Set();
  const limbs = LIMBS.map((c) => c.map((j) => rig.index.get(j)));
  // Скачок сверх того, что подсказывают соседние шаги: поворот и сдвиг.
  const over = (get, A) => { const mean = part(step(get(A - 1), get(A)), 0.5).multiply(part(step(get(A + 1), get(A + 2)), 0.5)), d = step(get(A), get(A + 1)).multiply(mean.invert()); return d.w < 0 ? d.set(-d.x, -d.y, -d.z, -d.w) : d; };
  const slip = (get, A) => get(A + 1).clone().sub(get(A)).sub(get(A).clone().sub(get(A - 1)).add(get(A + 2)).sub(get(A + 1)).multiplyScalar(0.5));
  for (let round = 0; round < 60 && n > 12; round++) {
    const s = spikes(rig, S, fps, { mm, angle }).find((x) => !tried.has(x.i)); if (!s) break;
    tried.add(s.i);
    const A = s.i, reach = Math.max(3, Math.min(Math.round(seconds * fps * Math.min(2, Math.max(1, s.size / 3))), Math.floor(n / 4)));
    const jump = [];
    rig.joints.forEach((j) => { if (j.ease) return; const d = over((i) => poses[at(i)][j.i], A); if (deg(d.angleTo(one)) > 0.25) jump.push([j.i, d]); });
    const move = slip((i) => shifts[at(i)], A), ends = limbs.map((c) => { const e = c[3], p = slip((i) => S[at(i)].p[e], A), q = over((i) => S[at(i)].q[e], A); return { c, p, q, far: p.length() * 1000, turn: deg(q.angleTo(one)) }; });
    const own = ends.find((e) => e.far > 2 * OWN || e.turn > 2 * TURN);
    if (own) { left.push(`${s.text}: прыгает сама ${rig.joints[own.c[3]].name}, ${own.far.toFixed(0)} мм ${own.turn.toFixed(0)}°`); continue; }
    const around = [];
    for (let k = 0; k < reach; k++) around.push([at(A + 1 + k), -0.5 * fade(k / reach)], [at(A - k), 0.5 * fade(k / reach)]);
    const old = new Map(around.map(([i]) => [i, { pose: poses[i].map((q) => q.clone()), shift: shifts[i].clone(), S: S[i] }]));
    let off = 0;
    for (const [i, w] of around) {
      for (const [j, d] of jump) bend(poses[i][j], d, w);
      shifts[i] = shifts[i].clone().addScaledVector(move, w);
      for (const e of ends) {
        const was = old.get(i).S, T = { p: was.p[e.c[3]].clone(), q: was.q[e.c[3]].clone() };
        if (e.far > 0.8) T.p.addScaledVector(e.p, w);
        if (e.turn > 0.8) bend(T.q, e.q, w);
        off = Math.max(off, plant(rig, poses[i], shifts[i], e.c, T, put));
      }
      S[i] = all(i);
    }
    const near = [...new Set(around.flatMap(([i]) => [at(i - 1), i, at(i + 1)]))], worst = Math.max(0, ...spikes(rig, S, fps, { mm, angle, only: near }).map((x) => x.size));
    if (off > 1 || worst > s.size * 0.7) {
      for (const [i, o] of old) { o.pose.forEach((q, k) => poses[i][k].copy(q)); shifts[i] = o.shift; S[i] = o.S; }
      left.push(`${s.text}: ${off > 1 ? `рука или нога не достаёт ${off.toFixed(1)} мм` : 'не стало лучше'}`);
    } else done.push({ text: s.text, off: Math.max(...ends.map((e) => e.far / 2)) });
  }
  return { done, left };
}
