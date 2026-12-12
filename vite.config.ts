import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import {createHash} from 'crypto';
import fs from 'fs';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';

/** Grava no sw.js a lista dos arquivos do build (para abrir offline, inclusive o Modo Palco). */
function precacheDoServiceWorker(): Plugin {
  return {
    name: 'precache-sw',
    apply: 'build',
    writeBundle(options, bundle) {
      const arquivo = path.join(options.dir!, 'sw.js');
      const lista = Object.keys(bundle).filter((f) => f.startsWith('assets/')).map((f) => '/' + f).sort();
      const versao = createHash('sha1').update(lista.join()).digest('hex').slice(0, 8);
      const sw = fs.readFileSync(arquivo, 'utf8')
        .replace('const PRECACHE = [];', `const PRECACHE = ${JSON.stringify(lista)};`)
        .replace("'tp-flame-cache-v3'", `'tp-flame-cache-${versao}'`);
      fs.writeFileSync(arquivo, sw);
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), precacheDoServiceWorker()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      rollupOptions: {
        output: {
          // Firebase e React mudam pouco: em pacotes próprios, continuam no cache entre deploys.
          manualChunks: (id: string) =>
            /node_modules[\\/](@firebase|firebase)[\\/]/.test(id) ? 'firebase'
            : /node_modules[\\/](react|react-dom|scheduler)[\\/]/.test(id) ? 'react'
            : undefined,
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
