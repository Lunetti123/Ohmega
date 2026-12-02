import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import Logo from './Logo';

export interface PublicNavItem {
  href: string;
  label: string;
}

interface PublicLayoutProps {
  children: ReactNode;
  /** Links de âncora no cabeçalho. Só aparecem a partir de 768 px. */
  nav?: PublicNavItem[];
  /** Na Home a logo completa já aparece no hero, então o cabeçalho mostra só o símbolo. */
  compactLogo?: boolean;
}

/** Cabeçalho, rodapé e fundo escuro das páginas públicas (Home e Sobre). */
export default function PublicLayout({
  children,
  nav = [],
  compactLogo = false,
}: PublicLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col bg-night text-soft">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-ohmega-green focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-ink"
      >
        Ir para o conteúdo
      </a>

      <header className="border-b border-night-line">
        <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between gap-4 px-5 sm:px-8">
          <Link to="/" aria-label="Ohmega, página inicial" className="rounded-control">
            <Logo
              variant={compactLogo ? 'symbol' : 'full'}
              size={compactLogo ? 32 : 34}
              decorative
            />
          </Link>

          {nav.length > 0 && (
            <nav aria-label="Seções da página" className="hidden items-center gap-8 md:flex">
              {nav.map(item => (
                <a
                  key={item.href}
                  href={item.href}
                  className="rounded-control text-[13px] font-semibold text-night-mute transition-colors duration-150 hover:text-soft"
                >
                  {item.label}
                </a>
              ))}
            </nav>
          )}

          <Link to="/login" className="btn-secondary">
            Entrar
          </Link>
        </div>
      </header>

      <main id="conteudo" className="flex-1">
        {children}
      </main>

      <footer className="border-t border-night-line">
        <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-4 px-5 py-8 text-sm text-night-dim sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>Ohmega · Engenharia Elétrica · Universidade Federal de Mato Grosso (UFMT)</p>
          <nav aria-label="Rodapé" className="-my-2 flex gap-6 font-semibold">
            <Link
              to="/"
              className="rounded-control py-2 transition-colors duration-150 hover:text-soft"
            >
              Início
            </Link>
            <Link
              to="/sobre"
              className="rounded-control py-2 transition-colors duration-150 hover:text-soft"
            >
              Sobre a equipe
            </Link>
            <Link
              to="/login"
              className="rounded-control py-2 transition-colors duration-150 hover:text-soft"
            >
              Entrar
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
