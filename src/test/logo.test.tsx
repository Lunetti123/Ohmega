import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import Logo from '../components/Logo';

describe('Logo', () => {
  it('o símbolo é uma imagem com o nome da marca', () => {
    render(<Logo variant="symbol" />);
    expect(screen.getByRole('img', { name: 'Ohmega' })).toBeInTheDocument();
  });

  it('o nome usa o wordmark oficial, com texto alternativo e a cor certa', () => {
    render(<Logo variant="wordmark" tone="green" />);
    const img = screen.getByAltText('Ohmega');
    expect(img.getAttribute('src')).toBe('/brand/wordmark-verde-480.png');
    expect(img.getAttribute('srcset')).toContain('/brand/wordmark-verde.png 960w');
  });

  it('o conjunto é anunciado uma vez só, sem repetir símbolo e nome', () => {
    render(<Logo variant="full" />);
    expect(screen.getAllByRole('img')).toHaveLength(1);
    expect(screen.getByRole('img', { name: 'Ohmega' })).toBeInTheDocument();
  });

  it('decorative esconde a logo dos leitores de tela', () => {
    render(<Logo variant="full" decorative />);
    expect(screen.queryByRole('img')).toBeNull();
  });

  it('aceita outro texto alternativo', () => {
    render(<Logo label="Ohmega UFMT" />);
    expect(screen.getByRole('img', { name: 'Ohmega UFMT' })).toBeInTheDocument();
  });

  it('não desenha texto: a marca é só imagem', () => {
    const { container } = render(<Logo variant="full" />);
    expect(container.textContent).toBe('');
  });
});
