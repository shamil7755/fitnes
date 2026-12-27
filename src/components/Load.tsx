// Нагрузка на мышцы: подходы, вес или проценты. Один и тот же переключатель на Главной (за 7 дней) и в итогах дня.
import { groupShort } from '../data/catalog';
import type { Load } from '../data/history';
import { signed } from '../data/say';
import { fmt, setSettings, toMass, useSettings } from '../data/settings';
import { click } from '../sound';
import './load.css';

const VIEWS = [['sets', 'Подходы'], ['kg', 'Вес'], ['part', 'Проценты']] as const;
/** Где на полоске черта «обычная неделя», %: справа остаётся место для недели потяжелее. */
const USUAL = 62;

/** week — за неделю: у подходов рамка-ориентир, у веса — сравнение с обычной неделей каждой мышцы (usual, кг). weighed — вес тела записан в замерах. */
export function LoadView({ list, week, usual, weighed }: { list: Load[]; week?: boolean; usual?: Map<string, number>; weighed: boolean }) {
  const s = useSettings(), heavy = list.some((r) => r.kg >= 1), view = s.loadView === 'kg' && !heavy ? 'sets' : s.loadView, vs = view === 'kg' && !!usual?.size;
  const total = list.reduce((n, r) => n + r.sets, 0) || 1, most = Math.max(...list.map((r) => r.sets)) || 1, mostKg = Math.max(...list.map((r) => r.kg)) || 1, top = week ? Math.max(24, most) : most;
  // Подсказки о весе — только когда к ним есть повод.
  const pale = vs && list.some((r) => r.kg >= 1 && !usual!.get(r.group)), bare = !weighed && list.some((r) => r.sets > 0 && r.kg < 1);
  const weight = [`Сколько ${s.mass === 'kg' ? 'килограммов' : 'фунтов'} пришлось на мышцу: вес подхода делится между главной и помогающими.`,
    week && (vs ? `Черта — ваша обычная неделя${pale ? ', бледная полоска — раньше мышца не работала' : ''}.` : 'Через неделю будет видно, больше это обычного или меньше.'),
    bare && 'Чтобы учесть подтягивания и отжимания, запишите вес тела в замерах.'];
  const about = {
    sets: `${week ? 'Рамка — ориентир для роста, 10–20 подходов. ' : ''}Главной мышце засчитан целый подход, помогающей — половина.`,
    kg: weight.filter(Boolean).join(' '),
    part: 'Какая доля всех подходов досталась мышце.',
  }[view].replace(/ —/g, '\u00a0—');
  const rows = view === 'kg' ? [...list].sort((a, b) => b.kg - a.kg || b.sets - a.sets) : list;
  return (
    <>
      <div className="seg load-seg" role="group" aria-label="Чем мерить нагрузку">
        {VIEWS.filter(([id]) => id !== 'kg' || heavy).map(([id, name]) => <button key={id} aria-pressed={view === id} onClick={() => (click('tick'), setSettings({ loadView: id }))}>{name}</button>)}
      </div>
      <div className="muted load-about">{about}</div>
      <div className={'load-rows' + (vs ? ' vs' : '')}>
        {rows.map((r) => {
          const was = vs ? (usual!.get(r.group) ?? 0) : 0, none = view === 'kg' ? r.kg < 1 : !r.sets;
          const width = view === 'sets' ? (r.sets / top) * 100 : view === 'part' ? (r.sets / most) * 100 : !vs ? (r.kg / mostKg) * 100 : was ? Math.min(100, (r.kg / was) * USUAL) : 100;
          const n = view === 'sets' ? fmt(r.sets) : view === 'part' ? `${Math.round((r.sets / total) * 100)} %` : none ? (r.sets ? '—' : '0') : fmt(toMass(r.kg, s), 0);
          const more = was && !none ? Math.round((r.kg / was - 1) * 100) : undefined;
          return [
            <span key={r.group} className={none ? 'none' : ''}>{groupShort(r.group)}</span>,
            <span key={r.group + '-b'} className="b" aria-hidden="true">
              {!none && <i className={vs && !was ? 'new' : ''} style={{ width: `${width}%` }} />}
              {week && view === 'sets' && <u style={{ left: `${(10 / top) * 100}%`, width: `${(10 / top) * 100}%` }} />}
              {was > 0 && <u className="mark" style={{ left: `${USUAL}%` }} />}
            </span>,
            <b key={r.group + '-n'} className={none ? 'none' : ''}>{n}</b>,
            vs && <small key={r.group + '-d'} className={more! > 0 ? 'up' : ''}>{more === undefined ? '' : `${signed(Math.min(999, more), 0).replace('-', '−')} %`}</small>,
          ];
        })}
      </div>
    </>
  );
}
