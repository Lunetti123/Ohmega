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
};

interface HomeMember {
  id: string;
  name: string | null;
  avatar_url: string | null;
  role: string;
}

let cachedMembers: HomeMember[] | null = null;

function Home() {
  const navigate = useNavigate();
  const [members, setMembers] = useState<HomeMember[]>(cachedMembers ?? []);
  const [loading, setLoading] = useState(!cachedMembers);

  // Raios responsivos
  const [radii, setRadii] = useState({ inner: 120, outer: 175 });
  useEffect(() => {
    function update() {
      const w = window.innerWidth;
      if (w >= 1024) setRadii({ inner: 210, outer: 290 });
      else if (w >= 768) setRadii({ inner: 170, outer: 240 });
      else if (w >= 640) setRadii({ inner: 140, outer: 200 });
      else setRadii({ inner: 110, outer: 160 });
    }
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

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

  // Dividir membros em 1 ou 2 anéis
  const orbits = useMemo(() => {
    if (members.length === 0) return [];
    if (members.length <= 7) return [{ members, radius: radii.inner }];
    const mid = Math.ceil(members.length * 0.45);
    return [
      { members: members.slice(0, mid), radius: radii.inner },
      { members: members.slice(mid), radius: radii.outer },
    ];
  }, [members, radii]);

  // Configurações por anel
  const ringConfigs = [
    { duration: 40, direction: 'normal' as const, tilt: 72 },
    { duration: 55, direction: 'reverse' as const, tilt: 72 },
  ];

  return (
    <div
      className="min-h-screen flex flex-col text-center relative overflow-hidden"
      style={{ background: '#121212' }}
    >
      {/* Keyframes para a órbita 3D */}
      <style>{`
        @keyframes orbit-spin-0 {
          from { transform: rotateX(${ringConfigs[0].tilt}deg) rotateZ(0deg); }
          to   { transform: rotateX(${ringConfigs[0].tilt}deg) rotateZ(360deg); }
        }
        @keyframes orbit-counter-0 {
          from { transform: rotateZ(0deg) rotateX(-${ringConfigs[0].tilt}deg); }
          to   { transform: rotateZ(-360deg) rotateX(-${ringConfigs[0].tilt}deg); }
        }
        @keyframes orbit-spin-1 {
          from { transform: rotateX(${ringConfigs[1].tilt}deg) rotateZ(0deg); }
          to   { transform: rotateX(${ringConfigs[1].tilt}deg) rotateZ(360deg); }
        }
        @keyframes orbit-counter-1 {
          from { transform: rotateZ(0deg) rotateX(-${ringConfigs[1].tilt}deg); }
          to   { transform: rotateZ(-360deg) rotateX(-${ringConfigs[1].tilt}deg); }
        }
        .orbit-scene:hover .orbit-track {
          animation-duration: 120s !important;
        }
        .orbit-scene:hover .orbit-item-content {
          animation-duration: 120s !important;
        }
      `}</style>

      {/* Fundo: padrão sutil de circuito */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(circle, rgba(0,255,163,0.06) 1px, transparent 1px)',
          backgroundSize: '32px 32px',
        }}
      />

      {/* Header NavBar */}
      <header className="w-full flex justify-between items-center px-6 sm:px-8 py-5 border-b border-gray-800/60 relative z-10">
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
          className="px-4 sm:px-6 py-2.5 bg-ohmega-green text-ohmega-dark font-black rounded-lg hover:bg-emerald-400 transition-all duration-300 hover:scale-105 hover:shadow-[0_0_25px_rgba(0,255,163,0.6)] shadow-[0_0_10px_rgba(0,255,163,0.3)] active:scale-95 cursor-pointer select-none text-sm sm:text-base"
        >
          Ω Acessar Sistema
        </button>
      </header>

      {/* Hero Section */}
      <div className="flex-1 flex flex-col items-center justify-center relative px-4 sm:px-6 py-8 md:py-12">
        {/* Cena 3D da Órbita */}
        <div
          className="orbit-scene relative w-[280px] h-[280px] sm:w-[340px] sm:h-[340px] md:w-[460px] md:h-[460px] lg:w-[560px] lg:h-[560px] mb-6 md:mb-10"
          style={{ perspective: '900px', perspectiveOrigin: 'center 40%' }}
        >
          {/* Ω centralizado — fica fixo, não orbita */}
          <div className="absolute inset-0 flex items-center justify-center z-[10] pointer-events-none">
            <svg
              viewBox="0 0 200 160"
              xmlns="http://www.w3.org/2000/svg"
              className="animate-omega-glow select-none w-[100px] h-[80px] sm:w-[130px] sm:h-[104px] md:w-[180px] md:h-[144px] lg:w-[220px] lg:h-[176px]"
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

          {/* Brilho central */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-[1]">
            <div className="w-24 h-24 md:w-40 md:h-40 rounded-full bg-ohmega-green/10 blur-3xl" />
          </div>

          {/* Skeletons enquanto carrega */}
          {loading && members.length === 0 && (
            <div
              className="absolute inset-0 orbit-track"
              style={{
                transformStyle: 'preserve-3d',
                animation: `orbit-spin-0 ${ringConfigs[0].duration}s linear infinite`,
              }}
            >
              {Array.from({ length: 6 }).map((_, i) => {
                const angle = (i / 6) * 360;
                return (
                  <div
                    key={`skel-${i}`}
                    className="absolute top-1/2 left-1/2"
                    style={{
                      transformStyle: 'preserve-3d',
                      transform: `rotateZ(${angle}deg) translateY(-${radii.inner}px)`,
                    }}
                  >
                    <div style={{ transform: `rotateZ(-${angle}deg)` }}>
                      <div
                        className="orbit-item-content"
                        style={{
                          animation: `orbit-counter-0 ${ringConfigs[0].duration}s linear infinite`,
                        }}
                      >
                        <div className="animate-pulse -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-0.5">
                          <div className="w-10 h-10 md:w-12 md:h-12 rounded-full bg-gray-700/60 border-2 border-gray-600/40" />
                          <div className="w-8 h-2 rounded bg-gray-700/60" />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Anéis de Órbita */}
          {orbits.map((orbit, ringIdx) => {
            const config = ringConfigs[ringIdx] || ringConfigs[0];
            return (
              <div
                key={`ring-${ringIdx}`}
                className="absolute inset-0 orbit-track"
                style={{
                  transformStyle: 'preserve-3d',
                  animation: `orbit-spin-${ringIdx} ${config.duration}s linear infinite ${config.direction}`,
                }}
              >
                {orbit.members.map((m, i) => {
                  const angle = (i / orbit.members.length) * 360;
                  const roleBR =
                    ROLE_TRANSLATIONS[m.role?.toLowerCase()] || m.role || 'Membro do Projeto';

                  return (
                    <div
                      key={m.id}
                      className="absolute top-1/2 left-1/2"
                      style={{
                        transformStyle: 'preserve-3d',
                        transform: `rotateZ(${angle}deg) translateY(-${orbit.radius}px)`,
                      }}
                    >
                      {/* Desfaz o ângulo estático da posição */}
                      <div style={{ transform: `rotateZ(-${angle}deg)` }}>
                        {/* Desfaz o giro contínuo + a inclinação */}
                        <div
                          className="orbit-item-content"
                          style={{
                            animation: `orbit-counter-${ringIdx} ${config.duration}s linear infinite ${config.direction === 'reverse' ? 'normal' : 'reverse'}`,
                          }}
                        >
                          {/* Avatar */}
                          <div className="group -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-0.5 cursor-pointer transition-transform duration-300 hover:scale-[1.4] hover:z-[60]">
                            <div
                              className="w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 rounded-full overflow-hidden border-2 border-ohmega-green shadow-[0_0_12px_rgba(0,255,163,0.35)] transition-all duration-300 group-hover:shadow-[0_0_24px_rgba(0,255,163,0.9)] group-hover:border-white"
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
                            <span className="text-[8px] sm:text-[9px] md:text-[11px] text-ohmega-green font-bold bg-black/70 px-1.5 py-0.5 rounded backdrop-blur-sm whitespace-nowrap max-w-[70px] md:max-w-[90px] truncate transition-colors duration-300 group-hover:bg-black group-hover:text-white border border-transparent group-hover:border-ohmega-green/40">
                              {m.name?.split(' ')[0]}
                            </span>
                            {/* Tooltip */}
                            <div className="absolute top-full mt-0.5 opacity-0 pointer-events-none group-hover:opacity-100 transition-all duration-200 bg-gray-900/95 border border-ohmega-green/50 text-white text-[10px] px-2 py-1 rounded whitespace-nowrap shadow-[0_4px_20px_rgba(0,0,0,0.9)] z-50">
                              {roleBR}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>

        {/* Título com efeito CRT */}
        <div className="animate-crt-on relative" style={{ animationDelay: '0.3s' }}>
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
          className="text-sm sm:text-base md:text-lg text-gray-400 max-w-xl mx-auto leading-relaxed mt-3 md:mt-4 animate-fade-in-up"
          style={{ animationDelay: '0.5s' }}
        >
          Plataforma de controle, organização e gestão inteligente do projeto.
          <br />
          <span className="text-ohmega-green font-semibold">
            Feito na base da fé e da engenharia.
          </span>
        </p>

        {/* Botão */}
        <div
          className="mt-6 md:mt-10 flex gap-4 animate-fade-in-up"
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
