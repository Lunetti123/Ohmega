import { Link } from 'react-router-dom';
import { FileText, Mail } from 'lucide-react';
import PublicLayout from '../components/PublicLayout';
import { Secao, SecaoContato } from '../components/EquipeSecoes';
import { CONTATO } from '../data/equipe';
import {
  AMBIENTES_INFRA,
  INFRA_META,
  MODALIDADES_ACESSO,
  PARAMETROS_OPERACIONAIS,
  PROCEDIMENTOS_USO,
} from '../data/infraestrutura';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const NAV = [
  { href: '#ambientes', label: 'Ambientes e recursos' },
  { href: '#modalidades-acesso', label: 'Quem pode acessar' },
  { href: '#procedimentos', label: 'Procedimentos passo a passo' },
  { href: '#prazos-canais', label: 'Prazos e canais' },
];

const MAILTO_AGENDAMENTO = `mailto:${CONTATO.email}?subject=${encodeURIComponent(
  'Solicitação de agendamento — Infraestrutura Ohmega UFMT',
)}`;

export default function Infraestrutura() {
  useDocumentTitle(INFRA_META.titulo);

  return (
    <PublicLayout nav={NAV}>
      <section aria-labelledby="titulo-infra" className="border-b border-night-line">
        <div className="mx-auto w-full max-w-[1200px] px-5 py-12 sm:px-8 sm:py-16">
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-ohmega-green">
            Página pública institucional · UFMT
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
              <dd className="mt-2 text-sm font-semibold leading-relaxed">{INFRA_META.vinculo}</dd>
            </div>
            <div className="rounded-card border border-night-line bg-night-2 p-5">
              <dt className="text-[11px] font-bold uppercase tracking-[0.08em] text-night-mute">
                Localização
              </dt>
              <dd className="mt-2 text-sm font-semibold leading-relaxed">{INFRA_META.campus}</dd>
            </div>
            <div className="rounded-card border border-night-line bg-night-2 p-5">
              <dt className="text-[11px] font-bold uppercase tracking-[0.08em] text-night-mute">
                Orientação docente
              </dt>
              <dd className="mt-2 text-sm font-semibold leading-relaxed">
                {INFRA_META.orientacao}
              </dd>
            </div>
          </dl>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap print:hidden">
            <a href={MAILTO_AGENDAMENTO} className="btn-primary">
              <Mail aria-hidden="true" className="h-4 w-4" />
              Solicitar agendamento por e-mail
            </a>
            <Link to="/regras" className="btn-secondary">
              <FileText aria-hidden="true" className="h-4 w-4" />
              Ler regras formalizadas de uso
            </Link>
            <Link to="/login" className="btn-secondary">
              Acessar plataforma interna
            </Link>
          </div>
        </div>
      </section>

      <Secao id="ambientes" titulo="Infraestrutura e Recursos Técnicos">
        <p className="mb-8 max-w-3xl text-base leading-relaxed text-night-mute">
          A estrutura da Ohmega reúne espaço físico de trabalho na Engenharia Elétrica da UFMT,
          bancadas de desenvolvimento eletrônico, instrumentação de medição, ferramentas de
          simulação e plataforma digital própria para agendamento e controle de acervo.
        </p>
        <div className="grid gap-4 lg:grid-cols-2">
          {AMBIENTES_INFRA.map(ambiente => (
            <article
              key={ambiente.codigo}
              className="rounded-card border border-night-line bg-night-2 p-6 sm:p-7"
            >
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center rounded-control bg-ohmega-green px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-ink tabular-nums">
                  {ambiente.codigo}
                </span>
                <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-ohmega-green">
                  {ambiente.categoria}
                </span>
              </div>
              <h3 className="mt-3 text-lg font-extrabold sm:text-xl">{ambiente.nome}</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-night-mute sm:text-[15px]">
                {ambiente.descricao}
              </p>
              <ul className="mt-4 list-disc space-y-2 border-t border-night-line pt-4 pl-5 text-sm leading-relaxed marker:text-ohmega-green">
                {ambiente.recursos.map(recurso => (
                  <li key={recurso}>{recurso}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </Secao>

      <Secao id="modalidades-acesso" titulo="Quem Pode Utilizar e Modalidades de Acesso">
        <div className="grid gap-4 md:grid-cols-3">
          {MODALIDADES_ACESSO.map(modalidade => (
            <article
              key={modalidade.perfil}
              className="flex flex-col justify-between rounded-card border border-night-line bg-night-2 p-6"
            >
              <div>
                <span className="inline-flex items-center rounded-control border border-soft px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-soft">
                  {modalidade.regime}
                </span>
                <h3 className="mt-4 text-lg font-extrabold">{modalidade.perfil}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-night-mute">
                  {modalidade.descricao}
                </p>
              </div>
              <p className="mt-5 border-t border-night-line pt-4 text-xs font-semibold text-soft">
                <span className="block text-[11px] font-bold uppercase tracking-[0.08em] text-ohmega-green">
                  Canal oficial
                </span>
                <span className="mt-1 block">{modalidade.canal}</span>
              </p>
            </article>
          ))}
        </div>
      </Secao>

      <Secao id="procedimentos" titulo="Procedimentos de Acesso, Agendamento e Utilização">
        <p className="mb-8 max-w-3xl text-base leading-relaxed text-night-mute">
          O atendimento segue quatro etapas padronizadas, desde a identificação inicial até a
          devolução conferida dos materiais utilizados.
        </p>
        <ol className="grid gap-4 md:grid-cols-2">
          {PROCEDIMENTOS_USO.map(etapa => (
            <li
              key={etapa.ordem}
              className="rounded-card border border-night-line bg-night-2 p-6 sm:p-7"
            >
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center rounded-control bg-ohmega-green px-2.5 py-1 text-xs font-extrabold text-ink tabular-nums">
                  Etapa {etapa.ordem}
                </span>
                <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-ohmega-green">
                  {etapa.eixo}
                </span>
              </div>
              <h3 className="mt-3 text-lg font-extrabold">{etapa.titulo}</h3>
              <p className="mt-2 text-sm leading-relaxed text-night-mute">{etapa.resumo}</p>
              <ul className="mt-4 list-disc space-y-2 border-t border-night-line pt-4 pl-5 text-sm leading-relaxed marker:text-ohmega-green">
                {etapa.acoes.map(acao => (
                  <li key={acao}>{acao}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </Secao>

      <Secao id="prazos-canais" titulo="Prazos Operacionais e Regulamentação">
        <div className="grid gap-3 sm:grid-cols-2">
          {PARAMETROS_OPERACIONAIS.map(parametro => (
            <div
              key={parametro.item}
              className="rounded-card border border-night-line bg-night-2 p-5"
            >
              <h3 className="text-[11px] font-bold uppercase tracking-[0.08em] text-ohmega-green">
                {parametro.item}
              </h3>
              <p className="mt-2 text-sm font-semibold leading-relaxed sm:text-base">
                {parametro.regra}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-card border border-night-edge bg-night-2 p-6 sm:flex-row sm:items-center print:hidden">
          <div>
            <h3 className="text-base font-extrabold sm:text-lg">
              Conformidade com as normas de uso
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-night-mute">
              A confirmação do agendamento implica ciência integral das regras de segurança,
              conservação e responsabilidade patrimonial da equipe.
            </p>
          </div>
          <Link to="/regras" className="btn-primary w-full shrink-0 sm:w-auto">
            Consultar regras completas
          </Link>
        </div>
      </Secao>

      <SecaoContato />
    </PublicLayout>
  );
}
