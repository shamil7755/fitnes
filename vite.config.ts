import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import pkg from './package.json';
import { offline, onlyOwn } from './scripts/offline.mjs';

const { version } = pkg;
const built = new Date().toISOString();

/** version.json рядом с приложением — по нему приложение узнаёт, что на сайте уже новая версия. */
const versionFile = (): Plugin => ({
  name: 'version-file',
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version, built }) });
  },
});

export default defineConfig({
  base: './',
  plugins: [react(), versionFile(), onlyOwn(), offline(built)],
  define: { __APP_VERSION__: JSON.stringify(version), __BUILD_TIME__: JSON.stringify(built) },
  server: { port: 5180 },
});
