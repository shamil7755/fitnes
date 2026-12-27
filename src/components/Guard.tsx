// Предохранитель: сломалась одна часть — остальное приложение работает, а записи можно забрать в файл.
import { Component, useState, type ReactNode } from 'react';
import { saveCopy } from '../data/backup';

export class Guard extends Component<{ children: ReactNode; fallback: (e: Error, again: () => void) => ReactNode }, { e: Error | null }> {
  state = { e: null as Error | null };
  static getDerivedStateFromError = (e: unknown) => ({ e: e instanceof Error ? e : new Error(String(e)) });
  componentDidCatch(e: unknown) { console.error('Экран сломался', e); }
  render() {
    const { e } = this.state;
    return e ? this.props.fallback(e, () => this.setState({ e: null })) : this.props.children;
  }
}

/** Понятное объяснение вместо английского текста ошибки. */
export function explain(e: Error) {
  const all = `${e.name} ${e.message}`;
  if (/dynamically imported|module script|ChunkLoad|Failed to fetch|Load failed|NetworkError/i.test(all)) return 'Не скачалась часть приложения. Проверьте интернет и попробуйте ещё раз.';
  if (/Quota/i.test(all)) return 'На телефоне кончилось место. Освободите память и попробуйте ещё раз.';
  if (/Database|IndexedDB|MissingAPI|InvalidState|OpenFailed|VersionError|UnknownError/i.test(all)) return 'Телефон не дал открыть записи дневника. Закройте приложение совсем и откройте снова. Если не поможет, перезагрузите телефон.';
  return 'Этот экран не открылся. Попробуйте ещё раз.';
}

export function Broken({ error, again, whole }: { error: Error; again: () => void; whole?: boolean }) {
  const [said, say] = useState('');
  return (
    <section className="card broken" role="alert">
      <b>Что-то сломалось</b>
      <div className="muted">{explain(error)}</div>
      <button className="btn" onClick={whole ? () => location.reload() : again}>Попробовать ещё раз</button>
      <button className="btn ghost" onClick={() => void saveCopy().then(say)}>Сохранить записи в файл</button>
      {said && <div role="status">{said}</div>}
      <details className="faint"><summary>Подробности</summary>Версия {__APP_VERSION__}. {error.name}: {error.message.slice(0, 300)}</details>
    </section>
  );
}
