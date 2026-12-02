import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, RefreshCw, WifiOff } from 'lucide-react';
import {
  supabase,
  checkSupabaseConnectivity,
  type ConnectivityStatus,
} from '../lib/supabase';
import {
  extractErrorMessage,
  getAuthRedirectMessage,
  normalizeEmail,
  resolveUserProfile,
  signOutClean,
  translateAuthError,
} from '../lib/auth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

function Login() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  useDocumentTitle('Acesso ao Sistema');

  const [isSignUp, setIsSignUp] = useState(false);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const initialReasonMsg = getAuthRedirectMessage(searchParams.get('reason'));
  const [message, setMessage] = useState(initialReasonMsg ?? '');
  const [isError, setIsError] = useState(Boolean(initialReasonMsg));

  const [serverStatus, setServerStatus] = useState<ConnectivityStatus | null>(null);
  const [checkingServer, setCheckingServer] = useState(false);

  const runHealthCheck = useCallback(async () => {
    setCheckingServer(true);
    const status = await checkSupabaseConnectivity();
    setServerStatus(status);
    setCheckingServer(false);
    return status;
  }, []);

  useEffect(() => {
    let active = true;
    checkSupabaseConnectivity().then((status) => {
      if (active) setServerStatus(status);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleForgotPassword = async () => {
    const cleanEmail = normalizeEmail(email);
    if (!cleanEmail) {
      setIsError(true);
      setMessage('Coloca teu e-mail aí em cima primeiro pra gente te ajudar!');
      return;
    }
    setLoading(true);
    setMessage('');
    setIsError(false);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: window.location.origin + '/profile?recovery=1',
      });
      if (error) throw error;
      setIsError(false);
      setMessage('Link de recuperação enviado! Corre lá no teu e-mail (confira também o spam). 📩');
    } catch (error: unknown) {
      const rawMsg = extractErrorMessage(error);
      setIsError(true);
      setMessage(translateAuthError(rawMsg));
      if (rawMsg.toLowerCase().includes('fetch')) {
        runHealthCheck();
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isForgotPassword) {
      await handleForgotPassword();
      return;
    }

    const cleanEmail = normalizeEmail(email);
    const cleanName = name.trim();

    if (!cleanEmail || !password || (isSignUp && !cleanName)) {
      setIsError(true);
      setMessage('Preenche todos os campos antes de prosseguir, engenheiro! 🔧');
      return;
    }

    setLoading(true);
    setMessage('');
    setIsError(false);

    try {
      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: { full_name: cleanName },
          },
        });
        if (error) throw error;

        if (data.session && data.user) {
          const resolution = await resolveUserProfile(data.user);
          if (resolution.status === 'ok') {
            navigate('/dashboard');
            return;
          }
        }

        setIsError(false);
        setMessage(
          data.session
            ? 'Cadastro feito com sucesso! Agora é só fazer o Login. Bem-vindo à equipe! 🎉'
            : 'Cadastro criado! Confirme seu e-mail pelo link enviado na caixa de entrada (ou spam) antes de entrar. 📩',
        );
        setIsSignUp(false);
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error) throw error;

        if (data.user) {
          const resolution = await resolveUserProfile(data.user);
          if (resolution.status === 'profile_missing') {
            await signOutClean();
            setIsError(true);
            setMessage(
              getAuthRedirectMessage('profile_missing') ??
                'Perfil não encontrado na tabela users.',
            );
            return;
          }
          if (resolution.status === 'network_error' || resolution.status === 'query_error') {
            setIsError(true);
            setMessage(translateAuthError(resolution.error));
            return;
          }
        }

        navigate('/dashboard');
      }
    } catch (error: unknown) {
      const rawMsg = extractErrorMessage(error);
      if (import.meta.env.DEV) console.error(error);
      setIsError(true);
      setMessage(translateAuthError(rawMsg));
      if (rawMsg.toLowerCase().includes('fetch')) {
        runHealthCheck();
      }
    } finally {
      setLoading(false);
    }
  };

  const getTitle = () => {
    if (isForgotPassword) return 'Esqueceu a Senha?';
    if (isSignUp) return 'Criar Conta';
    return 'Acesso Restrito';
  };

  const getSubtitle = () => {
    if (isForgotPassword) return 'Acontece com os melhores engenheiros! Coloca o e-mail aí.';
    if (isSignUp) return 'Bora fazer parte do time que funciona na base da fé e da engenharia! ⚡';
    return 'Insira as credenciais ultra secretas do Projeto Ohmega 🔐';
  };

  return (
    <div className="min-h-screen bg-ohmega-dark flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md mb-4">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="text-gray-400 hover:text-white flex items-center gap-2 transition py-2 min-h-[44px] text-sm"
        >
          <span>&larr; Voltar ao Início</span>
        </button>
      </div>

      <div className="w-full max-w-md bg-[#1E1E1E] border border-gray-800 rounded-2xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-2 bg-ohmega-green rounded-b-xl shadow-[0_0_20px_rgba(0,255,163,0.5)]"></div>

        <div className="text-center mb-6 pt-3">
          <div className="w-16 h-16 bg-ohmega-green/10 rounded-full flex items-center justify-center mx-auto mb-4 border border-ohmega-green/30 shadow-[0_0_15px_rgba(0,255,163,0.2)]">
            <svg className="w-8 h-8 text-ohmega-green" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-white mb-2">{getTitle()}</h2>
          <p className="text-gray-400 text-sm">{getSubtitle()}</p>
        </div>

        {serverStatus && !serverStatus.ok && (
          <div
            role="alert"
            className="mb-5 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs space-y-2"
          >
            <div className="flex items-start gap-2.5">
              <WifiOff className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold text-amber-300">
                  {serverStatus.reason === 'not_configured'
                    ? 'Servidor Supabase não configurado'
                    : 'Servidor de login inacessível'}
                </p>
                <p className="text-amber-200/90 leading-relaxed">
                  {serverStatus.reason === 'not_configured'
                    ? serverStatus.detail
                    : 'Não foi possível alcançar o Supabase. Verifique sua conexão ou se o projeto gratuito foi pausado por inatividade no painel do Supabase.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={runHealthCheck}
              disabled={checkingServer}
              className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 font-semibold transition disabled:opacity-50 min-h-[38px]"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checkingServer ? 'animate-spin' : ''}`} />
              {checkingServer ? 'Testando conexão...' : 'Testar conexão novamente'}
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isSignUp && !isForgotPassword && (
            <input
              type="text"
              autoComplete="name"
              placeholder="Como a galera te chama? (Ex: Lucas Roraima)"
              className="w-full bg-[#121212] border border-gray-700 rounded-lg px-4 py-3 text-base text-white focus:border-ohmega-green outline-none transition min-h-[48px]"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          )}

          <input
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder="Seu e-mail mais top"
            className="w-full bg-[#121212] border border-gray-700 rounded-lg px-4 py-3 text-base text-white focus:border-ohmega-green outline-none transition min-h-[48px]"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          {!isForgotPassword && (
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete={isSignUp ? 'new-password' : 'current-password'}
                placeholder="Sua senha ultra secreta 🤫"
                className="w-full bg-[#121212] border border-gray-700 rounded-lg pl-4 pr-12 py-3 text-base text-white focus:border-ohmega-green outline-none transition min-h-[48px]"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center text-gray-400 hover:text-white rounded-lg transition"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          )}

          {message && (
            <div
              role="status"
              className={`text-sm text-center mt-2 p-3 rounded-lg font-medium border ${
                isError
                  ? 'bg-red-900/20 text-red-400 border-red-500/30'
                  : 'bg-ohmega-green/10 text-ohmega-green border-ohmega-green/30'
              }`}
            >
              {message}
            </div>
          )}

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-ohmega-green text-ohmega-dark py-3.5 rounded-lg font-bold hover:bg-emerald-400 hover:shadow-[0_0_15px_rgba(0,255,163,0.4)] transition disabled:opacity-60 min-h-[48px]"
            >
              {loading
                ? 'Carregando na fé...'
                : isForgotPassword
                  ? 'Enviar Link de Recuperação 📩'
                  : isSignUp
                    ? 'Registrar e Entrar pro Time!'
                    : 'Entrar no Sistema ⚡'}
            </button>
          </div>
        </form>

        <div className="mt-6 space-y-2 text-center">
          {!isForgotPassword && (
            <button
              type="button"
              onClick={() => {
                setIsSignUp(!isSignUp);
                setMessage('');
                setIsError(false);
              }}
              className="text-sm text-gray-400 hover:text-white hover:underline transition block w-full py-2"
            >
              {isSignUp ? 'Já é do time? Faz login aqui.' : 'Ainda não é membro? Crie sua conta.'}
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setIsForgotPassword(!isForgotPassword);
              setIsSignUp(false);
              setMessage('');
              setIsError(false);
            }}
            className="text-sm text-gray-500 hover:text-ohmega-green hover:underline transition block w-full py-2"
          >
            {isForgotPassword
              ? '← Voltar pro Login'
              : 'Esqueceu sua senha super secreta? Clique aqui pra lembrar! 🧠'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default Login;
