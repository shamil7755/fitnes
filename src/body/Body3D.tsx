import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { MeshBVH, acceleratedRaycast } from 'three-mesh-bvh';
import { FlatFigure } from './BodyMap';
import { CELL_MUSCLE, MUSCLES_3D } from './muscles3d';
import { lightFigure, makePalette, paintFigure, sculptMaterial, type LineUniforms } from './sculpt';
import { click } from '../sound';

// Модель: human-muscle-rig © Robin Neubauer, CC BY 4.0, по BodyParts3D © DBCLS, CC BY 4.0.
// Файл готовит scripts/body/build-body.mjs: одна сплошная поверхность, мышцы — области на ней.
// У каждой вершины есть _edge — расстояние до ближайшей границы мышц (0…1, где 1 = 12 мм и дальше);
// по нему линии рисуются прямо на поверхности и остаются гладкими при любом приближении.
const MODEL = `${import.meta.env.BASE_URL}models/body.glb`;

/** Фигура загружается и готовится один раз: главную прячут и показывают снова, и ждать её каждый раз незачем. */
let figure: Promise<THREE.BufferGeometry[]> | null = null;
const loadFigure = () => (figure ??= new Promise<THREE.BufferGeometry[]>((ok, fail) => {
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  loader.load(MODEL, (gltf) => {
    gltf.scene.updateMatrixWorld(true);
    const srcs: THREE.Mesh[] = [];
    gltf.scene.traverse((o) => (o as THREE.Mesh).isMesh && srcs.push(o as THREE.Mesh));
    const v = new THREE.Vector3();
    ok(srcs.map((src) => {
      // Сжатая сетка хранит координаты целыми числами, а масштаб — в узле: переводим в обычные метры.
      const g = src.geometry, p = g.attributes.position, world = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).applyMatrix4(src.matrixWorld).toArray(world, i * 3);
      g.setAttribute('position', new THREE.BufferAttribute(world, 3));
      g.computeBoundingSphere();
      g.boundsTree = new MeshBVH(g); // быстрый поиск мышцы под пальцем
      return g;
    }));
  }, undefined, fail);
}).catch((e) => { figure = null; throw e; }));

/**
 * Фигура из 3D-модели в цветах темы: вращать пальцем, приближать двумя пальцами, касание выбирает мышцу.
 * levels — нагрузка по частям 2D-фигуры (0…1), info — строка к подписи для части.
 */
export default function Body3D({ levels, info, size = 360, onPick }: {
  levels?: Record<string, number>; info?: (part: string) => string | undefined; size?: number;
  /** Выбрана мышца (часть 2D-фигуры, например 'biceps') или выбор снят. */
  onPick?: (part: string | null) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const api = useRef<{ paint: (pick: string | null) => void; view: (back: boolean) => void } | null>(null);
  const [pick, setPick] = useState<string | null>(null);
  const [state, setState] = useState<'load' | 'ok' | 'fail'>('load');
  const onPickRef = useRef(onPick);
  onPickRef.current = onPick;
  const levelsRef = useRef(levels);
  levelsRef.current = levels;
  /** Откуда смотрят на фигуру: экран прячут и показывают снова, а поворот остаётся. */
  const eye = useRef(new THREE.Vector3(0, 0.84, 4));

  useEffect(() => {
    const el = box.current!;
    const w = el.clientWidth, h = size;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, premultipliedAlpha: false });
    } catch (e) {
      console.error('Телефон не дал показать объёмную фигуру', e);
      return setState('fail');
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h);
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(28, w / h, 0.05, 20);
    camera.position.copy(eye.current);
    lightFigure(renderer, scene, camera);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.8, 0.08);
    controls.enablePan = false;
    controls.minDistance = 0.6;
    controls.maxDistance = 5;
    controls.rotateSpeed = 0.8;
    controls.update();

    const pr = renderer.getPixelRatio();
    const rimU = { value: new THREE.Color() };
    const lineU: LineUniforms = { lineColor: { value: new THREE.Color() }, lineWidth: { value: 0.75 * pr }, lineMix: { value: 1 } };

    const palette = makePalette(), { cells } = palette;

    let frame = 0;
    const render = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => renderer.render(scene, camera));
    };
    controls.addEventListener('change', render);

    const paint = (picked: string | null) => {
      paintFigure({ palette, line: lineU, rim: rimU }, levelsRef.current, picked);
      render();
    };

    let anim = 0;
    const view = (back: boolean) => {
      const t = controls.target;
      const from = Math.atan2(camera.position.x - t.x, camera.position.z - t.z);
      let to = back ? Math.PI : 0;
      while (to - from > Math.PI) to -= 2 * Math.PI;
      while (from - to > Math.PI) to += 2 * Math.PI;
      const r = Math.hypot(camera.position.x - t.x, camera.position.z - t.z);
      const t0 = performance.now();
      const step = () => {
        const k = Math.min(1, (performance.now() - t0) / 450);
        const a = from + (to - from) * (1 - (1 - k) ** 3);
        camera.position.x = t.x + r * Math.sin(a);
        camera.position.z = t.z + r * Math.cos(a);
        controls.update();
        if (k < 1) anim = requestAnimationFrame(step);
      };
      cancelAnimationFrame(anim);
      step();
    };
    api.current = { paint, view };

    const meshes: THREE.Mesh[] = [];
    let dead = false;
    let current: string | null = pick;
    loadFigure().then((parts) => {
      if (dead) return;
      const mat = sculptMaterial(palette.texture, lineU, rimU);
      for (const g of parts) {
        const m = new THREE.Mesh(g, mat);
        m.raycast = acceleratedRaycast;
        scene.add(m);
        meshes.push(m);
      }
      paint(current);
      setState('ok');
    }, () => !dead && setState('fail'));

    // Касание без сдвига — выбрать мышцу; со сдвигом — вращение.
    const ray = new THREE.Raycaster();
    ray.firstHitOnly = true;
    let down: { x: number; y: number } | null = null;
    const pickAt = (e: PointerEvent) => {
      const r = renderer.domElement.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
      const hit = ray.intersectObjects(meshes, false)[0];
      return hit?.uv ? CELL_MUSCLE[Math.floor(hit.uv.x * cells)] ?? null : null;
    };
    const choose = (m: string | null) => {
      if (m === current) return;
      current = m;
      setPick(m);
      onPickRef.current?.(m ? MUSCLES_3D[m][1] : null);
      paint(m);
      if (m) click('tick');
    };
    const onDown = (e: PointerEvent) => { down = e.isPrimary ? { x: e.clientX, y: e.clientY } : null; };
    const onUp = (e: PointerEvent) => {
      if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return;
      choose(pickAt(e));
    };
    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointerup', onUp);

    const ro = new ResizeObserver(() => {
      const nw = el.clientWidth;
      if (!nw) return;
      renderer.setSize(nw, h);
      camera.aspect = nw / h;
      camera.updateProjectionMatrix();
      render();
    });
    ro.observe(el);
    const mo = new MutationObserver(() => paint(current));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    return () => {
      dead = true;
      eye.current.copy(camera.position);
      cancelAnimationFrame(frame);
      cancelAnimationFrame(anim);
      ro.disconnect();
      mo.disconnect();
      controls.dispose();
      scene.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
      renderer.dispose();
      renderer.forceContextLoss(); // память 3D-окна освободить сразу, не дожидаясь уборки
      palette.texture.dispose();
      renderer.domElement.remove();
      api.current = null;
    };
  }, [size]); // eslint-disable-line react-hooks/exhaustive-deps

  // Новые данные — перекрасить, выбранная мышца остаётся.
  useEffect(() => { api.current?.paint(pick); }, [levels]); // eslint-disable-line react-hooks/exhaustive-deps

  const part = pick ? MUSCLES_3D[pick][1] : null;
  const extra = part ? info?.(part) : undefined;
  if (state === 'fail') return <FlatFigure levels={levels} info={info} onPick={onPick} />;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div className="pick-label" aria-live="polite">
        {pick ? (
          <>
            <b>{MUSCLES_3D[pick][0]}</b>
            {extra && <span className="muted">{extra}</span>}
          </>
        ) : (
          <span className="faint">
            {state === 'load' ? 'Загружаю фигуру…' : 'Вращайте пальцем, приближайте двумя. Коснитесь мышцы.'}
          </span>
        )}
      </div>
      <div className="body3d" data-noswipe ref={box} style={{ height: size }} aria-label="Фигура с мышцами">
        <div className="body3d-views">
          <button className="chip" onClick={() => api.current?.view(false)}>Спереди</button>
          <button className="chip" onClick={() => api.current?.view(true)}>Сзади</button>
        </div>
      </div>
    </div>
  );
}
