import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CELL_MUSCLE, CELL_OTHER, MUSCLES_3D, PALETTE } from './muscles3d';
import { PART_NAMES } from './BodyMap';
import { click } from '../sound';

// Модель: human-muscle-rig © Robin Neubauer, CC BY 4.0, по BodyParts3D © DBCLS, CC BY 4.0.
const MODEL = `${import.meta.env.BASE_URL}models/body.glb`;

type RGB = [number, number, number];
/** Цвет CSS-переменной темы в RGB. */
function cssColor(name: string): RGB {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim() || '#888';
  const s = new THREE.Color(v).getRGB({ r: 0, g: 0, b: 0 }, THREE.SRGBColorSpace);
  return [Math.round(s.r * 255), Math.round(s.g * 255), Math.round(s.b * 255)];
}
const mix = (a: RGB, b: RGB, t: number): RGB => [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * t)) as RGB;

/**
 * Фигура в 3D: вращать пальцем, приближать двумя пальцами, касание мышцы — подпись.
 * levels — нагрузка по частям 2D-фигуры (0…1), info — строка к подписи для части.
 */
export default function Body3D({ levels, info, size = 360 }: {
  levels?: Record<string, number>; info?: (part: string) => string | undefined; size?: number;
}) {
  const box = useRef<HTMLDivElement>(null);
  const api = useRef<{ paint: (pick: string | null) => void; view: (back: boolean) => void } | null>(null);
  const [pick, setPick] = useState<string | null>(null);
  const [state, setState] = useState<'load' | 'ok' | 'fail'>('load');
  const levelsRef = useRef(levels);
  levelsRef.current = levels;

  useEffect(() => {
    const el = box.current!;
    const w = el.clientWidth, h = size;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(28, w / h, 0.05, 20);
    camera.position.set(0, 0.92, 4.2);
    scene.add(camera);
    scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x20242c, 1.3));
    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(1.4, 1.8, 1);
    camera.add(key);
    const rim = new THREE.DirectionalLight(0x9fc4ff, 1.6);
    rim.position.set(-1.6, 1.2, -2.5);
    camera.add(rim);
    const fill = new THREE.DirectionalLight(0xffffff, 0.6);
    fill.position.set(-1.5, -0.4, 1);
    camera.add(fill);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.88, 0);
    controls.enablePan = false;
    controls.minDistance = 0.7;
    controls.maxDistance = 5;
    controls.rotateSpeed = 0.8;
    controls.update();

    // Палитра: клетка на мышцу, строки — запечённая тень (см. INTEGRATION.md модели).
    const { cells, cellPixels, rows, width, height, shadeMin } = PALETTE;
    const data = new Uint8Array(width * height * 4);
    const palette = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
    palette.colorSpace = THREE.SRGBColorSpace;
    palette.flipY = false;
    palette.minFilter = palette.magFilter = THREE.LinearFilter;
    palette.generateMipmaps = false;
    const fillCell = (cell: number, [r, g, b]: RGB) => {
      for (let row = 0; row < rows; row++) {
        const f = shadeMin + (1 - shadeMin) * (row / (rows - 1));
        for (let p = 0; p < cellPixels; p++) data.set([r * f, g * f, b * f, 255].map(Math.round), (row * width + cell * cellPixels + p) * 4);
      }
    };

    let frame = 0;
    const render = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => renderer.render(scene, camera));
    };
    controls.addEventListener('change', render);

    const paint = (picked: string | null) => {
      const dim = cssColor('--dim'), head = cssColor('--head'), on = cssColor('--accent'), sel = cssColor('--pick');
      const base = mix(dim, head, 0.55);
      const lv = levelsRef.current ?? {};
      for (let c = 0; c < cells; c++) {
        const m = CELL_MUSCLE[c];
        if (!m) { fillCell(c, CELL_OTHER[c] ? mix(head, [255, 255, 255], 0.12) : base); continue; }
        const part = MUSCLES_3D[m][1];
        if (m === picked) fillCell(c, sel);
        else if (lv[part] !== undefined) fillCell(c, mix(base, on, 0.3 + 0.7 * lv[part]));
        else fillCell(c, base);
      }
      palette.needsUpdate = true;
      render();
    };

    let animTo: number | null = null;
    const view = (back: boolean) => {
      const from = Math.atan2(camera.position.x - controls.target.x, camera.position.z - controls.target.z);
      let to = back ? Math.PI : 0;
      while (to - from > Math.PI) to -= 2 * Math.PI;
      while (from - to > Math.PI) to += 2 * Math.PI;
      const r = Math.hypot(camera.position.x - controls.target.x, camera.position.z - controls.target.z);
      const t0 = performance.now();
      const step = () => {
        const t = Math.min(1, (performance.now() - t0) / 450);
        const a = from + (to - from) * (1 - (1 - t) ** 3);
        camera.position.x = controls.target.x + r * Math.sin(a);
        camera.position.z = controls.target.z + r * Math.cos(a);
        controls.update();
        if (t < 1) animTo = requestAnimationFrame(step);
      };
      if (animTo) cancelAnimationFrame(animTo);
      step();
    };
    api.current = { paint, view };

    const meshes: THREE.Mesh[] = [];
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    let dead = false;
    loader.load(MODEL, (gltf) => {
      if (dead) return;
      gltf.scene.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) {
          const mesh = o as THREE.Mesh;
          mesh.frustumCulled = false;
          mesh.material = new THREE.MeshStandardMaterial({ map: palette, roughness: 0.55, metalness: 0.05, side: THREE.DoubleSide });
          meshes.push(mesh);
        }
      });
      scene.add(gltf.scene);
      paint(null);
      setState('ok');
    }, undefined, () => !dead && setState('fail'));

    // Касание без сдвига — выбрать мышцу; со сдвигом — это вращение.
    const ray = new THREE.Raycaster();
    let down: { x: number; y: number } | null = null;
    const onDown = (e: PointerEvent) => { down = e.isPrimary ? { x: e.clientX, y: e.clientY } : null; };
    const onUp = (e: PointerEvent) => {
      if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return;
      const r = renderer.domElement.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
      const hit = ray.intersectObjects(meshes, false)[0];
      const cell = hit?.uv ? Math.floor(hit.uv.x * cells) : -1;
      const m = CELL_MUSCLE[cell] ?? null;
      setPick(m);
      paint(m);
      if (m) click('tick');
    };
    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointerup', onUp);

    const onResize = () => {
      const nw = el.clientWidth;
      renderer.setSize(nw, h);
      camera.aspect = nw / h;
      camera.updateProjectionMatrix();
      render();
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(el);
    // Смена темы — перекрасить.
    const mo = new MutationObserver(() => paint(null));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    return () => {
      dead = true;
      ro.disconnect();
      mo.disconnect();
      controls.dispose();
      renderer.dispose();
      palette.dispose();
      renderer.domElement.remove();
      api.current = null;
    };
  }, [size]);

  // Новые данные — перекрасить, выбранная мышца остаётся.
  useEffect(() => { api.current?.paint(pick); }, [levels]); // eslint-disable-line react-hooks/exhaustive-deps

  const part = pick ? MUSCLES_3D[pick][1] : null;
  const extra = part ? info?.(part) : undefined;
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
            {state === 'fail' ? 'Не удалось загрузить 3D-модель. Нужен интернет при первом открытии.' : state === 'load' ? 'Загружаю 3D-модель…' : 'Вращайте пальцем, приближайте двумя. Коснитесь мышцы.'}
          </span>
        )}
      </div>
      <div className="body3d" data-noswipe ref={box} style={{ height: size }} aria-label={`3D-фигура: ${part ? PART_NAMES[part] : 'мышцы'}`}>
        <div className="body3d-views">
          <button className="chip" onClick={() => api.current?.view(false)}>Спереди</button>
          <button className="chip" onClick={() => api.current?.view(true)}>Сзади</button>
        </div>
      </div>
    </div>
  );
}
