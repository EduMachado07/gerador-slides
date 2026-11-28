/// <reference types="vitest/config" />
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * Partes do HTML: `<!-- parte: src/ui/views/x.html -->` no index.html vira o conteúdo do arquivo.
 * Motivo: cada arquivo de código-fonte fica com 600 linhas ou menos (regra 12).
 */
function htmlPartials(): Plugin {
  const re = /<!-- parte: (\S+) -->/g;
  return {
    name: 'html-partials',
    transformIndexHtml: {
      order: 'pre',
      handler: (html) => html.replace(re, (_, file: string) => fs.readFileSync(path.resolve(file), 'utf8').replace(/\n$/, '')),
    },
    handleHotUpdate({ file, server }) {
      if (file.endsWith('.html') && file.includes(path.join('src', 'ui', 'views'))) server.ws.send({ type: 'full-reload' });
    },
  };
}

/**
 * Service worker do build: gera `dist/sw.js` a partir de `src/pwa/sw.js`.
 * - ESSENCIAIS recebe todos os arquivos do site (fontes, miniaturas, ícones, bundle). O app abre offline depois da primeira visita.
 * - VERSAO recebe um hash do conteúdo. Cada publicação com mudança gera o aviso "Nova versão disponível".
 */
function serviceWorker(): Plugin {
  let outDir = 'dist';
  const list = (dir: string): string[] => fs.readdirSync(dir, { withFileTypes: true })
    .flatMap((e) => (e.isDirectory() ? list(path.join(dir, e.name)) : [path.join(dir, e.name)]));
  return {
    name: 'service-worker',
    apply: 'build',
    configResolved(c) { outDir = path.resolve(c.root, c.build.outDir); },
    closeBundle() {
      const files = list(outDir).map((f) => path.relative(outDir, f).split(path.sep).join('/')).filter((f) => f !== 'sw.js').sort();
      const hash = crypto.createHash('sha256');
      for (const f of files) hash.update(f).update(fs.readFileSync(path.join(outDir, f)));
      const sw = fs.readFileSync(path.resolve('src/pwa/sw.js'), 'utf8')
        .replace("'__VERSAO__'", JSON.stringify(hash.digest('hex').slice(0, 12)))
        .replace('/* __ARQUIVOS__ */', files.map((f) => JSON.stringify('./' + f)).join(', '));
      fs.writeFileSync(path.join(outDir, 'sw.js'), sw);
    },
  };
}

export default defineConfig({
  base: './',
  // Etapa 4 (D-053): React e Tailwind só na interface nova (src/app/).
  plugins: [htmlPartials(), react(), tailwindcss(), serviceWorker()],
  build: {
    outDir: 'dist',
    assetsInlineLimit: 0,
  },
  // Etapa 3: o worker da geração é um módulo ES (export/genWorker.js).
  worker: { format: 'es' },
  test: {
    // Etapa 4: testes de componente (T4.01) em tests/component/, com jsdom (comentário @vitest-environment no arquivo).
    include: ['tests/unit/**/*.test.ts', 'tests/component/**/*.test.tsx'],
    environment: 'node',
    setupFiles: ['tests/component/setup.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/core/**'],
      reporter: ['text-summary', 'text'],
      // Critério 5.3: cobertura de linhas de src/core de 80% ou mais.
      thresholds: { lines: 80 },
    },
  },
});
