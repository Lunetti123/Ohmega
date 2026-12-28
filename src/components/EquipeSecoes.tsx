import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink, Instagram, Mail } from 'lucide-react';
import { CONTATO, EQUIPE, PROJETOS, type ProjetoStatus } from '../data/equipe';

/** Seções reutilizáveis das páginas públicas (Home, Sobre, Infraestrutura e Regras). */

export function Secao({
  id,
  titulo,
  children,
}: {
  id: string;
  titulo: string;
  children: ReactNode;
}) {
  const tituloId = `${id}-titulo`;
  return (
    <section
      id={id}
      aria-labelledby={tituloId}
      className="scroll-mt-4 border-b border-night-line last:border-b-0 print:border-line"
    >
      <div className="mx-auto w-full max-w-[1200px] px-5 py-12 sm:px-8 sm:py-16 print:py-6">
        <h2
          id={tituloId}
          className="border-b border-ohmega-green pb-4 text-2xl font-extrabold uppercase tracking-[0.03em] sm:text-[28px]"
        >
          {titulo}
        </h2>
        <div className="mt-8 sm:mt-10 print:mt-4">{children}</div>
      </div>
    </section>
  );
}

function CartaoTexto({ rotulo, texto }: { rotulo: string; texto: string }) {
  return (
    <article className="rounded-card border border-night-line bg-night-2 p-6 sm:p-8">
      <h3 className="text-[11px] font-bold uppercase tracking-[0.08em] text-ohmega-green">
        {rotulo}
      </h3>
      <p className="mt-3 text-base leading-relaxed sm:text-lg">{texto}</p>
    </article>
  );
}

export function SecaoMissaoVisao({
  id = 'missao-visao',
  titulo,
  intro,
}: {
  id?: string;
  titulo: string;
  intro?: string;
}) {
  return (
    <Secao id={id} titulo={titulo}>
      {intro && (
        <p className="mb-8 max-w-3xl text-balance text-lg leading-relaxed text-night-mute">
          {intro}
        </p>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        <CartaoTexto rotulo="Missão" texto={EQUIPE.missao} />
        <CartaoTexto rotulo="Visão" texto={EQUIPE.visao} />
      </div>
    </Secao>
  );
}

// Selos de status no padrão do guia: verde sólido, contorno e cinza fechado
const ESTILO_STATUS: Record<ProjetoStatus, string> = {
  andamento: 'bg-ohmega-green text-ink',
  novo: 'border border-soft text-soft',
  concluido: 'bg-night-line text-night-mute',
};

export function SecaoProjetos({ id = 'projetos' }: { id?: string }) {
  return (
    <Secao id={id} titulo="Projetos">
      <div className="grid gap-4 md:grid-cols-3">
        {PROJETOS.map(grupo => (
          <article
            key={grupo.status}
            className="rounded-card border border-night-line bg-night-2 p-6"
          >
            <h3
              className={`inline-flex items-center rounded-control px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.08em] ${ESTILO_STATUS[grupo.status]}`}
            >
              {grupo.rotulo}
            </h3>
            <ul className="mt-5 list-disc space-y-3 pl-5 text-[15px] leading-relaxed marker:text-ohmega-green">
              {grupo.itens.map(item => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </Secao>
  );
}

export function SecaoInfraRegras({ id = 'acesso-publico' }: { id?: string }) {
  return (
    <Secao id={id} titulo="Infraestrutura e Normas de Uso">
      <div className="grid gap-4 md:grid-cols-2">
        <article className="flex flex-col justify-between rounded-card border border-night-line bg-night-2 p-6 sm:p-8">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-ohmega-green">
              Espaços, bancadas e agendamento
            </span>
            <h3 className="mt-2 text-xl font-extrabold">Infraestrutura e Procedimentos</h3>
            <p className="mt-3 text-[15px] leading-relaxed text-night-mute">
              Conheça a sala da equipe, as bancadas de prototipagem, a instrumentação disponível e o
              passo a passo para solicitar acesso, agendar horários e utilizar o acervo na UFMT.
            </p>
          </div>
          <div className="mt-6">
            <Link to="/infraestrutura" className="btn-secondary w-full sm:w-auto">
              Ver infraestrutura e procedimentos
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
        </article>

        <article className="flex flex-col justify-between rounded-card border border-night-line bg-night-2 p-6 sm:p-8">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-ohmega-green">
              Documento institucional público
            </span>
            <h3 className="mt-2 text-xl font-extrabold">
              Regras de Acesso, Agendamento e Utilização
            </h3>
            <p className="mt-3 text-[15px] leading-relaxed text-night-mute">
              Consulte as normas formalizadas de credenciamento, prioridades de reserva, segurança
              elétrica em bancada, empréstimo de almoxarifado e responsabilidades dos usuários.
            </p>
          </div>
          <div className="mt-6">
            <Link to="/regras" className="btn-secondary w-full sm:w-auto">
              Consultar regras formalizadas
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
        </article>
      </div>
    </Secao>
  );
}

const LINK_CONTATO =
  'flex items-center gap-4 rounded-card border border-night-line bg-night-2 p-5 transition-colors duration-150 hover:border-night-edge';
const ROTULO_CONTATO = 'block text-[11px] font-bold uppercase tracking-[0.08em] text-night-mute';
const VALOR_CONTATO = 'block break-words text-base font-bold sm:text-lg';

export function SecaoContato({ id = 'contato' }: { id?: string }) {
  return (
    <Secao id={id} titulo="Contato">
      <ul className="grid gap-4 sm:grid-cols-2">
        <li>
          <a
            href={CONTATO.instagram.url}
            target="_blank"
            rel="noopener noreferrer"
            className={LINK_CONTATO}
          >
            <Instagram aria-hidden="true" className="h-5 w-5 shrink-0 text-ohmega-green" />
            <span className="min-w-0">
              <span className={ROTULO_CONTATO}>Instagram</span>
              <span className={VALOR_CONTATO}>{CONTATO.instagram.usuario}</span>
            </span>
            <ExternalLink aria-hidden="true" className="ml-auto h-4 w-4 shrink-0 text-night-dim" />
            <span className="sr-only">(abre em outra aba)</span>
          </a>
        </li>
        <li>
          <a href={`mailto:${CONTATO.email}`} className={LINK_CONTATO}>
            <Mail aria-hidden="true" className="h-5 w-5 shrink-0 text-ohmega-green" />
            <span className="min-w-0">
              <span className={ROTULO_CONTATO}>E-mail</span>
              <span className={VALOR_CONTATO}>{CONTATO.email}</span>
            </span>
          </a>
        </li>
      </ul>
    </Secao>
  );
}
