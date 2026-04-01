import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';

// Dicionário de cargos em português
const ROLE_TRANSLATIONS: Record<string, string> = {
  admin: 'Administrador(a)',
  developer: 'Desenvolvedor(a)',
  member: 'Membro',
  marketing: 'Marketing',
  diretor: 'Diretor(a)',
  public: 'Visitante',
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

  // Distribui membros em anéis concêntricos
  const orbits = useMemo(() => {
    const total = members.length;
    if (total === 0) return [];

    // Definir quantos membros por anel (máx ~8 por anel para não ficar apertado)
    const rings: HomeMember[][] = [];
    const remaining = [...members];

    const perRing = [6, 8, 10, 12]; // capacidade por anel
    let ringIdx = 0;
    while (remaining.length > 0) {
      const cap = perRing[Math.min(ringIdx, perRing.length - 1)];
      rings.push(remaining.splice(0, cap));
      ringIdx++;
    }
    return rings;
  }, [members]);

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
      <div className="flex-1 flex flex-col items-center justify-center relative px-6 py-10 md:py-16">
        {/* Container da Órbita — tamanho fixo, quadrado, centralizado */}
        <div className="relative w-[300px] h-[300px] sm:w-[380px] sm:h-[380px] md:w-[500px] md:h-[500px] lg:w-[600px] lg:h-[600px] mb-8">
          {/* Linhas de órbita decorativas */}
          {orbits.map((_, ringIdx) => {
            // Raios responsivos por anel (em %)
            const radiusPercent = 34 + ringIdx * 18;
            return (
              <div
                key={`orbit-line-${ringIdx}`}
                className="absolute rounded-full border border-ohmega-green/10 pointer-events-none"
                style={{
                  top: `${50 - radiusPercent}%`,
                  left: `${50 - radiusPercent}%`,
                  width: `${radiusPercent * 2}%`,
                  height: `${radiusPercent * 2}%`,
                }}
              />
            );
          })}

          {/* Ω gigante centralizado */}
          <div className="absolute inset-0 flex items-center justify-center z-[2]">
            <svg
              viewBox="0 0 200 160"
              xmlns="http://www.w3.org/2000/svg"
              className="animate-omega-glow select-none w-[120px] h-[96px] sm:w-[150px] sm:h-[120px] md:w-[200px] md:h-[160px] lg:w-[240px] lg:h-[192px]"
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

          {/* Skeletons enquanto carrega */}
          {loading &&
            members.length === 0 &&
            Array.from({ length: 6 }).map((_, i) => {
              const angle = (i / 6) * 360 - 90;
              const rad = (angle * Math.PI) / 180;
              const radius = 34; // %
              const x = 50 + radius * Math.cos(rad);
              const y = 50 + radius * Math.sin(rad);
              return (
                <div
                  key={`skel-${i}`}
                  className="absolute animate-pulse -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1"
                  style={{ top: `${y}%`, left: `${x}%`, zIndex: 5 }}
                >
                  <div className="w-12 h-12 md:w-14 md:h-14 rounded-full bg-gray-700/60 border-2 border-gray-600/40" />
                  <div className="w-10 h-2.5 rounded bg-gray-700/60" />
                </div>
              );
            })}

          {/* Membros nas órbitas */}
          {orbits.map((ring, ringIdx) => {
            const radiusPercent = 34 + ringIdx * 18;
            return ring.map((m, i) => {
              // Ângulo distribuído uniformemente, começando do topo (-90°)
              const angle = (i / ring.length) * 360 - 90;
              const rad = (angle * Math.PI) / 180;
              const x = 50 + radiusPercent * Math.cos(rad);
              const y = 50 + radiusPercent * Math.sin(rad);

              const roleBR =
                ROLE_TRANSLATIONS[m.role?.toLowerCase()] || m.role || 'Membro do Projeto';
              const delay = `${(i * 0.15 + ringIdx * 0.3).toFixed(2)}s`;

              return (
                <div
                  key={m.id}
                  className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-0.5 animate-float group cursor-pointer transition-transform duration-300 hover:scale-[1.35] hover:z-[60] [animation-play-state:running] hover:[animation-play-state:paused]"
                  style={{
                    top: `${y}%`,
                    left: `${x}%`,
                    animationDelay: delay,
                    animationDuration: `${3 + (i % 4) * 0.4}s`,
                    zIndex: 5 + ringIdx,
                  }}
                >
                  <div
                    className="w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 rounded-full overflow-hidden border-2 border-ohmega-green shadow-[0_0_12px_rgba(0,255,163,0.4)] transition-all duration-300 group-hover:shadow-[0_0_24px_rgba(0,255,163,0.9)] group-hover:border-white"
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
                      <div className="w-full h-full flex items-center justify-center text-ohmega-dark font-black text-sm md:text-base">
                        {m.name?.charAt(0).toUpperCase() ?? '?'}
                      </div>
                    )}
                  </div>
                  <span className="text-[8px] sm:text-[9px] md:text-[11px] text-ohmega-green font-bold bg-black/60 px-1.5 py-0.5 rounded backdrop-blur-sm whitespace-nowrap max-w-[70px] md:max-w-[90px] truncate transition-colors duration-300 group-hover:bg-black group-hover:text-white border border-transparent group-hover:border-ohmega-green/40">
                    {m.name?.split(' ')[0]}
                  </span>

                  {/* Tooltip no hover */}
                  <div className="absolute top-full mt-0.5 opacity-0 pointer-events-none group-hover:opacity-100 transition-all duration-300 bg-gray-900/95 border border-ohmega-green/60 text-white text-[10px] px-2 py-1 rounded whitespace-nowrap shadow-[0_4px_20px_rgba(0,0,0,0.8)] z-50">
                    {roleBR}
                  </div>
                </div>
              );
            });
          })}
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
            className="text-4xl sm:text-5xl md:text-7xl font-extrabold tracking-tight text-white drop-shadow-sm relative z-0"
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
          className="text-base sm:text-lg text-gray-400 max-w-xl mx-auto leading-relaxed mt-4 animate-fade-in-up"
          style={{ animationDelay: '0.5s' }}
        >
          Plataforma de controle, organização e gestão inteligente do projeto.
          <br />
          <span className="text-ohmega-green font-semibold">
            Feito na base da fé e da engenharia.
          </span>
        </p>

        {/* Botões centralizados */}
        <div
          className="mt-8 md:mt-10 flex gap-4 animate-fade-in-up"
          style={{ animationDelay: '0.65s' }}
        >
          <button
            onClick={() => navigate('/sobre')}
            className="inline-flex items-center gap-3 px-8 sm:px-10 py-3 sm:py-4 bg-transparent border-2 border-ohmega-green/60 text-ohmega-green font-bold rounded-xl hover:border-ohmega-green hover:bg-ohmega-green/10 transition-all duration-300 hover:scale-105 active:scale-95 text-base sm:text-lg"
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
