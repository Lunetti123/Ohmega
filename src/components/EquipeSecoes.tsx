import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, ExternalLink, FileText, Instagram, Mail, MapPin } from 'lucide-react';
import { CONTATO, EQUIPE, PROJETOS, type ProjetoStatus } from '../data/equipe';
import { REGIMENTO_INTERNO_PDF_URL } from '../lib/publicMode';

/** Botão secundário de alto contraste para superfícies claras (bg-soft e bg-paper). */
export const BTN_LIGHT_SECONDARY =
  'inline-flex min-h-12 md:min-h-10 items-center justify-center gap-2 rounded-control border border-ink/25 bg-paper px-5 py-2 text-sm font-bold text-ink transition-colors duration-150 hover:border-ink hover:bg-soft';

/** Seções editoriais claras reutilizáveis das páginas públicas (Home, Sobre, Infraestrutura e Regras). */
export function Secao({
  id,
  indice,
  subtitulo,
  titulo,
  descricao,
  tom = 'soft',
  children,
}: {
  id: string;
  indice?: string;
  subtitulo?: string;
  titulo: string;
  descricao?: string;
  tom?: 'soft' | 'paper';
  children: ReactNode;
}) {
  const tituloId = `${id}-titulo`;
  const bg = tom === 'paper' ? 'bg-paper' : 'bg-soft';

  return (
    <section
      id={id}
      aria-labelledby={tituloId}
      className={`scroll-mt-20 border-b border-line text-ink last:border-b-0 ${bg}`}
    >
      <div className="mx-auto w-full max-w-[1200px] px-5 py-12 sm:px-8 sm:py-16 print:py-6">
        <div className="border-b-2 border-ohmega-green pb-3">
          {(indice || subtitulo) && (
            <p className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-ohmega-green-700 tabular-nums">
              {indice && subtitulo ? `${indice} · ${subtitulo}` : (indice ?? subtitulo)}
            </p>
          )}
          <h2
            id={tituloId}
            className="text-2xl font-extrabold uppercase tracking-[0.03em] text-ink sm:text-[28px]"
          >
            {titulo}
          </h2>
        </div>

        {descricao && (
          <p className="mt-5 max-w-3xl text-base leading-relaxed text-graphite">{descricao}</p>
        )}

        <div className="mt-8 sm:mt-10 print:mt-4">{children}</div>
      </div>
    </section>
  );
}

function CartaoTexto({
  indice,
  rotulo,
  texto,
}: {
  indice: string;
  rotulo: string;
  texto: string;
}) {
  return (
    <article className="rounded-card border border-line bg-paper p-6 sm:p-8">
      <div className="flex items-center gap-2.5">
        <span className="inline-flex items-center rounded-control border border-ohmega-green/40 bg-ohmega-green-50 px-2 py-0.5 text-[11px] font-bold text-ohmega-green-700 tabular-nums">
          {indice}
        </span>
        <h3 className="text-[11px] font-bold uppercase tracking-[0.08em] text-ohmega-green-700">
          {rotulo}
        </h3>
      </div>
      <p className="mt-4 text-base font-medium leading-relaxed text-ink sm:text-lg">{texto}</p>
    </article>
  );
}

export function SecaoMissaoVisao({
  id = 'missao-visao',
  indice = '01',
  titulo,
  intro,
}: {
  id?: string;
  indice?: string;
  titulo: string;
  intro?: string;
}) {
  return (
    <Secao id={id} indice={indice} subtitulo="Identidade institucional" titulo={titulo}>
      {intro && (
        <p className="mb-8 max-w-3xl text-balance text-lg font-medium leading-relaxed text-graphite">
          {intro}
        </p>
      )}
      <div className="grid gap-5 md:grid-cols-2">
        <CartaoTexto indice="01" rotulo="Missão" texto={EQUIPE.missao} />
        <CartaoTexto indice="02" rotulo="Visão" texto={EQUIPE.visao} />
      </div>
    </Secao>
  );
}

// Selos de status para fundo claro conforme o guia de identidade editorial da equipe
const ESTILO_STATUS: Record<ProjetoStatus, string> = {
  andamento: 'bg-ohmega-green text-ink',
  novo: 'border border-ink bg-paper text-ink',
  concluido: 'border border-line bg-soft text-graphite',
};

export function SecaoProjetos({
  id = 'projetos',
  indice = '02',
}: {
  id?: string;
  indice?: string;
}) {
  return (
    <Secao
      id={id}
      indice={indice}
      subtitulo="Pesquisa, desenvolvimento e extensão"
      titulo="Projetos"
      descricao="Frentes técnicas desenvolvidas pelos graduandos da equipe em sistemas de energia, acionamentos veiculares, prototipagem embarcada e formação aberta à comunidade."
    >
      <div className="grid gap-5 md:grid-cols-3">
        {PROJETOS.map(grupo => (
          <article
            key={grupo.status}
            className="flex flex-col rounded-card border border-line bg-paper p-6 sm:p-7"
          >
            <div>
              <h3
                className={`inline-flex items-center rounded-control px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.08em] ${ESTILO_STATUS[grupo.status]}`}
              >
                {grupo.rotulo}
              </h3>
            </div>
            <ul className="mt-5 list-disc space-y-3 border-t border-line pt-5 pl-5 text-[15px] leading-relaxed text-graphite marker:text-ohmega-green-700">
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

export function SecaoInfraRegras({
  id = 'acesso-publico',
  indice = '03',
}: {
  id?: string;
  indice?: string;
}) {
  return (
    <Secao
      id={id}
      indice={indice}
      subtitulo="Portal aberto UFMT · FAET/DENE"
      titulo="Infraestrutura, Agendamento e Regimento"
      descricao="Consulte os ambientes laboratoriais da equipe, solicite reservas de bancada diretamente pelo sistema online e acesse as normas públicas e o Regimento Interno oficial em PDF."
    >
      <div className="grid gap-5 lg:grid-cols-3">
        <article className="flex flex-col justify-between rounded-card border border-line bg-paper p-6 sm:p-7">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-ohmega-green-700 tabular-nums">
              01 · Espaços e procedimentos
            </span>
            <h3 className="mt-2 text-xl font-extrabold text-ink">
              Infraestrutura e Procedimentos
            </h3>
            <p className="mt-3 text-[15px] leading-relaxed text-graphite">
              Sala colaborativa, bancadas de sistemas embarcados, instrumentação elétrica, modelagem
              OpenDSS e fluxo operacional em quatro etapas na Engenharia Elétrica da UFMT.
            </p>
          </div>
          <div className="mt-6 pt-2">
            <Link to="/infraestrutura" className={`${BTN_LIGHT_SECONDARY} w-full`}>
              Ver infraestrutura e procedimentos
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
        </article>

        <article className="flex flex-col justify-between rounded-card border border-line bg-paper p-6 sm:p-7">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-ohmega-green-700 tabular-nums">
                02 · Reserva online
              </span>
              <span className="inline-flex items-center rounded-control border border-ohmega-green/40 bg-ohmega-green-50 px-2 py-0.5 text-[11px] font-bold uppercase tracking-[0.08em] text-ohmega-green-700">
                Acesso aberto
              </span>
            </div>
            <h3 className="mt-2 text-xl font-extrabold text-ink">
              Agendamento do Laboratório
            </h3>
            <p className="mt-3 text-[15px] leading-relaxed text-graphite">
              Solicite horários de bancada, uso supervisionado de instrumentação, apoio técnico ou
              visitas acadêmicas diretamente pelo formulário público sem exigir login.
            </p>
          </div>
          <div className="mt-6 pt-2">
            <Link to="/agendamento" className="btn-primary w-full">
              <Calendar aria-hidden="true" className="h-4 w-4" />
              Agendar Laboratório
            </Link>
          </div>
        </article>

        <article className="flex flex-col justify-between rounded-card border border-line bg-paper p-6 sm:p-7">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-ohmega-green-700 tabular-nums">
              03 · Governança e normas
            </span>
            <h3 className="mt-2 text-xl font-extrabold text-ink">
              Regras de Uso e Regimento (PDF)
            </h3>
            <p className="mt-3 text-[15px] leading-relaxed text-graphite">
              Normas formalizadas de segurança em bancada, prioridades de reserva, controle de
              almoxarifado, Código de Conduta, Dress Code e Diretrizes de Gerenciamento em PDF.
            </p>
          </div>
          <div className="mt-6 flex flex-col gap-2.5 pt-2">
            <Link to="/regras" className={`${BTN_LIGHT_SECONDARY} w-full`}>
              Consultar regras formalizadas
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
            <a
              href={REGIMENTO_INTERNO_PDF_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-control px-3 py-1.5 text-xs font-bold uppercase tracking-[0.06em] text-ohmega-green-700 transition-colors hover:bg-ohmega-green-50"
            >
              <FileText aria-hidden="true" className="h-4 w-4" />
              Regimento Interno Oficial (PDF)
              <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
            </a>
          </div>
        </article>
      </div>
    </Secao>
  );
}

const LINK_CONTATO =
  'flex items-center gap-4 rounded-card border border-line bg-paper p-5 sm:p-6 transition-colors duration-150 hover:border-ink/40';
const ROTULO_CONTATO = 'block text-[11px] font-bold uppercase tracking-[0.08em] text-mute';
const VALOR_CONTATO = 'mt-0.5 block break-words text-base font-bold text-ink sm:text-lg';

export function SecaoContato({
  id = 'contato',
  indice = '04',
}: {
  id?: string;
  indice?: string;
}) {
  return (
    <Secao
      id={id}
      indice={indice}
      subtitulo="Canais institucionais"
      titulo="Contato e Localização"
    >
      <ul className="grid gap-4 lg:grid-cols-3">
        <li>
          <a
            href={CONTATO.instagram.url}
            target="_blank"
            rel="noopener noreferrer"
            className={LINK_CONTATO}
          >
            <Instagram aria-hidden="true" className="h-5 w-5 shrink-0 text-ohmega-green-700" />
            <span className="min-w-0">
              <span className={ROTULO_CONTATO}>Instagram oficial</span>
              <span className={VALOR_CONTATO}>{CONTATO.instagram.usuario}</span>
            </span>
            <ExternalLink aria-hidden="true" className="ml-auto h-4 w-4 shrink-0 text-mute" />
            <span className="sr-only">(abre em outra aba)</span>
          </a>
        </li>
        <li>
          <a href={`mailto:${CONTATO.email}`} className={LINK_CONTATO}>
            <Mail aria-hidden="true" className="h-5 w-5 shrink-0 text-ohmega-green-700" />
            <span className="min-w-0">
              <span className={ROTULO_CONTATO}>E-mail institucional</span>
              <span className={VALOR_CONTATO}>{CONTATO.email}</span>
            </span>
          </a>
        </li>
        <li className="flex items-center gap-4 rounded-card border border-line bg-paper p-5 sm:p-6">
          <MapPin aria-hidden="true" className="h-5 w-5 shrink-0 text-ohmega-green-700" />
          <div className="min-w-0">
            <span className={ROTULO_CONTATO}>Unidade acadêmica</span>
            <span className="mt-0.5 block text-sm font-bold leading-snug text-ink sm:text-base">
              FAET / Engenharia Elétrica (DENE) · UFMT — Campus Cuiabá
            </span>
          </div>
        </li>
      </ul>
    </Secao>
  );
}
