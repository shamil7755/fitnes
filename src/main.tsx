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
import { watchScreen } from './screen';
import { App } from './App';
import { ensureCatalog, ensureExtra } from './data/db';
import { getSettings, subscribeSettings, THEMES } from './data/settings';

const applyTheme = () => {
  const t = THEMES.find((x) => x.id === getSettings().theme) ?? THEMES[0];
  document.documentElement.dataset.theme = t.id;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t.bg);
};
applyTheme();
unlockAudio();

watchScreen();
subscribeSettings(applyTheme);

createRoot(document.getElementById('root')!).render(<App />);
ensureCatalog()
  .then(ensureExtra)
  .catch((e) => console.error('Каталог упражнений не загрузился', e));

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
