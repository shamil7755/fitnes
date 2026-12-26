// Карточка упражнения во время тренировки: которое по счёту, сколько подходов сделано и что дальше.
import { useNav } from '../nav';
import { click } from '../sound';
import { today } from '../data/dates';
import { finishWorkout, nextTask, useTasks, useWorkout, type Task } from '../data/workout';

/** Кружки подходов: закрашенные — сделаны. */
export function Dots({ done, need }: Pick<Task, 'done' | 'need'>) {
  const all = Math.max(done, need);
  return (
    <span className="set-dots" role="img" aria-label={`Сделано подходов: ${done} из ${need}`}>
      {all <= 8 && Array.from({ length: all }, (_, i) => <i key={i} className={i < done ? 'on' : ''} />)}
      <span aria-hidden="true">{done >= need ? (done > need ? `${done} подх.` : 'готово') : `${done} из ${need}`}</span>
    </span>
  );
}

export function WorkoutStrip({ dayId, itemId }: { dayId?: number; itemId?: number }) {
  const nav = useNav(), w = useWorkout(), on = !!w && w.dayId === dayId;
  const tasks = useTasks(on ? dayId : undefined);
  if (!on || !tasks) return null;
  const i = tasks.findIndex((t) => t.it.id === itemId), me = tasks[i];
  if (!me) return null;
  const next = nextTask(tasks, i), ready = me.done >= me.need;
  const finish = async () => { if (await finishWorkout()) nav.replace({ s: 'resultDay', date: today() }); else nav.back(); };
  return (
    <section className={'card work-strip' + (ready ? ' ready' : '')} aria-label="Ход тренировки">
      <div className="row-between">
        <span className="muted" style={{ fontSize: 13 }}>Упражнение {i + 1} из {tasks.length}</span>
        <Dots done={me.done} need={me.need} />
      </div>
      {me.it.plan && <div style={{ fontSize: 14 }}>{me.it.plan}</div>}
      {next?.ex ? (
        <button className={'btn' + (ready ? '' : ' ghost')} onClick={() => (click('tap'), nav.replace({ s: 'exercise', id: next.ex!.id, dayId, itemId: next.it.id }))}>
          <span className="cut">Дальше: {next.ex.name}</span>
        </button>
      ) : ready ? (
        <button className="btn" onClick={finish}>Завершить тренировку</button>
      ) : (
        <div className="faint" style={{ fontSize: 13 }}>Это последнее упражнение.</div>
      )}
    </section>
  );
}
