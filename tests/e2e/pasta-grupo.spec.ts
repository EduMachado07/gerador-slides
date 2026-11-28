// T2.04 — gravar e ler músicas na pasta do grupo (1 `<id>.json` por música).
// O seletor de pasta do Windows não abre no teste: `showDirectoryPicker` devolve uma pasta do OPFS, com a mesma API de arquivos.
import { expect, test, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { APP_URL, TARGET } from './helpers/targets';
import { FIXTURES, importFiles, openApp, waitSaved } from './helpers/app';

test.skip(TARGET === 'v51', 'A pasta do grupo é nova na Etapa 2.');

async function usePastaOpfs(page: Page) {
  await page.addInitScript(() => {
    (window as any).showDirectoryPicker = async () => {
      const root = await navigator.storage.getDirectory();
      return root.getDirectoryHandle('Biblioteca do grupo', { create: true });
    };
  });
}

/** Lista os arquivos da pasta do grupo e lê os `.json`. */
async function lerPasta(page: Page): Promise<Record<string, any>> {
  return page.evaluate(async () => {
    const root = await navigator.storage.getDirectory();
    const dir = await root.getDirectoryHandle('Biblioteca do grupo');
    const out: Record<string, any> = {};
    for await (const [name, h] of (dir as any).entries()) {
      if (h.kind === 'directory') {
        out[name + '/'] = [];
        for await (const [n] of h.entries()) out[name + '/'].push(n);
      } else if (name.endsWith('.json')) out[name] = JSON.parse(await (await h.getFile()).text());
    }
    return out;
  });
}

test('T2.04 o app grava 1 .json por música na pasta e lê as mudanças no foco da janela', async ({ page }) => {
  await usePastaOpfs(page);
  await openApp(page, APP_URL);
  await importFiles(page, ['biblioteca-v51.json']);
  await waitSaved(page);
  await importFiles(page, ['musica-imagem-base64.json'], false);
  await waitSaved(page);

  await page.locator('#btnGrupoPick').click();
  await expect(page.locator('#grupoStatus')).toContainText('Biblioteca do grupo');
  await expect.poll(async () => Object.keys(await lerPasta(page)).filter((n) => n.endsWith('.json')).length).toBe(21);

  const pasta = await lerPasta(page);
  for (const [name, file] of Object.entries(pasta)) {
    if (!name.endsWith('.json')) continue;
    expect(name).toBe(file.id + '.json');
    expect(file.formato).toBe('slides-holyrics-pasta-grupo');
    expect(Array.isArray(file.musica.slides)).toBe(true);
  }
  expect(pasta['midia/']).toHaveLength(2);

  // Outro PC grava uma música na pasta (Google Drive). O app lê a pasta quando a janela recebe o foco.
  const outra = JSON.parse(fs.readFileSync(path.join(FIXTURES, 'musica-6-slides.json'), 'utf8')).musica;
  await page.evaluate(async (musica) => {
    const root = await navigator.storage.getDirectory();
    const dir = await root.getDirectoryHandle('Biblioteca do grupo');
    const w = await (await dir.getFileHandle(musica.id + '.json', { create: true })).createWritable();
    await w.write(JSON.stringify({ formato: 'slides-holyrics-pasta-grupo', versao: 1, id: musica.id, updatedAt: Date.now(), musica, midia: {} }));
    await w.close();
    window.dispatchEvent(new Event('focus'));
  }, outra);
  await expect(page.locator('#songsList')).toContainText(outra.title);

  // Depois de reabrir o app, a pasta continua ligada, e uma exclusão local vai para a pasta.
  await page.reload();
  await openApp(page, APP_URL);
  await expect(page.locator('#grupoStatus')).toContainText('Biblioteca do grupo');
  await expect(page.locator('#songsList')).toContainText(outra.title);
  await page.locator(`#songsList .btn-del[data-id="${outra.id}"]`).click();
  await expect(page.locator('#confirmModal')).toHaveClass(/show/);
  await page.locator('#confirmOk').click();
  await waitSaved(page);
  await expect.poll(async () => (await lerPasta(page))[outra.id + '.json']?.excluida).toBe(true);
});
