// @vitest-environment jsdom
// T5.04 — criar, ordenar (pelo teclado) e salvar um repertório (componente SetlistEditor, D-064).
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SetlistEditor } from '../../src/app/components/SetlistEditor';
import { newSetlist, type Setlist } from '../../src/core/setlist';

const SONGS = [
  { id: 'a', title: 'Canção A (fictícia)' },
  { id: 'b', title: 'Canção B (fictícia)' },
  { id: 'c', title: 'Canção C (fictícia)' },
];

/** Guarda o repertório como a tela: cada mudança chega por onChange e é "salva" (lista de versões). */
function Harness({ initial, saved, onGenerate, status, busy }: {
  initial: Setlist; saved: Setlist[]; onGenerate?: () => void; status?: Record<string, { text: string }>; busy?: boolean;
}) {
  const [s, setS] = useState(initial);
  let t = 1000;
  return (
    <SetlistEditor setlist={s} songs={SONGS} status={status} busy={busy} now={() => ++t + saved.length}
      onChange={(n) => { saved.push(n); setS(n); }} onGenerate={onGenerate || (() => {})} />
  );
}

function ordem(): string[] {
  return within(screen.getByRole('list', { name: 'Músicas do repertório' })).getAllByRole('listitem').map((li) => li.getAttribute('data-title') || '');
}

describe('SetlistEditor', () => {
  it('T5.04 criar: data, nome e 3 músicas adicionadas pela lista', async () => {
    const saved: Setlist[] = [];
    render(<Harness initial={newSetlist('r1', '2026-11-29', 1)} saved={saved} />);
    expect(screen.getByText('Nenhuma música no repertório.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Gerar repertório' })).toBeDisabled();

    const data = screen.getByLabelText('Data do culto');
    expect(data).toHaveValue('2026-11-29');
    // O campo de data do navegador manda a data inteira (o jsdom não digita num campo de data).
    fireEvent.change(data, { target: { value: '2026-12-06' } });
    const nome = screen.getByLabelText('Nome (opcional)');
    await userEvent.type(nome, 'Culto da família{Enter}');

    const add = screen.getByLabelText('Adicionar música');
    for (const t of ['Canção A (fictícia)', 'Canção B (fictícia)', 'Canção C (fictícia)']) {
      await userEvent.selectOptions(add, t);
      await userEvent.click(screen.getByRole('button', { name: 'Adicionar' }));
    }
    expect(ordem()).toEqual(['Canção A (fictícia)', 'Canção B (fictícia)', 'Canção C (fictícia)']);
    // A música que já está no repertório sai da lista de adicionar.
    expect(within(add).queryByRole('option', { name: 'Canção A (fictícia)' })).toBeNull();

    const last = saved[saved.length - 1];
    expect(last).toMatchObject({ id: 'r1', data: '2026-12-06', nome: 'Culto da família', musicas: ['a', 'b', 'c'] });
    expect(last.updatedAt).toBeGreaterThan(1);
  });

  it('T5.04 ordenar pelo teclado: Subir e Descer, com o foco no mesmo botão', async () => {
    const saved: Setlist[] = [];
    render(<Harness initial={{ ...newSetlist('r1', '2026-11-29', 1), musicas: ['a', 'b', 'c'] }} saved={saved} />);
    const desce = screen.getByRole('button', { name: 'Descer Canção A (fictícia)' });
    desce.focus();
    await userEvent.keyboard('{Enter}');
    expect(ordem()).toEqual(['Canção B (fictícia)', 'Canção A (fictícia)', 'Canção C (fictícia)']);
    expect(screen.getByRole('button', { name: 'Descer Canção A (fictícia)' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(ordem()).toEqual(['Canção B (fictícia)', 'Canção C (fictícia)', 'Canção A (fictícia)']);
    // A última música não desce; a primeira não sobe.
    expect(screen.getByRole('button', { name: 'Descer Canção A (fictícia)' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Subir Canção B (fictícia)' })).toBeDisabled();

    screen.getByRole('button', { name: 'Subir Canção C (fictícia)' }).focus();
    await userEvent.keyboard(' ');
    expect(ordem()).toEqual(['Canção C (fictícia)', 'Canção B (fictícia)', 'Canção A (fictícia)']);
    expect(saved[saved.length - 1].musicas).toEqual(['c', 'b', 'a']);
  });

  it('T5.04 tirar uma música e ver a música que saiu da biblioteca', async () => {
    const saved: Setlist[] = [];
    render(<Harness initial={{ ...newSetlist('r1', '2026-11-29', 1), musicas: ['a', 'x', 'b'] }} saved={saved} />);
    expect(screen.getByText('Música excluída da biblioteca')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Tirar Música excluída da biblioteca' }));
    await userEvent.click(screen.getByRole('button', { name: 'Tirar Canção A (fictícia)' }));
    expect(saved[saved.length - 1].musicas).toEqual(['b']);
  });

  it('gerar: chama onGenerate; durante a geração mostra o estado de cada música e trava a edição', async () => {
    const gen = vi.fn();
    const s = { ...newSetlist('r1', '2026-11-29', 1), musicas: ['a', 'b'] };
    const { rerender } = render(<Harness initial={s} saved={[]} onGenerate={gen} />);
    await userEvent.click(screen.getByRole('button', { name: 'Gerar repertório' }));
    expect(gen).toHaveBeenCalledTimes(1);
    rerender(<Harness initial={s} saved={[]} onGenerate={gen} busy status={{ a: { text: '✓ 2 vídeos gravados' }, b: { text: '▶ gerando…' } }} />);
    expect(screen.getByText('✓ 2 vídeos gravados')).toBeInTheDocument();
    expect(screen.getByText('▶ gerando…')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Gerar repertório' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Descer Canção A (fictícia)' })).toBeDisabled();
    expect(screen.getByLabelText('Adicionar música')).toBeDisabled();
  });
});
