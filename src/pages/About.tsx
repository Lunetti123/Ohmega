import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

function About() {
  const navigate = useNavigate();

  return (
    <div
      className="min-h-screen flex flex-col text-left relative overflow-hidden"
      style={{ background: '#121212' }}
    >
      {/* Fundo: padrão sutil de circuito (radial dots) */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(circle, rgba(0,255,163,0.06) 1px, transparent 1px)',
          backgroundSize: '32px 32px',
        }}
      />

      {/* Header NavBar */}
      <header className="w-full flex justify-between items-center px-8 py-5 border-b border-gray-800/60 relative z-10">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/')}
            className="p-2 mr-2 text-gray-400 hover:text-ohmega-green transition-colors"
            title="Voltar para a Página Inicial"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>

          <div className="w-10 h-10 bg-ohmega-green/15 rounded-full flex items-center justify-center border border-ohmega-green/30">
            <span
              className="text-ohmega-green font-black text-xl leading-none"
              style={{ fontFamily: 'serif' }}
            >
              Ω
            </span>
          </div>
          <span className="text-xl font-black text-white tracking-widest hidden sm:block">
            OHMEGA
          </span>
        </div>

        <button
          onClick={() => navigate('/login')}
          className="px-6 py-2 bg-transparent border border-gray-700 text-gray-300 font-bold rounded-lg hover:border-ohmega-green hover:text-ohmega-green transition-all"
        >
          Acessar Sistema
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-4xl mx-auto px-6 py-12 relative z-10 overflow-y-auto">
        <div className="animate-fade-in-up">
          <h1 className="text-4xl md:text-5xl font-black text-white mb-4 tracking-tight">
            Sobre o{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-ohmega-green to-emerald-400">
              Projeto Ohmega
            </span>
          </h1>
          <p className="text-gray-400 text-lg mb-12">
            Feito na base da gambiarra e da engenharia. Conheça nossa história, equipe e objetivos.
          </p>

          {/* Placeholder da Foto da Equipe */}
          <div className="w-full aspect-video bg-gray-900 rounded-2xl border border-gray-800 flex items-center justify-center mb-16 overflow-hidden relative shadow-[0_0_30px_rgba(0,0,0,0.5)]">
            {/* O usuário enviará as fotos para substituir este lugar depois */}
            <div className="text-center p-8">
              <span className="text-5xl mb-4 block opacity-50">📸</span>
              <p className="text-gray-500 font-medium">
                Espaço reservado para a foto oficial da equipe
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
            {/* Quem Somos */}
            <div className="md:col-span-3 bg-gray-900/50 border border-gray-800/80 p-8 rounded-2xl">
              <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-3">
                <span className="text-ohmega-green flex-shrink-0">⚡</span> Quem Somos?
              </h2>
              <p className="text-gray-300 leading-relaxed text-lg">
                Sob a orientação da Professora Camila Fantin, a <strong>Ohmega</strong> é uma equipe
                formada atualmente por graduandos de vários semestres do curso de{' '}
                <strong>Engenharia Elétrica da UFMT</strong> (Universidade Federal de Mato Grosso).
                Trabalhamos em conjunto para desenvolver soluções inovadoras, superando limites
                práticos e acadêmicos, e transformando o conhecimento de sala de aula em projetos
                reais de tecnologia, eletroeletrônica e computação.
              </p>
            </div>

            {/* Missão */}
            <div className="bg-gray-900/50 border border-gray-800/80 p-8 rounded-2xl md:col-span-1">
              <h3 className="text-xl font-bold text-white mb-3 text-ohmega-green">Nossa Missão</h3>
              <p className="text-gray-400 leading-relaxed">
                Desenvolver soluções de impacto na área de engenharia, promovendo o aprendizado
                extracurricular, o incentivo à pesquisa prática e a preparação técnica e
                interpessoal de nossos membros para os grandes desafios do mercado e da academia.
              </p>
            </div>

            {/* Visão */}
            <div className="bg-gray-900/50 border border-gray-800/80 p-8 rounded-2xl md:col-span-1">
              <h3 className="text-xl font-bold text-white mb-3 text-emerald-400">Nossa Visão</h3>
              <p className="text-gray-400 leading-relaxed">
                Ser reconhecida como uma equipe de excelência acadêmica e tecnológica, sendo
                referência de inovação em engenharia dentro e fora do campus da UFMT, inspirando
                futuros engenheiros a pensar "fora da caixa".
              </p>
            </div>

            {/* Valores */}
            <div className="bg-gray-900/50 border border-gray-800/80 p-8 rounded-2xl md:col-span-1">
              <h3 className="text-xl font-bold text-white mb-3 text-teal-400">Nossos Valores</h3>
              <ul className="text-gray-400 leading-relaxed list-disc list-inside space-y-1">
                <li>Engenharia na Prática</li>
                <li>Trabalho em Equipe</li>
                <li>Dedicação e Fé</li>
                <li>Inovação Tecnológica</li>
                <li>Protagonismo Estudantil</li>
              </ul>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-5 text-sm text-gray-600 font-medium border-t border-gray-800/60 text-center relative z-10">
        © 2022–{new Date().getFullYear()} Projeto Ohmega · UFMT Engenharia Elétrica
      </footer>
    </div>
  );
}

export default About;
