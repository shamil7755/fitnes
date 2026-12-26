import { calfblock, type CalfBlock } from './calves-step';
import { calfstand, type CalfStand } from './calves-stand';
import { calfseat, type CalfSeat } from './calves-seat';
import { calfdonkey, type CalfDonkey } from './calves-donkey';

// Снаряды для икр; сборка — в файлах calves-*.ts.

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type CalvesGear = CalfBlock | CalfStand | CalfSeat | CalfDonkey;
export const CALVES = { calfblock, calfstand, calfseat, calfdonkey };
