// Повороты суставов по кадрам ↔ запись в файле движения src/body/moves/<id>.json.
// Хранятся только суставы, которые двигаются; левая сторона — лишь там, где она не отражение правой.
import * as THREE from 'three';

const one = new THREE.Quaternion(), mirror = (q) => new THREE.Quaternion(q.x, -q.y, -q.z, q.w);
export const round = (v, k = 1e5) => Math.round(v * k) / k;

/** poses — повороты всех суставов по кадрам, shifts — положение корня: { root, sided?, still, joints, keys, path? }. */
export function encode(rig, poses, shifts) {
  const moving = [], still = {};
  for (const j of rig.joints) {
    if (j.ease || j.name.endsWith('_l')) continue;
    let far = 0;
    for (const q of poses) far = Math.max(far, q[j.i].angleTo(poses[0][j.i]));
    if (far > 4e-4) moving.push(j);
    else if (poses[0][j.i].angleTo(one) > 1e-5) still[j.name] = poses[0][j.i].toArray().map((v) => round(v));
  }
  // Левая сторона — отражение правой; отдельно пишутся только суставы, которые живут по-своему.
  let sided = false;
  for (const j of rig.joints) {
    if (j.ease || !j.name.endsWith('_l')) continue;
    const r = rig.index.get(j.name.replace(/_l$/, '_r'));
    if (Math.max(...poses.map((q) => q[j.i].angleTo(mirror(q[r])))) < 4e-4) continue;
    sided = true;
    // если правый сустав двигается, левый придётся ставить в каждом кадре, даже когда он стоит на месте
    if (moving.some((m) => m.i === r) || Math.max(...poses.map((q) => q[j.i].angleTo(poses[0][j.i]))) > 4e-4) moving.push(j);
    else still[j.name] = poses[0][j.i].toArray().map((v) => round(v));
  }
  const keys = new Int16Array(poses.length * moving.length * 4);
  moving.forEach((j, k) => {
    let prev = null;
    poses.forEach((q, i) => {
      const c = q[j.i].clone();
      if (prev && prev.dot(c) < 0) c.set(-c.x, -c.y, -c.z, -c.w);
      prev = c;
      c.toArray().forEach((v, e) => { keys[(i * moving.length + k) * 4 + e] = Math.round(v * 32767); });
    });
  });
  const travels = shifts.some((s) => s.distanceTo(shifts[0]) > 1e-5);
  return { root: shifts[0].toArray().map((v) => round(v)), sided, still, joints: moving.map((j) => j.name), keys: Buffer.from(keys.buffer).toString('base64'), path: travels ? shifts.map((s) => s.toArray().map((v) => round(v, 1e4))) : undefined };
}

/** Обратно: { poses, shifts } — повороты всех суставов (ease — уже с долей) и положение корня по кадрам. */
export function decode(rig, move) {
  const n = move.joints.length, keys = new Int16Array(Uint8Array.from(Buffer.from(move.keys, 'base64')).buffer), poses = [], shifts = [];
  for (let i = 0; i < move.count; i++) {
    const q = rig.joints.map(() => new THREE.Quaternion()), put = (j, v) => { q[rig.index.get(j)].copy(v); if (j.endsWith('_r')) q[rig.index.get(`${j.slice(0, -1)}l`)].copy(mirror(v)); };
    for (const [j, a] of Object.entries(move.still)) put(j, new THREE.Quaternion(...a).normalize());
    move.joints.forEach((j, k) => { const o = (i * n + k) * 4; put(j, new THREE.Quaternion(keys[o], keys[o + 1], keys[o + 2], keys[o + 3]).normalize()); });
    poses.push(ease(rig, q)); shifts.push(new THREE.Vector3(...(move.path?.[i] ?? move.root)));
  }
  return { poses, shifts };
}
/** Суставы, которые повторяют долю другого сустава (скрутка предплечья и плеча). */
export function ease(rig, q) { for (const j of rig.joints) if (j.ease) q[j.i].slerpQuaternions(one, q[j.ease.of], j.ease.share); return q; }
