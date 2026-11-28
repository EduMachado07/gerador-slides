// @vitest-environment jsdom
// T4.01 — botões, seletor de fundo e cartão de slide: estados normal, foco, desabilitado e erro.
import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button } from '../../src/app/components/Button';
import { SlideCard } from '../../src/app/components/SlideCard';
import { BackgroundPicker } from '../../src/app/components/BackgroundPicker';
import { SCENES } from '../../src/core/scenes';

describe('Button', () => {
  it('normal: chama onClick e mostra o rótulo', async () => {
    const fn = vi.fn();
    render(<Button onClick={fn}>Nova música</Button>);
    await userEvent.click(screen.getByRole('button', { name: 'Nova música' }));
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('foco: recebe o foco pelo teclado e Enter ativa', async () => {
    const fn = vi.fn();
    render(<Button variant="primary" onClick={fn}>Gerar 6 vídeos</Button>);
    await userEvent.tab();
    const b = screen.getByRole('button', { name: 'Gerar 6 vídeos' });
    expect(b).toHaveFocus();
    expect(b.className).toMatch(/focus-visible:/);
    await userEvent.keyboard('{Enter}');
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('desabilitado: não recebe clique', async () => {
    const fn = vi.fn();
    render(<Button disabled onClick={fn}>Refazer</Button>);
    const b = screen.getByRole('button', { name: 'Refazer' });
    expect(b).toBeDisabled();
    await userEvent.click(b);
    expect(fn).not.toHaveBeenCalled();
  });

  it('em carregamento: fica ocupado e desabilitado', () => {
    render(<Button loading>Buscar</Button>);
    const b = screen.getByRole('button', { name: /Buscar/ });
    expect(b).toHaveAttribute('aria-busy', 'true');
    expect(b).toBeDisabled();
  });

  it('variantes usam as cores dos tokens', () => {
    render(<><Button variant="primary">A</Button><Button variant="danger">B</Button></>);
    expect(screen.getByRole('button', { name: 'A' }).className).toMatch(/bg-accent/);
    expect(screen.getByRole('button', { name: 'B' }).className).toMatch(/danger/);
  });
});

describe('SlideCard', () => {
  const base = { index: 2, total: 6, text: 'Cedo a luz vem · sobre o vale' };

  it('normal: rótulo "Slide 3 de 6" e texto da letra', async () => {
    const fn = vi.fn();
    render(<SlideCard {...base} onSelect={fn} />);
    const b = screen.getByRole('button', { name: /Slide 3 de 6/ });
    expect(b).toHaveAttribute('aria-pressed', 'false');
    expect(b).toHaveTextContent('Cedo a luz vem');
    await userEvent.click(b);
    expect(fn).toHaveBeenCalledWith(2);
  });

  it('selecionado e foco', async () => {
    render(<SlideCard {...base} selected onSelect={() => {}} />);
    await userEvent.tab();
    const b = screen.getByRole('button', { name: /Slide 3 de 6/ });
    expect(b).toHaveFocus();
    expect(b).toHaveAttribute('aria-pressed', 'true');
  });

  it('estados: alterado, em geração, pronto e erro', () => {
    const { rerender } = render(<SlideCard {...base} status="alterado" />);
    expect(screen.getByText('alterado')).toBeInTheDocument();
    rerender(<SlideCard {...base} status="gerando" progress={0.4} />);
    expect(screen.getByText('gerando 40%')).toBeInTheDocument();
    rerender(<SlideCard {...base} status="pronto" />);
    expect(screen.getByText('pronto')).toBeInTheDocument();
    rerender(<SlideCard {...base} status="erro" />);
    expect(screen.getByText('erro')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Slide 3 de 6/ })).toHaveAccessibleName(/erro/);
  });

  it('desabilitado e slide sem letra (instrumental)', () => {
    render(<SlideCard index={5} total={6} text="" instrumental disabled />);
    const b = screen.getByRole('button', { name: /Slide 6 de 6/ });
    expect(b).toBeDisabled();
    expect(b).toHaveTextContent('Instrumental');
  });
});

describe('BackgroundPicker', () => {
  it('normal: abas Cenas, Pasta, Imagem e Cor; a aba do fundo atual abre selecionada', () => {
    render(<BackgroundPicker label="Fundo da música" value={{ type: 'scene', value: SCENES[2].key }} onChange={() => {}} />);
    const tabs = within(screen.getByRole('tablist', { name: 'Fundo da música' })).getAllByRole('tab');
    expect(tabs.map((t) => t.textContent)).toEqual(['Cenas', 'Pasta', 'Imagem', 'Cor']);
    expect(screen.getByRole('tab', { name: 'Cenas' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('button', { name: /Amanhecer — Montanhas/ })).toHaveAttribute('aria-pressed', 'true');
  });

  it('escolher uma cena e uma cor chama onChange com o fundo da v51', async () => {
    const fn = vi.fn();
    render(<BackgroundPicker label="Fundo" value={{ type: 'color', value: '#0B0C10' }} onChange={fn} />);
    expect(screen.getByRole('tab', { name: 'Cor' })).toHaveAttribute('aria-selected', 'true');
    await userEvent.click(screen.getByRole('button', { name: 'Fluxo de cor' }));
    expect(fn).toHaveBeenLastCalledWith({ type: 'colorflow', value: 4 });
    await userEvent.click(screen.getByRole('button', { name: 'Papel' }));
    expect(fn).toHaveBeenLastCalledWith({ type: 'texture', value: 'paper' });
    await userEvent.click(screen.getByRole('button', { name: 'Nenhum (preto)' }));
    expect(fn).toHaveBeenLastCalledWith({ type: 'none', value: null });
    await userEvent.click(screen.getByRole('tab', { name: 'Cenas' }));
    await userEvent.click(screen.getByRole('button', { name: /Fogo — Brasas/ }));
    expect(fn).toHaveBeenLastCalledWith({ type: 'scene', value: 'fogo_b3' });
  });

  it('foco: as abas usam as setas, Home e End', async () => {
    render(<BackgroundPicker label="Fundo" value={{ type: 'scene', value: 'fogo_a3' }} onChange={() => {}} />);
    screen.getByRole('tab', { name: 'Cenas' }).focus();
    await userEvent.keyboard('{End}');
    expect(screen.getByRole('tab', { name: 'Cor' })).toHaveFocus();
    expect(screen.getByRole('tab', { name: 'Cor' })).toHaveAttribute('aria-selected', 'true');
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Cenas' })).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Pasta' })).toHaveFocus();
  });

  it('pasta sem permissão: mostra o botão Permitir', async () => {
    const allow = vi.fn();
    render(<BackgroundPicker label="Fundo" value={{ type: 'pasta', value: 'a/b.mp4' }} onChange={() => {}} pasta={{ status: 'sem-permissao', entries: [], onAllow: allow, onChoose: () => {} }} />);
    expect(screen.getByRole('tab', { name: 'Pasta' })).toHaveAttribute('aria-selected', 'true');
    await userEvent.click(screen.getByRole('button', { name: 'Permitir' }));
    expect(allow).toHaveBeenCalled();
  });

  it('erro: mostra a mensagem num alerta', () => {
    render(<BackgroundPicker label="Fundo" value={{ type: 'image', value: null }} onChange={() => {}} error="Não foi possível carregar a imagem de fundo." />);
    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível carregar a imagem de fundo.');
  });

  it('desabilitado: nenhum controle responde', async () => {
    const fn = vi.fn();
    render(<BackgroundPicker label="Fundo" value={{ type: 'scene', value: 'fogo_a3' }} onChange={fn} disabled />);
    for (const t of screen.getAllByRole('tab')) expect(t).toBeDisabled();
    const card = screen.getByRole('button', { name: /Fogo — Brasas/ });
    expect(card).toBeDisabled();
    await userEvent.click(card);
    expect(fn).not.toHaveBeenCalled();
  });

  it('cena sem suporte no PC: aviso com link para o diagnóstico', () => {
    render(<BackgroundPicker label="Fundo" value={{ type: 'scene', value: 'fogo_a3' }} onChange={() => {}} sceneSupported={false} />);
    expect(screen.getByRole('status')).toHaveTextContent(/não mostra as cenas/);
    expect(screen.getByRole('link', { name: 'Abrir o diagnóstico' })).toBeInTheDocument();
  });
});
