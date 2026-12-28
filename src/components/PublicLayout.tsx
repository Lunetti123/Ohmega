import { useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Calendar, ExternalLink, FileText, LayoutDashboard, Mail, Menu, X } from 'lucide-react';
import { CONTATO } from '../data/equipe';
import { REGIMENTO_INTERNO_PDF_URL } from '../lib/publicMode';
import Logo from './Logo';

export interface PublicNavItem {
  href: string;
  label: string;
}

export interface PublicLayoutProps {
  children: ReactNode;
  /** Mantido na assinatura apenas para compatibilidade de tipos entre páginas públicas. */
  nav?: PublicNavItem[];
  /** Mantido para compatibilidade; o cabeçalho institucional exibe sempre a marca completa. */
  compactLogo?: boolean;
}

const PUBLIC_PAGES = [
  { to: '/', label: 'Início' },
  { to: '/sobre', label: 'Sobre' },
  { to: '/infraestrutura', label: 'Infraestrutura' },
  { to: '/regras', label: 'Regras e Regimento' },
  { to: '/agendamento', label: 'Agendamento' },
] as const;

/** Cabeçalho institucional de barra única, corpo editorial claro e rodapé de 3 colunas. */
export default function PublicLayout({ children }: PublicLayoutProps) {
  const { pathname } = useLocation();
  const [rotaMenuAberto, setRotaMenuAberto] = useState<string | null>(null);
  const menuAberto = rotaMenuAberto === pathname;

  function alternarMenu() {
    setRotaMenuAberto(atual => (atual === pathname ? null : pathname));
  }

  function fecharMenu() {
    setRotaMenuAberto(null);
  }

  return (
    <div className="flex min-h-screen flex-col bg-soft text-ink">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-ohmega-green focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-ink"
      >
        Ir para o conteúdo
      </a>

      <header className="sticky top-0 z-40 border-b border-night-line bg-night text-soft print:static print:border-line">
        <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between gap-3 px-5 sm:h-[72px] sm:px-8">
          <div className="flex shrink-0 items-center gap-3.5">
            <Link
              to="/"
              onClick={fecharMenu}
              aria-label="Ohmega, página inicial"
              className="inline-flex items-center rounded-control py-1"
            >
              <Logo variant="full" size={30} decorative />
            </Link>
            <span aria-hidden="true" className="hidden h-5 w-px bg-night-line xl:block" />
            <span className="hidden text-[11px] font-bold uppercase tracking-[0.08em] text-night-mute xl:block">
              UFMT · FAET/DENE
            </span>
          </div>

          <nav
            aria-label="Páginas públicas"
            className="hidden items-center gap-1 lg:gap-1.5 md:flex print:hidden"
          >
            {PUBLIC_PAGES.map(page => {
              const ativo = pathname === page.to;
              return (
                <Link
                  key={page.to}
                  to={page.to}
                  aria-current={ativo ? 'page' : undefined}
                  className={`whitespace-nowrap rounded-control px-2.5 py-1.5 text-xs font-semibold transition-colors duration-150 lg:px-3 lg:text-[13px] ${
                    ativo
                      ? 'border border-night-line bg-night-2 text-soft'
                      : 'border border-transparent text-night-mute hover:bg-night-2/70 hover:text-soft'
                  }`}
                >
                  {page.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden shrink-0 items-center gap-2 lg:gap-2.5 md:flex print:hidden">
            <Link
              to="/dashboard"
              className="btn-secondary whitespace-nowrap px-3 py-1.5 text-xs lg:px-4 lg:text-[13px]"
            >
              Painel
            </Link>
            <Link
              to="/agendamento"
              className="btn-primary whitespace-nowrap px-3.5 py-1.5 text-xs lg:px-4 lg:text-[13px]"
            >
              Agendar Laboratório
            </Link>
          </div>

          <button
            type="button"
            onClick={alternarMenu}
            aria-expanded={menuAberto}
            aria-controls="menu-publico-mobile"
            aria-label="Abrir menu de navegação"
            className="inline-flex h-11 w-11 items-center justify-center rounded-control border border-night-line bg-night-2 text-soft transition-colors duration-150 hover:border-night-edge md:hidden print:hidden"
          >
            {menuAberto ? (
              <X aria-hidden="true" className="h-5 w-5" />
            ) : (
              <Menu aria-hidden="true" className="h-5 w-5" />
            )}
          </button>
        </div>

        {menuAberto && (
          <nav
            id="menu-publico-mobile"
            aria-label="Menu de navegação móvel"
            className="border-t border-night-line bg-night px-5 py-4 md:hidden print:hidden"
          >
            <ul className="space-y-1">
              {PUBLIC_PAGES.map(page => {
                const ativo = pathname === page.to;
                return (
                  <li key={page.to}>
                    <Link
                      to={page.to}
                      onClick={fecharMenu}
                      aria-current={ativo ? 'page' : undefined}
                      className={`flex min-h-11 items-center justify-between rounded-control px-3.5 py-2 text-sm font-semibold transition-colors duration-150 ${
                        ativo
                          ? 'border border-night-line bg-night-2 text-soft'
                          : 'text-night-mute hover:bg-night-2/60 hover:text-soft'
                      }`}
                    >
                      <span>{page.label}</span>
                      {ativo && (
                        <span
                          aria-hidden="true"
                          className="h-2 w-2 rounded-control bg-ohmega-green"
                        />
                      )}
                    </Link>
                  </li>
                );
              })}
              <li>
                <Link
                  to="/dashboard"
                  onClick={fecharMenu}
                  className="flex min-h-11 items-center gap-2.5 rounded-control px-3.5 py-2 text-sm font-semibold text-night-mute transition-colors duration-150 hover:bg-night-2/60 hover:text-soft"
                >
                  <LayoutDashboard aria-hidden="true" className="h-4 w-4 text-ohmega-green" />
                  Painel da Equipe
                </Link>
              </li>
              <li>
                <a
                  href={REGIMENTO_INTERNO_PDF_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={fecharMenu}
                  className="flex min-h-11 items-center justify-between rounded-control px-3.5 py-2 text-sm font-semibold text-night-mute transition-colors duration-150 hover:bg-night-2/60 hover:text-soft"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <FileText aria-hidden="true" className="h-4 w-4 text-ohmega-green" />
                    Regimento Interno (PDF)
                  </span>
                  <ExternalLink aria-hidden="true" className="h-4 w-4 text-night-dim" />
                </a>
              </li>
            </ul>

            <div className="mt-4 border-t border-night-line pt-4">
              <Link to="/agendamento" onClick={fecharMenu} className="btn-primary w-full">
                <Calendar aria-hidden="true" className="h-4 w-4" />
                Agendar Laboratório
              </Link>
            </div>
          </nav>
        )}
      </header>

      <main id="conteudo" className="flex-1">
        {children}
      </main>

      <footer className="border-t border-night-line bg-night text-soft print:border-line">
        <div className="mx-auto w-full max-w-[1200px] px-5 py-12 sm:px-8">
          <div className="grid gap-10 md:grid-cols-3">
            <div>
              <Logo variant="full" size={28} decorative />
              <p className="mt-4 text-sm leading-relaxed text-night-mute">
                Equipe Ohmega · Departamento de Engenharia Elétrica (FAET/DENE) · Universidade
                Federal de Mato Grosso (UFMT) — Campus Cuiabá.
              </p>
              <p className="mt-3 text-xs leading-relaxed text-night-dim">
                Pesquisa, prototipagem e extensão universitária em mobilidade elétrica e sistemas de
                energia.
              </p>
            </div>

            <div className="print:hidden">
              <h2 className="text-[11px] font-bold uppercase tracking-[0.08em] text-ohmega-green">
                Navegação Pública
              </h2>
              <ul className="mt-4 space-y-2.5 text-sm font-semibold text-night-mute">
                <li>
                  <Link to="/" className="rounded-control py-0.5 transition-colors hover:text-soft">
                    Início
                  </Link>
                </li>
                <li>
                  <Link
                    to="/sobre"
                    className="rounded-control py-0.5 transition-colors hover:text-soft"
                  >
                    Sobre a equipe
                  </Link>
                </li>
                <li>
                  <Link
                    to="/infraestrutura"
                    className="rounded-control py-0.5 transition-colors hover:text-soft"
                  >
                    Infraestrutura e procedimentos
                  </Link>
                </li>
                <li>
                  <Link
                    to="/regras"
                    className="rounded-control py-0.5 transition-colors hover:text-soft"
                  >
                    Regras e regimento
                  </Link>
                </li>
                <li>
                  <Link
                    to="/agendamento"
                    className="rounded-control py-0.5 transition-colors hover:text-soft"
                  >
                    Agendamento do laboratório
                  </Link>
                </li>
                <li>
                  <Link
                    to="/dashboard"
                    className="rounded-control py-0.5 transition-colors hover:text-soft"
                  >
                    Painel de projetos
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="text-[11px] font-bold uppercase tracking-[0.08em] text-ohmega-green">
                Documentos e Contato
              </h2>
              <ul className="mt-4 space-y-3 text-sm font-semibold text-night-mute">
                <li>
                  <a
                    href={REGIMENTO_INTERNO_PDF_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-control py-0.5 text-soft transition-colors hover:text-ohmega-green"
                  >
                    <FileText aria-hidden="true" className="h-4 w-4 shrink-0 text-ohmega-green" />
                    <span>Regimento Interno (PDF)</span>
                    <ExternalLink aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-night-dim" />
                  </a>
                </li>
                <li>
                  <a
                    href={`mailto:${CONTATO.email}`}
                    className="inline-flex items-center gap-2 rounded-control py-0.5 transition-colors hover:text-soft"
                  >
                    <Mail aria-hidden="true" className="h-4 w-4 shrink-0 text-ohmega-green" />
                    <span>{CONTATO.email}</span>
                  </a>
                </li>
                <li>
                  <a
                    href={CONTATO.instagram.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-control py-0.5 transition-colors hover:text-soft"
                  >
                    <span>Instagram {CONTATO.instagram.usuario}</span>
                    <ExternalLink aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-night-dim" />
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col gap-2 border-t border-night-line pt-6 text-xs text-night-dim sm:flex-row sm:items-center sm:justify-between">
            <p>Ohmega UFMT · Engenharia Elétrica (FAET/DENE) · Cuiabá, MT</p>
            <p>Portal público institucional aberto para consulta acadêmica e avaliação</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
