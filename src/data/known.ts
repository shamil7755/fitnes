// Самые употребительные упражнения каталога: популярные и лучшая треть каждого раздела — те, кому картинки сделали первыми (к 0.62.0).
// Они стоят выше в списках, поиске, «Собрать программу» и «Похожих». Прежде признаком служила сама картинка, но она появится у всех.
import type { Exercise } from './db';
import list from './known.json';

const KNOWN = new Set<number | string>(list);
export const known = (e: Pick<Exercise, 'name' | 'catalogId'>) => KNOWN.has(e.catalogId ?? e.name);
