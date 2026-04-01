import { useEffect, useState, useRef, useMemo, useCallback } from 'react';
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
  const orbitRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<number>(0);
  const timeRef = useRef(0);
  const speedRef = useRef(1); // 1 = normal, 0.1 = hover slow

  // Raios responsivos
  const [radii, setRadii] = useState({ inner: 120, outer: 175 });
  useEffect(() => {
    function update() {
      const w = window.innerWidth;
      if (w >= 1024) setRadii({ inner: 195, outer: 280 });
      else if (w >= 768) setRadii({ inner: 160, outer: 230 });
      else if (w >= 640) setRadii({ inner: 135, outer: 195 });
      else setRadii({ inner: 105, outer: 150 });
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

  // Dividir membros em anéis
  const orbits = useMemo(() => {
    if (members.length === 0) return [];
    if (members.length <= 7) return [{ members, ringIdx: 0 }];
    const mid = Math.ceil(members.length * 0.45);
    return [
      { members: members.slice(0, mid), ringIdx: 0 },
      { members: members.slice(mid), ringIdx: 1 },
    ];
  }, [members]);

  // Animação via requestAnimationFrame — sem re-renders do React
  useEffect(() => {
    if (!orbitRef.current || members.length === 0) return;

    const baseSpeed = 0.006;

    function animate() {
      timeRef.current += baseSpeed * speedRef.current;
      const t = timeRef.current;
      const container = orbitRef.current;
      if (!container) return;

      const items = container.querySelectorAll<HTMLElement>('[data-orbit-item]');
      items.forEach(el => {
        const ring = parseInt(el.dataset.ring || '0');
        const idx = parseInt(el.dataset.idx || '0');
        const total = parseInt(el.dataset.total || '1');
        const r = ring === 0 ? radii.inner : radii.outer;

        // Direção: anel 0 horário, anel 1 anti-horário
        const dir = ring === 0 ? 1 : -1;
        // Velocidade: anel externo mais lento
        const ringSpeed = ring === 0 ? 1 : 0.65;

        const angle = (idx / total) * Math.PI * 2 + t * dir * ringSpeed;

        // Elipse: X mais largo, Y mais curto → aparência de profundidade
        const x = r * 1.15 * Math.cos(angle);
        const y = r * 0.38 * Math.sin(angle);

        // "Profundidade": sin(angle) → -1 = atrás, +1 = na frente
        const depth = Math.sin(angle);
        const normalizedDepth = (depth + 1) / 2; // 0–1

        const scale = 0.55 + 0.5 * normalizedDepth;
        const zIdx = Math.round(normalizedDepth * 100) + ring * 5;
        const opacity = 0.3 + 0.7 * normalizedDepth;

        el.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
        el.style.zIndex = `${zIdx}`;
        el.style.opacity = `${opacity}`;
      });

      frameRef.current = requestAnimationFrame(animate);
    }

    frameRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frameRef.current);
  }, [members, radii]);

  const handleOrbitEnter = useCallback(() => {
    speedRef.current = 0.15;
  }, []);
  const handleOrbitLeave = useCallback(() => {
    speedRef.current = 1;
  }, []);

  return (
    <div
      className="min-h-screen flex flex-col text-center relative overflow-hidden"
      style={{ background: '#121212' }}
    >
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
      <div className="flex-1 flex flex-col items-center justify-center relative px-4 sm:px-6 py-6 md:py-10">
        {/* Container da Órbita */}
        <div
          ref={orbitRef}
          className="relative w-[280px] h-[200px] sm:w-[380px] sm:h-[260px] md:w-[520px] md:h-[340px] lg:w-[640px] lg:h-[400px] mb-6 md:mb-8"
          onMouseEnter={handleOrbitEnter}
          onMouseLeave={handleOrbitLeave}
        >
          {/* Trilhas de órbita (elipses decorativas) */}
          {orbits.map(orbit => {
            const r = orbit.ringIdx === 0 ? radii.inner : radii.outer;
            return (
              <div
                key={`track-${orbit.ringIdx}`}
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border pointer-events-none"
                style={{
                  width: `${r * 2.3}px`,
                  height: `${r * 0.76}px`,
                  borderColor:
                    orbit.ringIdx === 0 ? 'rgba(0,255,163,0.08)' : 'rgba(0,255,163,0.05)',
                }}
              />
            );
          })}

          {/* Brilho central */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-[1]">
            <div className="w-28 h-28 md:w-44 md:h-44 rounded-full bg-ohmega-green/8 blur-3xl" />
          </div>

          {/* Ω centralizado — com sutil animação 3D */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[50] pointer-events-none">
            <div className="animate-omega-glow">
              <svg
                viewBox="0 0 200 160"
                xmlns="http://www.w3.org/2000/svg"
                className="select-none w-[90px] h-[72px] sm:w-[120px] sm:h-[96px] md:w-[160px] md:h-[128px] lg:w-[200px] lg:h-[160px] drop-shadow-[0_0_40px_rgba(0,255,163,0.4)]"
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
                  strokeWidth="4"
                  opacity="0.2"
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
                  opacity="0.95"
                >
                  Ω
                </text>
              </svg>
            </div>
          </div>

          {/* Skeletons enquanto carrega */}
          {loading &&
            members.length === 0 &&
            Array.from({ length: 6 }).map((_, i) => (
              <div
                key={`skel-${i}`}
                data-orbit-item
                data-ring="0"
                data-idx={i}
                data-total="6"
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-0.5 animate-pulse"
              >
                <div className="w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 rounded-full bg-gray-700/60 border-2 border-gray-600/40" />
                <div className="w-8 h-2 rounded bg-gray-700/40" />
              </div>
            ))}

          {/* Membros orbitando */}
          {orbits.map(orbit =>
            orbit.members.map((m, i) => {
              const roleBR =
                ROLE_TRANSLATIONS[m.role?.toLowerCase()] || m.role || 'Membro do Projeto';
              return (
                <div
                  key={m.id}
                  data-orbit-item
                  data-ring={orbit.ringIdx}
                  data-idx={i}
                  data-total={orbit.members.length}
                  className="absolute top-1/2 left-1/2 will-change-transform"
                  style={{ transform: 'translate(0, 0) scale(0.6)' }}
                >
                  <div className="group -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-0.5 cursor-pointer transition-all duration-200 hover:!scale-[1.3]">
                    <div
                      className="w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 rounded-full overflow-hidden border-2 border-ohmega-green shadow-[0_0_10px_rgba(0,255,163,0.3)] transition-all duration-200 group-hover:shadow-[0_0_25px_rgba(0,255,163,0.9)] group-hover:border-white"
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
                    <span className="text-[8px] sm:text-[9px] md:text-[11px] text-ohmega-green font-bold bg-black/70 px-1.5 py-0.5 rounded backdrop-blur-sm whitespace-nowrap max-w-[70px] md:max-w-[90px] truncate">
                      {m.name?.split(' ')[0]}
                    </span>
                    {/* Tooltip no hover */}
                    <div className="absolute top-full mt-0.5 opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity duration-200 bg-gray-900 border border-ohmega-green/50 text-white text-[10px] px-2 py-1 rounded whitespace-nowrap shadow-lg z-[200]">
                      {roleBR}
                    </div>
                  </div>
                </div>
              );
            }),
          )}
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
