import { createRoot } from 'react-dom/client';
import '@fontsource/manrope/cyrillic-400.css';
import '@fontsource/manrope/cyrillic-600.css';
import '@fontsource/manrope/cyrillic-700.css';
import '@fontsource/manrope/latin-400.css';
import '@fontsource/manrope/latin-600.css';
import '@fontsource/manrope/latin-700.css';
import '@fontsource/unbounded/cyrillic-700.css';
import '@fontsource/unbounded/latin-700.css';
import './styles.css';
import { unlockAudio } from './sound';
import { watchAwake } from './awake';
import { watchScreen } from './screen';
import { App } from './App';
import { Broken, Guard } from './components/Guard';
import { watchUpdates } from './update';
import { warmLater } from './warm';
import { toast } from './toast';
import { db, ensureCatalog, ensureExtra, ensureKegel } from './data/db';
import { getSettings, subscribeSettings, THEMES } from './data/settings';
import { keepWorkout } from './data/workout';

/** Светлый ли фон темы — по яркости цвета. */
const isLight = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 150;
};

const applyTheme = () => {
  const t = THEMES.find((x) => x.id === getSettings().theme) ?? THEMES[0];
  const light = isLight(t.bg);
  document.documentElement.dataset.theme = t.id;
  // Строка состояния iPhone берёт цвет страницы: держим оба признака в согласии с темой.
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t.bg);
  document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', light ? 'light' : 'dark');
  try {
    // Для следующего запуска: index.html ставит тему и цвет ещё до загрузки приложения.
    localStorage.setItem('fitnes.boot', JSON.stringify({ theme: t.id, bg: t.bg, light }));
  } catch {
    /* хранилище недоступно — цвет встанет после загрузки приложения */
  }
};
applyTheme();
unlockAudio();
watchAwake();

watchScreen();
subscribeSettings(applyTheme);

const root = createRoot(document.getElementById('root')!);
/** Не работает всё приложение: вместо него — объяснение и кнопка «Сохранить записи». */
const fatal = (e: Error) => <div className="app"><div className="screen"><div className="top-pad" /><div className="body"><Broken error={e} again={() => {}} whole /></div></div></div>;
root.render(<Guard fallback={fatal}><App /></Guard>);
// Записи не открылись — экраны ждали бы их вечно, поэтому об этом говорим сразу.
db.on('blocked', () => toast('Закройте другие вкладки с дневником', 'Они мешают обновлению.', 'info', 15000, false));
db.open().catch((e: Error) => { console.error('База не открылась', e); root.render(fatal(e)); });
const fill = () => ensureCatalog().then(ensureExtra).then(ensureKegel);
fill().catch((e: Error) => {
  console.error('Каталог упражнений не загрузился', e);
  if (!db.isOpen()) return; // об этом уже сказано на экране
  toast('Упражнения не загрузились', 'Нужен интернет. Появится — загрузятся сами.', 'info', 7000, false);
  window.addEventListener('online', () => void fill().catch(() => {}), { once: true });
});
keepWorkout();
watchUpdates();
warmLater();
