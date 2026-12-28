import PublicLayout from '../components/PublicLayout';
import {
  SecaoContato,
  SecaoInfraRegras,
  SecaoMissaoVisao,
  SecaoProjetos,
} from '../components/EquipeSecoes';
import { EQUIPE } from '../data/equipe';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

function About() {
  useDocumentTitle('Sobre');

  return (
    <PublicLayout>
      <section aria-labelledby="titulo-sobre" className="border-b border-night-line">
        <div className="mx-auto w-full max-w-[1200px] px-5 py-14 sm:px-8 sm:py-20">
          <h1
            id="titulo-sobre"
            className="text-3xl font-extrabold uppercase leading-tight tracking-[0.03em] sm:text-4xl"
          >
            Sobre a Ohmega
          </h1>
          <p className="mt-6 max-w-3xl text-balance text-lg leading-relaxed text-night-mute">
            {EQUIPE.resumo}
          </p>
        </div>
      </section>

      <SecaoMissaoVisao id="quem-somos" titulo="Quem somos" intro={EQUIPE.quemSomos} />
      <SecaoProjetos />
      <SecaoInfraRegras />
      <SecaoContato />
    </PublicLayout>
  );
}

export default About;
