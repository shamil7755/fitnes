// Неподвижные картинки пилатеса: общие части — одна поза, кольцо между коленями, ноги «столиком», сотня.
import * as THREE from 'three';
import { V, lerp, rad, round } from './kit.mjs';
import { SIDES, Y, at, cm, elbowTo, sign, spin } from './body.mjs';
import { cycle } from './cycle.mjs';
import { dress, openHand } from './hands.mjs';
import { armTo, floorReport, lay, layText } from './pilates-supine.mjs';
import { ONE } from './still.mjs';
import { air } from './supine.mjs';

export const F = 0.012;
export const CORE = { rectus_abdominis: 1, transversus_abdominis: 1, external_oblique: 0.6, internal_oblique: 0.6, iliacus: 0.4, psoas_major: 0.4, rectus_femoris: 0.35 };
/** Коврик от from до to вдоль z. */
export const mat = (from, to, width = 0.68) => ({ kind: 'mat', width, thick: F, length: round(to - from), z: round((from + to) / 2) });
/** Тело уже стоит: записать одну позу. */
export const one = (b, log, { levels, gear, tracks, grips }) => cycle(b, log, { rhythm: ONE, warm: false, levels, gear: () => gear, grips, pose: () => (tracks ? { tracks } : {}) });
/** Точка и поворот для снаряда. */
export const seven = (p, q = new THREE.Quaternion()) => [...p.toArray().map((v) => round(v)), ...q.toArray().map((v) => round(v, 1e5))];
/** Поворот с осями x, y (z — сам). */
export const axes = (x, y) => { const a = x.clone().normalize(), z = a.clone().cross(y).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(a, z.clone().cross(a), z)); };
/** Что где касается пола, мм. */
export const floor = (b, log, top = F) => floorReport(b, [{ q: b.fig.pose(b.angles(), b.shift).q, shift: b.shift }], top, log);
export const both = (b, leg) => { for (const s of SIDES) b.leg[s] = structuredClone(leg); };
/** Длинная мягкая кисть. */
export const soft = (fig) => openHand(fig, { spread: -4, curl: [[10, 12, 14, 16], [14, 16, 18, 20], [8, 10, 12, 12]], thumb: { thumb_01: { flexion: 0, abduction: -5, rotation: 0 }, thumb_02: { flexion: 10 }, thumb_03: { flexion: 12 } } });

/** Голова и плечи подняты, как в сотне. */
export const LIFTED = { spine: [2, 5, 9, 13, 15], neck: [8, 8, 7], down: [1, 1, 1, 1, 1, 1, 1, 0.8, 0, 0, 0, 0, 0] };
/** Самая близкая к середине точка колен изнутри, м (для правой ноги — положительное число). */
export const kneeGap = (b, near = 0.1) => {
  const k = b.joint('shin_r'), P = b.surface(b.patch('колено изнутри', /^(thigh|shin)(_ease\d)?_r/, (p) => p[1] < 0.75 && p[1] > 0.25));
  let m = -Infinity;
  for (let i = 0; i < P.length; i += 3) if (Math.hypot(P[i + 1] - k.y, P[i + 2] - k.z) < near) m = Math.max(m, P[i]);
  return -m;
};
/** Прямые руки вдоль тела над опорой: angle — от горизонтали, °, out — в стороны, °. */
export function armsAlong(b, H, { angle = -4, out = 6, l = 0.507 } = {}) {
  dress(b, H);
  const a = rad(angle), pole = V(-1, 0.15, 0);
  b.aimAt('r', b.joint('upper_arm_r').add(V(-0.05, -0.04, 0.5)), pole, -80);
  let r;
  for (let i = 0; i < 3; i++) {
    const p = b.joint('upper_arm_r').add(V(-Math.sin(rad(out)) * l, Math.sin(a) * l, Math.cos(a) * l * Math.cos(rad(out))));
    r = armTo(b, 'r', { p, q: H.turn(V(0, Math.cos(a), -Math.sin(a)), V(-0.06, Math.sin(a), Math.cos(a))), pole });
  }
  b.mirror('r', ['arm']);
  return r;
}
export { SIDES, THREE, V, Y, air, at, cm, elbowTo, lay, layText, lerp, openHand, rad, round, sign, spin, dress };
