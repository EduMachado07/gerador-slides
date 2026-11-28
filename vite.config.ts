/// <reference types="vitest/config" />
import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';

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

export default defineConfig({
  base: './',
  plugins: [htmlPartials()],
  build: {
    outDir: 'dist',
    assetsInlineLimit: 0,
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
    coverage: {
      provider: 'v8',
      include: ['src/core/**'],
      reporter: ['text-summary', 'text'],
    },
  },
});
