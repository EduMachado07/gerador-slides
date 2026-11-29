// Etapa 5: varredura axe das telas novas (T06 Repertório e T09 Cortar vídeo), com as regras do T4.03 (D-059).
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { APP_URL, TARGET } from './helpers/targets';
import { lerOpfs } from './helpers/export';
import { criarVideoNumerado } from './helpers/video-numerado';

test.skip(TARGET === 'v51', 'As telas da Etapa 5 não existem na v51.');

async function graves(page: Page, nome: string): Promise<string[]> {
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  return r.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${nome}: ${v.id} (${v.impact}) — ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`);
}

test('varredura axe: Repertório e Cortar vídeo sem problemas graves ou críticos', async ({ page }) => {
  const out: string[] = [];
  await page.goto(APP_URL);
  const menu = page.getByRole('navigation', { name: 'Menu principal' });

  await menu.getByRole('button', { name: 'Repertório' }).click();
  await expect(page.getByText('Nenhum repertório ainda')).toBeVisible();
  out.push(...await graves(page, 'Repertório vazio'));
  await page.getByRole('button', { name: 'Novo repertório' }).click();
  await expect(page.getByLabel('Data do culto')).toBeVisible();
  out.push(...await graves(page, 'Repertório aberto'));

  await menu.getByRole('button', { name: 'Cortar vídeo' }).click();
  out.push(...await graves(page, 'Cortar vídeo vazio'));
  await criarVideoNumerado(page, 'Teste/axe.mp4', { seg: 4, fps: 24, keyFrameSec: 2 });
  const buffer = await lerOpfs(page, 'Teste/axe.mp4');
  await page.getByLabel('Escolher vídeo').setInputFiles({ name: 'axe.mp4', mimeType: 'video/mp4', buffer });
  await page.getByLabel('Segundos de cada parte').fill('2');
  await expect(page.getByRole('img', { name: /Primeiro quadro da parte/ })).toHaveCount(2);
  out.push(...await graves(page, 'Cortar vídeo com arquivo'));
  await page.getByLabel('Segundos de cada parte').fill('abc');
  out.push(...await graves(page, 'Cortar vídeo com erro'));

  expect(out).toEqual([]);
});
