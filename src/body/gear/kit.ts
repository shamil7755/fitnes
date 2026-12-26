import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { cssColor, lum, mix, toColor, type RGB } from '../sculpt';

// Детали, из которых собраны снаряды и тренажёры: брусья, трубы, подушки, ролики, тросы, стопка грузов.
// Размеры настоящие (метры), цвета — из темы.

/** Поставить снаряд в руку: слева — отражение правой, если своей записи нет. */
export function place(o: THREE.Object3D, side: Side, { grip, gripL }: Sample) {
  const g = side < 0 ? grip : gripL ?? grip;
  if (!g) return;
  if (side < 0) { o.position.copy(g.p); o.quaternion.copy(g.q); } else { o.position.set(-g.p.x, g.p.y, g.p.z); o.quaternion.set(g.q.x, -g.q.y, -g.q.z, g.q.w); }
}

/** Кадр движения: где сейчас то, что двигается вместе с человеком. */
export interface Sample {
  /** Гриф штанги: [высота, вдоль тела, поворот вокруг своей оси, радианы]. */
  bar?: number[];
  /** Рукоять в правой руке: середина и поворот; ось рукояти — x. Слева — отражение, если нет gripL. */
  grip?: Pose;
  /** Рукоять в левой руке, записанная как отражённая (будто рука правая). */
  gripL?: Pose;
  /** Остальное, что двигается: по имени — числа (семь чисел — точка и поворот). */
  at: Record<string, number[]>;
  /** Угол рычага тренажёра, радианы. */
  lever?: number;
}
export interface Pose { p: THREE.Vector3; q: THREE.Quaternion }
export type P3 = readonly [number, number, number];
/** Сторона: −1 — справа от человека (x < 0), 1 — слева. */
export type Side = -1 | 1;
export const SIDES = [-1, 1] as const;
type Mat = THREE.MeshStandardMaterial;

const v3 = (p: P3 | THREE.Vector3) => (Array.isArray(p) ? new THREE.Vector3(p[0], p[1], p[2]) : (p as THREE.Vector3).clone());

export function createKit(env: THREE.Texture | null) {
  const group = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ metalness: 0.9, roughness: 0.36, envMap: env, envMapIntensity: 0.75 });
  const knurl = new THREE.MeshStandardMaterial({ metalness: 0.85, roughness: 0.58, envMap: env, envMapIntensity: 0.7 });
  const frame = new THREE.MeshStandardMaterial({ metalness: 0.35, roughness: 0.42, envMap: env, envMapIntensity: 0.55 });
  const pad = new THREE.MeshStandardMaterial({ metalness: 0, roughness: 0.62, envMap: env, envMapIntensity: 0.35 });
  const rubber = new THREE.MeshStandardMaterial({ metalness: 0, roughness: 0.7, envMap: env, envMapIntensity: 0.3 });
  const plate = new THREE.MeshStandardMaterial({ metalness: 0.1, roughness: 0.5, envMap: env, envMapIntensity: 0.45 });
  const cord = new THREE.MeshStandardMaterial({ metalness: 0.2, roughness: 0.55, envMap: env, envMapIntensity: 0.4 });
  const label = new THREE.MeshStandardMaterial({ metalness: 0, roughness: 0.6, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 });
  const base = { steel, knurl, frame, pad, rubber, plate, cord };
  type Name = keyof typeof base;
  // У каждой стороны свои материалы: ближняя к зрителю сторона сбоку становится прозрачной и не закрывает человека.
  const sides = SIDES.map((side) => ({ side, mats: new Map<Name, Mat>(), labels: [] as Mat[], shown: 1 }));
  const mats: Mat[] = [...Object.values(base), label];

  /** Материал: общий или свой у этой стороны (тогда сторону можно сделать прозрачнее). */
  const mat = (name: Name, side?: Side) => {
    if (!side) return base[name];
    const own = sides.find((s) => s.side === side)!.mats;
    let m = own.get(name);
    if (!m) { own.set(name, (m = base[name].clone())); mats.push(m); }
    return m;
  };

  const poses: ((s: Sample) => void)[] = [];
  /** Точки подвижных частей, которые должны поместиться в кадр: по кадру движения. */
  const reach: ((s: Sample) => THREE.Vector3[])[] = [];

  const add = (to: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    to.add(o);
    return o;
  };
  /** Брусок со скруглёнными рёбрами. */
  const box = (to: THREE.Object3D, m: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number, r = 0.008) =>
    add(to, new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), m, x, y, z);
  /** Цилиндр вдоль оси x. */
  const rod = (to: THREE.Object3D, m: THREE.Material, r: number, len: number, x: number, y = 0, z = 0, seg = 28) => {
    const g = new THREE.CylinderGeometry(r, r, len, seg);
    g.rotateZ(Math.PI / 2);
    return add(to, g, m, x, y, z);
  };
  /** Брус от точки a до точки b: w — ширина (вдоль x, если брус в плоскости yz), h — толщина. */
  const beam = (to: THREE.Object3D, m: THREE.Material, a: P3, b: P3, w: number, h: number, r = 0.008) => {
    const p = v3(a), q = v3(b), z = q.clone().sub(p), len = z.length();
    z.normalize();
    const x = (Math.abs(z.y) > 0.999 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0)).cross(z).normalize(), y = z.clone().cross(x);
    const o = box(to, m, w, h, len, 0, 0, 0, r);
    o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
    o.position.copy(p).add(q).multiplyScalar(0.5);
    return o;
  };
  /** Цилиндр от точки a до точки b. */
  const bar = (to: THREE.Object3D, m: THREE.Material, a: P3 | THREE.Vector3, b: P3 | THREE.Vector3, r: number, seg = 24, r2 = r) => {
    const p = v3(a), q = v3(b), d = q.clone().sub(p);
    const o = add(to, new THREE.CylinderGeometry(r2, r, d.length(), seg), m);
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    o.position.copy(p).add(q).multiplyScalar(0.5);
    return o;
  };
  /** Гнутая труба через точки: углы скруглены радиусом bend. */
  const tube = (to: THREE.Object3D, m: THREE.Material, pts: P3[], r: number, bend = r * 3.5, seg = 18) => add(to, sweep(rounded(pts.map(v3), bend), r, seg), m);

  /** Подушка: мягкий брусок с кантом. */
  const cushion = (to: THREE.Object3D, w: number, h: number, d: number, r = 0.024) => box(to, pad, w, h, d, 0, 0, 0, r);

  /** Резиновая рукоять на трубе от a до b, с буртиками по краям. */
  const handle = (to: THREE.Object3D, a: P3, b: P3, r: number, side?: Side) => {
    const p = v3(a), q = v3(b), d = q.clone().sub(p).normalize();
    bar(to, mat('rubber', side), p, q, r, 28);
    for (const [e, k] of [[p, 1], [q, -1]] as const) bar(to, mat('rubber', side), e, e.clone().addScaledVector(d, 0.007 * k), r * 1.28, 28);
  };

  /** Ролик троса: ось — axis, канавка по ободу; по бокам щёки крепления. */
  const pulley = (to: THREE.Object3D, at: P3, axis: 'x' | 'y' | 'z', r: number, side?: Side, cheeks = true) => {
    const o = new THREE.Group(), w = 0.022;
    const profile = [[0.006, -w / 2], [r * 0.45, -w / 2], [r * 0.5, -w * 0.3], [r * 0.8, -w * 0.3], [r * 0.84, -w / 2], [r, -w / 2], [r - 0.007, 0], [r, w / 2], [r * 0.84, w / 2], [r * 0.8, w * 0.3], [r * 0.5, w * 0.3], [r * 0.45, w / 2], [0.006, w / 2]].map(([x, y]) => new THREE.Vector2(x, y));
    add(o, creased(new THREE.LatheGeometry(profile, 40)), mat('rubber', side));
    if (cheeks) {
      for (const s of SIDES) add(o, new THREE.CylinderGeometry(r * 0.42, r * 0.42, 0.005, 24), mat('frame', side), 0, s * 0.0165, 0);
      add(o, new THREE.CylinderGeometry(0.009, 0.009, 0.05, 16), mat('steel', side));
    }
    if (axis === 'x') o.rotation.z = Math.PI / 2;
    if (axis === 'z') o.rotation.x = Math.PI / 2;
    o.position.set(at[0], at[1], at[2]);
    to.add(o);
    return o;
  };

  /** Трос между точками; у подвижного точки меняются через set. */
  const cable = (to: THREE.Object3D, side?: Side, r = 0.005) => {
    const o = add(to, new THREE.CylinderGeometry(r, r, 1, 10), mat('cord', side)), up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3();
    o.castShadow = false;
    o.userData.live = true;
    o.scale.setScalar(0); // пока трос не натянут, его нет: иначе метровая заготовка уходила на полметра под пол и кадр оставлял внизу пустую полосу
    return { mesh: o, set(a: THREE.Vector3, b: THREE.Vector3) { d.copy(b).sub(a); o.scale.set(1, d.length(), 1); o.position.copy(a).add(b).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(up, d.normalize()); } };
  };
  const still = (to: THREE.Object3D, a: P3, b: P3, side?: Side) => { const c = cable(to, side); c.set(v3(a), v3(b)); c.mesh.userData.live = false; };

  /**
   * Стопка грузов на двух направляющих: count плиток, из них picked (сверху) поднимаются тросом.
   * lift(h) ставит их на высоту h, top — точка крепления троса при h = 0.
   */
  const stack = (to: THREE.Object3D, { x, z, base: y0, width, depth, count, picked, height, side, turn = false }: {
    x: number; z: number; base: number; width: number; depth: number; count: number; picked: number; height: number; side?: Side;
    /** Плитки стоят широкой стороной вдоль z. */
    turn?: boolean;
  }) => {
    const o = new THREE.Group(), up = new THREE.Group(), th = 0.026, gap = 0.0025, rail = width * 0.33, low = count - picked;
    o.position.set(x, 0, z);
    if (turn) o.rotation.y = Math.PI / 2;
    to.add(o);
    o.add(up);
    up.userData.live = true;
    for (const s of SIDES) {
      bar(o, mat('steel', side), [s * rail, y0 - 0.03, 0], [s * rail, height, 0], 0.0115, 18);
      bar(o, mat('rubber', side), [s * rail, y0 - 0.03, 0], [s * rail, y0, 0], 0.024, 20); // отбойники
    }
    for (let i = 0; i < count; i++) {
      const y = y0 + i * (th + gap) + th / 2, into = i >= low ? up : o;
      box(into, mat('plate', side), width, th, depth, 0, y, 0, 0.004);
      // отверстие под штырь и метка веса на лицевой стороне
      for (const f of SIDES) box(into, mat('frame', side), 0.02, th * 0.42, 0.002, -width * 0.02, y, f * depth / 2, 0.0008);
    }
    // вес на каждой плитке: сверху самый лёгкий
    for (const [into, from, n] of [[o, 0, low], [up, low, picked]] as const) for (const f of SIDES) {
      const h = n * (th + gap), face = badge(into, new THREE.PlaneGeometry(0.05, h), () => stackText(n, count - from), side);
      face.position.set(f * width * 0.33, y0 + from * (th + gap) + h / 2 - gap / 2, f * (depth / 2 + 0.0006));
      if (f < 0) face.rotation.y = Math.PI;
    }
    const y = y0 + count * (th + gap), pin = y0 + low * (th + gap) + th / 2;
    box(up, mat('frame', side), width * 0.86, 0.03, depth * 0.72, 0, y + 0.015, 0, 0.006);
    bar(up, mat('steel', side), [0, y + 0.02, 0], [0, y + 0.1, 0], 0.012, 18);
    for (const f of SIDES) { bar(up, mat('steel', side), [-width * 0.02, pin, 0], [-width * 0.02, pin, f * (depth / 2 + 0.03)], 0.005, 12); bar(up, mat('steel', side), [-width * 0.02, pin, f * (depth / 2 + 0.03)], [-width * 0.02, pin, f * (depth / 2 + 0.055)], 0.011, 16); }
    return { up, lift: (h: number) => { up.position.y = h; }, top: new THREE.Vector3(x, y + 0.1, z) };
  };

  /** Резиновые «башмаки» на концах опоры, лежащей на полу. */
  const feet = (to: THREE.Object3D, ends: P3[], w: number, d: number, side?: Side) => { for (const [x, , z] of ends) box(to, mat('rubber', side), w, 0.056, d, x, 0.03, z, 0.012); };
  /** Ручка-фиксатор: «грибок» на стержне. */
  const knob = (to: THREE.Object3D, a: P3, b: P3, r = 0.022, side?: Side) => {
    const p = v3(a), q = v3(b), d = q.clone().sub(p).normalize();
    bar(to, mat('steel', side), p, q, r * 0.36, 14);
    bar(to, mat('rubber', side), q, q.clone().addScaledVector(d, r * 1.1), r * 0.8, 24, r);
  };

  /** Плоская надпись: лицом вдоль normal, размером w × h; текст рисуется под тему в paint. */
  const badge = (to: THREE.Object3D, geo: THREE.BufferGeometry, draw: () => THREE.Texture, side?: Side) => {
    const own = label.clone();
    mats.push(own);
    if (side) sides.find((s) => s.side === side)!.labels.push(own);
    const o = add(to, geo, own);
    o.castShadow = false;
    o.userData.draw = draw;
    return o;
  };

  // ---------- цвета, прозрачность, уборка ----------
  const textures: THREE.Texture[] = [];
  const paint = () => {
    const muted = cssColor('--muted'), light = lum(cssColor('--bg')) > 0.5;
    // Железо и резина нейтральные, с лёгким оттенком темы: цветом в кадре выделены только работающие мышцы.
    const tint = (rgb: RGB, k = 0.18) => mix(rgb, muted, k);
    const tones: Record<Name, RGB> = {
      steel: light ? [150, 156, 166] : [176, 181, 190],
      knurl: light ? [112, 118, 128] : [140, 145, 154],
      frame: light ? tint([178, 184, 193]) : tint([104, 107, 113]),
      pad: light ? tint([62, 66, 73], 0.1) : tint([58, 60, 65], 0.1),
      rubber: light ? [48, 52, 59] : [40, 42, 47],
      plate: light ? tint([60, 64, 71], 0.1) : tint([78, 81, 87], 0.12),
      // трос виден на любом фоне: на тёмном светлый, на светлом тёмный
      cord: light ? [58, 62, 70] : [186, 192, 202],
    };
    for (const n of Object.keys(tones) as Name[]) {
      base[n].color.copy(toColor(tones[n]));
      for (const s of sides) s.mats.get(n)?.color.copy(base[n].color);
    }
    textures.splice(0).forEach((t) => t.dispose());
    group.traverse((o) => {
      const draw = o.userData.draw as (() => THREE.Texture) | undefined;
      if (!draw) return;
      const t = draw(), m = (o as THREE.Mesh<THREE.BufferGeometry, Mat>).material;
      textures.push(t);
      m.map = t;
      m.needsUpdate = true;
    });
  };
  const fade = (side: Side, k: number) => {
    const s = sides.find((x) => x.side === side)!;
    if (Math.abs(s.shown - k) < 0.004) return;
    s.shown = k;
    for (const m of s.mats.values()) { const clear = k < 1; if (m.transparent !== clear) { m.transparent = clear; m.needsUpdate = true; } m.opacity = k; m.depthWrite = !clear; }
    for (const m of s.labels) m.opacity = k;
  };
  const dispose = () => {
    group.traverse((o) => { (o as THREE.Mesh).geometry?.dispose(); });
    mats.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  /** Сбоку ближняя сторона тает: from — с какого поворота (0 — смотрят спереди, 1 — точно сбоку), min — сколько остаётся. */
  const veil = { from: 0.72, to: 0.9, min: 0.14 };
  return { group, mat, veil, poses, reach, add, box, rod, beam, bar, tube, cushion, handle, pulley, cable, still, stack, feet, knob, badge, paint, fade, dispose };
}
export type Kit = ReturnType<typeof createKit>;

/**
 * Склеить детали, которые двигаются вместе и сделаны из одного материала: у большого тренажёра их сотни,
 * и телефону пришлось бы рисовать каждую отдельно. live и moving — то, что двигается само; надписи остаются как есть.
 */
export function weld(root: THREE.Object3D) {
  root.updateMatrixWorld(true);
  const lots = new Map<THREE.Object3D, Map<string, THREE.Mesh[]>>();
  const walk = (o: THREE.Object3D, home: THREE.Object3D) => {
    if (o.userData.live || o.userData.moving) home = o;
    const m = o as THREE.Mesh;
    if (m.isMesh && !o.userData.live && !o.userData.draw) {
      const own = lots.get(home) ?? lots.set(home, new Map()).get(home)!, key = `${(m.material as Mat).uuid} ${m.castShadow}`;
      (own.get(key) ?? own.set(key, []).get(key)!).push(m);
    }
    o.children.forEach((c) => walk(c, home));
  };
  walk(root, root);
  for (const [home, own] of lots) for (const list of own.values()) {
    if (list.length < 2) continue;
    const parts = list.map((m) => { const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); return g.applyMatrix4(new THREE.Matrix4().copy(home.matrixWorld).invert().multiply(m.matrixWorld)); });
    const geo = new THREE.BufferGeometry();
    for (const name of ['position', 'normal']) {
      const all = new Float32Array(parts.reduce((s, g) => s + g.attributes[name].array.length, 0));
      let at = 0;
      for (const g of parts) { all.set(g.attributes[name].array, at); at += g.attributes[name].array.length; }
      geo.setAttribute(name, new THREE.BufferAttribute(all, 3));
    }
    parts.forEach((g) => g.dispose());
    const one = new THREE.Mesh(geo, list[0].material);
    one.castShadow = list[0].castShadow;
    one.receiveShadow = true;
    home.add(one);
    for (const m of list) { m.geometry.dispose(); m.removeFromParent(); }
  }
}

/** Числа на плитках груза: n плиток, нижняя — самая тяжёлая (heaviest × 5 кг). */
function stackText(n: number, heaviest: number) {
  const row = 57, cv = document.createElement('canvas');
  cv.width = 100;
  cv.height = n * row;
  const x = cv.getContext('2d')!;
  x.fillStyle = 'rgba(255,255,255,.82)';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '700 34px Manrope, sans-serif';
  for (let i = 0; i < n; i++) x.fillText(String((heaviest - n + 1 + i) * 5), 50, (i + 0.5) * row + 2);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Углы коробок всех деталей внутри o — чтобы вписать их в кадр. */
export function corners(o: THREE.Object3D, skip?: (c: THREE.Object3D) => boolean): THREE.Vector3[] {
  o.updateMatrixWorld(true);
  const out: THREE.Vector3[] = [];
  const walk = (c: THREE.Object3D) => {
    if (skip?.(c)) return;
    if ((c as THREE.Mesh).isMesh) {
      const { min, max } = new THREE.Box3().setFromObject(c);
      for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) for (const z of [min.z, max.z]) out.push(new THREE.Vector3(x, y, z));
    }
    c.children.forEach(walk);
  };
  walk(o);
  return out;
}

/** Ломаная со скруглёнными углами. */
function rounded(p: THREE.Vector3[], bend: number) {
  const out = [p[0]];
  for (let i = 1; i < p.length - 1; i++) {
    const a = p[i - 1].clone().sub(p[i]), b = p[i + 1].clone().sub(p[i]);
    const c = Math.min(bend, a.length() * 0.49, b.length() * 0.49);
    const from = p[i].clone().addScaledVector(a.normalize(), c), to = p[i].clone().addScaledVector(b.normalize(), c), curve = new THREE.QuadraticBezierCurve3(from, p[i], to);
    out.push(...curve.getPoints(10));
  }
  out.push(p[p.length - 1]);
  return out;
}

/** Труба вдоль точек: круглое сечение без перекручивания, торцы закрыты. */
function sweep(p: THREE.Vector3[], r: number, seg: number) {
  const pos: number[] = [], nor: number[] = [], idx: number[] = [], n = p.length;
  const dir = p.map((_, i) => p[Math.min(n - 1, i + 1)].clone().sub(p[Math.max(0, i - 1)]).normalize());
  const u = (Math.abs(dir[0].y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0)).cross(dir[0]).normalize(), w = new THREE.Vector3(), e = new THREE.Vector3(), q = new THREE.Quaternion();
  for (let i = 0; i < n; i++) {
    if (i) u.applyQuaternion(q.setFromUnitVectors(dir[i - 1], dir[i])).addScaledVector(dir[i], -u.dot(dir[i])).normalize();
    w.copy(dir[i]).cross(u);
    for (let k = 0; k <= seg; k++) {
      const a = (k / seg) * Math.PI * 2;
      e.copy(u).multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a));
      nor.push(e.x, e.y, e.z);
      pos.push(p[i].x + e.x * r, p[i].y + e.y * r, p[i].z + e.z * r);
    }
    if (i) for (let k = 0; k < seg; k++) { const a = (i - 1) * (seg + 1) + k, b = a + seg + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  }
  for (const [i, s] of [[0, -1], [n - 1, 1]] as const) {
    const c = pos.length / 3, ring = i * (seg + 1), d = dir[i];
    pos.push(p[i].x, p[i].y, p[i].z);
    nor.push(d.x * s, d.y * s, d.z * s);
    for (let k = 0; k <= seg; k++) { pos.push(pos[(ring + k) * 3], pos[(ring + k) * 3 + 1], pos[(ring + k) * 3 + 2]); nor.push(d.x * s, d.y * s, d.z * s); }
    for (let k = 0; k < seg; k++) idx.push(...(s > 0 ? [c, c + 1 + k, c + 2 + k] : [c, c + 2 + k, c + 1 + k]));
  }
  const g = new THREE.BufferGeometry().setIndex(idx);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
}

/** Чёткие рёбра на изломах профиля: нормали считаются по граням, если угол между ними больше 35°. */
export function creased(g: THREE.BufferGeometry) {
  const n = g.index ? g.toNonIndexed() : g, p = n.attributes.position, faces: THREE.Vector3[] = [], at = new Map<string, number[]>();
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
