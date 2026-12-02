import type { ReactElement } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const { mockFrom } = vi.hoisted(() => ({ mockFrom: vi.fn() }));

vi.mock('../lib/supabase', () => ({
  isSupabaseConfigured: true,
  supabase: { from: mockFrom },
}));

import Home from '../pages/Home';
import About from '../pages/About';
import { CONTATO, EQUIPE, PROJETOS } from '../data/equipe';

function renderPage(page: ReactElement) {
  return render(<MemoryRouter>{page}</MemoryRouter>);
}

describe('Home', () => {
  it('abre com a frase da equipe e os dois caminhos principais', () => {
    renderPage(<Home />);

    expect(screen.getByRole('heading', { level: 1, name: EQUIPE.resumo })).toBeInTheDocument();
    for (const link of screen.getAllByRole('link', { name: 'Entrar' })) {
      expect(link).toHaveAttribute('href', '/login');
    }
    expect(screen.getByRole('link', { name: 'Conhecer a equipe' })).toHaveAttribute(
      'href',
      '/sobre',
    );
  });

  it('não consulta o banco como visitante anônimo', () => {
    renderPage(<Home />);
    expect(mockFrom).not.toHaveBeenCalled();
  });

  it('traz missão, visão, projetos e contato da equipe', () => {
    renderPage(<Home />);

    expect(screen.getByText(EQUIPE.missao)).toBeInTheDocument();
    expect(screen.getByText(EQUIPE.visao)).toBeInTheDocument();
    for (const grupo of PROJETOS) {
      expect(screen.getByRole('heading', { level: 3, name: grupo.rotulo })).toBeInTheDocument();
      for (const item of grupo.itens) expect(screen.getByText(item)).toBeInTheDocument();
    }
    expect(screen.getByRole('link', { name: /@ohmegaufmt/ })).toHaveAttribute(
      'href',
      CONTATO.instagram.url,
    );
    expect(screen.getByRole('link', { name: new RegExp(CONTATO.email) })).toHaveAttribute(
      'href',
      `mailto:${CONTATO.email}`,
    );
  });

  it('mostra a logo como imagem com nome, sem texto de enfeite', () => {
    renderPage(<Home />);
    expect(screen.getByRole('img', { name: 'Ohmega' })).toBeInTheDocument();
  });

  it('não usa emoji nem frases de brincadeira', () => {
    const { container } = renderPage(<Home />);
    const texto = container.textContent ?? '';
    expect(texto).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(texto).not.toMatch(/gambiarra|na base da f[eé]|curto-circuito/i);
  });
});

describe('Sobre', () => {
  it('apresenta a equipe com o conteúdo oficial', () => {
    renderPage(<About />);

    expect(screen.getByRole('heading', { level: 1, name: 'Sobre a Ohmega' })).toBeInTheDocument();
    expect(screen.getByText(EQUIPE.quemSomos)).toBeInTheDocument();
    expect(screen.getByText(EQUIPE.missao)).toBeInTheDocument();
    expect(screen.getByText(EQUIPE.visao)).toBeInTheDocument();
  });

  it('não tem mais o espaço reservado da foto, emoji nem "gambiarra"', () => {
    const { container } = renderPage(<About />);
    const texto = container.textContent ?? '';
    expect(texto).not.toMatch(/espaço reservado|foto oficial/i);
    expect(texto).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(texto).not.toMatch(/gambiarra|dedicação e f[eé]|fora da caixa/i);
  });
});
