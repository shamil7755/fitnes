import * as THREE from 'three';
import { CELL_MUSCLE, CELL_OTHER, MUSCLES_3D, PALETTE } from './muscles3d';

// Общая отрисовка фигуры: материал с линиями мышц и палитра «клетка на мышцу».
// Ею пользуются фигура на главной (Body3D), картинки групп мышц (scripts/body/group-pictures.mjs) и показ упражнений (stage).

/** Толще этого (в долях от 12 мм) линия не становится, как бы далеко ни была фигура: иначе мелкие мышцы зальёт. */
const LINE_MAX = 0.19;

export type RGB = [number, number, number];
/** Цвет CSS-переменной темы в RGB. */
export function cssColor(name: string): RGB {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim() || '#888';
  const s = new THREE.Color(v).getRGB({ r: 0, g: 0, b: 0 }, THREE.SRGBColorSpace);
  return [Math.round(s.r * 255), Math.round(s.g * 255), Math.round(s.b * 255)];
}
export const mix = (a: RGB, b: RGB, t: number): RGB => [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * t)) as RGB;
/** Яркость цвета, 0…1. */
export const lum = ([r, g, b]: RGB) => (0.299 * r + 0.587 * g + 0.114 * b) / 255;
/** Тот же цвет, но в k раз насыщеннее. */
const vivid = (c: RGB, k: number) => c.map((v) => Math.min(255, Math.max(0, lum(c) * 255 * (1 - k) + v * k))) as RGB;
export const toColor = ([r, g, b]: RGB) => new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);

export interface LineUniforms { lineColor: { value: THREE.Color }; lineWidth: { value: number }; lineMix: { value: number } }

/** Работа мышц в движении: на сколько вздувается каждая клетка палитры и как ярко светится (x — правая сторона, y — левая). */
export interface FlexUniforms { flexMap: { value: THREE.Texture }; flexAmount: { value: THREE.Vector2 }; glowPulse: { value: THREE.Vector2 } }

/** Нагрузка на клетку палитры: по мышце (deltoid_anterior) или части 2D-фигуры (front_deltoids); «@r» и «@l» — только справа или слева. */
export function levelOf(levels: Record<string, number>, cell: number): number | undefined {
  const m = CELL_MUSCLE[cell];
  if (!m) return undefined;
  const at = cell > 384 && cell < 393 ? cell + 1 : cell; // широкие сухожилия идут после одной непарной клетки (белая линия живота): у них правая — нечётная
  const side = at % 2 ? '@l' : '@r', part = MUSCLES_3D[m][1]; // у каждой мышцы две клетки: чётная — правая
  return levels[m + side] ?? levels[m] ?? levels[part + side] ?? levels[part];
}

/** Сила линии в точке: 1 на границе мышц, плавно 0 в стороне. Ширина — в пикселях экрана. */
const LINE_GLSL = `
  float edgeLine(float e, float width) {
    float perPx = max(fwidth(e), 1e-5);
    float hw = min(width, ${LINE_MAX.toFixed(3)} / perPx);
    float d = e / perPx;
    return (1.0 - smoothstep(hw - 0.6, hw + 0.6, d)) * min(1.0, hw / 0.7) * step(e, 0.995);
  }`;

/**
 * Объёмный материал: линия по границе мышцы + широкая мягкая «канавка» (даёт рельеф),
 * отсвет по краю силуэта цветом темы и свечение мышцы — сила свечения хранится в альфе палитры.
 */
export function sculptMaterial(map: THREE.Texture, u: LineUniforms, rim: { value: THREE.Color }, flex?: FlexUniforms) {
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.48, metalness: 0.08, side: THREE.DoubleSide });
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u, { rimColor: rim }, flex);
    shader.vertexShader = `attribute float _edge;\nvarying float vEdge;\n${flex ? 'uniform sampler2D flexMap;\nuniform vec2 flexAmount;\n' : ''}${shader.vertexShader}`
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n  vEdge = _edge;${flex ? `\n  transformed += objectNormal * texture2D(flexMap, vec2(uv.x, 0.5)).r * mix(flexAmount.x, flexAmount.y, mod(floor(uv.x * ${PALETTE.cells}.0), 2.0)) * smoothstep(0.0, 1.0, _edge);` : ''}`);
    shader.fragmentShader = `varying float vEdge;\nuniform vec3 lineColor;\nuniform float lineWidth;\nuniform float lineMix;\nuniform vec3 rimColor;\n${LINE_GLSL}\n${shader.fragmentShader}`
      .replace('#include <map_fragment>', `#include <map_fragment>
  float glowAmt = sampledDiffuseColor.a;
  diffuseColor.a = 1.0;
  float groove = 1.0 - smoothstep(0.0, 0.32, vEdge);
  diffuseColor.rgb *= 1.0 - 0.38 * groove * groove;
  diffuseColor.rgb = mix(diffuseColor.rgb, lineColor, edgeLine(vEdge, lineWidth) * lineMix);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  float rimF = pow(1.0 - abs(normal.z), 2.6);
  totalEmissiveRadiance += rimColor * rimF * 0.55 + diffuseColor.rgb * glowAmt * ${flex ? `mix(glowPulse.x, glowPulse.y, mod(floor(vMapUv.x * ${PALETTE.cells}.0), 2.0))` : '0.9'};`);
    if (flex) shader.fragmentShader = `uniform vec2 glowPulse;\n${shader.fragmentShader}`;
  };
  return mat;
}

/** Палитра: клетка на мышцу, строки — запечённая тень в складках, альфа — сила свечения. */
export function makePalette() {
  const { cells, cellPixels, rows, width, height, shadeMin } = PALETTE;
  const data = new Uint8Array(width * height * 4);
  const texture = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.flipY = false;
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  const fill = (cell: number, [r, g, b]: RGB, glow = 0) => {
    for (let row = 0; row < rows; row++) {
      const f = shadeMin + (1 - shadeMin) * (row / (rows - 1));
      for (let p = 0; p < cellPixels; p++) data.set([r * f, g * f, b * f, 255 * glow].map(Math.round), (row * width + cell * cellPixels + p) * 4);
    }
  };
  return { texture, cells, fill };
}

/** Свет и тон фигуры на главной. Свет едет вместе с камерой — с любой стороны одинаково светло. */
export function lightFigure(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  scene.add(camera, new THREE.HemisphereLight(0xdfe8ff, 0x20242c, 1.3));
  for (const [c, i, p] of [[0xffffff, 2.2, [1.4, 1.8, 1]], [0x9fc4ff, 1.6, [-1.6, 1.2, -2.5]], [0xffffff, 0.6, [-1.5, -0.4, 1]]] as const) {
    const l = new THREE.DirectionalLight(c, i);
    l.position.set(p[0], p[1], p[2]);
    camera.add(l);
  }
}

export interface FigureLook {
  palette: ReturnType<typeof makePalette>; line: LineUniforms; rim: { value: THREE.Color };
  /**
   * Показ упражнения: голова, кисти и стопы почти в тон мышцам (видно хват и опору ног), а работающие мышцы ярче —
   * цвет в кадре должен сразу показывать, что работает. На главной фигура остаётся спокойной.
   */
  inAction?: boolean;
  /** Картинка группы мышц: фигура как на главной, а выделенное — чистым цветом темы, чтобы бросалось в глаза и в мелком значке. */
  icon?: boolean;
}

/**
 * Раскрасить фигуру в цвета темы. picked — выбранная мышца.
 * levels — нагрузка 0…1 по мышцам или частям фигуры, см. levelOf.
 * Мышцы — светлый стальной оттенок темы, сухожилия и голова темнее; у соседних мышц чуть разный тон.
 */
export function paintFigure({ palette, line, rim, inAction = false, icon = false }: FigureLook, levels: Record<string, number> = {}, picked: string | null = null) {
  const bg = cssColor('--bg'), dim = cssColor('--dim'), head = cssColor('--head'), on = cssColor('--accent'), sel = cssColor('--pick');
  const light = lum(bg) > 0.5, clear = inAction || icon;
  let base = mix(mix(dim, head, 0.7), [196, 204, 218], 0.3);
  if (clear && light) base = mix(base, [92, 112, 142], 0.3); // на белой карточке бледная фигура теряется
  else if (icon) base = mix(base, [0, 0, 0], 0.08); // а на тёмной тело чуть темнее, выделенное насыщеннее: в фиолетовой теме они сливались
  const skin = mix(mix(dim, head, 0.35), base, inAction || (icon && light) ? 0.72 : 0);
  const hot = icon ? mix(vivid(on, light ? 1 : 1.35), [0, 0, 0], light ? 0.22 : 0.08) : inAction ? (light ? mix(on, [0, 40, 90], 0.08) : on) : mix(on, [0, 30, 70], 0.42);
  line.lineColor.value.copy(toColor(mix(bg, [0, 0, 0], 0.4)));
  line.lineMix.value = 0.85;
  rim.value.copy(toColor(mix(on, [255, 255, 255], 0.3))).multiplyScalar(0.55);
  for (let c = 0; c < palette.cells; c++) {
    const m = CELL_MUSCLE[c];
    const other = CELL_OTHER[c];
    if (!m) { palette.fill(c, other && other !== 'bone' ? skin : base); continue; }
    const level = levelOf(levels, c);
    const tone = mix(base, [0, 0, 0], ((c * 37) % 7) * 0.012);
    if (m === picked) palette.fill(c, sel, 0.25);
    else if (level !== undefined) palette.fill(c, mix(mix(tone, [0, 0, 0], 0.15), hot, clear ? 0.3 + 0.62 * level : 0.55 + 0.45 * level), icon ? 0.2 * level : inAction ? 0.03 + 0.09 * level : 0.06 + 0.2 * level);
    else palette.fill(c, tone);
  }
  palette.texture.needsUpdate = true;
}
