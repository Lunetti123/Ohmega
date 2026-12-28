import { Link } from 'react-router-dom';
import { Calendar, ExternalLink, FileText } from 'lucide-react';
import Logo from '../components/Logo';
import PublicLayout from '../components/PublicLayout';
import {
  SecaoContato,
  SecaoInfraRegras,
  SecaoMissaoVisao,
  SecaoProjetos,
} from '../components/EquipeSecoes';
import { EQUIPE } from '../data/equipe';
import { REGIMENTO_INTERNO_PDF_URL } from '../lib/publicMode';

const DESTAQUES = [
  { rotulo: 'Unidade', valor: 'FAET/DENE · UFMT' },
  { rotulo: 'Atuação', valor: 'Pesquisa e Extensão' },
  { rotulo: 'Acesso', valor: 'Portal Público Aberto' },
  { rotulo: 'Regulamento', valor: 'Regimento em PDF' },
] as const;

function Home() {
  return (
    <PublicLayout>
      <section
        aria-labelledby="titulo-home"
        className="relative isolate overflow-hidden border-b border-night-line bg-night text-soft"
      >
        <div aria-hidden="true" className="bg-circuito absolute inset-0 -z-10" />

        <div className="mx-auto flex w-full max-w-[1200px] flex-col items-center px-5 py-16 text-center sm:px-8 sm:py-24">
          <p className="mb-6 rounded-control border border-night-line bg-night-2 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-ohmega-green">
            Engenharia Elétrica · UFMT · Campus Cuiabá
          </p>

          <div
            role="img"
            aria-label="Ohmega"
            className="flex flex-col items-center gap-5 sm:flex-row sm:gap-10"
          >
            <Logo variant="symbol" decorative className="h-24 w-auto sm:h-28" />
            <Logo variant="wordmark" decorative className="h-8 w-auto sm:h-11" />
          </div>

          <h1
            id="titulo-home"
            className="mt-9 max-w-3xl text-balance text-2xl font-extrabold leading-snug text-soft sm:text-3xl lg:text-4xl"
          >
            {EQUIPE.resumo}
          </h1>

          <p className="mt-4 max-w-2xl text-balance text-sm leading-relaxed text-night-mute sm:text-base">
            Infraestrutura aberta para pesquisa aplicada, prototipagem em veículos elétricos,
            sistemas de energia, agendamento online de bancadas e acesso público ao regimento oficial.
          </p>

          <div className="mt-9 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:justify-center">
            <Link to="/agendamento" className="btn-primary sm:min-w-48">
              <Calendar aria-hidden="true" className="h-4 w-4" />
              Agendar Laboratório
            </Link>
            <a
              href={REGIMENTO_INTERNO_PDF_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary sm:min-w-48"
            >
              <FileText aria-hidden="true" className="h-4 w-4" />
              Regimento Interno (PDF)
              <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
            </a>
            <Link to="/sobre" className="btn-secondary sm:min-w-40">
              Conhecer a equipe
            </Link>
          </div>

          <dl className="mt-12 grid w-full max-w-3xl grid-cols-2 gap-3 sm:grid-cols-4">
            {DESTAQUES.map(item => (
              <div
                key={item.rotulo}
                className="rounded-control border border-night-line bg-night-2/90 px-4 py-3 text-left"
              >
                <dt className="text-[10px] font-bold uppercase tracking-[0.08em] text-ohmega-green">
                  {item.rotulo}
                </dt>
                <dd className="mt-1 text-xs font-bold text-soft sm:text-sm">{item.valor}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <SecaoMissaoVisao
        id="o-que-fazemos"
        indice="01"
        titulo="O que fazemos"
        intro={EQUIPE.quemSomos}
      />
      <SecaoProjetos indice="02" />
      <SecaoInfraRegras indice="03" />
      <SecaoContato indice="04" />
    </PublicLayout>
  );
}

export default Home;
