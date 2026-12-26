import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { cssColor, lum, mix, toColor, type RGB } from './sculpt';

// Снаряды для показа упражнений: собираются из простых форм в настоящих размерах (метры), цвета — из темы.

export type Gear =
  /** Скамья без наклона: top — верх подушки над полом, from — край у головы (z). */
  | { kind: 'bench'; top: number; width: number; length: number; thick: number; from: number }
  /** Стойки с крюками: width — между стойками, z — их место, hook — высота, на которой лежит гриф. */
  | { kind: 'rack'; width: number; z: number; hook: number }
  /** Штанга: блины с одной стороны, от тяжёлого к лёгкому, кг. */
  | { kind: 'barbell'; plates: number[] };

/** Блины: вес → [радиус, толщина]. */
const PLATES: Record<number, [number, number]> = { 25: [0.225, 0.052], 20: [0.225, 0.044], 15: [0.2, 0.038], 10: [0.1625, 0.03], 5: [0.115, 0.024], 2.5: [0.095, 0.018] };
const SHAFT = { r: 0.014, inner: 0.655, sleeve: 0.235, sleeveR: 0.025 };

export interface GearSet {
  group: THREE.Group;
  /** То, что двигается вместе с руками. */
  moving: THREE.Group;
  /** Крайние точки неподвижного и того, что движется (от своего нуля), — чтобы вписать всё в кадр. */
  extent: { still: THREE.Vector3[]; moving: THREE.Vector3[] };
  /** Блины одной стороны (−1 — справа от человека, 1 — слева) прозрачнее: 1 — обычные, 0 — не видны. */
  fade: (side: -1 | 1, k: number) => void;
  paint: () => void;
  dispose: () => void;
}

export function buildGear(list: Gear[], env: THREE.Texture | null): GearSet {
  const group = new THREE.Group(), moving = new THREE.Group();
  group.add(moving);
  const steel = new THREE.MeshStandardMaterial({ metalness: 0.9, roughness: 0.36, envMap: env, envMapIntensity: 0.75 });
  const knurl = new THREE.MeshStandardMaterial({ metalness: 0.85, roughness: 0.58, envMap: env, envMapIntensity: 0.7 });
  const frame = new THREE.MeshStandardMaterial({ metalness: 0.35, roughness: 0.42, envMap: env, envMapIntensity: 0.55 });
  const pad = new THREE.MeshStandardMaterial({ metalness: 0, roughness: 0.62, envMap: env, envMapIntensity: 0.35 });
  const rubber = new THREE.MeshStandardMaterial({ metalness: 0, roughness: 0.7, envMap: env, envMapIntensity: 0.3 });
  const plateMat = new THREE.MeshStandardMaterial({ metalness: 0.1, roughness: 0.5, envMap: env, envMapIntensity: 0.45 });
  const label = new THREE.MeshStandardMaterial({ metalness: 0, roughness: 0.6, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 });
  // Концы штанги: у каждой стороны свои материалы — ближние блины сбоку становятся прозрачными и не закрывают человека.
  const ends = ([-1, 1] as const).map((side) => ({ side, plate: plateMat.clone(), collar: frame.clone(), sleeve: steel.clone(), labels: [] as THREE.MeshStandardMaterial[] }));
  const mats = [steel, knurl, frame, pad, rubber, plateMat, label, ...ends.flatMap((e) => [e.plate, e.collar, e.sleeve])];

  const add = (to: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    to.add(m);
    return m;
  };
  /** Брусок со скруглёнными рёбрами. */
  const box = (to: THREE.Object3D, mat: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number, r = 0.008) =>
    add(to, new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), mat, x, y, z);
  /** Цилиндр вдоль оси x. */
  const rod = (to: THREE.Object3D, mat: THREE.Material, r: number, len: number, x: number, y = 0, z = 0, seg = 28) => {
    const g = new THREE.CylinderGeometry(r, r, len, seg);
    g.rotateZ(Math.PI / 2);
    return add(to, g, mat, x, y, z);
  };

  for (const g of list) {
    if (g.kind === 'bench') {
      const z = g.from + g.length / 2, under = g.top - g.thick;
      box(group, pad, g.width, g.thick, g.length, 0, g.top - g.thick / 2, z, 0.024);
      box(group, frame, g.width * 0.72, 0.012, g.length * 0.94, 0, under - 0.006, z, 0.004);
      box(group, frame, 0.06, 0.07, g.length + 0.02, 0, under - 0.045, z - 0.03);
      const foot = g.from + g.length - 0.2;
      box(group, frame, 0.06, under - 0.08, 0.06, 0, (under - 0.08) / 2 + 0.03, foot);
      box(group, frame, 0.44, 0.05, 0.06, 0, 0.032, foot);
      for (const s of [-1, 1]) box(group, rubber, 0.045, 0.056, 0.07, s * 0.215, 0.03, foot, 0.012);
    }
    if (g.kind === 'rack') {
      const h = g.hook + 0.1, w = g.width / 2;
      for (const s of [-1, 1]) {
        box(group, frame, 0.06, h, 0.06, s * w, h / 2, g.z);
        box(group, rubber, 0.066, 0.03, 0.066, s * w, h, g.z, 0.012);
        box(group, frame, 0.06, 0.05, 0.62, s * w, 0.03, g.z + 0.1);
        for (const e of [-1, 1]) box(group, rubber, 0.07, 0.056, 0.045, s * w, 0.03, g.z + 0.1 + e * 0.305, 0.012);
        // крюк: полка и бортик, чтобы гриф не скатился
        box(group, rubber, 0.05, 0.022, 0.085, s * w, g.hook - SHAFT.r - 0.011, g.z + 0.07, 0.006);
        box(group, frame, 0.05, 0.06, 0.016, s * w, g.hook - 0.002, g.z + 0.108, 0.006);
      }
      box(group, frame, g.width, 0.05, 0.05, 0, 0.2, g.z);
    }
    if (g.kind === 'barbell') {
      const { r, inner, sleeve, sleeveR } = SHAFT;
      rod(moving, steel, r, inner * 2, 0);
      // насечка: от середины ладони до колец, с гладким кольцом-меткой
      for (const s of [-1, 1]) {
        rod(moving, knurl, r + 0.0004, 0.2, s * 0.24);
        rod(moving, knurl, r + 0.0004, 0.2, s * 0.446);
      }
      for (const end of ends) {
        const s = end.side;
        rod(moving, end.sleeve, 0.037, 0.022, s * (inner + 0.011));
        rod(moving, end.sleeve, sleeveR, sleeve, s * (inner + 0.022 + sleeve / 2));
        let x = inner + 0.022;
        for (const kg of g.plates) {
          const [pr, w] = PLATES[kg];
          const m = add(moving, plateGeometry(pr, w), end.plate, s * x, 0, 0);
          if (s < 0) m.rotation.y = Math.PI;
          x += w;
          const own = label.clone();
          end.labels.push(own);
          mats.push(own);
          const face = add(moving, new THREE.RingGeometry(pr * 0.36, pr * 0.8, 72, 1), own, s * (x - w * 0.2 + 0.0008), 0, 0);
          face.rotation.y = s * Math.PI / 2;
          face.castShadow = false;
          face.userData.kg = kg;
          x += 0.002;
        }
        rod(moving, end.collar, 0.034, 0.026, s * (x + 0.013), 0, 0, 32);
        rod(moving, end.collar, 0.012, 0.03, s * (x + 0.013), 0.036, 0, 16);
      }
    }
  }

  const corners = (from: THREE.Object3D, skip?: THREE.Object3D) => from.children.filter((o) => o !== skip).flatMap((o) => {
    const { min, max } = new THREE.Box3().setFromObject(o);
    return [min.x, max.x].flatMap((x) => [min.y, max.y].flatMap((y) => [min.z, max.z].map((z) => new THREE.Vector3(x, y, z))));
  });
  // у штанги — точки по кругу блинов: углы коробки торчали бы дальше самих блинов
  const round = list.flatMap((g) => (g.kind !== 'barbell' ? [] : g.plates.slice(0, 1).flatMap((kg) => [-1, 1].flatMap((s) => Array.from({ length: 12 }, (_, i) => new THREE.Vector3(s * (SHAFT.inner + 0.03), PLATES[kg][0] * Math.cos(i * Math.PI / 6), PLATES[kg][0] * Math.sin(i * Math.PI / 6))).concat(new THREE.Vector3(s * (SHAFT.inner + 0.022 + SHAFT.sleeve), 0, 0))))));
  const extent = { still: corners(group, moving), moving: round };

  const textures: THREE.Texture[] = [];
  const paint = () => {
    const muted = cssColor('--muted'), light = lum(cssColor('--bg')) > 0.5;
    // Железо и резина нейтральные, с лёгким оттенком темы: цветом в кадре выделены только работающие мышцы.
    const c = (m: THREE.MeshStandardMaterial, rgb: RGB) => m.color.copy(toColor(rgb));
    const tint = (rgb: RGB, k = 0.18) => mix(rgb, muted, k);
    c(steel, light ? [150, 156, 166] : [176, 181, 190]);
    c(knurl, light ? [112, 118, 128] : [140, 145, 154]);
    c(frame, light ? tint([178, 184, 193]) : tint([104, 107, 113]));
    c(pad, light ? tint([62, 66, 73], 0.1) : tint([58, 60, 65], 0.1));
    c(rubber, light ? [48, 52, 59] : [40, 42, 47]);
    c(plateMat, light ? tint([60, 64, 71], 0.1) : tint([78, 81, 87], 0.12));
    for (const e of ends) { e.plate.color.copy(plateMat.color); e.collar.color.copy(frame.color); e.sleeve.color.copy(steel.color); }
    textures.splice(0).forEach((t) => t.dispose());
    group.traverse((o) => {
      const kg = o.userData.kg as number | undefined;
      if (!kg) return;
      const t = plateText(kg);
      textures.push(t);
      const m = (o as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>).material;
      m.map = t;
      m.needsUpdate = true;
    });
  };
  const shown: Record<number, number> = { [-1]: 1, 1: 1 };
  const fade = (side: -1 | 1, k: number) => {
    if (Math.abs(shown[side] - k) < 0.004) return;
    shown[side] = k;
    const e = ends.find((x) => x.side === side)!;
    for (const m of [e.plate, e.collar, e.sleeve]) { const clear = k < 1; if (m.transparent !== clear) { m.transparent = clear; m.needsUpdate = true; } m.opacity = k; m.depthWrite = !clear; }
    for (const m of e.labels) m.opacity = k;
  };
  const dispose = () => {
    group.traverse((o) => { (o as THREE.Mesh).geometry?.dispose(); });
    mats.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };
  return { group, moving, extent, fade, paint, dispose };
}

/** Блин: ось — x, внутренняя сторона в нуле. Обод толще середины, у отверстия — ступица. */
function plateGeometry(r: number, w: number) {
  const b = 0.006, d = w * 0.2; // скругление обода и глубина выемки
  const half: [number, number][] = [
    [SHAFT.sleeveR, 0], [r * 0.3, 0], [r * 0.34, d], [r * 0.82, d], [r * 0.86, 0], [r - b, 0], [r - b * 0.3, b * 0.3], [r, b],
  ];
  const profile = [...half.map(([y, x]) => new THREE.Vector2(y, x)), ...[...half].reverse().map(([y, x]) => new THREE.Vector2(y, w - x))];
  const g = new THREE.LatheGeometry(profile, 72);
  g.rotateZ(-Math.PI / 2); // ось y → x
  return creased(g);
}

/** Чёткие рёбра на изломах профиля: нормали считаются по граням, если угол между ними больше 35°. */
function creased(g: THREE.BufferGeometry) {
  const n = g.toNonIndexed(), p = n.attributes.position, faces: THREE.Vector3[] = [], at = new Map<string, number[]>();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const key = (i: number) => `${Math.round(p.getX(i) * 1e5)},${Math.round(p.getY(i) * 1e5)},${Math.round(p.getZ(i) * 1e5)}`;
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
    faces.push(b.clone().sub(a).cross(c.clone().sub(a)));
    for (let e = 0; e < 3; e++) { const k = key(i + e); (at.get(k) ?? at.set(k, []).get(k)!).push(i / 3); }
  }
  const out = new Float32Array(p.count * 3), s = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const own = faces[Math.floor(i / 3)];
    s.set(0, 0, 0);
    for (const f of at.get(key(i))!) if (faces[f].angleTo(own) < 0.6) s.add(faces[f]);
    s.normalize().toArray(out, i * 3);
  }
  n.setAttribute('normal', new THREE.BufferAttribute(out, 3));
  return n;
}

/** Надпись на блине: вес сверху и снизу, тонкое кольцо по краю. */
function plateText(kg: number) {
  const S = 512, cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const x = cv.getContext('2d')!;
  x.translate(S / 2, S / 2);
  x.strokeStyle = 'rgba(255,255,255,.5)';
  x.lineWidth = 5;
  x.beginPath(); x.arc(0, 0, S * 0.485, 0, 7); x.stroke();
  x.fillStyle = 'rgba(255,255,255,.86)';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `700 ${S * 0.13}px Unbounded, Manrope, sans-serif`;
  for (const a of [0, Math.PI]) { x.save(); x.rotate(a); x.fillText(`${kg} КГ`.replace('.', ','), 0, -S * 0.36); x.restore(); }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
