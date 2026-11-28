import { expect, type Page } from '@playwright/test';
import path from 'node:path';

export const FIXTURES = path.resolve(import.meta.dirname, '..', '..', 'fixtures');

/** Lê a biblioteca salva (banco `slideStudioDB`, store `kv`, chave `library`). */
export async function readLibrary(page: Page): Promise<any> {
  return page.evaluate(() => new Promise((resolve, reject) => {
    const req = indexedDB.open('slideStudioDB', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('kv');
    req.onsuccess = () => {
      const r = req.result.transaction('kv', 'readonly').objectStore('kv').get('library');
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    };
    req.onerror = () => reject(req.error);
  }));
}

/** Espera o salvamento (atraso de 400 ms da v51). */
export async function waitSaved(page: Page): Promise<void> {
  await expect(page.locator('#saveStatus')).toHaveText('salvo ✓', { timeout: 10_000 });
}

/** Abre o app e espera a lista de músicas. */
export async function openApp(page: Page, url: string): Promise<void> {
  await page.goto(url);
  await expect(page.locator('#songsList')).toBeVisible();
  await page.waitForFunction(() => document.querySelectorAll('#songsList > *').length > 0);
}

/** Importa arquivos pelo botão "Importar" e confirma o diálogo, quando ele aparece. */
export async function importFiles(page: Page, files: string[], confirm = true): Promise<void> {
  await page.locator('#importFile').setInputFiles(files.map((f) => path.join(FIXTURES, f)));
  if (confirm) {
    await expect(page.locator('#confirmModal')).toHaveClass(/show/);
    await page.locator('#confirmOk').click();
  }
}
