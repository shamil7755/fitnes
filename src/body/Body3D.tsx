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
const toColor = ([r, g, b]: RGB) => new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);

/** Мелкие мышцы кистей и стоп: в линиях и при «накачке» сливаем их с кожей, иначе на пальцах каша. */
const HAND_FOOT = new Set(['thenar_muscles', 'adductor_pollicis', 'hypothenar_muscles', 'interossei_hand', 'lumbricals_hand', 'abductor_hallucis',
  'flexor_digitorum_brevis', 'little_toe_muscles', 'flexor_hallucis_brevis', 'adductor_hallucis', 'extensor_hallucis_brevis', 'interossei_foot',
  'long_plantar_ligament', 'flexor_retinaculum']);

/** Насколько «накачать» мышцу (доля от PUMP метров) — по части тела. Глубокие почти не трогаем, чтобы не вылезали. */
const PUMP = 0.016;
const PUMP_PART: Record<string, number> = {
  chest: 1, front_deltoids: 1.15, back_deltoids: 1.15, biceps: 1.1, brachialis: 0.9, triceps: 1.05, forearm: 0.6, trapezius: 1,
  upper_back: 1, teres: 1, lower_back: 0.6, abs: 0.35, obliques: 0.4, gluteal: 0.8, quadriceps: 0.9, hamstring: 0.85, abductors: 0.6,
  calves: 0.8, soleus: 0.7, neck: 0.5,
};
const DEEP = new Set(['transversus_abdominis', 'internal_oblique', 'psoas_major', 'iliacus', 'pelvic_floor', 'deep_spinal_muscles', 'quadratus_lumborum',
  'subscapularis', 'pectoralis_minor', 'vastus_intermedius', 'gluteus_minimus', 'piriformis', 'deep_hip_rotators', 'tibialis_posterior',
  'flexor_digitorum_profundus', 'supinator', 'adductor_brevis', 'linea_alba', 'patellar_ligament', 'calcaneal_tendon', 'larynx']);
const pumpOf = (cell: number) => {
  const m = CELL_MUSCLE[cell];
  if (!m || HAND_FOOT.has(m)) return 0;
  return (DEEP.has(m) ? 0.3 : 1) * (PUMP_PART[MUSCLES_3D[m][1]] ?? 0.5);
};
/** Номер для поиска границ: у каждой мышцы свой, всё остальное (кожа, кости, кисти, стопы) — одно целое. */
const lineId = (cell: number) => {
  const m = CELL_MUSCLE[cell];
  return m && !HAND_FOOT.has(m) ? cell + 2 : 1;
};

const qkey = (x: number, y: number, z: number) => `${Math.round(x * 2e4)},${Math.round(y * 2e4)},${Math.round(z * 2e4)}`;

/** Запечь позу покоя в обычную сетку и «накачать» мышцы вдоль нормали. */
function bake(src: THREE.Mesh) {
  const g = src.geometry;
  const n = g.attributes.position.count;
  const uv = g.attributes.uv as THREE.BufferAttribute;
  const nrm = g.attributes.normal as THREE.BufferAttribute;
  const nm = new THREE.Matrix3().getNormalMatrix(src.matrixWorld);
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), ID = new Float32Array(n);
  const v = new THREE.Vector3(), w = new THREE.Vector3();
  const cellOf = (i: number) => Math.floor(uv.getX(i) * PALETTE.cells);
  for (let i = 0; i < n; i++) {
    (src as THREE.SkinnedMesh).getVertexPosition(i, v);
    v.applyMatrix4(src.matrixWorld);
    w.fromBufferAttribute(nrm, i).applyMatrix3(nm).normalize();
    P.set([v.x, v.y, v.z], i * 3);
    N.set([w.x, w.y, w.z], i * 3);
    ID[i] = lineId(cellOf(i));
  }
  // Нормаль для сдвига — средняя по совпадающим точкам, чтобы шов не разошёлся.
  const keys = Array.from({ length: n }, (_, i) => qkey(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]) + ':' + cellOf(i));
  const avg = new Map<string, THREE.Vector3>();
  for (let i = 0; i < n; i++) {
    const a = avg.get(keys[i]) ?? avg.set(keys[i], new THREE.Vector3()).get(keys[i])!;
    a.x += N[i * 3]; a.y += N[i * 3 + 1]; a.z += N[i * 3 + 2];
  }
  for (let i = 0; i < n; i++) {
    const d = PUMP * pumpOf(cellOf(i));
    if (!d) continue;
    const a = avg.get(keys[i])!.clone().normalize();
    P[i * 3] += a.x * d; P[i * 3 + 1] += a.y * d; P[i * 3 + 2] += a.z * d;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  geo.setAttribute('uv', uv);
  geo.setAttribute('lineId', new THREE.BufferAttribute(ID, 1));
  if (g.index) geo.setIndex(g.index);
  geo.computeBoundingSphere();
  return geo;
}

/** Тёмное тело с лёгким красным свечением по краю силуэта (неон). Цвет клетки палитры — подсветка мышцы. */
function neonBodyMaterial(map: THREE.Texture) {
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: map }, rim: { value: toColor(NEON) } },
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
        gl_FragColor = vec4(texture2D(map, vUv).rgb + rim * (pow(f, 4.0) * 0.2), 1.0);
        #include <colorspace_fragment>
      }`,
    side: THREE.DoubleSide,
  });
}

/**
 * Линии по границам мышц и по силуэту. Сглаженные: толщина — доля соседних точек (16 штук на двух кольцах),
 * у которых другая мышца, поэтому край линии мягкий, без «лесенки».
 */
const EDGE_SHADER = {
  uniforms: { tDiffuse: { value: null }, ids: { value: null }, px: { value: new THREE.Vector2() }, color: { value: new THREE.Color() }, glow: { value: 1 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform sampler2D ids; uniform vec2 px; uniform vec3 color; uniform float glow; varying vec2 vUv;
    void main(){
      vec4 base = texture2D(tDiffuse, vUv);
      float c = texture2D(ids, vUv).r;
      // 24 точки на трёх кольцах: мелкие зубцы на стыках мышц усредняются, линия идёт плавно.
      float diff = 0.0;
      for (int i = 0; i < 12; i++) {
        float a = float(i) * 0.523599;
        vec2 d = vec2(cos(a), sin(a)) * px;
        diff += abs(texture2D(ids, vUv + d * 0.9).r - c) > 0.5 ? 1.0 : 0.0;
        diff += abs(texture2D(ids, vUv + d * 1.9).r - c) > 0.5 ? 0.7 : 0.0;
        diff += abs(texture2D(ids, vUv + d * 2.9).r - c) > 0.5 ? 0.35 : 0.0;
      }
      float line = smoothstep(2.2, 7.5, diff);
      gl_FragColor = vec4(mix(base.rgb, color * glow, line), max(base.a, line * step(0.5, glow)));
    }`,
};

export type Body3DMode = 'solid' | 'neon' | 'flat';

/**
 * Фигура из 3D-модели (111 мышц).
 * solid — объёмная в цветах темы, вращать пальцем, приближать двумя пальцами;
 * neon — то же, тёмная, из красных светящихся линий;
 * flat — спереди и сзади рядом, без вращения: касание или ведение пальцем подсвечивает мышцу.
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
  const neon = mode === 'neon', flat = mode === 'flat';

  useEffect(() => {
    const el = box.current!;
    const w = el.clientWidth, h = size;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: !neon, premultipliedAlpha: false });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h);
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = mode === 'solid' ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
    renderer.toneMappingExposure = 1.15;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    if (neon) scene.background = new THREE.Color(0x050307);
    // Плоская: две копии фигуры рядом (спереди и сзади) и камера без перспективы.
    const FLAT_H = 2.0, FLAT_GAP = 0.86;
    const camera: THREE.PerspectiveCamera | THREE.OrthographicCamera = flat
      ? new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 20)
      : new THREE.PerspectiveCamera(28, w / h, 0.05, 20);
    const frame2d = (aspect: number) => {
      const cam = camera as THREE.OrthographicCamera;
      const half = Math.max(FLAT_H / 2, (FLAT_GAP / 2 + 0.47) / aspect);
      cam.top = half; cam.bottom = -half; cam.left = -half * aspect; cam.right = half * aspect;
      cam.updateProjectionMatrix();
    };
    camera.position.set(0, flat ? 0.87 : 0.92, flat ? 5 : 4.2);
    if (flat) frame2d(w / h);
    scene.add(camera);
    scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x20242c, 1.3));
    // Свет едет вместе с камерой — с любой стороны одинаково светло.
    for (const [c, i, p] of [[0xffffff, 2.2, [1.4, 1.8, 1]], [0x9fc4ff, 1.6, [-1.6, 1.2, -2.5]], [0xffffff, 0.6, [-1.5, -0.4, 1]]] as const) {
      const l = new THREE.DirectionalLight(c, i);
      l.position.set(p[0], p[1], p[2]);
      camera.add(l);
    }

    let controls: OrbitControls | null = null;
    if (!flat) {
      controls = new OrbitControls(camera, renderer.domElement);
      controls.target.set(0, 0.88, 0);
      controls.enablePan = false;
      controls.minDistance = 0.6;
      controls.maxDistance = 5;
      controls.rotateSpeed = 0.8;
      controls.update();
    }

    // Границы мышц: в отдельный буфер рисуем номер мышцы, по нему находим края.
    const pr = renderer.getPixelRatio();
    const idTarget = new THREE.WebGLRenderTarget(w * pr, h * pr, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    const idMat = new THREE.ShaderMaterial({
      vertexShader: `attribute float lineId; varying float vId; void main(){ vId = lineId; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `varying float vId; void main(){ gl_FragColor = vec4(vId, 0.0, 0.0, 1.0); }`,
      side: THREE.DoubleSide,
    });
    let composer: EffectComposer | null = null;
    let edges: ShaderPass | null = null;
    if (mode !== 'solid') {
      composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(w * pr, h * pr, { type: THREE.HalfFloatType }));
      composer.addPass(new RenderPass(scene, camera, undefined, new THREE.Color(0), 0));
      edges = new ShaderPass(EDGE_SHADER);
      composer.addPass(edges);
      if (neon) composer.addPass(new UnrealBloomPass(new THREE.Vector2(w, h), 0.9, 0.35, 0.3));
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
    const fillCell = (cell: number, [r, g, b]: RGB, shade = 1) => {
      for (let row = 0; row < rows; row++) {
        const f = 1 - shade * (1 - (shadeMin + (1 - shadeMin) * (row / (rows - 1))));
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
    controls?.addEventListener('change', render);

    const paint = (picked: string | null) => {
      const lv = levelsRef.current ?? {};
      if (neon) {
        const dark: RGB = [8, 5, 10];
        edges!.uniforms.color.value = toColor(NEON);
        edges!.uniforms.glow.value = 1.15;
        for (let c = 0; c < cells; c++) {
          const m = CELL_MUSCLE[c];
          const part = m ? MUSCLES_3D[m][1] : '';
          if (m && m === picked) fillCell(c, mix(dark, NEON, 0.4), 0);
          else if (m && lv[part] !== undefined) fillCell(c, mix(dark, NEON, 0.04 + 0.12 * lv[part]), 0);
          else fillCell(c, dark, 0);
        }
      } else {
        const dim = cssColor('--dim'), head = cssColor('--head'), on = cssColor('--accent'), sel = cssColor('--pick');
        const base = flat ? dim : mix(dim, head, 0.55);
        const shade = flat ? 0.45 : 1;
        if (edges) {
          edges.uniforms.color.value = toColor(cssColor('--bg'));
          edges.uniforms.glow.value = 0.999;
        }
        for (let c = 0; c < cells; c++) {
          const m = CELL_MUSCLE[c];
          const other = CELL_OTHER[c];
          if (!m || HAND_FOOT.has(m)) { fillCell(c, other && other !== 'bone' ? head : flat ? head : base, shade); continue; }
          const part = MUSCLES_3D[m][1];
          if (m === picked) fillCell(c, sel, shade);
          else if (lv[part] !== undefined) fillCell(c, mix(base, on, 0.3 + 0.7 * lv[part]), shade);
          else fillCell(c, base, shade);
        }
      }
      palette.needsUpdate = true;
      render();
    };

    let anim = 0;
    const view = (back: boolean) => {
      if (!controls) return;
      const ctl = controls;
      const from = Math.atan2(camera.position.x - ctl.target.x, camera.position.z - ctl.target.z);
      let to = back ? Math.PI : 0;
      while (to - from > Math.PI) to -= 2 * Math.PI;
      while (from - to > Math.PI) to += 2 * Math.PI;
      const r = Math.hypot(camera.position.x - ctl.target.x, camera.position.z - ctl.target.z);
      const t0 = performance.now();
      const step = () => {
        const t = Math.min(1, (performance.now() - t0) / 450);
        const a = from + (to - from) * (1 - (1 - t) ** 3);
        camera.position.x = ctl.target.x + r * Math.sin(a);
        camera.position.z = ctl.target.z + r * Math.cos(a);
        ctl.update();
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
      const mat = neon
        ? neonBodyMaterial(palette)
        : flat
          ? new THREE.MeshBasicMaterial({ map: palette, side: THREE.DoubleSide })
          : new THREE.MeshStandardMaterial({ map: palette, roughness: 0.5, metalness: 0.05, side: THREE.DoubleSide });
      const front = new THREE.Group(), back = new THREE.Group();
      for (const src of srcs) {
        const geo = bake(src);
        const m = new THREE.Mesh(geo, mat);
        front.add(m);
        meshes.push(m);
        if (flat) {
          const b = new THREE.Mesh(geo, mat);
          back.add(b);
          meshes.push(b);
        }
      }
      scene.add(front);
      if (flat) {
        front.position.x = -FLAT_GAP / 2;
        back.position.x = FLAT_GAP / 2;
        back.rotation.y = Math.PI;
        scene.add(back);
      }
      paint(null);
      setState('ok');
    }, undefined, () => !dead && setState('fail'));

    // Касание без сдвига — выбрать мышцу; со сдвигом — вращение. В плоской — мышца идёт за пальцем.
    const ray = new THREE.Raycaster();
    let down: { x: number; y: number } | null = null;
    let current: string | null = null;
    const pickAt = (e: PointerEvent) => {
      const r = renderer.domElement.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
      const hit = ray.intersectObjects(meshes, false)[0];
      const m = hit?.uv ? CELL_MUSCLE[Math.floor(hit.uv.x * cells)] ?? null : null;
      return m && !HAND_FOOT.has(m) ? m : null;
    };
    const choose = (m: string | null) => {
      if (m === current) return;
      current = m;
      setPick(m);
      paint(m);
      if (m) click('tick');
    };
    const onDown = (e: PointerEvent) => {
      down = e.isPrimary ? { x: e.clientX, y: e.clientY } : null;
      if (flat) choose(pickAt(e));
    };
    const onMove = (e: PointerEvent) => {
      if (!flat || !e.buttons) return;
      const m = pickAt(e);
      if (m) choose(m);
    };
    const onUp = (e: PointerEvent) => {
      if (flat || !down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return;
      choose(pickAt(e));
    };
    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointermove', onMove);
    renderer.domElement.addEventListener('pointerup', onUp);

    const ro = new ResizeObserver(() => {
      const nw = el.clientWidth;
      renderer.setSize(nw, h);
      composer?.setSize(nw, h);
      idTarget.setSize(nw * pr, h * pr);
      if (flat) frame2d(nw / h);
      else {
        (camera as THREE.PerspectiveCamera).aspect = nw / h;
        camera.updateProjectionMatrix();
      }
      render();
    });
    ro.observe(el);
    const mo = new MutationObserver(() => paint(current));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    return () => {
      dead = true;
      cancelAnimationFrame(frame);
      cancelAnimationFrame(anim);
      ro.disconnect();
      mo.disconnect();
      controls?.dispose();
      composer?.dispose();
      idTarget.dispose();
      idMat.dispose();
      scene.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
      renderer.dispose();
      palette.dispose();
      renderer.domElement.remove();
      api.current = null;
    };
  }, [size, mode]); // eslint-disable-line react-hooks/exhaustive-deps

  // Новые данные — перекрасить, выбранная мышца остаётся.
  useEffect(() => { api.current?.paint(pick); }, [levels]); // eslint-disable-line react-hooks/exhaustive-deps
  // Сменили вид — подпись сначала.
  useEffect(() => setPick(null), [mode]);

  const part = pick ? MUSCLES_3D[pick][1] : null;
  const extra = part ? info?.(part) : undefined;
  const hint = flat ? 'Коснитесь мышцы или проведите по фигуре пальцем' : 'Вращайте пальцем, приближайте двумя. Коснитесь мышцы.';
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
            {state === 'fail' ? 'Не удалось загрузить фигуру. Нужен интернет при первом открытии.' : state === 'load' ? 'Загружаю фигуру…' : hint}
          </span>
        )}
      </div>
      <div className={`body3d ${mode}`} data-noswipe ref={box} style={{ height: size }} aria-label="Фигура с мышцами">
        {!flat && (
          <div className="body3d-views">
            <button className="chip" onClick={() => api.current?.view(false)}>Спереди</button>
            <button className="chip" onClick={() => api.current?.view(true)}>Сзади</button>
          </div>
        )}
      </div>
    </div>
  );
}
