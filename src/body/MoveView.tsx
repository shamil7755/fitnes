import { useEffect, useRef, useState } from 'react';
import { Icon } from '../nav';
import { useSettings } from '../data/settings';
import { loadMove, movePicture, type MoveInfo } from './moves';
import type { Move, Stage } from './stage';

/** Какие отрезки времени закрывает подпись: соседние фазы — один отрезок; цикл может начинаться посреди него, а повторов в цикле бывает два. */
function spans({ phases, duration }: Move, own: string[]) {
  const out: [number, number][] = [];
  for (const p of phases) {
    if (!own.includes(p.id)) continue;
    const last = out[out.length - 1];
    if (last && Math.abs(last[1] - p.from) < 1e-3) last[1] = p.to; else out.push([p.from, p.to]);
  }
  // конец цикла и его начало — один и тот же отрезок
  const last = out[out.length - 1];
  if (out.length > 1 && out[0][0] < 1e-3 && Math.abs(last[1] - duration) < 1e-3) { out[0][0] = last[0] - duration; last[1] += out[0][1]; }
  return out;
}

/** Подписи под показом заполняются вслед за движением: пройденные — целиком, следующие — пустые. */
function follow(info: MoveInfo, move: Move, bars: (HTMLElement | null)[]) {
  const all = info.beats.map((b) => spans(move, b.phases));
  return (t: number) => {
    const find = (list: [number, number][]) => list.find(([from, to]) => t >= from && t < to), now = all.findIndex(find);
    bars.forEach((el, i) => {
      if (!el) return;
      const at = find(all[i]), k = at ? (t - at[0]) / (at[1] - at[0]) : i < now ? 1 : 0;
      el.style.setProperty('--k', String(k));
      el.classList.toggle('on', !!at);
    });
  };
}

/**
 * Показ упражнения: движение по кругу, пауза, замедление, ракурсы. Пока фигура грузится, видна картинка из списка.
 * onPlay — фигура впервые пошла, onFail — показ не загрузился.
 */
export function MoveView({ info, onPlay, onFail }: { info: MoveInfo; onPlay?: () => void; onFail?: () => void }) {
  const { theme } = useSettings();
  const box = useRef<HTMLDivElement>(null), stage = useRef<Stage | null>(null), bars = useRef<(HTMLDivElement | null)[]>([]);
  const [state, setState] = useState<'load' | 'ok' | 'fail'>('load');
  const [playing, setPlaying] = useState(true);
  const [slow, setSlow] = useState(false);
  const [view, setView] = useState(0);
  const on = useRef({ onPlay, onFail });
  on.current = { onPlay, onFail };

  useEffect(() => {
    let dead = false, moving = false;
    // Трёхмерная часть большая, поэтому загружается только при открытии окна.
    Promise.all([loadMove(info), import('./stage')]).then(([move, { createStage }]) => {
      if (dead) return;
      const mark = follow(info, move, bars.current), onTime = (t: number) => { mark(t); if (!moving) { moving = true; on.current.onPlay?.(); } };
      const s = createStage(box.current!, move, { view: info.views[0].view, onTime });
      stage.current = s;
      return s.ready.then(() => { if (!dead) { setState('ok'); s.play(); } });
    }).catch((e) => { console.error('Показ упражнения не загрузился', e); if (!dead) { setState('fail'); on.current.onFail?.(); } });
    return () => { dead = true; stage.current?.dispose(); stage.current = null; };
  }, [info]);

  const toggle = () => { if (playing) stage.current?.pause(); else stage.current?.play(); setPlaying(!playing); };
  const pace = () => { stage.current?.speed(slow ? 1 : 0.4); setSlow(!slow); };
  const turn = (i: number) => { stage.current?.look(info.views[i].view); setView(i); };

  return (
    <div className={`move ${state}`}>
      <div className="move-stage">
        <img src={movePicture(info, theme)} alt={info.alt} />
        <div className="move-3d" ref={box} />
      </div>
      {/* Кнопки под кадром, а не поверх: иначе они закрывают низ тренажёра. */}
      <div className="move-bar">
        {state === 'load' && <div className="move-load" role="status">Загружаю анимацию…</div>}
        {state === 'ok' && (
          <div className="move-keys">
            <button aria-label={playing ? 'Пауза' : 'Продолжить'} onClick={toggle}><Icon name={playing ? 'pause' : 'play'} size={20} /></button>
            <button className="wide" aria-pressed={slow} onClick={pace}>Медленно</button>
          </div>
        )}
        <div className="move-works">
          <span className="main">{info.works[0]}</span>
          <span>{info.works[1]}</span>
        </div>
      </div>
      {state === 'fail' ? (
        <div className="muted" style={{ fontSize: 14 }}>Анимация не загрузилась. Проверьте интернет и откройте окно ещё раз.</div>
      ) : (
        <>
          <div className="move-beats">
            {info.beats.map((b, i) => <div key={b.text} ref={(el) => { bars.current[i] = el; }}>{b.text}</div>)}
          </div>
          <div className="seg">
            {info.views.map((v, i) => <button key={v.name} aria-pressed={i === view} disabled={state !== 'ok'} onClick={() => turn(i)}>{v.name}</button>)}
          </div>
        </>
      )}
    </div>
  );
}
