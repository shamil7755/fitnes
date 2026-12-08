import { useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Photo } from '../data/db';
import { Bar, Icon } from '../nav';
import { shortDate, today } from '../data/dates';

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

function useUrl(blob?: Blob) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!blob) return;
    const u = URL.createObjectURL(blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);
  return url;
}

function Thumb({ p, picked, onClick }: { p: Photo; picked: boolean; onClick: () => void }) {
  const url = useUrl(p.blob);
  return (
    <button className={'thumb' + (picked ? ' picked' : '')} onClick={onClick} aria-label={`Фото от ${shortDate(p.date)}`}>
      {url && <img src={url} alt="" />}
      <span>{shortDate(p.date)}</span>
    </button>
  );
}

function Big({ p }: { p: Photo }) {
  const url = useUrl(p.blob);
  return (
    <figure className="big-photo">
      {url && <img src={url} alt={`Фото от ${shortDate(p.date)}`} />}
      <figcaption>{shortDate(p.date)}{p.note ? ` — ${p.note}` : ''}</figcaption>
    </figure>
  );
}

export function Photos() {
  const photos = useLiveQuery(() => db.photos.orderBy('date').reverse().toArray());
  const input = useRef<HTMLInputElement>(null);
  const [date, setDate] = useState(today());
  const [picked, setPicked] = useState<number[]>([]);
  const [open, setOpen] = useState<Photo | null>(null);
  const [busy, setBusy] = useState(false);

  const add = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    for (const f of Array.from(files)) await db.photos.add({ date, blob: await shrink(f), note: '' } as Photo);
    setBusy(false);
  };
  const toggle = (id: number) => setPicked((x) => (x.includes(id) ? x.filter((i) => i !== id) : [...x.slice(-1), id]));
  const pair = (photos ?? []).filter((p) => picked.includes(p.id)).sort((a, b) => a.date.localeCompare(b.date));

  if (open)
    return (
      <div className="screen">
        <header className="bar">
          <div className="side"><button className="link" onClick={() => setOpen(null)}><Icon name="back" size={20} />Фото</button></div>
          <div className="title">{shortDate(open.date)}</div>
          <div className="side right">
            <button className="icon-btn" aria-label="Удалить фото" onClick={async () => { if (confirm('Удалить это фото?')) { await db.photos.delete(open.id); setOpen(null); } }}>
              <Icon name="trash" />
            </button>
          </div>
        </header>
        <div className="body">
          <Big p={open} />
          <label className="field">
            <span className="muted">Заметка</span>
            <input defaultValue={open.note} placeholder="Вес, самочувствие, этап сушки…" onBlur={(e) => db.photos.update(open.id, { note: e.target.value })} />
          </label>
        </div>
      </div>
    );

  return (
    <div className="screen">
      <Bar title="Мои фото" backLabel="Ещё" />
      <div className="body">
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="row-between">
            <span className="muted">Дата снимка</span>
            <input type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value || today())} />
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
                  <Thumb p={p} picked={picked.includes(p.id)} onClick={() => (picked.length ? toggle(p.id) : setOpen(p))} />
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
