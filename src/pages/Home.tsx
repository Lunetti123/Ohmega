import { Link } from 'react-router-dom';
import Logo from '../components/Logo';
import PublicLayout from '../components/PublicLayout';
import {
  SecaoContato,
  SecaoInfraRegras,
  SecaoMissaoVisao,
  SecaoProjetos,
} from '../components/EquipeSecoes';
import { EQUIPE } from '../data/equipe';

const NAV = [
  { href: '#o-que-fazemos', label: 'O que fazemos' },
  { href: '#projetos', label: 'Projetos' },
  { href: '#acesso-publico', label: 'Infraestrutura e normas' },
  { href: '#contato', label: 'Contato' },
];

function Home() {
  return (
    <PublicLayout nav={NAV} compactLogo>
      <section
        aria-labelledby="titulo-home"
        className="relative isolate overflow-hidden border-b border-night-line"
      >
        {/* Trilhas de placa de circuito a 7% de opacidade, só como textura */}
        <div aria-hidden="true" className="bg-circuito absolute inset-0 -z-10" />

        <div className="mx-auto flex w-full max-w-[1200px] flex-col items-center px-5 py-16 text-center sm:px-8 sm:py-24 lg:py-28">
          {/* Conjunto oficial: lado a lado no desktop e empilhado no celular */}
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
            className="mt-10 max-w-3xl text-balance text-2xl font-extrabold leading-snug sm:text-3xl lg:text-4xl"
          >
            {EQUIPE.resumo}
          </h1>

          <div className="mt-9 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Link to="/login" className="btn-primary sm:min-w-40">
              Entrar
            </Link>
            <Link to="/sobre" className="btn-secondary sm:min-w-40">
              Conhecer a equipe
            </Link>
          </div>
        </div>
      </section>

      <SecaoMissaoVisao id="o-que-fazemos" titulo="O que fazemos" intro={EQUIPE.quemSomos} />
      <SecaoProjetos />
      <SecaoInfraRegras />
      <SecaoContato />
    </PublicLayout>
  );
}

export default Home;
