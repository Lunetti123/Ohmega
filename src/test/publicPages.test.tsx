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
import { CAPITULOS_REGRAS, DIRETRIZES_RESUMO, REGIMENTO_OFICIAL, REGRAS_META } from '../data/regras';
import { REGIMENTO_INTERNO_PDF_URL } from '../lib/publicMode';

function renderPage(page: ReactElement, initialEntry = '/') {
  return render(<MemoryRouter initialEntries={[initialEntry]}>{page}</MemoryRouter>);
}

describe('Home', () => {
  it('abre com a frase da equipe, acesso aberto sem login e atalhos institucionais', () => {
    renderPage(<Home />, '/');

    expect(screen.getByRole('heading', { level: 1, name: EQUIPE.resumo })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Entrar' })).not.toBeInTheDocument();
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
    const agendamentoLinks = screen.getAllByRole('link', { name: /Agendar Laboratório/i });
    expect(agendamentoLinks.length).toBeGreaterThan(0);
    for (const link of agendamentoLinks) {
      expect(link).toHaveAttribute('href', '/agendamento');
    }
    const pdfLinks = screen.getAllByRole('link', { name: /Regimento Interno/i });
    expect(pdfLinks[0]).toHaveAttribute('href', REGIMENTO_INTERNO_PDF_URL);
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
    const instagramLinks = screen.getAllByRole('link', { name: /@ohmegaufmt/ });
    expect(instagramLinks.length).toBeGreaterThan(0);
    for (const link of instagramLinks) {
      expect(link).toHaveAttribute('href', CONTATO.instagram.url);
    }
    const emailLinks = screen.getAllByRole('link', { name: new RegExp(CONTATO.email) });
    expect(emailLinks.length).toBeGreaterThan(0);
    for (const link of emailLinks) {
      expect(link).toHaveAttribute('href', `mailto:${CONTATO.email}`);
    }
  });

  it('mostra a logo como imagem com nome e menu móvel acessível', () => {
    renderPage(<Home />, '/');
    expect(screen.getByRole('img', { name: 'Ohmega' })).toBeInTheDocument();

    const menuButton = screen.getByRole('button', { name: 'Abrir menu de navegação' });
    fireEvent.click(menuButton);
    expect(screen.getByRole('navigation', { name: 'Menu de navegação móvel' })).toBeInTheDocument();
  });

  it('não usa emoji nem frases de brincadeira', () => {
    const { container } = renderPage(<Home />, '/');
    const texto = container.textContent ?? '';
    expect(texto).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(texto).not.toMatch(/gambiarra|na base da f[eé]|curto-circuito/i);
  });
});

describe('Sobre', () => {
  it('apresenta a equipe, estrutura organizacional e link do regimento oficial', () => {
    renderPage(<About />, '/sobre');

    expect(screen.getByRole('heading', { level: 1, name: 'Sobre a Ohmega' })).toBeInTheDocument();
    expect(screen.getByText(EQUIPE.quemSomos)).toBeInTheDocument();
    expect(screen.getByText(EQUIPE.missao)).toBeInTheDocument();
    expect(screen.getByText(EQUIPE.visao)).toBeInTheDocument();
    expect(screen.getByText(/Macroárea de Gestão e Negócios/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Abrir Regimento \(PDF\)/i })).toHaveAttribute(
      'href',
      REGIMENTO_INTERNO_PDF_URL,
    );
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
  it('apresenta a infraestrutura, modalidades, procedimentos e atalho de agendamento', () => {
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
    expect(screen.getByRole('link', { name: /Agendar Uso do Laboratório/i })).toHaveAttribute(
      'href',
      '/agendamento',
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

describe('Regras e Regimento Interno (/regras)', () => {
  it('publica o PDF oficial do regimento, capítulos e artigos com atalhos', () => {
    mockFrom.mockClear();
    renderPage(<Regras />, '/regras');

    expect(screen.getByRole('heading', { level: 1, name: REGRAS_META.titulo })).toBeInTheDocument();
    expect(screen.getByText(REGRAS_META.codigo)).toBeInTheDocument();
    expect(screen.getByText(REGIMENTO_OFICIAL.titulo)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Abrir Regimento Interno \(PDF\)/i })).toHaveAttribute(
      'href',
      REGIMENTO_INTERNO_PDF_URL,
    );
    expect(screen.getByRole('link', { name: /Baixar PDF/i })).toHaveAttribute(
      'href',
      REGIMENTO_INTERNO_PDF_URL,
    );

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

    expect(screen.getByRole('link', { name: /Ver infraestrutura e procedimentos/i })).toHaveAttribute(
      'href',
      '/infraestrutura',
    );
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
