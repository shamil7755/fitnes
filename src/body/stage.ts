import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CELL_MUSCLE, MUSCLES_3D } from './muscles3d';
import { buildGear, type Gear, type Sample } from './gear';
import { cssColor, lum, makePalette, paintFigure, sculptMaterial, type FlexUniforms, type LineUniforms } from './sculpt';

// Показ упражнения: фигура со скелетом (та же, что на главной), снаряды и движение по кадрам.
// Модель: human-muscle-rig © Robin Neubauer, CC BY 4.0, по BodyParts3D © DBCLS, CC BY 4.0.
// Фигуру готовит scripts/body/build-body.mjs --rig, движения считает scripts/moves/bake.mjs.
const MODEL = `${import.meta.env.BASE_URL}models/body-rig.glb`;

export interface Move {
  id: string; fps: number; count: number; duration: number;
  /** Сдвиг фигуры и повороты суставов, которые не двигаются. */
  root: number[]; still: Record<string, number[]>;
  /** Крайние точки тела за всё движение. */
  hull: number[][];
  /** Суставы в движении и их повороты по кадрам (Int16, base64). Только правая сторона: левая — отражение. */
  joints: string[]; keys: string;
  /** Путь всего тела по кадрам, если оно двигается (отжимания): вместо root. */
  path?: number[][];
  /** Путь грифа по кадрам: [высота, вдоль скамьи]. */
  bar?: [number, number][];
  /** Рукоять в правой руке по кадрам: точка и поворот (x, y, z, w); слева — отражение. */
  grip?: number[][];
  /** Угол рычага тренажёра по кадрам, радианы. */
  lever?: number[];
  phases: { id: string; from: number; to: number }[];
  /** Какие мышцы работают: 0…1. */
  levels: Record<string, number>;
  gear: Gear[];
}
/**
 * Взгляд: az — поворот вокруг (0 — от ступней, 90 — с правого бока), el — высота, в градусах.
 * Без at и dist кадр сам вмещает всю сцену, с ними — смотрит в точку at с расстояния dist (крупный план).
 */
export interface View { az: number; el: number; at?: [number, number, number]; dist?: number }

export interface Stage {
  ready: Promise<void>;
  play: () => void;
  pause: () => void;
  seek: (t: number) => void;
  speed: (k: number) => void;
  look: (v: View, smooth?: boolean) => void;
  paint: () => void;
  dispose: () => void;
}

const bytes = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
const smooth = (x: number) => x * x * (3 - 2 * x);

/** Фигура грузится один раз на всё приложение. */
let figure: Promise<THREE.Group> | null = null;
const loadFigure = () => (figure ??= new Promise<THREE.Group>((ok, fail) => {
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  loader.load(MODEL, (g) => ok(g.scene), undefined, fail);
}).catch((e) => { figure = null; throw e; }));

export function createStage(el: HTMLElement, move: Move, { view, still = false, pixelRatio, margin = 0.04, onTime }: {
  view: View; still?: boolean; pixelRatio?: number; margin?: number;
  /** Каждый кадр: время в повторе, с. */
  onTime?: (t: number) => void;
}): Stage {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: still });
  renderer.setPixelRatio(pixelRatio ?? Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  el.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.05, 30);
  scene.add(camera);
  const pm = new THREE.PMREMGenerator(renderer), room = new RoomEnvironment(), env = pm.fromScene(room, 0.04).texture;
  pm.dispose();

  // Свет: главный висит над скамьёй и даёт тени, два подсвета едут с камерой — с любой стороны видно.
  scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x20242c, 0.95));
  const key = new THREE.DirectionalLight(0xffffff, 2.5);
  key.position.set(-1.3, 3.4, 1.7);
  key.target.position.set(0, 0.5, 0.2);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  const cast = (r: number) => Object.assign(key.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 0.5, far: 7 });
  cast(1.5);
  key.shadow.radius = 3.5;
  key.shadow.normalBias = 0.012;
  key.shadow.bias = -0.0003;
  key.shadow.intensity = 0.85;
  scene.add(key, key.target);
  for (const [c, i, p] of [[0xffffff, 0.75, [1.4, 0.9, 1]], [0x9fc4ff, 1.5, [-1.6, 1.2, -2.5]]] as const) {
    const l = new THREE.DirectionalLight(c, i);
    l.position.set(p[0], p[1], p[2]);
    camera.add(l);
  }
  const floor = new THREE.Mesh(new THREE.CircleGeometry(3, 48).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.42 }));
  floor.receiveShadow = true;
  scene.add(floor);

  const gear = buildGear(move.gear, env);
  scene.add(gear.group);

  // ---------- фигура ----------
  const pr = renderer.getPixelRatio();
  const palette = makePalette(), rim = { value: new THREE.Color() };
  const line: LineUniforms = { lineColor: { value: new THREE.Color() }, lineWidth: { value: 0.6 * pr }, lineMix: { value: 1 } };
  const flexData = new Uint8Array(palette.cells * 4);
  for (let c = 0; c < palette.cells; c++) { const m = CELL_MUSCLE[c]; if (m) flexData[c * 4] = 255 * (move.levels[m] ?? move.levels[MUSCLES_3D[m][1]] ?? 0); }
  const flexMap = new THREE.DataTexture(flexData, palette.cells, 1);
  flexMap.needsUpdate = true;
  const flex: FlexUniforms = { flexMap: { value: flexMap }, flexAmount: { value: 0 }, glowPulse: { value: 0.9 } };
  const mat = sculptMaterial(palette.texture, line, rim, flex);
  let bones: Map<string, THREE.Bone> | null = null, body: THREE.SkinnedMesh | null = null, unit = 1;
  const eases: [THREE.Bone, THREE.Bone, number][] = [];

  const raw = bytes(move.keys), keys = new Int16Array(raw.buffer), n = move.joints.length;
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), one = new THREE.Quaternion();
  const readKey = (i: number, k: number, q: THREE.Quaternion) => { const o = (i * n + k) * 4; return q.set(keys[o], keys[o + 1], keys[o + 2], keys[o + 3]).normalize(); };
  /** Правый сустав и его отражение слева. */
  const put = (name: string, q: THREE.Quaternion) => {
    bones!.get(name)?.quaternion.copy(q);
    if (name.endsWith('_r')) bones!.get(name.slice(0, -1) + 'l')?.quaternion.set(q.x, -q.y, -q.z, q.w);
  };
  /** Где снаряды между кадрами i и j. */
  const sample = (i: number, j = i, f = 0): Sample => {
    const mid = (a: number, b: number) => a + (b - a) * f, s: Sample = {};
    if (move.bar) s.bar = [mid(move.bar[i][0], move.bar[j][0]), mid(move.bar[i][1], move.bar[j][1])];
    if (move.lever) s.lever = mid(move.lever[i], move.lever[j]);
    if (move.grip) {
      const a = move.grip[i], b = move.grip[j];
      s.grip = { p: new THREE.Vector3(mid(a[0], b[0]), mid(a[1], b[1]), mid(a[2], b[2])), q: new THREE.Quaternion(a[3], a[4], a[5], a[6]).slerp(new THREE.Quaternion(b[3], b[4], b[5], b[6]), f) };
    }
    return s;
  };
  let time = 0;
  const pose = (t: number) => {
    time = ((t % move.duration) + move.duration) % move.duration;
    const x = time * move.fps, i = Math.min(move.count - 1, Math.floor(x)), j = (i + 1) % move.count, f = Math.min(1, x - i);
    gear.pose(sample(i, j, f));
    if (!bones) return;
    if (move.path) bones.get('root')!.position.fromArray(move.path[i].map((v, k) => v + (move.path![j][k] - v) * f));
    move.joints.forEach((name, k) => put(name, readKey(i, k, qa).slerp(readKey(j, k, qb), f)));
    for (const [b, of, share] of eases) b.quaternion.slerpQuaternions(one, of.quaternion, share);
    const k = effort(time);
    flex.flexAmount.value = (0.0015 + 0.0035 * k) / unit;
    flex.glowPulse.value = 0.7 + 0.9 * k;
  };

  // Мышцы напрягаются, пока растягиваются, работают на усилии и отпускают в конце. Повтор может начинаться с любого места.
  const long = (id: string) => move.phases.filter((p) => p.id === id).reduce((s, p) => s + p.to - p.from, 0);
  const up = move.phases.find((p) => p.id === 'up')!, work = long('up'), rest = long('top'), load = long('down') + long('touch');
  function effort(t: number) {
    const x = (t - up.from + move.duration) % move.duration;
    if (x < work) return 1 - 0.35 * smooth(x / work);
    return x < work + rest ? 0.65 * (1 - smooth((x - work) / rest)) : smooth(Math.min(1, (x - work - rest) / load));
  }

  // ---------- камера ----------
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = false;
  controls.rotateSpeed = 0.8;
  controls.minPolarAngle = 0.15;
  controls.maxPolarAngle = Math.PI / 2 - 0.03;
  // Что должно поместиться в кадр: тело, скамья или тренажёр целиком, снаряды внизу, наверху и на полпути.
  const spots = [0, 0.25, 0.5, 0.75, 1].map((k) => Math.round((up.from + work * k) * move.fps) % move.count);
  const points = [
    ...move.hull.flatMap(([x, y, z]) => [new THREE.Vector3(x, y, z), new THREE.Vector3(-x, y, z)]),
    ...gear.extent(spots.map((i) => sample(i))),
  ];
  gear.weld();
  // Широкий тренажёр не помещается в обычную область теней: для него она больше, а карта теней подробнее.
  if (points.some((p) => Math.abs(p.x) > 1.4)) { cast(2.35); key.shadow.camera.updateProjectionMatrix(); key.shadow.mapSize.set(3072, 3072); }
  /** Точка и расстояние, при которых всё нужное вписано в кадр с этой стороны. */
  const fit = ({ az, el: up, at, dist }: View) => {
    const a = THREE.MathUtils.degToRad(az), e = THREE.MathUtils.degToRad(up);
    const back = new THREE.Vector3(-Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
    if (at && dist) { const target = new THREE.Vector3(...at); return { target, position: target.clone().addScaledVector(back, dist), d: dist }; }
    const right = new THREE.Vector3(0, 1, 0).cross(back).normalize(), upv = back.clone().cross(right);
    const ty = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * (1 - 2 * margin), tx = ty * camera.aspect;
    const target = new THREE.Vector3(0, 0.55, 0.25);
    let d = 4;
    for (let it = 0; it < 24; it++) {
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (const p of points) {
        const v = p.clone().sub(target), depth = d - v.dot(back), x = v.dot(right) / depth / tx, y = v.dot(upv) / depth / ty;
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
      target.addScaledVector(right, ((x0 + x1) / 2) * tx * d * 0.8).addScaledVector(upv, ((y0 + y1) / 2) * ty * d * 0.8);
      d *= 1 + (Math.max(x1 - x0, y1 - y0) / 2 - 1) * 0.8;
    }
    return { target, position: target.clone().addScaledVector(back, d), d };
  };
  let current = view, fly = 0;
  const look = (v: View, slow = true) => {
    current = v;
    const to = fit(v);
    controls.minDistance = to.d * 0.35;
    controls.maxDistance = to.d * 1.25;
    if (!slow) { camera.position.copy(to.position); controls.target.copy(to.target); controls.update(); draw(); return; }
    const from = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target)), end = new THREE.Spherical().setFromVector3(to.position.clone().sub(to.target));
    while (end.theta - from.theta > Math.PI) end.theta -= 2 * Math.PI;
    while (from.theta - end.theta > Math.PI) end.theta += 2 * Math.PI;
    const t0 = performance.now(), at = controls.target.clone(), s = new THREE.Spherical(), v3 = new THREE.Vector3();
    cancelAnimationFrame(fly);
    const step = () => {
      const k = Math.min(1, (performance.now() - t0) / 600), u = smooth(k);
      s.set(from.radius + (end.radius - from.radius) * u, from.phi + (end.phi - from.phi) * u, from.theta + (end.theta - from.theta) * u);
      controls.target.lerpVectors(at, to.target, u);
      camera.position.copy(controls.target).add(v3.setFromSpherical(s));
      controls.update();
      draw();
      if (k < 1) fly = requestAnimationFrame(step);
    };
    step();
  };

  // ---------- кадры ----------
  let playing = false, rate = 1, frame = 0, last = 0, dead = false;
  const render = () => {
    // Сбоку блины закрывают грудь и руки: ближняя сторона тает, когда смотрят почти вдоль грифа.
    gear.veil(camera.position.clone().sub(controls.target).normalize());
    renderer.render(scene, camera);
  };
  const loop = (now: number) => {
    frame = 0;
    if (dead) return;
    if (playing) {
      pose(time + Math.min(0.1, (now - last) / 1000) * rate);
      onTime?.(time);
    }
    last = now;
    render();
    if (playing) frame = requestAnimationFrame(loop);
  };
  const draw = () => { if (!frame && !dead) frame = requestAnimationFrame(loop); };
  controls.addEventListener('change', draw);
  controls.addEventListener('start', () => cancelAnimationFrame(fly));

  const paint = () => {
    paintFigure({ palette, line, rim, inAction: true }, move.levels);
    floor.material.opacity = lum(cssColor('--bg')) > 0.5 ? 0.24 : 0.42;
    gear.paint();
    draw();
  };
  const resize = () => {
    const w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  resize();
  look(current, false);
  const ro = new ResizeObserver(() => { const a = camera.aspect; resize(); if (Math.abs(a - camera.aspect) > 1e-3) look(current, false); draw(); });
  ro.observe(el);
  const mo = new MutationObserver(paint);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  const ready = loadFigure().then((src) => {
    if (dead) return;
    // Своя копия костей: фигура одна на всё приложение, а показов может быть несколько.
    const srcMesh = src.getObjectByProperty('isSkinnedMesh', true) as THREE.SkinnedMesh;
    const rootBone = srcMesh.skeleton.bones[0].clone(true) as THREE.Bone;
    bones = new Map();
    rootBone.traverse((o) => bones!.set(o.name, o as THREE.Bone));
    for (const b of bones.values()) {
      const m = /^(.*)_ease(\d)(_[rl])$/.exec(b.name);
      if (m) eases.push([b, bones.get(m[1] + m[3])!, Number(m[2]) / (bones.has(`${m[1]}_ease2${m[3]}`) ? 3 : 2)]);
    }
    rootBone.position.fromArray(move.root);
    for (const [name, q] of Object.entries(move.still)) put(name, qa.fromArray(q).normalize());
    // Сетка одна на всё приложение, но оболочка своя: закрытый показ освобождает только свою память.
    const geo = new THREE.BufferGeometry().setIndex(srcMesh.geometry.index);
    for (const [name, a] of Object.entries(srcMesh.geometry.attributes)) geo.setAttribute(name, a);
    body = new THREE.SkinnedMesh(geo, mat);
    body.bind(new THREE.Skeleton(srcMesh.skeleton.bones.map((b) => bones!.get(b.name)!), srcMesh.skeleton.boneInverses), new THREE.Matrix4());
    body.bindMode = THREE.DetachedBindMode;
    body.frustumCulled = false;
    body.castShadow = body.receiveShadow = true;
    unit = srcMesh.skeleton.boneInverses[0].getMaxScaleOnAxis();
    scene.add(rootBone, body);
    pose(time);
    return renderer.compileAsync(scene, camera).then(() => { if (!dead) render(); }); // чтобы первый кадр не дёрнулся
  });
  paint();

  return {
    ready, look, paint,
    play: () => { if (!playing) { playing = true; last = performance.now(); draw(); } },
    pause: () => { playing = false; },
    seek: (t) => { pose(t); onTime?.(time); if (still) render(); else draw(); },
    speed: (k) => { rate = k; },
    dispose: () => {
      dead = true;
      cancelAnimationFrame(frame);
      cancelAnimationFrame(fly);
      ro.disconnect();
      mo.disconnect();
      controls.dispose();
      gear.dispose();
      floor.geometry.dispose();
      floor.material.dispose();
      body?.geometry.dispose();
      body?.skeleton.dispose();
      mat.dispose();
      palette.texture.dispose();
      flexMap.dispose();
      env.dispose();
      key.shadow.map?.dispose();
      renderer.dispose();
      renderer.forceContextLoss(); // у телефона мало мест под 3D-окна: освободить сразу, не дожидаясь уборки
      renderer.domElement.remove();
    },
  };
}
