// Сустав, повёрнутый больше чем на 180°: косточки, которые повторяют долю его поворота (ease), идут уже в другую сторону, и кожа рядом с ним в один кадр
// перескакивает. Сами суставы при этом движутся ровно, поэтому ни twitch.mjs, ни листы этого не показывают. Проверить готовые движения:
//   node scripts/moves/lib/matroll-twist.mjs <id …|пакет|--all>
// Чаще всего так скручено предплечье руки, на которую человек опирается, лёжа и на локте: ладонь на полу, а локоть смотрит вниз. Это лечит untwist():
// она правит кадры после решения, ладонь остаётся на месте. Бедро и плечо надо лечить в самой позе.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { loadFigure, ROOT } from './figure.mjs';
import { deg, rad } from './kit.mjs';
import { decode, ease } from './keys.mjs';
import { turn } from './queue.mjs';

const smooth = (x, a, c) => { const k = Math.min(1, Math.max(0, (x - a) / (c - a))); return k * k * (3 - 2 * k); };
const turnOf = (m) => new THREE.Quaternion().setFromRotationMatrix(m), about = (axis, angle) => new THREE.Quaternion().setFromAxisAngle(axis, angle);

/**
 * Кадры движения, в которых предплечье руки s скручено не больше чем на limit °. Лишнее берёт на себя плечо: вся рука поворачивается вокруг линии «плечо — запястье»
 * (у почти прямой руки локоть при этом сдвигается на сантиметр-два). Чем сильнее согнут локоть (он дальше от этой линии, bent — от и до, м), тем больше остаётся запястью.
 * soft — на сколько ° до предела поворот начинает притормаживать. log получает одну строку: сколько лишнего было и на сколько сдвинулся локоть.
 */
export function untwist(fig, frames, s, { limit = 165, soft = 10, bent = [0.04, 0.09], log = () => {} } = {}) {
  const { rig } = fig, id = (n) => rig.index.get(`${n}_${s}`), U = id('upper_arm'), R = id('radius'), H = id('hand');
  // ось скручивания — вдоль предплечья, от локтя к запястью
  const a = fig.joint(fig.pose({}).world, `hand_${s}`).sub(fig.joint(fig.pose({}).world, `forearm_${s}`)).normalize(), sample = frames.reduce((p, f) => (Math.hypot(f.q[R].x, f.q[R].y, f.q[R].z) > Math.hypot(p.x, p.y, p.z) ? f.q[R] : p), frames[0].q[R]);
  const own = new THREE.Vector3(sample.x, sample.y, sample.z).normalize(); if (own.dot(a) < 0) own.negate();
  const raw = frames.map(({ q }) => 2 * deg(Math.atan2(own.x * q[R].x + own.y * q[R].y + own.z * q[R].z, q[R].w))), angle = [], from = raw.reduce((k, v, i) => (Math.abs(((v + 540) % 360) - 180) < Math.abs(((raw[k] + 540) % 360) - 180) ? i : k), 0);
  // непрерывно по кругу, начиная с кадра, где предплечье скручено меньше всего
  let was = ((raw[from] + 540) % 360) - 180;
  for (let n = 0; n < frames.length; n++) { const i = (from + n) % frames.length; was += ((((raw[i] - was) % 360) + 540) % 360) - 180; angle[i] = was; }
  const over = angle.map((v) => { const x = Math.abs(v) - limit; return Math.sign(v) * (x <= -soft ? 0 : x < soft ? (x + soft) ** 2 / (4 * soft) : x); });
  let moved = 0, wrist = 0;
  const out = frames.map((f, i) => {
    if (!over[i]) return f;
    const q = f.q.map((x) => x.clone()), W = rig.world(q, f.shift), S = fig.joint(W, `upper_arm_${s}`), E = fig.joint(W, `forearm_${s}`), P = fig.joint(W, `hand_${s}`), hand = turnOf(W[H]);
    const u = P.sub(S).normalize(), d = E.clone().sub(S), h = d.clone().addScaledVector(u, -d.dot(u)).length(), share = 1 - smooth(h, ...bent), G = turnOf(W[rig.joints[U].parent]);
    q[U].premultiply(G.clone().invert().multiply(about(u, rad(over[i] * share))).multiply(G));
    q[R].copy(about(own, rad(angle[i] - over[i])));
    const now = rig.world(ease(rig, q), f.shift);
    q[H].copy(turnOf(now[R]).invert().multiply(hand));
    moved = Math.max(moved, fig.joint(now, `forearm_${s}`).distanceTo(E)); wrist = Math.max(wrist, Math.abs(over[i]) * (1 - share));
    return { ...f, q, world: rig.world(q, f.shift) };
  });
  log(`предплечье ${s}: было скручено до ${Math.max(...angle.map(Math.abs)).toFixed(0)}°, теперь до ${Math.max(...angle.map((v, i) => Math.abs(v - over[i]))).toFixed(0)}°; локоть сдвинулся до ${(moved * 100).toFixed(1)} см, запястью досталось до ${wrist.toFixed(0)}°`);
  return out;
}

/** Где кожа перескакивает: [{ joint, times }] — у какого сустава и в какие секунды его поворот переходит через 180°. */
export function flips(rig, move) {
  const { poses } = decode(rig, move), eased = [...new Set(rig.joints.filter((j) => j.ease).map((j) => j.ease.of))], at = (i, k) => { const q = poses[i % poses.length][k]; return q.w < 0 ? new THREE.Quaternion(-q.x, -q.y, -q.z, -q.w) : q; };
  return eased.map((k) => ({ joint: rig.joints[k].name, times: poses.map((_, i) => i + 1).filter((i) => at(i - 1, k).dot(at(i, k)) < 0).map((i) => (i % poses.length) / move.fps) })).filter((f) => f.times.length);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = path.join(ROOT, 'src/body/moves'), packs = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/moves/packs.json'), 'utf8')), args = process.argv.slice(2);
  const ids = (args.includes('--all') ? fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)) : args.flatMap((a) => (packs[a] ? packs[a].map((n) => `n${n}`) : [a]))).filter((id) => fs.existsSync(path.join(dir, `${id}.json`)));
  await turn('count');
  const { rig } = await loadFigure();
  let bad = 0;
  for (const id of ids) {
    const found = flips(rig, JSON.parse(fs.readFileSync(path.join(dir, `${id}.json`), 'utf8')));
    if (found.length) { bad++; console.log(`${id}: ${found.map((f) => `${f.joint} ${f.times.map((t) => t.toFixed(2)).join(', ')} с`).join('; ')}`); }
  }
  console.log(bad ? `КОЖА ПЕРЕСКАКИВАЕТ: ${bad} из ${ids.length}` : `КОЖА НЕ ПЕРЕСКАКИВАЕТ: ${ids.length}`);
}
