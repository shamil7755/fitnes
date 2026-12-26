import { hacksquat, legpress, type HackSquat, type LegPress } from './legs-press';

// Снаряды: тренажёры для ног.

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type LegsGear = LegPress | HackSquat;
export const LEGS = { legpress, hacksquat };
