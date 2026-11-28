import { expect, type Page } from '@playwright/test';
import path from 'node:path';
import { TARGET } from './targets';

export const FIXTURES = path.resolve(import.meta.dirname, '..', '..', 'fixtures');

/**
 * Lê a biblioteca salva, no formato da v51 (`{ songs, ...configurações }`).
 * - `v51`: banco `slideStudioDB`, store `kv`, chave `library`.
 * - `app` (Etapa 2): banco `slidesAnimadosDB`; 1 registro por música, mídia em Blob.
 */
export async function readLibrary(page: Page, from: 'v51' | 'app' = TARGET === 'v51' ? 'v51' : 'app'): Promise<any> {
  return from === 'v51' ? readV51Library(page) : readAppLibrary(page);
}

/** Monta a biblioteca do banco novo: ordem, configurações, músicas e mídia (Blob → data URL). */
export async function readAppLibrary(page: Page): Promise<any> {
  return page.evaluate(async () => {
    const db: IDBDatabase = await new Promise((resolve, reject) => {
      const req = indexedDB.open('slidesAnimadosDB');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    const all = (store: string): Promise<any[]> => new Promise((resolve, reject) => {
      const r = db.transaction(store, 'readonly').objectStore(store).getAll();
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
    const get = (store: string, key: string): Promise<any> => new Promise((resolve, reject) => {
      const r = db.transaction(store, 'readonly').objectStore(store).get(key);
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
    const order: string[] | undefined = await get('settings', 'order');
    if (!order) { db.close(); return undefined; }
    const meta = (await get('settings', 'meta')) || {};
    const recs = new Map((await all('songs')).map((r) => [r.id, r]));
    const media = new Map<string, string>();
    for (const m of await all('media')) {
      const bytes = new Uint8Array(await m.blob.arrayBuffer());
      let bin = '';
      for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      media.set(m.id, m.prefix + ',' + btoa(bin));
    }
    db.close();
    const revive = (v: any): any => {
      if (Array.isArray(v)) return v.map(revive);
      if (v && typeof v === 'object') {
        if (typeof v.$media === 'string' && Object.keys(v).length === 1) return media.get(v.$media) ?? null;
        return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, revive(x)]));
      }
      return v;
    };
    const songs = order.map((id) => recs.get(id)).filter((r) => r && !r.deleted).map((r) => revive(r.song));
    return { ...meta, songs };
  });
}

/** Lê a biblioteca da v51 (banco `slideStudioDB`, store `kv`, chave `library`). */
export async function readV51Library(page: Page): Promise<any> {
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
