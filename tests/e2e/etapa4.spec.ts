// Testes de ponta a ponta da Etapa 4 (interface nova, D-054 e D-059).
// T4.02 fluxo Letra → Visual → Gerar · T4.03 varredura axe · T4.04 fluxo só pelo teclado · modelo da igreja na música nova.
import { expect, test, type Locator, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { APP_URL, TARGET } from './helpers/targets';
import { readAppLibrary } from './helpers/app';
import { listarOpfs, usarPastasOpfs } from './helpers/export';
import { fixtureSong } from '../helpers/fixtures';
import { folderNameFromTitle } from '../../src/core/filenames';

test.skip(TARGET === 'v51', 'A interface nova não existe na v51.');

const NOVA_URL = APP_URL;
const SONG = fixtureSong('musica-6-slides.json');
const TITULO: string = SONG.title;
/** Letra fictícia da fixture: 6 estrofes de 2 versos, separadas por linha vazia. */
const LETRA: string = SONG.slides.map((s: any) => s.lines.map((l: any) => l.text).join('\n')).join('\n\n');

async function abrirNova(page: Page): Promise<void> {
  await page.goto(NOVA_URL);
  await expect(page.getByRole('heading', { level: 1, name: 'Músicas' })).toBeVisible();
}

/** Cria a música da fixture e chega na tela Visual. */
async function criarMusica(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Nova música' }).click();
  await page.getByLabel('Título da música').fill(TITULO);
  await page.getByLabel('Letra da música').fill(LETRA);
  await expect(page.getByRole('radio', { name: '2', exact: true })).toBeChecked();
  // A fixture repete o refrão: com a opção da v51 marcada, as repetições viram 1 slide só (4 slides).
  await page.getByLabel('Repetições (refrão) entram só uma vez').uncheck();
  await page.getByRole('button', { name: 'Dividir em slides' }).click();
  await expect(page.getByRole('list', { name: 'Slides' }).getByRole('listitem')).toHaveCount(6);
  await page.getByRole('button', { name: 'Continuar para Visual' }).click();
  await expect(page.getByRole('region', { name: 'Prévia do telão' })).toBeVisible();
}

test('T4.02 fluxo Letra → Visual → Gerar grava 6 MP4 na pasta da música', async ({ page }) => {
  await usarPastasOpfs(page);
  await abrirNova(page);
  await criarMusica(page);

  await page.getByRole('tab', { name: 'Cor' }).click();
  await page.getByRole('button', { name: 'Cor sólida' }).click();
  await expect(page.getByRole('button', { name: /Slide 1 de 6/ })).toBeVisible();
  await page.getByRole('button', { name: 'Reproduzir prévia' }).click();
  await page.getByRole('button', { name: 'Continuar para Gerar' }).click();

  await page.getByRole('button', { name: 'Escolher pasta' }).click();
  await expect(page.getByText('Slides prontos', { exact: false }).first()).toBeVisible();
  await page.getByText('Opções de geração').click();
  await page.getByLabel('Resolução').selectOption('1280x720');
  await page.getByLabel('Duração de cada vídeo (s)').fill('6');
  await page.getByLabel('Slide sem letra no início').uncheck();
  await page.getByRole('button', { name: 'Gerar 6 vídeos' }).click();

  await expect(page.getByRole('status').filter({ hasText: '6 vídeos prontos' })).toBeVisible({ timeout: 170_000 });
  const files = await listarOpfs(page, 'Slides prontos/' + folderNameFromTitle(TITULO));
  expect(files.filter((f) => f.endsWith('.mp4'))).toHaveLength(6);
});

test('T4.03 varredura axe: nenhum problema grave ou crítico nas telas', async ({ page }) => {
  test.setTimeout(120_000);
  const graves: string[] = [];
  async function scan(nome: string) {
    await page.waitForTimeout(150);
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    for (const v of r.violations) {
      if (v.impact === 'serious' || v.impact === 'critical') graves.push(`${nome}: ${v.id} (${v.impact}) — ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`);
    }
  }
  await abrirNova(page);
  await scan('T01 Músicas');
  await page.getByRole('button', { name: 'Nova música' }).click();
  await scan('T02 Letra (vazia)');
  await page.getByLabel('Título da música').fill(TITULO);
  await page.getByLabel('Letra da música').fill(LETRA);
  await page.getByLabel('Repetições (refrão) entram só uma vez').uncheck();
  await page.getByRole('button', { name: 'Dividir em slides' }).click();
  await scan('T02 Letra (com slides)');
  await page.getByRole('button', { name: 'Continuar para Visual' }).click();
  await scan('T03 Visual');
  await page.getByRole('button', { name: /Slide 3 de 6/ }).click();
  await page.getByRole('button', { name: 'Avançado do slide 3' }).click();
  await expect(page.getByRole('dialog', { name: 'Slide 3 de 6' })).toBeVisible();
  await scan('T04 Avançado');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Continuar para Gerar' }).click();
  await page.getByText('Opções de geração').click();
  await scan('T05 Gerar');
  await page.getByRole('navigation', { name: 'Menu principal' }).getByRole('button', { name: 'Configurações' }).click();
  await scan('T07 Modelo da igreja');
  await page.getByRole('tab', { name: 'Pastas e dados' }).click();
  await scan('T08 Pastas e dados');
  await page.getByRole('navigation', { name: 'Menu principal' }).getByRole('button', { name: 'Ajuda' }).click();
  await scan('T10 Ajuda');
  await page.getByRole('navigation', { name: 'Menu principal' }).getByRole('button', { name: 'Músicas' }).click();
  await page.getByLabel('Buscar música').fill('nada com isso');
  await scan('T01 busca sem resultado');
  expect(graves).toEqual([]);
});

/** Aperta Tab até `alvo` receber o foco. Confere a indicação visível de foco. */
async function tabAte(page: Page, alvo: Locator, max = 250): Promise<void> {
  for (let i = 0; i < max; i++) {
    if (await alvo.evaluate((el) => el === document.activeElement).catch(() => false)) {
      const visivel = await alvo.evaluate((el) => {
        const s = getComputedStyle(el);
        return (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== 'none';
      });
      expect(visivel, 'indicação de foco visível').toBe(true);
      return;
    }
    await page.keyboard.press('Tab');
  }
  throw new Error('O teclado não chegou em: ' + alvo.toString());
}

test('T4.04 fluxo completo só com o teclado', async ({ page }) => {
  await abrirNova(page);
  await tabAte(page, page.getByRole('button', { name: 'Nova música' }));
  await page.keyboard.press('Enter');
  await tabAte(page, page.getByLabel('Título da música'));
  await page.keyboard.type(TITULO);
  await tabAte(page, page.getByLabel('Letra da música'));
  await page.keyboard.insertText(LETRA);
  await tabAte(page, page.getByLabel('Repetições (refrão) entram só uma vez'));
  await page.keyboard.press('Space');
  await tabAte(page, page.getByRole('button', { name: 'Dividir em slides' }));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('list', { name: 'Slides' }).getByRole('listitem')).toHaveCount(6);
  await tabAte(page, page.getByRole('button', { name: 'Continuar para Visual' }));
  await page.keyboard.press('Enter');

  // Ordem de foco da tela Visual: prévia, slides, Avançado, estilo, fundo, Continuar.
  await tabAte(page, page.getByRole('button', { name: /Slide 2 de 6/ }));
  await page.keyboard.press('Enter');
  await tabAte(page, page.getByRole('button', { name: 'Avançado do slide 2' }));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Slide 2 de 6' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  // A música nova nasce com fundo de cor: a aba Cor abre selecionada e é a única aba na ordem do Tab.
  await tabAte(page, page.getByRole('tablist', { name: 'Fundo da música' }).getByRole('tab', { selected: true }));
  await page.keyboard.press('Home');
  await expect(page.getByRole('tab', { name: 'Cenas' })).toBeFocused();
  await page.keyboard.press('End');
  await expect(page.getByRole('tab', { name: 'Cor' })).toBeFocused();
  await tabAte(page, page.getByRole('button', { name: 'Cor sólida' }));
  await page.keyboard.press('Enter');
  await tabAte(page, page.getByRole('button', { name: 'Continuar para Gerar' }));
  await page.keyboard.press('Enter');

  await tabAte(page, page.getByText('Opções de geração'));
  await page.keyboard.press('Enter');
  await tabAte(page, page.getByLabel('Duração de cada vídeo (s)'));
  await page.keyboard.press('Control+A');
  await page.keyboard.type('6');
  await tabAte(page, page.getByLabel('Slide sem letra no início'));
  await page.keyboard.press('Space');
  await expect(page.getByLabel('Slide sem letra no início')).not.toBeChecked();
  await tabAte(page, page.getByRole('button', { name: 'Nenhum' }));
  await page.keyboard.press('Enter');
  await tabAte(page, page.getByRole('checkbox', { name: /Slide 1:/ }));
  await page.keyboard.press('Space');
  await tabAte(page, page.getByRole('button', { name: 'Gerar 1 vídeo' }));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status').filter({ hasText: '1 vídeo pronto' })).toBeVisible({ timeout: 170_000 });
});

test('a música nova recebe o modelo da igreja na criação', async ({ page }) => {
  await abrirNova(page);
  await page.getByRole('navigation', { name: 'Menu principal' }).getByRole('button', { name: 'Configurações' }).click();
  await page.getByRole('combobox', { name: 'Animação', exact: true }).selectOption('zoom');
  await page.getByLabel('Cor da letra').fill('#ffeeaa');
  await page.getByRole('radio', { name: /1920×1080/ }).check();
  await page.getByRole('button', { name: 'Salvar modelo' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Modelo salvo' })).toBeVisible();

  await page.getByRole('navigation', { name: 'Menu principal' }).getByRole('button', { name: 'Músicas' }).click();
  await page.getByRole('button', { name: 'Nova música' }).click();
  await page.getByLabel('Título da música').fill(TITULO);
  await page.getByLabel('Letra da música').fill(LETRA);
  await page.getByRole('button', { name: 'Dividir em slides' }).click();
  await expect(page.locator('#estado-salvamento')).toHaveText('salvo ✓', { timeout: 10_000 });
  await expect(async () => {
    const lib = await readAppLibrary(page);
    const song = lib.songs.find((s: any) => s.title === TITULO);
    expect(song).toMatchObject({ defaultAnim: 'zoom', defaultTextColor: '#ffeeaa' });
    expect(lib.modeloIgreja.profile.res).toBe('1920x1080');
  }).toPass({ timeout: 10_000 });
});
