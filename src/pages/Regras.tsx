import { Link } from 'react-router-dom';
import { ArrowLeft, Calendar, Download, ExternalLink, FileText, Printer } from 'lucide-react';
import PublicLayout from '../components/PublicLayout';
import { BTN_LIGHT_SECONDARY, SecaoContato } from '../components/EquipeSecoes';
import {
  CAPITULOS_REGRAS,
  DIRETRIZES_RESUMO,
  REGIMENTO_OFICIAL,
  REGRAS_META,
} from '../data/regras';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { REGIMENTO_INTERNO_PDF_URL } from '../lib/publicMode';

export default function Regras() {
  useDocumentTitle(REGRAS_META.titulo);

  return (
    <PublicLayout>
      <section aria-labelledby="titulo-regras" className="border-b border-night-line bg-night text-soft">
        <div className="mx-auto w-full max-w-[1200px] px-5 py-12 sm:px-8 sm:py-16">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center rounded-control bg-ohmega-green px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-ink">
              Em vigor
            </span>
            <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-ohmega-green">
              {REGRAS_META.codigo}
            </span>
          </div>

          <h1
            id="titulo-regras"
            className="mt-4 text-3xl font-extrabold uppercase leading-tight tracking-[0.03em] sm:text-4xl"
          >
            {REGRAS_META.titulo}
          </h1>
          <p className="mt-5 max-w-3xl text-balance text-base leading-relaxed text-night-mute sm:text-lg">
            {REGRAS_META.resumo}
          </p>

          <dl className="mt-8 grid gap-4 sm:grid-cols-3">
            <div className="rounded-card border border-night-line bg-night-2 p-5">
              <dt className="text-[11px] font-bold uppercase tracking-[0.08em] text-night-mute">
                Unidade vinculada
              </dt>
              <dd className="mt-2 text-sm font-semibold leading-relaxed text-soft">
                {REGRAS_META.unidade}
              </dd>
            </div>
            <div className="rounded-card border border-night-line bg-night-2 p-5">
              <dt className="text-[11px] font-bold uppercase tracking-[0.08em] text-night-mute">
                Situação normativa
              </dt>
              <dd className="mt-2 text-sm font-semibold leading-relaxed text-soft">
                {REGRAS_META.vigencia}
              </dd>
            </div>
            <div className="rounded-card border border-night-line bg-night-2 p-5">
              <dt className="text-[11px] font-bold uppercase tracking-[0.08em] text-night-mute">
                Orientação docente
              </dt>
              <dd className="mt-2 text-sm font-semibold leading-relaxed text-soft">
                {REGRAS_META.orientacao}
              </dd>
            </div>
          </dl>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap print:hidden">
            <Link to="/infraestrutura" className="btn-primary">
              <ArrowLeft aria-hidden="true" className="h-4 w-4" />
              Ver infraestrutura e procedimentos
            </Link>
            <Link to="/agendamento" className="btn-secondary">
              <Calendar aria-hidden="true" className="h-4 w-4" />
              Agendar Laboratório
            </Link>
            <button type="button" onClick={() => window.print()} className="btn-secondary">
              <Printer aria-hidden="true" className="h-4 w-4" />
              Imprimir ou salvar PDF
            </button>
          </div>
        </div>
      </section>

      <div className="bg-soft text-ink">
        <div className="mx-auto w-full max-w-[1200px] space-y-10 px-5 py-10 sm:px-8 sm:py-14">
          <section
            aria-labelledby="titulo-regimento-pdf"
            className="rounded-card border-2 border-ohmega-green bg-paper p-6 sm:p-8"
          >
            <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
              <div className="max-w-3xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center rounded-control bg-ohmega-green px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-ink">
                    {REGIMENTO_OFICIAL.selo}
                  </span>
                  <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-ohmega-green-700">
                    {REGIMENTO_OFICIAL.origem}
                  </span>
                </div>
                <h2 id="titulo-regimento-pdf" className="mt-3 text-xl font-extrabold text-ink sm:text-2xl">
                  {REGIMENTO_OFICIAL.titulo}
                </h2>
                <p className="mt-1 text-sm font-semibold text-ohmega-green-700">
                  {REGIMENTO_OFICIAL.subtitulo}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-graphite sm:text-base">
                  {REGIMENTO_OFICIAL.descricao}
                </p>
              </div>

              <div className="flex shrink-0 flex-col gap-2.5 sm:flex-row lg:flex-col print:hidden">
                <a
                  href={REGIMENTO_INTERNO_PDF_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary whitespace-nowrap"
                >
                  <FileText aria-hidden="true" className="h-4 w-4" />
                  Abrir Regimento Interno (PDF)
                  <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                </a>
                <a
                  href={REGIMENTO_INTERNO_PDF_URL}
                  download="Regimento-Interno-Ohmega-UFMT.pdf"
                  className={`${BTN_LIGHT_SECONDARY} whitespace-nowrap`}
                >
                  <Download aria-hidden="true" className="h-4 w-4" />
                  Baixar PDF
                </a>
              </div>
            </div>

            <div className="mt-6 grid gap-3 border-t border-line pt-6 sm:grid-cols-2 lg:grid-cols-4">
              {REGIMENTO_OFICIAL.destaques.map(item => (
                <div key={item.rotulo} className="rounded-control border border-line bg-soft p-4">
                  <h3 className="text-[11px] font-bold uppercase tracking-[0.08em] text-ohmega-green-700">
                    {item.rotulo}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-graphite">{item.detalhe}</p>
                </div>
              ))}
            </div>
          </section>

          <section aria-labelledby="titulo-diretrizes-resumo">
            <h2
              id="titulo-diretrizes-resumo"
              className="border-b-2 border-ohmega-green pb-3 text-xl font-extrabold uppercase tracking-[0.03em] sm:text-2xl"
            >
              Síntese Operacional
            </h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {DIRETRIZES_RESUMO.map(diretriz => (
                <article
                  key={diretriz.rotulo}
                  className="rounded-card border border-line bg-paper p-5"
                >
                  <h3 className="text-[11px] font-bold uppercase tracking-[0.08em] text-ohmega-green-700">
                    {diretriz.rotulo}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-graphite">{diretriz.texto}</p>
                </article>
              ))}
            </div>
          </section>

          <div className="grid gap-8 lg:grid-cols-[260px_1fr] lg:items-start">
            <nav
              aria-label="Sumário dos capítulos"
              className="rounded-card border border-line bg-paper p-5 lg:sticky lg:top-24 print:hidden"
            >
              <h2 className="text-[11px] font-bold uppercase tracking-[0.08em] text-ohmega-green-700">
                Capítulos desta norma
              </h2>
              <ol className="mt-4 space-y-2">
                {CAPITULOS_REGRAS.map(cap => (
                  <li key={cap.id}>
                    <a
                      href={`#${cap.id}`}
                      className="flex items-baseline gap-2.5 rounded-control px-2 py-1.5 text-sm font-semibold text-graphite transition-colors hover:bg-soft hover:text-ink"
                    >
                      <span className="text-xs font-extrabold text-ohmega-green-700 tabular-nums">
                        {cap.numero}
                      </span>
                      <span className="leading-snug">{cap.titulo}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </nav>

            <div className="space-y-10">
              {CAPITULOS_REGRAS.map(capitulo => (
                <section key={capitulo.id} id={capitulo.id} className="scroll-mt-24">
                  <h2 className="border-b-2 border-ohmega-green pb-3 text-xl font-extrabold uppercase tracking-[0.03em] text-ink sm:text-2xl">
                    {capitulo.numero} · {capitulo.titulo}
                  </h2>
                  <div className="mt-5 space-y-4">
                    {capitulo.artigos.map(artigo => (
                      <article
                        key={artigo.numero}
                        className="rounded-card border border-line bg-paper p-5 sm:p-6"
                      >
                        <p className="text-sm leading-relaxed text-ink sm:text-base">
                          <span className="mr-2 font-extrabold text-ohmega-green-700 tabular-nums">
                            {artigo.numero}
                          </span>
                          <span>{artigo.texto}</span>
                        </p>
                        {artigo.incisos && (
                          <ul className="mt-3 space-y-2 border-t border-line pt-3 pl-4 text-sm leading-relaxed text-graphite">
                            {artigo.incisos.map(inciso => (
                              <li key={inciso}>{inciso}</li>
                            ))}
                          </ul>
                        )}
                      </article>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          </div>
        </div>
      </div>

      <SecaoContato />
    </PublicLayout>
  );
}
