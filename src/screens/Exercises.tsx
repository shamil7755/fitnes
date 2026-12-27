import { Fragment, memo, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Exercise } from '../data/db';
import { GROUPS, groupById, iconGroup, musclesOf } from '../data/catalog';
import { GroupPicture, MusclePair } from '../body/MusclePicture';
import { moveOf, movePicture } from '../body/moves';
import { stillOf, stillPicture } from '../body/stills';
import { Bar, Icon, useAgain, useNav } from '../nav';
import { click } from '../sound';
import { useSettings } from '../data/settings';
import { TRACKS, trackOf } from '../data/kind';
import { countIn, hints, search, useExercises } from '../data/search';
import { Quick } from '../components/Quick';
import { TourButton } from '../tour/Tour';

/**
 * Поиск упражнений и подсказки под ним. Крестик стирает запрос; клавиатура при этом не прячется и не появляется.
 * id — в какой категории ищем ('all' — везде). Подсказки появляются, когда человек нажал на строку, и меняются с каждой буквой.
 */
export function SearchField({ id = 'all', value, onChange, label = 'Поиск упражнения', className = '', tour }: { id?: string; value: string; onChange: (v: string) => void; label?: string; className?: string; tour?: string }) {
  const all = useExercises(), late = useDeferredValue(value);
  const [open, setOpen] = useState(false);
  const shown = open || !!value;
  const list = useMemo(() => (shown && all ? hints(all, id, late) : []), [shown, all, id, late]);
  const input = useRef<HTMLInputElement>(null), block = useRef<HTMLDivElement>(null);
  // Что не поместилось в три ряда, прячем целиком: важные подсказки идут первыми.
  useLayoutEffect(() => {
    const el = block.current;
    if (!el) return;
    const fit = () => { for (const b of el.children as HTMLCollectionOf<HTMLElement>) b.style.visibility = b.offsetTop - el.offsetTop > el.clientHeight - 10 ? 'hidden' : ''; };
    fit();
    void document.fonts?.ready.then(fit); // шрифт мог догрузиться и сдвинуть ряды
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    return () => watch.disconnect();
  }, [list]);
  return (
    <>
      <div className={'search ' + className}>
        <input ref={input} className="input" type="search" enterKeyHint="search" autoCorrect="off" spellCheck={false} placeholder="Мышца, снаряд или название" aria-label={label} data-tour={tour} value={value}
          onFocus={() => setOpen(true)} onBlur={() => setOpen(false)}
          onChange={(e) => onChange(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
        {value && <button className="search-x" aria-label="Стереть запрос" onMouseDown={(e) => e.preventDefault()} onClick={() => onChange('')}>×</button>}
      </div>
      {list.length > 0 && (
        <div className="hints" ref={block} role="group" aria-label="Подсказки к поиску">
          {/* Нажатие не забирает курсор из строки: клавиатура остаётся, можно дописывать. */}
          {list.map((h) => (
            <button className="hint" key={h.label} onMouseDown={(e) => e.preventDefault()} onClick={() => {
              click('tick');
              onChange(h.q);
              const el = input.current;
              if (el && document.activeElement === el) requestAnimationFrame(() => { el.setSelectionRange(h.q.length, h.q.length); el.scrollLeft = el.scrollWidth; });
            }}>{h.label}</button>
          ))}
        </div>
      )}
    </>
  );
}

export function Groups() {
  const nav = useNav();
  const all = useExercises();
  const counts = useMemo(() => all && { total: countIn(all, 'all'), by: new Map(GROUPS.map((g) => [g.id, countIn(all, g.id)])) }, [all]);
  const body = useRef<HTMLDivElement>(null);
  const [q, setQ] = useState('');
  const late = useDeferredValue(q); // буквы появляются сразу, а список догоняет
  const found = !!q.trim() && !!late.trim();
  useAgain(() => setQ(''));
  const type = (v: string) => {
    setQ(v);
    // Список показать с начала, а строку поиска не сдвинуть: она могла уже держаться у верхнего края.
    const el = body.current!;
    el.parentElement!.scrollTop += el.getBoundingClientRect().top - el.firstElementChild!.getBoundingClientRect().top;
  };
  return (
    <div className="screen">
      <div className="top-pad" />
      <div className="row-between" style={{ paddingRight: 8 }}>
        <div className="title-row"><h1 className="big-title">Упражнения</h1><TourButton id="exercises" /></div>
        <button className="icon-btn" data-tour="ex-add" aria-label="Своё упражнение" onClick={() => nav.push({ s: 'exerciseEdit' })}>
          <Icon name="plus" />
        </button>
      </div>
      <div className="body" ref={body}>
        <SearchField className="top" tour="ex-search" label="Поиск по всем упражнениям" value={q} onChange={type} />
        {found && <Found id="all" q={late} />}
        {!found && <Quick />}
        {/* Категории не рисуются заново на каждую букву запроса. */}
        <div className="card flush list" data-tour="ex-list" hidden={found}>{useMemo(() => <>
          <button className="item" data-tour="ex-all" onClick={() => nav.push({ s: 'group', id: 'all' })}>
            <GroupPicture id="all" category />
            <span className="grow">Все упражнения</span>
            <span className="faint">{counts?.total || ''}</span>
            <span className="chev"><Icon name="chev" size={18} /></span>
          </button>
          {GROUPS.map((g) => (
            <button className="item" key={g.id} onClick={() => nav.push({ s: 'group', id: g.id })}>
              <GroupPicture id={g.id} category />
              <span className="grow">{g.name}</span>
              <span className="faint">{counts?.by.get(g.id) || ''}</span>
              <span className="chev"><Icon name="chev" size={18} /></span>
            </button>
          ))}
        </>, [counts, nav])}</div>
      </div>
    </div>
  );
}

const PAGE = 60;

/** Готовая картинка упражнения: у анимации — её первый кадр, у остальных — рисунок без движения. */
const pictureOf = (ex: Exercise, theme: string) => {
  const move = moveOf(ex), still = stillOf(ex);
  return move ? movePicture(move, theme) : still && stillPicture(still, theme);
};
/** Картинка упражнения в списке; пока её нет — картинка главной группы мышц. */
export function ExercisePicture({ ex }: { ex: Exercise }) {
  const { theme } = useSettings(), src = pictureOf(ex, theme);
  const [broken, setBroken] = useState(false);
  return (
    <span className="ex-pic">
      {src && !broken ? <img src={src} alt="" onError={() => setBroken(true)} /> : <GroupPicture id={iconGroup(ex.groups)} />}
    </span>
  );
}
/** Если в списке есть картинка, место под неё одинаковое у всех строк — названия стоят ровно. */
export const listClass = (list: Exercise[]) => 'card flush list' + (list.some((e) => moveOf(e) || stillOf(e)) ? ' pics' : '');

/** Строка списка: пока набирают запрос, строки, которые остались, не рисуются заново. */
const Row = memo(function Row({ e, as }: { e: Exercise; as?: string }) {
  const nav = useNav();
  return (
    <button className="item" onClick={() => nav.push({ s: 'exercise', id: e.id })}>
      <ExercisePicture ex={e} />
      <span className="grow">
        {e.name}
        <div className="sub">{e.equipment}</div>
        {as && <div className="sub">Также называют: {as}</div>}
      </span>
      <span className="chev"><Icon name="chev" size={18} /></span>
    </button>
  );
});

/** Упражнения категории id ('all' — все) по запросу q: популярные — над чертой, за ними остальные, порциями. */
const Found = memo(function Found({ id, q }: { id: string; q: string }) {
  const all = useExercises();
  const { top, rest, as, near } = useMemo(() => search(all ?? [], id, q), [all, id, q]);
  const [more, setMore] = useState({ q, limit: PAGE });
  // Сначала то, что помещается на экран, остальные строки следом: телефон не рисует их все на каждую букву запроса.
  const [full, setFull] = useState<string | null>(null);
  useEffect(() => { const t = setTimeout(() => setFull(q), q ? 250 : 0); return () => clearTimeout(t); }, [q]);
  const limit = full !== q ? 12 : more.q === q ? more.limit : PAGE;
  const pop = top.slice(0, limit), list = rest.slice(0, Math.max(0, limit - top.length));
  const left = top.length + rest.length - pop.length - list.length;
  const firstHelper = id === 'all' ? -1 : list.findIndex((e) => e.groups[0] !== id);
  return (
    <>
      {all && top.length + rest.length === 0 && (
        <div className="card empty">
          {q.trim() ? 'Ничего не нашлось. Попробуйте другое слово или добавьте своё упражнение через «+».' : 'В этой группе пока нет упражнений. Нажмите «+», чтобы добавить своё.'}
        </div>
      )}
      {near && top.length + rest.length > 0 && <div className="sect-label">Точного совпадения нет, вот похожие</div>}
      {pop.length > 0 && (
        <>
          <div className="sect-label">Популярные</div>
          <div className={listClass(pop)} data-tour="gr-pop">
            {pop.map((e) => <Row key={e.id} e={e} as={as.get(e.id)} />)}
          </div>
        </>
      )}
      {pop.length > 0 && list.length > 0 && <div className="divider"><span>Остальные упражнения</span></div>}
      {list.length > 0 && (
        <div className={listClass(list)} data-tour="gr-rest">
          {list.map((e, i) => (
            <Fragment key={e.id}>
            {i === firstHelper && <div className="date-head" style={{ borderTop: i ? '1px solid var(--line)' : 0 }}>Также задействуют: {groupById(id)?.name.toLowerCase()}</div>}
            <Row e={e} as={as.get(e.id)} />
            </Fragment>
          ))}
        </div>
      )}
      {left > 0 && (
        <button className="btn ghost" onClick={() => setMore({ q, limit: limit + PAGE * 2 })}>
          Показать ещё ({left})
        </button>
      )}
    </>
  );
});

export function GroupList({ id }: { id: string }) {
  const nav = useNav();
  const [q, setQ] = useState('');
  const late = useDeferredValue(q);
  return (
    <div className="screen">
      <Bar className="bar-ex" title={id === 'all' ? 'Все упражнения' : groupById(id)?.name} right={<><TourButton id="group" /><button className="icon-btn" data-tour="gr-add" aria-label="Добавить упражнение" onClick={() => nav.push({ s: 'exerciseEdit', group: id === 'all' ? undefined : id })}><Icon name="plus" /></button></>} />
      <div className="body">
        <SearchField id={id} tour="gr-search" value={q} onChange={setQ} />
        <Found id={id} q={late} />
      </div>
    </div>
  );
}

/** Своё упражнение: новое или правка. Мышцы стоят первыми — по ним считается нагрузка, остальное можно не заполнять. */
export function ExerciseEdit({ id, group }: { id?: number; group?: string }) {
  const ex = useLiveQuery(async () => (id === undefined ? null : ((await db.exercises.get(id)) ?? null)), [id]);
  return (
    <div className="screen">
      <Bar title={id === undefined ? 'Новое упражнение' : 'Своё упражнение'} />
      {ex !== undefined && <ExerciseForm ex={ex ?? undefined} group={group} />}
    </div>
  );
}
const same = (s: string) => s.trim().toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ');
function ExerciseForm({ ex, group }: { ex?: Exercise; group?: string }) {
  const nav = useNav(), all = useExercises(), busy = useRef(false);
  const [name, setName] = useState(ex?.name ?? ''), [groups, setGroups] = useState<string[]>(ex?.groups ?? (group ? [group] : []));
  const [equipment, setEquipment] = useState(ex?.equipment ?? ''), [howTo, setHowTo] = useState(ex?.howTo ?? ''), [track, setTrack] = useState(ex?.track);
  const by = track ?? trackOf({ name, groups, equipment, howTo }), twin = all?.find((e) => e.id !== ex?.id && same(e.name) === same(name)), ok = !!name.trim() && groups.length > 0;
  const toggle = (g: string) => { click('tick'); setGroups(groups.includes(g) ? groups.filter((x) => x !== g) : [...groups, g]); };
  const save = async () => {
    if (!ok || busy.current) return;
    busy.current = true; // нажали дважды — упражнение всё равно одно
    const row = { name: name.trim(), groups, equipment: equipment.trim(), howTo: howTo.trim() };
    click('tap');
    if (ex) { await db.exercises.update(ex.id, { ...row, track }); nav.back(); } else nav.replace({ s: 'exercise', id: (await db.exercises.add({ ...row, ...(track ? { track } : {}), custom: true } as never)) as number });
  };
  return (
    <div className="body">
      <label className="field">
        <span>Название</span>
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Например, жим гантелей сидя" />
      </label>
      {twin && (
        <div className="row-between" style={{ margin: '-10px 4px -8px', alignItems: 'center' }}>
          <span className="muted" style={{ fontSize: 14 }}>Такое упражнение уже есть.</span>
          <button className="link" onClick={() => nav.replace({ s: 'exercise', id: twin.id })}>Открыть</button>
        </div>
      )}
      <div className="field">
        <span>Мышцы. Первой выберите главную</span>
        <div className="chips">
          {GROUPS.map((g) => (
            <button key={g.id} className="chip" aria-pressed={groups.includes(g.id)} onClick={() => toggle(g.id)}>
              {g.name}{groups.length > 1 && groups[0] === g.id ? ' · главная' : ''}
            </button>
          ))}
        </div>
      </div>
      <MusclePair muscles={musclesOf(groups)} size={180} />
      <details className="card how ex-more" open={!!ex}>
        <summary>Ещё: снаряд, что записывать, описание</summary>
        <label className="field">
          <span>Снаряд</span>
          <input className="input" value={equipment} onChange={(e) => setEquipment(e.target.value)} placeholder="Штанга, гантели, тренажёр…" />
        </label>
        <div className="field">
          <span>Что записывать в подходе</span>
          <div className="seg">{TRACKS.map(([t, title]) => <button key={t} aria-pressed={t === by} onClick={() => (click('tick'), setTrack(t))}>{title}</button>)}</div>
        </div>
        <label className="field">
          <span>Описание</span>
          <textarea className="input" rows={4} value={howTo} onChange={(e) => setHowTo(e.target.value)} placeholder="Как выполнять, настройки тренажёра" />
        </label>
      </details>
      <button className="btn" onClick={() => void save()} disabled={!ok}>{ex ? 'Сохранить' : 'Сохранить упражнение'}</button>
    </div>
  );
}

