import { Link } from 'react-router-dom';
import Logo from '../components/Logo';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export default function NotFound() {
  useDocumentTitle('Página não encontrada');

  return (
    <div className="flex min-h-screen items-center justify-center bg-night p-6 text-soft">
      <main className="w-full max-w-md text-center">
        <Logo variant="full" size={40} className="mx-auto" />

        <p className="mt-12 text-xs font-bold uppercase tracking-[0.12em] text-ohmega-green">
          Erro 404
        </p>
        <h1 className="mt-3 text-3xl font-extrabold">Página não encontrada</h1>
        <p className="mt-4 text-night-mute">
          O endereço que você acessou não existe ou foi movido.
        </p>
        <p className="mt-2 text-sm text-night-dim">
          Circuito aberto: este caminho não leva a lugar nenhum.
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link to="/" className="btn-primary sm:min-w-44">
            Voltar ao início
          </Link>
          <Link to="/dashboard" className="btn-secondary sm:min-w-44">
            Ir para o painel
          </Link>
        </div>
      </main>
    </div>
  );
}
