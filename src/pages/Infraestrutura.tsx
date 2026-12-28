import { Link } from 'react-router-dom';
import { Calendar, ExternalLink, FileText, Mail } from 'lucide-react';
import PublicLayout from '../components/PublicLayout';
import { BTN_LIGHT_SECONDARY, Secao, SecaoContato } from '../components/EquipeSecoes';
import { CONTATO } from '../data/equipe';
import {
  AMBIENTES_INFRA,
  INFRA_META,
  MODALIDADES_ACESSO,
  PARAMETROS_OPERACIONAIS,
  PROCEDIMENTOS_USO,
} from '../data/infraestrutura';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { REGIMENTO_INTERNO_PDF_URL } from '../lib/publicMode';

const MAILTO_AGENDAMENTO = `mailto:${CONTATO.email}?subject=${encodeURIComponent(
  'Solicitação de agendamento — Infraestrutura Ohmega UFMT',
)}`;

export default function Infraestrutura() {
  useDocumentTitle(INFRA_META.titulo);

  return (
    <PublicLayout>
      <section aria-labelledby="titulo-infra" className="border-b border-night-line bg-night text-soft">
        <div className="mx-auto w-full max-w-[1200px] px-5 py-12 sm:px-8 sm:py-16">
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-ohmega-green">
            Página pública institucional · UFMT · Uso Multiusuário
          </p>
          <h1
            id="titulo-infra"
            className="mt-3 text-3xl font-extrabold uppercase leading-tight tracking-[0.03em] sm:text-4xl"
          >
            {INFRA_META.titulo}
          </h1>
          <p className="mt-5 max-w-3xl text-balance text-base leading-relaxed text-night-mute sm:text-lg">
            {INFRA_META.resumo}
          </p>

          <dl className="mt-8 grid gap-4 sm:grid-cols-3">
            <div className="rounded-card border border-night-line bg-night-2 p-5">
              <dt className="text-[11px] font-bold uppercase tracking-[0.08em] text-night-mute">
                Unidade acadêmica
              </dt>
              <dd className="mt-2 text-sm font-semibold leading-relaxed text-soft">
                {INFRA_META.vinculo}
              </dd>
            </div>
            <div className="rounded-card border border-night-line bg-night-2 p-5">
              <dt className="text-[11px] font-bold uppercase tracking-[0.08em] text-night-mute">
                Localização
              </dt>
              <dd className="mt-2 text-sm font-semibold leading-relaxed text-soft">
                {INFRA_META.campus}
              </dd>
            </div>
            <div className="rounded-card border border-night-line bg-night-2 p-5">
              <dt className="text-[11px] font-bold uppercase tracking-[0.08em] text-night-mute">
                Orientação docente
              </dt>
              <dd className="mt-2 text-sm font-semibold leading-relaxed text-soft">
                {INFRA_META.orientacao}
              </dd>
            </div>
          </dl>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap print:hidden">
            <Link to="/agendamento" className="btn-primary">
              <Calendar aria-hidden="true" className="h-4 w-4" />
              Agendar Uso do Laboratório
            </Link>
            <Link to="/regras" className="btn-secondary">
              <FileText aria-hidden="true" className="h-4 w-4" />
              Ler regras formalizadas de uso
            </Link>
            <a
              href={REGIMENTO_INTERNO_PDF_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary"
            >
              Regimento Interno (PDF)
              <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </section>

      <Secao
        id="ambientes"
        indice="01"
        subtitulo="Capacidade instalada"
        titulo="Infraestrutura e Recursos Técnicos"
        descricao="A estrutura da Ohmega reúne espaço físico na Engenharia Elétrica da UFMT, bancadas de desenvolvimento eletrônico, instrumentação elétrica, ferramentas de simulação e plataforma web para agendamento e controle de acervo."
      >
        <div className="grid gap-5 lg:grid-cols-2">
          {AMBIENTES_INFRA.map(ambiente => (
            <article
              key={ambiente.codigo}
              className="rounded-card border border-line bg-paper p-6 sm:p-7"
            >
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center rounded-control bg-ohmega-green px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-ink tabular-nums">
                  {ambiente.codigo}
                </span>
                <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-ohmega-green-700">
                  {ambiente.categoria}
                </span>
              </div>
              <h3 className="mt-3 text-lg font-extrabold text-ink sm:text-xl">{ambiente.nome}</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-graphite sm:text-[15px]">
                {ambiente.descricao}
              </p>
              <ul className="mt-4 list-disc space-y-2 border-t border-line pt-4 pl-5 text-sm leading-relaxed text-graphite marker:text-ohmega-green-700">
                {ambiente.recursos.map(recurso => (
                  <li key={recurso}>{recurso}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </Secao>

      <Secao
        id="modalidades-acesso"
        indice="02"
        subtitulo="Acesso compartilhado e multiusuário"
        titulo="Quem Pode Utilizar e Modalidades de Acesso"
        tom="paper"
        descricao="Em alinhamento às diretrizes institucionais de pesquisa e extensão da UFMT, a infraestrutura atende projetos de pesquisa científica, iniciação científica e tecnológica, pós-graduação, TCCs e atividades de extensão."
      >
        <div className="grid gap-5 md:grid-cols-3">
          {MODALIDADES_ACESSO.map(modalidade => (
            <article
              key={modalidade.perfil}
              className="flex flex-col justify-between rounded-card border border-line bg-soft p-6"
            >
              <div>
                <span className="inline-flex items-center rounded-control border border-ohmega-green/40 bg-ohmega-green-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-ohmega-green-700">
                  {modalidade.regime}
                </span>
                <h3 className="mt-4 text-lg font-extrabold text-ink">{modalidade.perfil}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-graphite">
                  {modalidade.descricao}
                </p>
              </div>
              <p className="mt-5 border-t border-line pt-4 text-xs font-semibold text-ink">
                <span className="block text-[11px] font-bold uppercase tracking-[0.08em] text-ohmega-green-700">
                  Canal oficial
                </span>
                <span className="mt-1 block text-graphite">{modalidade.canal}</span>
              </p>
            </article>
          ))}
        </div>
      </Secao>

      <Secao
        id="procedimentos"
        indice="03"
        subtitulo="Fluxo padronizado"
        titulo="Procedimentos de Acesso, Agendamento e Utilização"
        descricao="O atendimento segue quatro etapas documentadas, desde a reserva formal até a devolução conferida dos recursos utilizados."
      >
        <ol className="grid gap-5 md:grid-cols-2">
          {PROCEDIMENTOS_USO.map(etapa => (
            <li key={etapa.ordem} className="rounded-card border border-line bg-paper p-6 sm:p-7">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center rounded-control bg-ohmega-green px-2.5 py-1 text-xs font-extrabold text-ink tabular-nums">
                  Etapa {etapa.ordem}
                </span>
                <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-ohmega-green-700">
                  {etapa.eixo}
                </span>
              </div>
              <h3 className="mt-3 text-lg font-extrabold text-ink">{etapa.titulo}</h3>
              <p className="mt-2 text-sm leading-relaxed text-graphite">{etapa.resumo}</p>
              <ul className="mt-4 list-disc space-y-2 border-t border-line pt-4 pl-5 text-sm leading-relaxed text-graphite marker:text-ohmega-green-700">
                {etapa.acoes.map(acao => (
                  <li key={acao}>{acao}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </Secao>

      <Secao
        id="prazos-canais"
        indice="04"
        subtitulo="Parâmetros operacionais"
        titulo="Prazos e Canais de Atendimento"
        tom="paper"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          {PARAMETROS_OPERACIONAIS.map(parametro => (
            <div key={parametro.item} className="rounded-card border border-line bg-soft p-5">
              <h3 className="text-[11px] font-bold uppercase tracking-[0.08em] text-ohmega-green-700">
                {parametro.item}
              </h3>
              <p className="mt-2 text-sm font-semibold leading-relaxed text-ink sm:text-base">
                {parametro.regra}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-card border border-ohmega-green/40 bg-ohmega-green-50 p-6 sm:flex-row sm:items-center print:hidden">
          <div>
            <h3 className="text-base font-extrabold text-ink sm:text-lg">
              Pronto para reservar um horário ou consultar as normas?
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-graphite">
              O agendamento está aberto online sem necessidade de login e exige ciência das regras
              de segurança e do Regimento Interno.
            </p>
          </div>
          <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
            <Link to="/agendamento" className="btn-primary shrink-0">
              Agendar Laboratório
            </Link>
            <a href={MAILTO_AGENDAMENTO} className={`${BTN_LIGHT_SECONDARY} shrink-0`}>
              <Mail aria-hidden="true" className="h-4 w-4" />
              E-mail institucional
            </a>
          </div>
        </div>
      </Secao>

      <SecaoContato indice="05" />
    </PublicLayout>
  );
}
