import { ExternalLink, FileText } from 'lucide-react';
import PublicLayout from '../components/PublicLayout';
import {
  Secao,
  SecaoContato,
  SecaoInfraRegras,
  SecaoMissaoVisao,
  SecaoProjetos,
} from '../components/EquipeSecoes';
import { EQUIPE } from '../data/equipe';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { REGIMENTO_INTERNO_PDF_URL } from '../lib/publicMode';

const MACROAREAS = [
  {
    codigo: '01',
    titulo: 'Macroárea de Gestão e Negócios',
    descricao:
      'Coordenação estratégica, documentação institucional, parcerias, captação de recursos, agenda geral e organização dos processos internos da equipe.',
  },
  {
    codigo: '02',
    titulo: 'Projetos — Baterias e Eletrônica',
    descricao:
      'Sistemas embarcados (ESP32 e Arduino), monitoramento de baterias (BMS), instrumentação de bancada, alimentação elétrica e integração de sensores.',
  },
  {
    codigo: '03',
    titulo: 'Projetos — Motores e Controle',
    descricao:
      'Acionamento elétrico veicular, controle de tração, diferencial eletrônico (geometria de Ackermann), ensaios em escala reduzida e modelagem OpenDSS/Python.',
  },
] as const;

function About() {
  useDocumentTitle('Sobre');

  return (
    <PublicLayout>
      <section aria-labelledby="titulo-sobre" className="border-b border-night-line bg-night text-soft">
        <div className="mx-auto w-full max-w-[1200px] px-5 py-12 sm:px-8 sm:py-16">
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-ohmega-green">
            Equipe Acadêmica · FAET/DENE · UFMT
          </p>
          <h1
            id="titulo-sobre"
            className="mt-3 text-3xl font-extrabold uppercase leading-tight tracking-[0.03em] sm:text-4xl"
          >
            Sobre a Ohmega
          </h1>
          <p className="mt-5 max-w-3xl text-balance text-base leading-relaxed text-night-mute sm:text-lg">
            {EQUIPE.resumo}
          </p>
        </div>
      </section>

      <SecaoMissaoVisao id="quem-somos" indice="01" titulo="Quem somos" intro={EQUIPE.quemSomos} />

      <Secao
        id="estrutura-organizacional"
        indice="02"
        subtitulo="Diretrizes de Gerenciamento"
        titulo="Estrutura Organizacional e Regimento"
        tom="paper"
        descricao="A Ohmega opera com estrutura hierárquica em regime voluntário (Lei nº 9.608/1998) composta por Presidência, Diretoria, Heads, Analistas/Trainees, Conselheiros e Especialistas, gerenciada com o framework Scrum."
      >
        <div className="grid gap-5 md:grid-cols-3">
          {MACROAREAS.map(area => (
            <article key={area.codigo} className="rounded-card border border-line bg-soft p-6">
              <span className="inline-flex rounded-control border border-ohmega-green/40 bg-ohmega-green-50 px-2 py-0.5 text-[11px] font-bold text-ohmega-green-700 tabular-nums">
                {area.codigo}
              </span>
              <h3 className="mt-3 text-lg font-extrabold text-ink">{area.titulo}</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-graphite">{area.descricao}</p>
            </article>
          ))}
        </div>

        <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-card border border-ohmega-green/40 bg-ohmega-green-50 p-6 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-base font-extrabold text-ink">
              Regimento Interno Oficial (Diretrizes de Gerenciamento)
            </h3>
            <p className="mt-1 text-sm text-graphite">
              Consulte a íntegra do documento em PDF com responsabilidades por cargo, Código de
              Conduta, Termo de Responsabilidade e Dress Code de oficina.
            </p>
          </div>
          <a
            href={REGIMENTO_INTERNO_PDF_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary w-full shrink-0 sm:w-auto"
          >
            <FileText aria-hidden="true" className="h-4 w-4" />
            Abrir Regimento (PDF)
            <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
          </a>
        </div>
      </Secao>

      <SecaoProjetos indice="03" />
      <SecaoInfraRegras indice="04" />
      <SecaoContato indice="05" />
    </PublicLayout>
  );
}

export default About;
