import type { ReactElement } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const { mockFrom } = vi.hoisted(() => ({ mockFrom: vi.fn() }));

vi.mock('../lib/supabase', () => ({
  isSupabaseConfigured: true,
  supabase: { from: mockFrom },
}));

import Home from '../pages/Home';
import About from '../pages/About';
import Infraestrutura from '../pages/Infraestrutura';
import Regras from '../pages/Regras';
import { CONTATO, EQUIPE, PROJETOS } from '../data/equipe';
import {
  AMBIENTES_INFRA,
  INFRA_META,
  MODALIDADES_ACESSO,
  PARAMETROS_OPERACIONAIS,
  PROCEDIMENTOS_USO,
} from '../data/infraestrutura';
import { CAPITULOS_REGRAS, DIRETRIZES_RESUMO, REGRAS_META } from '../data/regras';

function renderPage(page: ReactElement, initialEntry = '/') {
  return render(<MemoryRouter initialEntries={[initialEntry]}>{page}</MemoryRouter>);
}

describe('Home', () => {
  it('abre com a frase da equipe e os caminhos principais e institucionais', () => {
    renderPage(<Home />, '/');

    expect(screen.getByRole('heading', { level: 1, name: EQUIPE.resumo })).toBeInTheDocument();
    for (const link of screen.getAllByRole('link', { name: 'Entrar' })) {
      expect(link).toHaveAttribute('href', '/login');
    }
    expect(screen.getByRole('link', { name: 'Conhecer a equipe' })).toHaveAttribute(
      'href',
      '/sobre',
    );
    expect(
      screen.getByRole('link', { name: 'Ver infraestrutura e procedimentos' }),
    ).toHaveAttribute('href', '/infraestrutura');
    expect(screen.getByRole('link', { name: 'Consultar regras formalizadas' })).toHaveAttribute(
      'href',
      '/regras',
    );
  });

  it('não consulta o banco como visitante anônimo', () => {
    renderPage(<Home />, '/');
    expect(mockFrom).not.toHaveBeenCalled();
  });

  it('traz missão, visão, projetos e contato da equipe', () => {
    renderPage(<Home />, '/');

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
    renderPage(<Home />, '/');
    expect(screen.getByRole('img', { name: 'Ohmega' })).toBeInTheDocument();
  });

  it('não usa emoji nem frases de brincadeira', () => {
    const { container } = renderPage(<Home />, '/');
    const texto = container.textContent ?? '';
    expect(texto).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(texto).not.toMatch(/gambiarra|na base da f[eé]|curto-circuito/i);
  });
});

describe('Sobre', () => {
  it('apresenta a equipe com o conteúdo oficial', () => {
    renderPage(<About />, '/sobre');

    expect(screen.getByRole('heading', { level: 1, name: 'Sobre a Ohmega' })).toBeInTheDocument();
    expect(screen.getByText(EQUIPE.quemSomos)).toBeInTheDocument();
    expect(screen.getByText(EQUIPE.missao)).toBeInTheDocument();
    expect(screen.getByText(EQUIPE.visao)).toBeInTheDocument();
  });

  it('não tem mais o espaço reservado da foto, emoji nem "gambiarra"', () => {
    const { container } = renderPage(<About />, '/sobre');
    const texto = container.textContent ?? '';
    expect(texto).not.toMatch(/espaço reservado|foto oficial/i);
    expect(texto).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(texto).not.toMatch(/gambiarra|dedicação e f[eé]|fora da caixa/i);
  });
});

describe('Infraestrutura e Procedimentos (/infraestrutura)', () => {
  it('apresenta a infraestrutura completa, modalidades e procedimentos de acesso, agendamento e utilização', () => {
    mockFrom.mockClear();
    renderPage(<Infraestrutura />, '/infraestrutura');

    expect(screen.getByRole('heading', { level: 1, name: INFRA_META.titulo })).toBeInTheDocument();
    expect(screen.getByText(INFRA_META.vinculo)).toBeInTheDocument();
    expect(screen.getByText(INFRA_META.orientacao)).toBeInTheDocument();

    for (const ambiente of AMBIENTES_INFRA) {
      expect(screen.getByRole('heading', { level: 3, name: ambiente.nome })).toBeInTheDocument();
    }
    for (const modalidade of MODALIDADES_ACESSO) {
      expect(
        screen.getByRole('heading', { level: 3, name: modalidade.perfil }),
      ).toBeInTheDocument();
    }
    for (const etapa of PROCEDIMENTOS_USO) {
      expect(screen.getByRole('heading', { level: 3, name: etapa.titulo })).toBeInTheDocument();
    }
    for (const parametro of PARAMETROS_OPERACIONAIS) {
      expect(screen.getByText(parametro.regra)).toBeInTheDocument();
    }

    expect(screen.getByRole('link', { name: /Ler regras formalizadas de uso/i })).toHaveAttribute(
      'href',
      '/regras',
    );
    expect(screen.getByRole('link', { name: /Solicitar agendamento por e-mail/i })).toHaveAttribute(
      'href',
      expect.stringContaining(`mailto:${CONTATO.email}`),
    );
    expect(mockFrom).not.toHaveBeenCalled();
  });

  it('mantém linguagem institucional séria e sem emojis', () => {
    const { container } = renderPage(<Infraestrutura />, '/infraestrutura');
    const texto = container.textContent ?? '';
    expect(texto).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(texto).not.toMatch(/gambiarra|na base da f[eé]/i);
  });
});

describe('Regras de Acesso, Agendamento e Utilização (/regras)', () => {
  it('publica todos os capítulos e artigos formalizados das regras com atalho para infraestrutura', () => {
    mockFrom.mockClear();
    renderPage(<Regras />, '/regras');

    expect(screen.getByRole('heading', { level: 1, name: REGRAS_META.titulo })).toBeInTheDocument();
    expect(screen.getByText(REGRAS_META.codigo)).toBeInTheDocument();

    for (const diretriz of DIRETRIZES_RESUMO) {
      expect(screen.getByRole('heading', { level: 3, name: diretriz.rotulo })).toBeInTheDocument();
    }
    for (const capitulo of CAPITULOS_REGRAS) {
      expect(
        screen.getByRole('heading', {
          level: 2,
          name: `${capitulo.numero} · ${capitulo.titulo}`,
        }),
      ).toBeInTheDocument();
      for (const artigo of capitulo.artigos) {
        expect(screen.getByText(artigo.numero)).toBeInTheDocument();
      }
    }

    expect(
      screen.getByRole('link', { name: /Ver infraestrutura e procedimentos/i }),
    ).toHaveAttribute('href', '/infraestrutura');
    expect(mockFrom).not.toHaveBeenCalled();
  });

  it('aciona impressão ou exportação em PDF pelo botão dedicado', () => {
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});
    renderPage(<Regras />, '/regras');

    fireEvent.click(screen.getByRole('button', { name: /Imprimir ou salvar PDF/i }));
    expect(printSpy).toHaveBeenCalledTimes(1);
    printSpy.mockRestore();
  });

  it('mantém linguagem formal e sem emojis', () => {
    const { container } = renderPage(<Regras />, '/regras');
    const texto = container.textContent ?? '';
    expect(texto).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(texto).not.toMatch(/gambiarra|na base da f[eé]/i);
  });
});
