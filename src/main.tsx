import { createRoot } from 'react-dom/client';
import '@fontsource/manrope/cyrillic-400.css';
import '@fontsource/manrope/cyrillic-600.css';
import '@fontsource/manrope/cyrillic-700.css';
import '@fontsource/manrope/latin-400.css';
import '@fontsource/manrope/latin-700.css';
import '@fontsource/unbounded/cyrillic-700.css';
import '@fontsource/unbounded/latin-700.css';
import './styles.css';
import { unlockAudio } from './sound';
import { watchAwake } from './awake';
import { watchScreen } from './screen';
import { App } from './App';
import { ensureCatalog, ensureExtra, ensureKegel } from './data/db';
import { getSettings, subscribeSettings, THEMES } from './data/settings';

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

createRoot(document.getElementById('root')!).render(<App />);
ensureCatalog()
  .then(ensureExtra)
  .then(ensureKegel)
  .catch((e) => console.error('Каталог упражнений не загрузился', e));

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
