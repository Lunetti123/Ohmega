import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import NotFound from '../pages/NotFound';

describe('NotFound', () => {
  it('explica o problema e oferece os caminhos de volta', () => {
    render(
      <MemoryRouter>
        <NotFound />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole('heading', { level: 1, name: 'Página não encontrada' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Voltar ao início' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'Ir para o painel' })).toHaveAttribute(
      'href',
      '/dashboard',
    );
    expect(screen.getByRole('img', { name: 'Ohmega' })).toBeInTheDocument();
  });

  it('tem no máximo uma linha de humor e nenhum emoji', () => {
    const { container } = render(
      <MemoryRouter>
        <NotFound />
      </MemoryRouter>,
    );
    expect(container.textContent).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(screen.getAllByText(/circuito/i)).toHaveLength(1);
  });
});
