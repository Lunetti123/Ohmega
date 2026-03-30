import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';

// Posições predefinidas ao redor do símbolo Ω (em porcentagem relativa ao container)
const FLOAT_POSITIONS = [
  { top: '8%', left: '10%', delay: '0s' },
  { top: '8%', left: '78%', delay: '0.6s' },
  { top: '32%', left: '2%', delay: '1.2s' },
  { top: '32%', left: '88%', delay: '0.3s' },
  { top: '60%', left: '5%', delay: '0.9s' },
  { top: '60%', left: '84%', delay: '1.5s' },
  { top: '80%', left: '18%', delay: '0.4s' },
  { top: '80%', left: '72%', delay: '1.1s' },
];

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
        .not('name', 'is', null)
        .limit(8);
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
          className="relative flex items-center justify-center mb-2"
          style={{ height: '320px', width: '100%', maxWidth: '900px', margin: '0 auto' }}
        >
          {/* Skeletons enquanto carrega pela primeira vez */}
          {loading &&
            members.length === 0 &&
            FLOAT_POSITIONS.map((pos, i) => (
              <div
                key={`skel-${i}`}
                className="absolute flex flex-col items-center gap-1 animate-pulse"
                style={{ top: pos.top, left: pos.left, zIndex: 5 }}
              >
                <div className="w-14 h-14 rounded-full bg-gray-700/60 border-2 border-gray-600/40" />
                <div className="w-10 h-2.5 rounded bg-gray-700/60 mt-1" />
              </div>
            ))}

          {/* Fotos flutuando ao redor */}
          {members.slice(0, 8).map((m, i) => {
            const pos = FLOAT_POSITIONS[i] ?? FLOAT_POSITIONS[0];
            return (
              <div
                key={m.id}
                className="absolute flex flex-col items-center gap-1 animate-float"
                style={{
                  top: pos.top,
                  left: pos.left,
                  animationDelay: pos.delay,
                  animationDuration: `${3.5 + i * 0.3}s`,
                  zIndex: 5,
                }}
              >
                <div
                  className="w-14 h-14 rounded-full overflow-hidden border-2 border-ohmega-green shadow-[0_0_12px_rgba(0,255,163,0.4)]"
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
                <span className="text-[10px] text-ohmega-green font-bold bg-black/40 px-1.5 py-0.5 rounded backdrop-blur-sm whitespace-nowrap max-w-[72px] truncate">
                  {m.name?.split(' ')[0]}
                </span>
              </div>
            );
          })}

          {/* Ω gigante centralizado */}
          <svg
            viewBox="0 0 200 160"
            xmlns="http://www.w3.org/2000/svg"
            className="animate-omega-glow select-none"
            style={{ width: '320px', height: '256px', position: 'relative', zIndex: 2 }}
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

        {/* Botão centralizado */}
        <div className="mt-10 animate-fade-in-up" style={{ animationDelay: '0.65s' }}>
          <a
            href="https://www.instagram.com/ohmegaufmt/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-3 px-10 py-4 bg-transparent border-2 border-ohmega-green/60 text-ohmega-green font-bold rounded-xl hover:border-ohmega-green hover:bg-ohmega-green/10 transition-all duration-300 hover:scale-105 active:scale-95 text-lg"
          >
            Conhecer o Projeto ↗
          </a>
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
