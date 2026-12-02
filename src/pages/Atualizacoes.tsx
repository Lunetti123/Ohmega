import { useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { authenticateSession, handleFailedAuthSession, signOutClean } from '../lib/auth';
import Sidebar from '../components/Sidebar';
import AuthErrorScreen from '../components/AuthErrorScreen';
import { Sparkles, Wrench, Shield, TrendingUp, Menu } from 'lucide-react';
import { changelog, LATEST_CHANGELOG_ID, type ChangelogType } from '../data/changelog';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const TYPE_CONFIG: Record<ChangelogType, { label: string; color: string; icon: ReactNode }> = {
  nova_funcao: {
    label: 'Nova função',
    color: 'bg-ohmega-green/10 text-ohmega-green border-ohmega-green/20',
    icon: <Sparkles className="w-3 h-3" />,
  },
  melhoria: {
    label: 'Melhoria',
    color: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
    icon: <TrendingUp className="w-3 h-3" />,
  },
  correcao: {
    label: 'Correção',
    color: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
    icon: <Wrench className="w-3 h-3" />,
  },
  seguranca: {
    label: 'Segurança',
    color: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
    icon: <Shield className="w-3 h-3" />,
  },
};

function formatDate(iso: string) {
  return new Date(iso + 'T00:00:00').toLocaleDateString('pt-BR', {
    day: '2-digit', month: 'long', year: 'numeric',
  });
}

export default function Atualizacoes() {
  const navigate = useNavigate();
  useDocumentTitle('Atualizações');
  const [profile, setProfile] = useState<any>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);
  const [isSidebarOpen, setSidebarOpen] = useState(() => window.innerWidth >= 768);

  useEffect(() => {
    let active = true;
    authenticateSession({ blockPublic: true }).then(async (authResult) => {
      if (!active) return;
      if (authResult.status !== 'ok') {
        const errMsg = await handleFailedAuthSession(authResult, navigate);
        if (active && errMsg) setAuthError(errMsg);
        return;
      }
      setAuthError(null);
      setProfile(authResult.profile);
    });

    // Marcar todos como vistos
    localStorage.setItem('atualizacoes_last_seen', String(LATEST_CHANGELOG_ID));
    return () => {
      active = false;
    };
  }, [navigate, retryTick]);

  if (authError) return (
    <AuthErrorScreen
      message={authError}
      onRetry={() => {
        setAuthError(null);
        setRetryTick((t) => t + 1);
      }}
      onBackToLogin={async () => {
        await signOutClean();
        navigate('/login?reason=network_error');
      }}
    />
  );

  // Agrupar por versão
  const versions = [...new Set(changelog.map(e => e.version))];

  return (
    <div className="flex h-screen bg-[#121212] overflow-hidden">
      <Sidebar
        isOpen={isSidebarOpen}
        onToggle={() => setSidebarOpen(p => !p)}
        active="atualizacoes"
        profile={profile}
      />

      <main className="flex-1 overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-[#121212]/90 backdrop-blur-sm border-b border-gray-800 px-4 md:px-8 py-4 flex items-center gap-4">
          <button
            className="md:hidden text-gray-400 hover:text-white"
            onClick={() => setSidebarOpen(p => !p)}
          >
            <Menu className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight">Atualizações</h1>
            <p className="text-xs text-gray-500 mt-0.5">O que há de novo no Ohmega</p>
          </div>
        </div>

        <div className="px-4 md:px-8 py-6 max-w-2xl mx-auto space-y-10">
          {versions.map(version => {
            const entries = changelog.filter(e => e.version === version);
            const firstDate = entries[0].date;
            return (
              <section key={version}>
                {/* Versão header */}
                <div className="flex items-center gap-3 mb-4">
                  <span className="px-3 py-1 bg-ohmega-green/10 border border-ohmega-green/20 rounded-full text-ohmega-green text-sm font-bold font-mono">
                    v{version}
                  </span>
                  <span className="text-gray-500 text-sm">{formatDate(firstDate)}</span>
                  <div className="flex-1 h-px bg-gray-800" />
                </div>

                {/* Entradas */}
                <div className="space-y-3">
                  {entries.map(entry => {
                    const cfg = TYPE_CONFIG[entry.type];
                    return (
                      <div
                        key={entry.id}
                        className="bg-[#1a1a1a] border border-gray-800 rounded-xl px-5 py-4 flex gap-4 hover:border-gray-700 transition-colors"
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-1">
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${cfg.color}`}>
                              {cfg.icon}
                              {cfg.label}
                            </span>
                          </div>
                          <h3 className="text-white font-semibold text-sm leading-snug">{entry.title}</h3>
                          <p className="text-gray-400 text-sm mt-1 leading-relaxed">{entry.description}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}

          <p className="text-center text-gray-700 text-xs pb-6">
            Ohmega · UFMT Engenharia Elétrica
          </p>
        </div>
      </main>
    </div>
  );
}
