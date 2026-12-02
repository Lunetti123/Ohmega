import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import Logo from '../../../components/Logo';

interface LoginLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

/** Moldura da tela de login: fundo com as trilhas, link para o início e o cartão com a marca e o título. */
export default function LoginLayout({ title, subtitle, children }: LoginLayoutProps) {
  return (
    <div className="relative isolate flex min-h-screen flex-col items-center justify-center overflow-hidden bg-night p-4 text-soft">
      {/* Trilhas de placa de circuito a 7% de opacidade, só como textura */}
      <div aria-hidden="true" className="bg-circuito absolute inset-0 -z-10" />

      <div className="w-full max-w-[420px]">
        <Link
          to="/"
          className="mb-3 inline-flex min-h-11 items-center gap-2 rounded-control text-sm font-semibold text-night-mute transition-colors duration-150 hover:text-soft"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Voltar ao início
        </Link>

        <div className="rounded-card border border-night-line bg-night-2 p-6 sm:p-8">
          <div className="mb-8 flex justify-center">
            <Logo variant="full" size={40} />
          </div>

          <h1 className="text-2xl font-extrabold">{title}</h1>
          <p className="mt-2 text-sm leading-relaxed text-night-mute">{subtitle}</p>

          {children}
        </div>
      </div>
    </div>
  );
}
