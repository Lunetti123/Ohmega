import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';

// Lógica para gerar órbitas dinâmicas ao redor da logo, evitando sobrepor o texto inferior.
function getOrbitPosition(index: number, total: number) {
  // Dividir membros em 2 órbitas (Interna e Externa) caso tenham mais que 6 pessoas.
  const innerCount = total > 6 ? Math.min(6, Math.floor(total * 0.4)) : total;
  const outerCount = total - innerCount;

  const isInner = index < innerCount;
  const countInOrbit = isInner ? innerCount : outerCount;
  const indexInOrbit = isInner ? index : index - innerCount;

  // Defasar os itens da órbita externa para encaixarem entre os da interna
  const angleOffset = isInner ? 0 : Math.PI / countInOrbit;

  // Começamos o círculo levemente girado.
  const startAngle = Math.PI * 0.9;
  const angle = startAngle + (indexInOrbit / countInOrbit) * (Math.PI * 2) + angleOffset;

  // Raios horizontais e verticais em % (a externa se expande mais)
  const radiusX = isInner ? 26 : 46;
  const radiusY = isInner ? 28 : 46;

  // Centro da órbita (Eixo Y deslocado pra cima = 40% pra não bater no texto embaixo)
  const left = 50 + radiusX * Math.cos(angle);
  const top = 38 + radiusY * Math.sin(angle);

  const delay = (index % 5) * 0.35 + (isInner ? 0 : 0.2);

  return {
    top: `${top}%`,
    left: `${left}%`,
    delay: `${delay}s`,
  };
}

// Dicionário de cargos em português
const ROLE_TRANSLATIONS: Record<string, string> = {
  admin: 'Administrador(a)',
  developer: 'Desenvolvedor(a)',
  member: 'Membro',
  marketing: 'Marketing',
  diretor: 'Diretor(a)',
};

interface HomeMember {
  id: string;
  name: string | null;
  avatar_url: string | null;
  role: string;
}

// Cache em nível de módulo — persiste entre navegações sem precisar de store
let cachedMembers: HomeMember[] | null = null;

function Home() {
  const navigate = useNavigate();
  const [members, setMembers] = useState<HomeMember[]>(cachedMembers ?? []);
  const [loading, setLoading] = useState(!cachedMembers);

  useEffect(() => {
    async function loadMembers() {
      const { data } = await supabase
        .from('users')
        .select('id, name, avatar_url, role')
        .neq('role', 'public')
        .not('name', 'is', null);
      if (data) {
        cachedMembers = data;
        setMembers(data);
      }
      setLoading(false);
    }
    loadMembers();
  }, []);

  return (
    <div
      className="min-h-screen flex flex-col text-center relative overflow-hidden"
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
          {/* Logo Ω pequeno */}
          <div className="w-10 h-10 bg-ohmega-green/15 rounded-full flex items-center justify-center border border-ohmega-green/30">
            <span
              className="text-ohmega-green font-black text-xl leading-none"
              style={{ fontFamily: 'serif' }}
            >
              Ω
            </span>
          </div>
          <span className="text-xl font-black text-white tracking-widest">OHMEGA</span>
        </div>

        <button
          onClick={() => navigate('/login')}
          className="px-6 py-2.5 bg-ohmega-green text-ohmega-dark font-black rounded-lg hover:bg-emerald-400 transition-all duration-300 hover:scale-105 hover:shadow-[0_0_25px_rgba(0,255,163,0.6)] shadow-[0_0_10px_rgba(0,255,163,0.3)] active:scale-95 cursor-pointer select-none"
        >
          Ω Acessar Sistema
        </button>
      </header>

      {/* Hero Section */}
      <div className="flex-1 flex flex-col items-center justify-center relative px-6 py-16">
        {/* Símbolo Ω gigante — elemento central decorativo */}
        <div
          className="relative flex items-center justify-center mb-8 w-full max-w-[340px] md:max-w-[700px] lg:max-w-[900px] h-[260px] md:h-[400px]"
          style={{ margin: '0 auto' }}
        >
          {/* Skeletons enquanto carrega pela primeira vez */}
          {loading &&
            members.length === 0 &&
            [0, 1, 2, 3, 4, 5, 6, 7].map((_, i) => {
              const pos = getOrbitPosition(i, 8);
              return (
                <div
                  key={`skel-${i}`}
                  className="absolute flex flex-col items-center gap-1 animate-pulse -translate-x-1/2 -translate-y-1/2"
                  style={{ top: pos.top, left: pos.left, zIndex: 5 }}
                >
                  <div className="w-12 h-12 md:w-16 md:h-16 rounded-full bg-gray-700/60 border-2 border-gray-600/40" />
                  <div className="w-10 h-2.5 rounded bg-gray-700/60 mt-1" />
                </div>
              );
            })}

          {/* Fotos flutuando ao redor */}
          {members.map((m, i) => {
            const pos = getOrbitPosition(i, members.length);
            const roleBR =
              ROLE_TRANSLATIONS[m.role?.toLowerCase()] || m.role || 'Membro do Projeto';

            return (
              <div
                key={m.id}
                className="absolute flex flex-col items-center gap-1 animate-float group cursor-pointer transition-transform duration-300 hover:scale-125 hover:z-[60] [animation-play-state:running] hover:[animation-play-state:paused] -translate-x-1/2 -translate-y-1/2"
                style={{
                  top: pos.top,
                  left: pos.left,
                  animationDelay: pos.delay,
                  animationDuration: `${3.5 + (i % 3) * 0.3}s`,
                  zIndex: 5,
                }}
              >
                <div
                  className="w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 rounded-full overflow-hidden border-2 border-ohmega-green shadow-[0_0_12px_rgba(0,255,163,0.4)] transition-all duration-300 group-hover:shadow-[0_0_20px_rgba(0,255,163,0.8)] group-hover:border-white"
                  style={{ background: 'linear-gradient(135deg, #00FFA3, #059669)' }}
                >
                  {m.avatar_url ? (
                    <img
                      src={m.avatar_url}
                      alt={m.name ?? undefined}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-ohmega-dark font-black text-lg">
                      {m.name?.charAt(0).toUpperCase() ?? '?'}
                    </div>
                  )}
                </div>
                <span className="text-[9px] sm:text-[10px] md:text-xs text-ohmega-green font-bold bg-black/60 px-2 py-0.5 rounded backdrop-blur-sm whitespace-nowrap max-w-[80px] md:max-w-[100px] truncate transition-colors duration-300 group-hover:bg-black group-hover:text-white border border-transparent group-hover:border-ohmega-green/40">
                  {m.name?.split(' ')[0]}
                </span>

                {/* Tooltip extra no hover */}
                <div className="absolute top-full opacity-0 pointer-events-none group-hover:opacity-100 transition-all duration-300 transform translate-y-2 group-hover:translate-y-1 bg-ohmega-dark border border-ohmega-green text-white text-[10px] px-2 py-1 rounded whitespace-nowrap shadow-[0_4px_15px_rgba(0,0,0,0.8)] z-50">
                  {roleBR}
                </div>
              </div>
            );
          })}

          {/* Ω gigante centralizado */}
          <svg
            viewBox="0 0 200 160"
            xmlns="http://www.w3.org/2000/svg"
            className="animate-omega-glow select-none w-[200px] h-[160px] md:w-[280px] md:h-[224px] lg:w-[360px] lg:h-[288px]"
            style={{ position: 'relative', zIndex: 2 }}
            aria-hidden="true"
          >
            <text
              x="100"
              y="145"
              textAnchor="middle"
              fontSize="200"
              fontFamily="Georgia, 'Times New Roman', serif"
              fontWeight="bold"
              fill="none"
              stroke="#00FFA3"
              strokeWidth="3"
              opacity="0.15"
            >
              Ω
            </text>
            <text
              x="100"
              y="145"
              textAnchor="middle"
              fontSize="200"
              fontFamily="Georgia, 'Times New Roman', serif"
              fontWeight="bold"
              fill="#00FFA3"
              opacity="0.9"
            >
              Ω
            </text>
          </svg>
        </div>

        {/* Título com efeito CRT */}
        <div className="animate-crt-on relative" style={{ animationDelay: '0.3s' }}>
          {/* Scanlines */}
          <div
            className="absolute inset-0 pointer-events-none rounded"
            style={{
              background:
                'repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(0,0,0,0.08) 3px, rgba(0,0,0,0.08) 4px)',
              zIndex: 1,
            }}
          />
          <h1
            className="text-5xl md:text-7xl font-extrabold tracking-tight text-white drop-shadow-sm relative z-0"
            style={{ textShadow: '0 0 40px rgba(0,255,163,0.15)' }}
          >
            Projeto{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-ohmega-green to-emerald-400">
              Ohmega
            </span>
          </h1>
        </div>

        {/* Subtítulo */}
        <p
          className="text-lg text-gray-400 max-w-xl mx-auto leading-relaxed mt-4 animate-fade-in-up"
          style={{ animationDelay: '0.5s' }}
        >
          Plataforma de controle, organização e gestão inteligente do projeto.
          <br />
          <span className="text-ohmega-green font-semibold">
            Feito na base da fé e da engenharia.
          </span>
        </p>

        {/* Botões centralizados */}
        <div className="mt-10 flex gap-4 animate-fade-in-up" style={{ animationDelay: '0.65s' }}>
          <button
            onClick={() => navigate('/sobre')}
            className="inline-flex items-center gap-3 px-10 py-4 bg-transparent border-2 border-ohmega-green/60 text-ohmega-green font-bold rounded-xl hover:border-ohmega-green hover:bg-ohmega-green/10 transition-all duration-300 hover:scale-105 active:scale-95 text-lg"
          >
            Conhecer o Projeto ↗
          </button>
        </div>
      </div>

      {/* Footer */}
      <footer className="py-5 text-sm text-gray-600 font-medium border-t border-gray-800/60 relative z-10">
        © 2022–2025 Projeto Ohmega · UFMT Engenharia Elétrica
      </footer>
    </div>
  );
}

export default Home;
