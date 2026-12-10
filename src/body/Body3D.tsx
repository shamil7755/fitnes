import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { CELL_MUSCLE, CELL_OTHER, MUSCLES_3D, PALETTE } from './muscles3d';
import { click } from '../sound';

// Модель: human-muscle-rig © Robin Neubauer, CC BY 4.0, по BodyParts3D © DBCLS, CC BY 4.0.
const MODEL = `${import.meta.env.BASE_URL}models/body.glb`;
const NEON: RGB = [255, 34, 68];

type RGB = [number, number, number];
/** Цвет CSS-переменной темы в RGB. */
function cssColor(name: string): RGB {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim() || '#888';
  const s = new THREE.Color(v).getRGB({ r: 0, g: 0, b: 0 }, THREE.SRGBColorSpace);
  return [Math.round(s.r * 255), Math.round(s.g * 255), Math.round(s.b * 255)];
}
const mix = (a: RGB, b: RGB, t: number): RGB => [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * t)) as RGB;

/** Насколько «накачать» мышцу (доля от PUMP метров) — по части тела. Глубокие почти не трогаем, чтобы не вылезали. */
const PUMP = 0.009;
const PUMP_PART: Record<string, number> = {
  chest: 1, front_deltoids: 1.15, back_deltoids: 1.15, biceps: 1.1, brachialis: 0.9, triceps: 1.05, forearm: 0.65, trapezius: 1,
  upper_back: 1, teres: 1, lower_back: 0.6, abs: 0.35, obliques: 0.4, gluteal: 0.8, quadriceps: 0.9, hamstring: 0.85, abductors: 0.6,
  calves: 0.85, soleus: 0.75, neck: 0.55,
};
const DEEP = new Set(['transversus_abdominis', 'internal_oblique', 'psoas_major', 'iliacus', 'pelvic_floor', 'deep_spinal_muscles', 'quadratus_lumborum',
  'subscapularis', 'pectoralis_minor', 'vastus_intermedius', 'gluteus_minimus', 'piriformis', 'deep_hip_rotators', 'tibialis_posterior',
  'flexor_digitorum_profundus', 'supinator', 'adductor_brevis', 'linea_alba', 'patellar_ligament', 'calcaneal_tendon', 'larynx']);
const pumpOf = (cell: number) => {
  const m = CELL_MUSCLE[cell];
  if (!m) return 0;
  return (DEEP.has(m) ? 0.3 : 1) * (PUMP_PART[MUSCLES_3D[m][1]] ?? 0.5);
};

const qkey = (x: number, y: number, z: number) => `${Math.round(x * 2e4)},${Math.round(y * 2e4)},${Math.round(z * 2e4)}`;

/** Запечь позу покоя в обычную сетку и «накачать» мышцы вдоль нормали. */
function bake(src: THREE.Mesh, pump: boolean) {
  const g = src.geometry;
  const n = g.attributes.position.count;
  const uv = g.attributes.uv as THREE.BufferAttribute;
  const nrm = g.attributes.normal as THREE.BufferAttribute;
  const nm = new THREE.Matrix3().getNormalMatrix(src.matrixWorld);
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3);
  const v = new THREE.Vector3(), w = new THREE.Vector3();
  const cellOf = (i: number) => Math.floor(uv.getX(i) * PALETTE.cells);
  for (let i = 0; i < n; i++) {
    (src as THREE.SkinnedMesh).getVertexPosition(i, v);
    v.applyMatrix4(src.matrixWorld);
    w.fromBufferAttribute(nrm, i).applyMatrix3(nm).normalize();
    P.set([v.x, v.y, v.z], i * 3);
    N.set([w.x, w.y, w.z], i * 3);
  }
  const keys = Array.from({ length: n }, (_, i) => qkey(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]));
  if (pump) {
    // Нормаль для сдвига — средняя по совпадающим точкам, чтобы шов не разошёлся.
    const avg = new Map<string, THREE.Vector3>();
    for (let i = 0; i < n; i++) {
      const k = keys[i] + ':' + cellOf(i);
      const a = avg.get(k) ?? avg.set(k, new THREE.Vector3()).get(k)!;
      a.x += N[i * 3]; a.y += N[i * 3 + 1]; a.z += N[i * 3 + 2];
    }
    for (let i = 0; i < n; i++) {
      const d = PUMP * pumpOf(cellOf(i));
      if (!d) continue;
      const a = avg.get(keys[i] + ':' + cellOf(i))!.clone().normalize();
      P[i * 3] += a.x * d; P[i * 3 + 1] += a.y * d; P[i * 3 + 2] += a.z * d;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  geo.setAttribute('uv', uv);
  if (g.index) geo.setIndex(g.index);
  geo.computeBoundingSphere();

  return geo;
}

/** Тёмное тело с красным свечением по краю силуэта (неон). Цвет клетки палитры — подсветка мышцы. */
function neonBodyMaterial(map: THREE.Texture) {
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: map }, rim: { value: new THREE.Color().setRGB(NEON[0] / 255, NEON[1] / 255, NEON[2] / 255, THREE.SRGBColorSpace) } },
    vertexShader: `
      varying vec3 vN; varying vec3 vV; varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform sampler2D map; uniform vec3 rim;
      varying vec3 vN; varying vec3 vV; varying vec2 vUv;
      void main() {
        float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
        vec3 c = texture2D(map, vUv).rgb;
        gl_FragColor = vec4(c + rim * (pow(f, 4.0) * 0.25), 1.0);
        #include <colorspace_fragment>
      }`,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
}

/** Неоновые линии: граница, где у соседних точек разные мышцы или резко другая нормаль (рельеф), и край силуэта. */
const EDGE_SHADER = {
  uniforms: { tDiffuse: { value: null }, ids: { value: null }, px: { value: new THREE.Vector2() }, neon: { value: new THREE.Color(1, 0.06, 0.15) } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform sampler2D ids; uniform vec2 px; uniform vec3 neon; varying vec2 vUv;
    void main(){
      vec4 base = texture2D(tDiffuse, vUv);
      vec4 c = texture2D(ids, vUv);
      float cell = 0.0, crease = 0.0;
      for (int i = 0; i < 4; i++) {
        vec2 o = i == 0 ? vec2(px.x, 0.0) : i == 1 ? vec2(-px.x, 0.0) : i == 2 ? vec2(0.0, px.y) : vec2(0.0, -px.y);
        vec4 n = texture2D(ids, vUv + o);
        if (abs(n.r - c.r) > 0.5) cell = 1.0;
        if (c.r > 0.5 && n.r > 0.5) crease = max(crease, 1.0 - dot(c.gba * 2.0 - 1.0, n.gba * 2.0 - 1.0));
      }
      float line = max(cell, smoothstep(0.05, 0.16, crease) * 0.5);
      gl_FragColor = vec4(base.rgb * (1.0 - line) + neon * line * 0.85, 1.0);
    }`,
};

export type Body3DMode = 'solid' | 'neon';

/**
 * Фигура в 3D: вращать пальцем, приближать двумя пальцами, касание мышцы — подпись.
 * mode: solid — объёмная в цветах темы; neon — тёмная, из красных светящихся линий.
 * levels — нагрузка по частям 2D-фигуры (0…1), info — строка к подписи для части.
 */
export default function Body3D({ levels, info, size = 360, mode = 'solid' }: {
  levels?: Record<string, number>; info?: (part: string) => string | undefined; size?: number; mode?: Body3DMode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const api = useRef<{ paint: (pick: string | null) => void; view: (back: boolean) => void } | null>(null);
  const [pick, setPick] = useState<string | null>(null);
  const [state, setState] = useState<'load' | 'ok' | 'fail'>('load');
  const levelsRef = useRef(levels);
  levelsRef.current = levels;
  const neon = mode === 'neon';

  useEffect(() => {
    const el = box.current!;
    const w = el.clientWidth, h = size;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: !neon });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = neon ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    if (neon) scene.background = new THREE.Color(0x050307);
    const camera = new THREE.PerspectiveCamera(28, w / h, 0.05, 20);
    camera.position.set(0, 0.92, 4.2);
    scene.add(camera);
    scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x20242c, 1.3));
    // Свет едет вместе с камерой — с любой стороны одинаково светло.
    for (const [c, i, p] of [[0xffffff, 2.2, [1.4, 1.8, 1]], [0x9fc4ff, 1.6, [-1.6, 1.2, -2.5]], [0xffffff, 0.6, [-1.5, -0.4, 1]]] as const) {
      const l = new THREE.DirectionalLight(c, i);
      l.position.set(p[0], p[1], p[2]);
      camera.add(l);
    }

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.88, 0);
    controls.enablePan = false;
    controls.minDistance = 0.6;
    controls.maxDistance = 5;
    controls.rotateSpeed = 0.8;
    controls.update();

    let composer: EffectComposer | null = null;
    let edges: ShaderPass | null = null;
    // Для неона: в отдельный буфер рисуем номер мышцы и нормаль, по нему находим границы.
    const pr = renderer.getPixelRatio();
    const idTarget = new THREE.WebGLRenderTarget(w * pr, h * pr, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    const idMat = new THREE.ShaderMaterial({
      vertexShader: `varying vec3 vN; varying vec2 vUv; void main(){ vUv = uv; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `varying vec3 vN; varying vec2 vUv; void main(){ gl_FragColor = vec4(floor(vUv.x * ${PALETTE.cells}.0) + 1.0, normalize(vN) * 0.5 + 0.5); }`,
      side: THREE.DoubleSide,
    });
    if (neon) {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      edges = new ShaderPass(EDGE_SHADER);
      composer.addPass(edges);
      composer.addPass(new UnrealBloomPass(new THREE.Vector2(w, h), 0.85, 0.3, 0.3));
      composer.addPass(new OutputPass());
    }

    // Палитра: клетка на мышцу, строки — запечённая тень (см. INTEGRATION.md модели).
    const { cells, cellPixels, rows, width, height, shadeMin } = PALETTE;
    const data = new Uint8Array(width * height * 4);
    const palette = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
    palette.colorSpace = THREE.SRGBColorSpace;
    palette.flipY = false;
    palette.minFilter = palette.magFilter = THREE.LinearFilter;
    palette.generateMipmaps = false;
    const fillCell = (cell: number, [r, g, b]: RGB, flat = false) => {
      for (let row = 0; row < rows; row++) {
        const f = flat ? 1 : shadeMin + (1 - shadeMin) * (row / (rows - 1));
        for (let p = 0; p < cellPixels; p++) data.set([r * f, g * f, b * f, 255].map(Math.round), (row * width + cell * cellPixels + p) * 4);
      }
    };

    let frame = 0;
    const render = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (!composer) return renderer.render(scene, camera);
        const bg = scene.background;
        scene.background = null;
        scene.overrideMaterial = idMat;
        renderer.setRenderTarget(idTarget);
        renderer.setClearColor(0x000000, 0);
        renderer.clear();
        renderer.render(scene, camera);
        renderer.setRenderTarget(null);
        scene.overrideMaterial = null;
        scene.background = bg;
        edges!.uniforms.ids.value = idTarget.texture;
        edges!.uniforms.px.value.set(1 / idTarget.width, 1 / idTarget.height);
        composer.render();
      });
    };
    controls.addEventListener('change', render);

    const paint = (picked: string | null) => {
      const lv = levelsRef.current ?? {};
      if (neon) {
        const dark: RGB = [8, 5, 10];
        for (let c = 0; c < cells; c++) {
          const m = CELL_MUSCLE[c];
          const part = m ? MUSCLES_3D[m][1] : '';
          if (m && m === picked) fillCell(c, mix(dark, NEON, 0.55), true);
          else if (m && lv[part] !== undefined) fillCell(c, mix(dark, NEON, 0.12 + 0.4 * lv[part]), true);
          else fillCell(c, dark, true);
        }
      } else {
        const dim = cssColor('--dim'), head = cssColor('--head'), on = cssColor('--accent'), sel = cssColor('--pick');
        const base = mix(dim, head, 0.55);
        for (let c = 0; c < cells; c++) {
          const m = CELL_MUSCLE[c];
          if (!m) { fillCell(c, CELL_OTHER[c] === 'bone' ? base : CELL_OTHER[c] ? mix(head, [255, 255, 255], 0.12) : base); continue; }
          const part = MUSCLES_3D[m][1];
          if (m === picked) fillCell(c, sel);
          else if (lv[part] !== undefined) fillCell(c, mix(base, on, 0.3 + 0.7 * lv[part]));
          else fillCell(c, base);
        }
      }
      palette.needsUpdate = true;
      render();
    };

    let anim = 0;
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
        if (t < 1) anim = requestAnimationFrame(step);
      };
      cancelAnimationFrame(anim);
      step();
    };
    api.current = { paint, view };

    const meshes: THREE.Mesh[] = [];
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    let dead = false;
    loader.load(MODEL, (gltf) => {
      if (dead) return;
      gltf.scene.updateMatrixWorld(true);
      const srcs: THREE.Mesh[] = [];
      gltf.scene.traverse((o) => (o as THREE.Mesh).isMesh && srcs.push(o as THREE.Mesh));
      const solidMat = new THREE.MeshStandardMaterial({ map: palette, roughness: 0.5, metalness: 0.05, side: THREE.DoubleSide });
      const bodyMat = neon ? neonBodyMaterial(palette) : solidMat;
      for (const src of srcs) {
        const m = new THREE.Mesh(bake(src, true), bodyMat);
        scene.add(m);
        meshes.push(m);
      }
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

    const ro = new ResizeObserver(() => {
      const nw = el.clientWidth;
      renderer.setSize(nw, h);
      composer?.setSize(nw, h);
      idTarget.setSize(nw * pr, h * pr);
      camera.aspect = nw / h;
      camera.updateProjectionMatrix();
      render();
    });
    ro.observe(el);
    const mo = new MutationObserver(() => paint(null));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    return () => {
      dead = true;
      cancelAnimationFrame(frame);
      cancelAnimationFrame(anim);
      ro.disconnect();
      mo.disconnect();
      controls.dispose();
      composer?.dispose();
      idTarget.dispose();
      idMat.dispose();
      scene.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
      renderer.dispose();
      palette.dispose();
      renderer.domElement.remove();
      api.current = null;
    };
  }, [size, neon]);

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
      <div className={neon ? 'body3d neon' : 'body3d'} data-noswipe ref={box} style={{ height: size }} aria-label="3D-фигура">
        <div className="body3d-views">
          <button className="chip" onClick={() => api.current?.view(false)}>Спереди</button>
          <button className="chip" onClick={() => api.current?.view(true)}>Сзади</button>
        </div>
      </div>
    </div>
  );
}
