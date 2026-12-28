import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CircleAlert, CircleCheck, Eye, EyeOff, RefreshCw, WifiOff } from 'lucide-react';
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
import { isPublicEvaluationMode } from '../lib/publicMode';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import Logo from '../components/Logo';

const LINK_BUTTON =
  'block min-h-11 w-full rounded-control text-center text-sm font-semibold text-night-mute underline underline-offset-4 transition-colors duration-150 hover:text-soft';

function Login() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const publicMode = isPublicEvaluationMode();
  const [showAdminLogin, setShowAdminLogin] = useState(false);

  useDocumentTitle(publicMode && !showAdminLogin ? 'Acesso Público' : 'Entrar');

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
    if (publicMode && !showAdminLogin) return;
    let active = true;
    checkSupabaseConnectivity().then((status) => {
      if (active) setServerStatus(status);
    });
    return () => {
      active = false;
    };
  }, [publicMode, showAdminLogin]);

  const handleForgotPassword = async () => {
    const cleanEmail = normalizeEmail(email);
    if (!cleanEmail) {
      setIsError(true);
      setMessage('Informe seu e-mail para receber o link de recuperação.');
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
      setMessage('Link de recuperação enviado. Verifique seu e-mail, inclusive a pasta de spam.');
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
      setMessage('Preencha todos os campos para continuar.');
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
            ? 'Conta criada. Um administrador precisa aprovar seu acesso.'
            : 'Conta criada. Confirme seu e-mail pelo link que enviamos (veja também o spam). Depois, um administrador precisa aprovar seu acesso.',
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
                'Seu perfil não foi encontrado. Peça a um administrador para verificar seu cadastro.',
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
    if (isForgotPassword) return 'Recuperar senha';
    if (isSignUp) return 'Criar conta';
    return 'Entrar';
  };

  const getSubtitle = () => {
    if (isForgotPassword) return 'Informe seu e-mail e enviaremos um link para criar uma nova senha.';
    if (isSignUp) return 'Informe nome, e-mail e senha. Um administrador precisa aprovar seu acesso.';
    return 'Entre com seu e-mail e senha.';
  };

  const getSubmitLabel = () => {
    if (loading) {
      if (isForgotPassword) return 'Enviando...';
      return isSignUp ? 'Criando conta...' : 'Entrando...';
    }
    if (isForgotPassword) return 'Enviar link de recuperação';
    return isSignUp ? 'Criar conta' : 'Entrar';
  };

  return (
    <div className="relative isolate flex min-h-screen flex-col items-center justify-center overflow-hidden bg-night p-4 text-soft">
      {/* Trilhas de placa de circuito a 7% de opacidade, só como textura */}
      <div aria-hidden="true" className="bg-circuito absolute inset-0 -z-10" />

      <div className="w-full max-w-[440px]">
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

          {publicMode && !showAdminLogin ? (
            <div>
              <span className="inline-block rounded-control border border-ohmega-green/40 bg-ohmega-green/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-ohmega-green">
                Consulta Institucional Aberta
              </span>
              <h1 className="mt-4 text-2xl font-extrabold text-soft">Acesso Público Liberado</h1>
              <p className="mt-2 text-sm leading-relaxed text-night-mute">
                O portal, o regimento interno, o agendamento do laboratório e o painel de projetos
                estão abertos para consulta direta sem necessidade de login e senha.
              </p>

              <div className="mt-6 space-y-3">
                <button
                  type="button"
                  onClick={() => navigate('/agendamento')}
                  className="btn-primary w-full"
                >
                  Agendar Laboratório
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/dashboard')}
                  className="btn-secondary w-full"
                >
                  Abrir Painel de Projetos
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/regras')}
                  className="btn-secondary w-full"
                >
                  Consultar Regimento e Regras
                </button>
              </div>

              <div className="mt-6 border-t border-night-line pt-4">
                <button
                  type="button"
                  onClick={() => setShowAdminLogin(true)}
                  className={LINK_BUTTON}
                >
                  Acesso administrativo da gestão
                </button>
              </div>
            </div>
          ) : (
            <>
              <h1 className="text-2xl font-extrabold">{getTitle()}</h1>
              <p className="mt-2 text-sm leading-relaxed text-night-mute">{getSubtitle()}</p>

              {serverStatus && !serverStatus.ok && (
                <div
                  role="alert"
                  className="mt-6 space-y-3 rounded-control border border-warn/40 bg-warn-bg p-4 text-xs text-warn"
                >
                  <div className="flex items-start gap-2.5">
                    <WifiOff className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <div className="space-y-1">
                      <p className="font-bold">
                        {serverStatus.reason === 'not_configured'
                          ? 'Servidor Supabase não configurado'
                          : 'Servidor de login inacessível'}
                      </p>
                      <p className="leading-relaxed">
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
                    className="flex min-h-10 w-full items-center justify-center gap-1.5 rounded-control border border-warn/50 text-xs font-bold transition-colors duration-150 hover:bg-warn/10 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${checkingServer ? 'animate-spin' : ''}`} aria-hidden="true" />
                    {checkingServer ? 'Testando conexão...' : 'Testar conexão novamente'}
                  </button>
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                {isSignUp && !isForgotPassword && (
                  <div>
                    <label htmlFor="login-nome" className="field-label">
                      Nome
                    </label>
                    <input
                      id="login-nome"
                      type="text"
                      autoComplete="name"
                      className="field-input"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="login-email" className="field-label">
                    E-mail
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    className="field-input"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                {!isForgotPassword && (
                  <div>
                    <label htmlFor="login-senha" className="field-label">
                      Senha
                    </label>
                    <div className="relative">
                      <input
                        id="login-senha"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete={isSignUp ? 'new-password' : 'current-password'}
                        className="field-input pr-12"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                        className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-control text-night-mute transition-colors duration-150 hover:text-soft"
                      >
                        {showPassword ? (
                          <EyeOff className="h-5 w-5" aria-hidden="true" />
                        ) : (
                          <Eye className="h-5 w-5" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {message && (
                  <div
                    role={isError ? 'alert' : 'status'}
                    className={`flex items-start gap-2.5 rounded-control border p-3 text-sm font-medium leading-relaxed ${
                      isError
                        ? 'border-danger/40 bg-danger-bg text-danger'
                        : 'border-ohmega-green/50 bg-ohmega-green-50 text-ohmega-green-700'
                    }`}
                  >
                    {isError ? (
                      <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <CircleCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    )}
                    <span>{message}</span>
                  </div>
                )}

                <button type="submit" disabled={loading} className="btn-primary w-full">
                  {getSubmitLabel()}
                </button>
              </form>

              <div className="mt-5 space-y-1">
                {!isForgotPassword && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsSignUp(!isSignUp);
                      setMessage('');
                      setIsError(false);
                    }}
                    className={LINK_BUTTON}
                  >
                    {isSignUp ? 'Já tem conta? Entrar' : 'Não tem conta? Criar conta'}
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
                  className={LINK_BUTTON}
                >
                  {isForgotPassword ? 'Voltar para entrar' : 'Esqueci minha senha'}
                </button>

                {publicMode && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowAdminLogin(false);
                      setMessage('');
                      setIsError(false);
                    }}
                    className={LINK_BUTTON}
                  >
                    Voltar ao acesso público
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default Login;
