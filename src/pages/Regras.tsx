import { Link } from 'react-router-dom';
import { ArrowLeft, Mail, Printer } from 'lucide-react';
import PublicLayout from '../components/PublicLayout';
import { Secao, SecaoContato } from '../components/EquipeSecoes';
import { CONTATO } from '../data/equipe';
import { CAPITULOS_REGRAS, DIRETRIZES_RESUMO, REGRAS_META } from '../data/regras';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const NAV = CAPITULOS_REGRAS.map(cap => ({
  href: `#${cap.id}`,
  label: `${cap.numero}. ${cap.titulo.split(' ')[0]}`,
}));

export default function Regras() {
  useDocumentTitle(REGRAS_META.titulo);

  return (
    <PublicLayout nav={NAV}>
      <section aria-labelledby="titulo-regras" className="border-b border-night-line">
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
              <dd className="mt-2 text-sm font-semibold leading-relaxed">{REGRAS_META.unidade}</dd>
            </div>
            <div className="rounded-card border border-night-line bg-night-2 p-5">
              <dt className="text-[11px] font-bold uppercase tracking-[0.08em] text-night-mute">
                Situação normativa
              </dt>
              <dd className="mt-2 text-sm font-semibold leading-relaxed">{REGRAS_META.vigencia}</dd>
            </div>
            <div className="rounded-card border border-night-line bg-night-2 p-5">
              <dt className="text-[11px] font-bold uppercase tracking-[0.08em] text-night-mute">
                Orientação docente
              </dt>
              <dd className="mt-2 text-sm font-semibold leading-relaxed">
                {REGRAS_META.orientacao}
              </dd>
            </div>
          </dl>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap print:hidden">
            <Link to="/infraestrutura" className="btn-primary">
              <ArrowLeft aria-hidden="true" className="h-4 w-4" />
              Ver infraestrutura e procedimentos
            </Link>
            <button type="button" onClick={() => window.print()} className="btn-secondary">
              <Printer aria-hidden="true" className="h-4 w-4" />
              Imprimir ou salvar PDF
            </button>
            <a href={`mailto:${CONTATO.email}`} className="btn-secondary">
              <Mail aria-hidden="true" className="h-4 w-4" />
              Contato institucional
            </a>
          </div>
        </div>
      </section>

      <Secao id="diretrizes-gerais" titulo="Síntese e Sumário das Normas">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {DIRETRIZES_RESUMO.map(diretriz => (
            <article
              key={diretriz.rotulo}
              className="rounded-card border border-night-line bg-night-2 p-5"
            >
              <h3 className="text-[11px] font-bold uppercase tracking-[0.08em] text-ohmega-green">
                {diretriz.rotulo}
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-night-mute">{diretriz.texto}</p>
            </article>
          ))}
        </div>

        <nav
          aria-label="Sumário dos capítulos"
          className="mt-6 rounded-card border border-night-line bg-night-2 p-5 sm:p-6 print:hidden"
        >
          <h3 className="text-[11px] font-bold uppercase tracking-[0.08em] text-ohmega-green">
            Capítulos desta norma
          </h3>
          <ol className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {CAPITULOS_REGRAS.map(cap => (
              <li key={cap.id}>
                <a
                  href={`#${cap.id}`}
                  className="flex items-baseline gap-2.5 rounded-control py-1 text-sm font-semibold text-soft transition-colors duration-150 hover:text-ohmega-green"
                >
                  <span className="text-xs font-extrabold text-ohmega-green tabular-nums">
                    {cap.numero}
                  </span>
                  <span>{cap.titulo}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>
      </Secao>

      {CAPITULOS_REGRAS.map(capitulo => (
        <Secao
          key={capitulo.id}
          id={capitulo.id}
          titulo={`${capitulo.numero} · ${capitulo.titulo}`}
        >
          <div className="space-y-4">
            {capitulo.artigos.map(artigo => (
              <article
                key={artigo.numero}
                className="rounded-card border border-night-line bg-night-2 p-5 sm:p-6"
              >
                <p className="text-sm leading-relaxed sm:text-base">
                  <span className="mr-2 font-extrabold text-ohmega-green tabular-nums">
                    {artigo.numero}
                  </span>
                  <span>{artigo.texto}</span>
                </p>
                {artigo.incisos && (
                  <ul className="mt-3 space-y-2 border-t border-night-line pt-3 pl-4 text-sm leading-relaxed text-night-mute">
                    {artigo.incisos.map(inciso => (
                      <li key={inciso}>{inciso}</li>
                    ))}
                  </ul>
                )}
              </article>
            ))}
          </div>
        </Secao>
      ))}

      <SecaoContato />
    </PublicLayout>
  );
}
