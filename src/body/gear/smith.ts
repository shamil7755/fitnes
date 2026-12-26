import type { Kit } from './kit';
import { smith, type Smith } from './squat';

// Снаряды: машина Смита.

/**
 * Та же машина Смита (squat.ts), но без поперечины на полу: внутрь заходит рама скамьи со спинкой, и поперечина прошла бы сквозь неё.
 * Стойки сзади связывает вторая верхняя балка.
 */
export interface SmithOpen extends Omit<Smith, 'kind'> { kind: 'smithopen' }

export function smithopen(k: Kit, g: SmithOpen) {
  const wide = g.half * 2, low = 0.055, z = g.z - 0.157; // z — плоскость стоек
  // поперечина на полу — единственная деталь во всю ширину такой высоты
  const box: Kit['box'] = (...a) => (a[2] === wide && a[3] === low ? k.box(a[0], a[1], wide, 0.07, 0.05, 0, g.height - 0.3, z) : k.box(...a));
  smith({ ...k, box }, { ...g, kind: 'smith' });
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type SmithGear = SmithOpen;
export const SMITH = { smithopen };
