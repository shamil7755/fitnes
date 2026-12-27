import { useState } from 'react';
import { groupById } from '../data/catalog';
import { useSettings } from '../data/settings';
import { BodyMap, PART_NAMES } from './BodyMap';
import { GROUP_SHOTS, PAIR_ASPECT } from './groupShots';

// Фигура с главной, но картинкой: не вращается, мышцы выделены цветом темы. Рисует картинки scripts/body/group-pictures.mjs.
// Если картинка не загрузилась (нет сети), вместо неё — рисованная фигура BodyMap.
const picture = (file: string, theme: string) => `${import.meta.env.BASE_URL}${file}-${theme}.webp`;

/** Картинка группы; category — список категорий: там вместо фигуры может стоять упражнение (move в groupShots.ts). */
export const groupLink = (id: string, theme: string, category?: boolean) => {
  const shot = GROUP_SHOTS[id];
  return picture(category && shot?.move ? `moves/${shot.move}` : `groups/${shot?.muscles.length ? id : 'all'}`, theme);
};
/** Группа мышц; 'all' — «Все упражнения». */
export function GroupPicture({ id, category }: { id: string; category?: boolean }) {
  const { theme } = useSettings(), src = groupLink(id, theme, category);
  const [broken, setBroken] = useState('');
  if (broken === src) return <BodyMap muscles={groupById(id)?.muscles ?? []} size={48} icon />;
  return <img className="group-pic" src={src} alt="" onError={() => setBroken(src)} />;
}

/** Фигура спереди и сзади с любым набором мышц: внизу стопки — фигура без выделения, на ней — по картинке на каждую часть тела. */
export function MusclePair({ muscles, size }: { muscles: string[]; size: number }) {
  const { theme } = useSettings(), parts = [...new Set(muscles)];
  const [broken, setBroken] = useState('');
  if (broken === theme) return <BodyMap muscles={parts} size={size} />;
  const names = parts.map((m) => PART_NAMES[m]?.toLowerCase()).filter(Boolean).join(', ');
  return (
    <div className="muscle-pair" role="img" aria-label={'Фигура спереди и сзади' + (names && `, выделено: ${names}`)} style={{ height: size, width: size * PAIR_ASPECT }}>
      {['body', ...parts].map((m) => <img key={m} src={picture(`pair/${m}`, theme)} alt="" onError={() => setBroken(theme)} />)}
    </div>
  );
}
