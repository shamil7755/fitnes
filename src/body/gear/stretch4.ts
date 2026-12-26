import * as THREE from 'three';
import { cssColor, lum } from '../sculpt';
import type { Kit } from './kit';
import { necktowel, type NeckTowel } from './neck3';

// Снаряды: растяжка корпуса и рук.

/**
 * Ремень для растяжки: огибает стопу, концы — в кулаках, дальше свисают. Лежит и провисает так же, как полотенце necktowel (rest — длина между кулаками, м),
 * поэтому место на стопе приходит путём towel, а skin — кожа стопы под ним.
 */
export interface FootStrap extends Omit<NeckTowel, 'kind'> { kind: 'footstrap' }

export const footstrap = (k: Kit, g: FootStrap) => necktowel({ ...k, badge: (to, geo) => k.badge(to, geo, webbing) }, { ...g, kind: 'necktowel' });

/** Плотная тесьма: косое плетение и прошитые края. */
const webbing = () => {
  const cv = document.createElement('canvas');
  cv.width = 2048; cv.height = 64;
  const x = cv.getContext('2d')!;
  x.fillStyle = lum(cssColor('--bg')) > 0.5 ? 'rgb(52,92,148)' : 'rgb(96,142,204)';
  x.fillRect(0, 0, 2048, 64);
  x.lineWidth = 1.2;
  for (let i = -64; i < 2048; i += 6) { x.strokeStyle = i % 12 ? 'rgba(255,255,255,.10)' : 'rgba(0,0,0,.14)'; x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 32, 32); x.lineTo(i, 64); x.stroke(); }
  x.fillStyle = 'rgba(0,0,0,.2)';
  for (const y of [5, 57]) x.fillRect(0, y, 2048, 2);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type Stretch4Gear = FootStrap;
export const STRETCH4 = { footstrap };
