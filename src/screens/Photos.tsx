import { useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Photo } from '../data/db';
import { Bar, Icon, useNav } from '../nav';
import { DateInput, useDay } from '../components/DateInput';
import { fullDate } from '../data/dates';
import { drop } from '../data/drop';
import { toast } from '../toast';
import { explain } from '../components/Guard';

/** Уменьшает фото до 1600 px по большей стороне, чтобы не забивать память телефона. */
async function shrink(file: File): Promise<Blob> {
  const img = await createImageBitmap(file);
  const k = Math.min(1, 1600 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  return new Promise((ok) => c.toBlob((b) => ok(b ?? file), 'image/jpeg', 0.85));
}

/** Ссылка на снимок — одна, пока открыто приложение: список прячут и показывают снова, а снимки не моргают. */
const urls = new Map<number, string>();
function urlOf({ id, blob }: Photo) {
  if (!urls.has(id)) urls.set(id, URL.createObjectURL(blob));
  return urls.get(id);
}

function Thumb({ p, picked, onClick }: { p: Photo; picked: boolean; onClick: () => void }) {
  return (
    <button className={'thumb' + (picked ? ' picked' : '')} onClick={onClick} aria-label={`Фото от ${fullDate(p.date)}`}>
      <img src={urlOf(p)} alt="" />
      <span>{fullDate(p.date)}</span>
    </button>
  );
}

function Big({ p }: { p: Photo }) {
  return (
    <figure className="big-photo">
      <img src={urlOf(p)} alt={`Фото от ${fullDate(p.date)}`} />
      <figcaption>{fullDate(p.date)}{p.note ? ` — ${p.note}` : ''}</figcaption>
    </figure>
  );
}

/** Один снимок: заметка и удаление. */
export function PhotoView({ id }: { id: number }) {
  const nav = useNav();
  const p = useLiveQuery(() => db.photos.get(id), [id]);
  if (!p) return <div className="screen"><Bar /></div>;
  const remove = () => { nav.back(); void drop({ photos: [p] }, 'Фото удалено', fullDate(p.date)); };
  return (
    <div className="screen">
      <Bar title={fullDate(p.date)} right={<button className="icon-btn" aria-label="Удалить фото" onClick={remove}><Icon name="trash" /></button>} />
      <div className="body">
        <Big p={p} />
        <label className="field">
          <span className="muted">Заметка</span>
          <input defaultValue={p.note} placeholder="Вес, самочувствие, этап сушки…" onBlur={(e) => db.photos.update(id, { note: e.target.value })} />
        </label>
      </div>
    </div>
  );
}

export function Photos() {
  const nav = useNav();
  const photos = useLiveQuery(() => db.photos.orderBy('date').reverse().toArray());
  const input = useRef<HTMLInputElement>(null);
  const [day, setDay] = useDay();
  const [picked, setPicked] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);

  const add = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    let bad = 0;
    for (const f of Array.from(files)) {
      const blob = await shrink(f).catch(() => null);
      if (!blob) { bad++; continue; }
      try { await db.photos.add({ date: day(), blob, note: '' } as Photo); }
      catch (e) { toast('Фото не сохранилось', explain(e as Error), 'info', 7000, false); break; }
    }
    setBusy(false);
    if (bad) toast(bad > 1 ? `Не открылось снимков: ${bad}` : 'Снимок не открылся', 'Файл повреждён, или такой вид снимков телефон не читает. Попробуйте другой.', 'info', 7000, false);
  };
  const toggle = (id: number) => setPicked((x) => (x.includes(id) ? x.filter((i) => i !== id) : [...x.slice(-1), id]));
  const pair = (photos ?? []).filter((p) => picked.includes(p.id)).sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="screen">
      <Bar title="Мои фото" />
      <div className="body">
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="row-between">
            <span className="muted">Дата снимка</span>
            <DateInput value={day()} onChange={setDay} />
          </div>
          <button className="btn" disabled={busy} onClick={() => input.current?.click()}>
            {busy ? 'Сохраняю…' : 'Добавить фото'}
          </button>
          <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => { add(e.target.files); e.target.value = ''; }} />
          <div className="faint" style={{ fontSize: 12 }}>
            Снимайте в одном месте, при одном свете и в одной позе, лучше утром натощак — тогда изменения видно честно. Фото хранятся только на этом телефоне.
          </div>
        </div>

        {pair.length === 2 && (
          <section aria-label="Сравнение">
            <div className="section-label">До и после</div>
            <div className="compare"><Big p={pair[0]} /><Big p={pair[1]} /></div>
          </section>
        )}

        {photos && photos.length > 0 ? (
          <>
            <div className="section-label">
              {picked.length ? `Выбрано для сравнения: ${picked.length} из 2` : 'Нажмите на фото, чтобы открыть; удерживайте, чтобы выбрать для сравнения'}
            </div>
            <div className="thumbs">
              {photos.map((p) => (
                <LongPress key={p.id} onLong={() => toggle(p.id)}>
                  <Thumb p={p} picked={picked.includes(p.id)} onClick={() => (picked.length ? toggle(p.id) : nav.push({ s: 'photo', id: p.id }))} />
                </LongPress>
              ))}
            </div>
          </>
        ) : (
          <div className="card empty">Пока нет фото. Добавьте первое — через месяц будет с чем сравнить.</div>
        )}
      </div>
    </div>
  );
}

function LongPress({ onLong, children }: { onLong: () => void; children: React.ReactNode }) {
  const t = useRef<number>(0);
  const start = () => (t.current = window.setTimeout(() => { onLong(); navigator.vibrate?.(15); t.current = -1; }, 450));
  const stop = () => t.current > 0 && clearTimeout(t.current);
  return (
    <div onPointerDown={start} onPointerUp={stop} onPointerLeave={stop} onClickCapture={(e) => { if (t.current === -1) { e.stopPropagation(); t.current = 0; } }} onContextMenu={(e) => e.preventDefault()}>
      {children}
    </div>
  );
}
