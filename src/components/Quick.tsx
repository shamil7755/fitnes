import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Exercise } from '../data/db';
import { useExercises } from '../data/search';
import { click } from '../sound';
import { Icon, useNav } from '../nav';
import { ExercisePicture } from '../screens/Exercises';

const MANY = 12;

/** Звезда в карточке: упражнение в «Избранном» или нет. */
export function FavButton({ ex }: { ex: Exercise }) {
  const on = !!ex.fav;
  return (
    <button className={'icon-btn star' + (on ? ' on' : '')} data-tour="card-star" aria-label="В избранном" aria-pressed={on}
      onClick={() => (click('tap'), void db.exercises.update(ex.id, { fav: on ? undefined : Date.now() }))}>
      <Icon name="star" size={22} />
    </button>
  );
}

/** Полоска «Недавние / Избранное» над списком упражнений. onPick — что делать с выбранным; по умолчанию открыть карточку. */
export function Quick({ onPick }: { onPick?: (id: number) => void }) {
  const nav = useNav(), all = useExercises();
  const [tab, setTab] = useState<'recent' | 'fav' | null>(null);
  // Последние разные упражнения: сначала самый свежий день, внутри дня — последний подход.
  const ids = useLiveQuery(async () => {
    const last = await db.sets.orderBy('date').reverse().limit(600).toArray();
    return [...new Set(last.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt).map((x) => x.exerciseId))].slice(0, MANY);
  });
  if (!all || !ids) return null;
  const by = new Map(all.map((e) => [e.id, e]));
  const recent = ids.flatMap((i) => by.get(i) ?? []), fav = all.filter((e) => e.fav).sort((a, b) => b.fav! - a.fav!);
  if (!recent.length && !fav.length) return null;
  const now = tab ?? (recent.length ? 'recent' : 'fav'), list = now === 'recent' ? recent : fav;
  return (
    <section className="quick" data-tour="ex-quick" aria-label="Недавние и избранные упражнения">
      <div className="seg">
        <button aria-pressed={now === 'recent'} onClick={() => (click('tick'), setTab('recent'))}>Недавние</button>
        <button aria-pressed={now === 'fav'} onClick={() => (click('tick'), setTab('fav'))}>Избранное</button>
      </div>
      {list.length ? (
        <div className="quick-row" key={now} data-noswipe>
          {list.map((e) => (
            <button className="quick-ex" key={e.id} onClick={() => (onPick ? onPick(e.id) : nav.push({ s: 'exercise', id: e.id }))}>
              <ExercisePicture ex={e} />
              <span>{e.name}</span>
            </button>
          ))}
        </div>
      ) : <div className="muted quick-none">{now === 'fav' ? 'Нажмите на звезду в карточке упражнения, и оно появится здесь.' : 'Здесь появятся упражнения, которые вы делали.'}</div>}
    </section>
  );
}
