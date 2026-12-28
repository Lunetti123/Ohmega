import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Logo from './Logo';

export interface PublicNavItem {
  href: string;
  label: string;
}

interface PublicLayoutProps {
  children: ReactNode;
  /** Links de âncora opcionais da página atual. */
  nav?: PublicNavItem[];
  /** Na Home a logo completa já aparece no hero, então o cabeçalho mostra só o símbolo. */
  compactLogo?: boolean;
}

const PUBLIC_PAGES = [
  { to: '/', label: 'Início' },
  { to: '/sobre', label: 'Sobre' },
  { to: '/infraestrutura', label: 'Infraestrutura' },
  { to: '/regras', label: 'Regras' },
] as const;

/** Cabeçalho, navegação pública responsiva, rodapé e fundo escuro das páginas públicas. */
export default function PublicLayout({
  children,
  nav = [],
  compactLogo = false,
}: PublicLayoutProps) {
  const { pathname } = useLocation();

  return (
    <div className="flex min-h-screen flex-col bg-night text-soft">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-ohmega-green focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-ink"
      >
        Ir para o conteúdo
      </a>

      <header className="border-b border-night-line print:border-line">
        <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between gap-4 px-5 sm:px-8">
          <Link to="/" aria-label="Ohmega, página inicial" className="rounded-control">
            <Logo
              variant={compactLogo ? 'symbol' : 'full'}
              size={compactLogo ? 32 : 34}
              decorative
            />
          </Link>

          <nav
            aria-label="Páginas públicas"
            className="hidden items-center gap-7 md:flex print:hidden"
          >
            {PUBLIC_PAGES.map(page => {
              const ativo = pathname === page.to;
              return (
                <Link
                  key={page.to}
                  to={page.to}
                  aria-current={ativo ? 'page' : undefined}
                  className={`rounded-control py-1 text-[13px] font-semibold transition-colors duration-150 ${
                    ativo
                      ? 'text-soft underline decoration-ohmega-green decoration-2 underline-offset-8'
                      : 'text-night-mute hover:text-soft'
                  }`}
                >
                  {page.label}
                </Link>
              );
            })}
          </nav>

          <Link to="/login" className="btn-secondary print:hidden">
            Entrar
          </Link>
        </div>

        {/* Barra de navegação rápida no celular: visível acima da dobra em telas a partir de 360 px */}
        <nav
          aria-label="Navegação rápida"
          className="border-t border-night-line md:hidden print:hidden"
        >
          <div className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center gap-x-5 gap-y-1 px-5 py-2">
            {PUBLIC_PAGES.map(page => {
              const ativo = pathname === page.to;
              return (
                <Link
                  key={page.to}
                  to={page.to}
                  aria-current={ativo ? 'page' : undefined}
                  className={`rounded-control py-1.5 text-xs font-semibold transition-colors duration-150 ${
                    ativo
                      ? 'text-soft underline decoration-ohmega-green decoration-2 underline-offset-4'
                      : 'text-night-mute hover:text-soft'
                  }`}
                >
                  {page.label}
                </Link>
              );
            })}
          </div>
        </nav>

        {nav.length > 0 && (
          <nav
            aria-label="Seções da página"
            className="hidden border-t border-night-line bg-night-2/60 md:block print:hidden"
          >
            <div className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center gap-6 px-5 py-2.5 sm:px-8">
              <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-ohmega-green">
                Nesta página
              </span>
              {nav.map(item => (
                <a
                  key={item.href}
                  href={item.href}
                  className="rounded-control text-xs font-semibold text-night-mute transition-colors duration-150 hover:text-soft"
                >
                  {item.label}
                </a>
              ))}
            </div>
          </nav>
        )}
      </header>

      <main id="conteudo" className="flex-1">
        {children}
      </main>

      <footer className="border-t border-night-line print:border-line">
        <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-4 px-5 py-8 text-sm text-night-dim sm:px-8 lg:flex-row lg:items-center lg:justify-between">
          <p>Ohmega · Engenharia Elétrica · Universidade Federal de Mato Grosso (UFMT)</p>
          <nav
            aria-label="Rodapé"
            className="-my-1 flex flex-wrap gap-x-6 gap-y-2 font-semibold print:hidden"
          >
            <Link
              to="/"
              className="rounded-control py-1.5 transition-colors duration-150 hover:text-soft"
            >
              Início
            </Link>
            <Link
              to="/sobre"
              className="rounded-control py-1.5 transition-colors duration-150 hover:text-soft"
            >
              Sobre a equipe
            </Link>
            <Link
              to="/infraestrutura"
              className="rounded-control py-1.5 transition-colors duration-150 hover:text-soft"
            >
              Infraestrutura
            </Link>
            <Link
              to="/regras"
              className="rounded-control py-1.5 transition-colors duration-150 hover:text-soft"
            >
              Regras de uso
            </Link>
            <Link
              to="/login"
              className="rounded-control py-1.5 transition-colors duration-150 hover:text-soft"
            >
              Entrar
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
