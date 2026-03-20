import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';

function Login() {
  const navigate = useNavigate();
  const [isSignUp, setIsSignUp] = useState(false);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);

  const translateError = (errorMsg: string) => {
    const msg = errorMsg.toLowerCase();
    if (msg.includes('invalid login credentials')) return 'E-mail ou senha incorretos. Será que digitou rápido demais? ⚡';
    if (msg.includes('user already registered')) return 'Esse e-mail já está na equipe! Tenta fazer o login.';
    if (msg.includes('password should be')) return 'Essa senha é mais fraca que circuito aberto! Mínimo 6 caracteres.';
    if (msg.includes('rate limit')) return 'Calma lá, engenheiro! Muitas tentativas. Espera uns segundinhos...';
    if (msg.includes('validation failed') || msg.includes('invalid email')) return 'Esse e-mail não parece válido. Confere aí!';
    if (msg.includes('email not confirmed')) return 'Você precisa confirmar o e-mail primeiro! Olha na sua caixa de entrada.';
    return 'Algo deu curto-circuito no servidor. Tenta de novo! ⚡';
  };

  const handleForgotPassword = async () => {
    if (!email) {
      setIsError(true);
      setMessage('Coloca teu e-mail aí em cima primeiro pra gente te ajudar!');
      return;
    }
    setLoading(true);
    setMessage('');
    setIsError(false);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin + '/profile',
      });
      if (error) throw error;
      setIsError(false);
      setMessage('Link de recuperação enviado! Corre lá no teu e-mail. 📩');
    } catch (error: any) {
      setIsError(true);
      setMessage(translateError(error.message));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isForgotPassword) {
      handleForgotPassword();
      return;
    }

    if (!email || !password || (isSignUp && !name)) {
      setIsError(true);
      setMessage('Preenche todos os campos antes de prosseguir, engenheiro! 🔧');
      return;
    }

    setLoading(true);
    setMessage('');
    setIsError(false);
    
    try {
      if (isSignUp) {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: name }
          }
        });
        if (error) throw error;
        setIsError(false);
        setMessage('Cadastro feito com sucesso! Agora é só fazer o Login. Bem-vindo à equipe! 🎉');
        setIsSignUp(false);
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        navigate('/dashboard'); 
      }
    } catch (error: any) {
      console.error(error);
      setIsError(true);
      setMessage(translateError(error.message));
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
      <button 
        onClick={() => navigate('/')}
        className="absolute top-6 left-6 text-gray-400 hover:text-white flex items-center gap-2 transition"
      >
        <span>&larr; Voltar ao Início</span>
      </button>

      <div className="w-full max-w-md bg-[#1E1E1E] border border-gray-800 rounded-2xl p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-2 bg-ohmega-green rounded-b-xl shadow-[0_0_20px_rgba(0,255,163,0.5)]"></div>

        <div className="text-center mb-8 pt-4">
          <div className="w-16 h-16 bg-ohmega-green/10 rounded-full flex items-center justify-center mx-auto mb-4 border border-ohmega-green/30 shadow-[0_0_15px_rgba(0,255,163,0.2)]">
            <svg className="w-8 h-8 text-ohmega-green" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <h2 className="text-3xl font-bold text-white mb-2">{getTitle()}</h2>
          <p className="text-gray-400 text-sm">{getSubtitle()}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {isSignUp && !isForgotPassword && (
            <input 
              type="text" 
              placeholder="Como a galera te chama? (Ex: Lucas Roraima)" 
              className="w-full bg-[#121212] border border-gray-700 rounded-lg px-4 py-3 text-white focus:border-ohmega-green outline-none transition"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          )}

          <input 
            type="email" 
            placeholder="Seu e-mail mais top" 
            className="w-full bg-[#121212] border border-gray-700 rounded-lg px-4 py-3 text-white focus:border-ohmega-green outline-none transition"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          
          {!isForgotPassword && (
            <input 
              type="password" 
              placeholder="Sua senha ultra secreta 🤫" 
              className="w-full bg-[#121212] border border-gray-700 rounded-lg px-4 py-3 text-white focus:border-ohmega-green outline-none transition"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          )}

          {message && (
            <div className={`text-sm text-center mt-2 p-3 rounded font-medium border ${isError ? 'bg-red-900/20 text-red-500 border-red-500/30' : 'bg-ohmega-green/10 text-ohmega-green border-ohmega-green/30'}`}>
              {message}
            </div>
          )}

          <div className="pt-4">
            <button 
              type="submit"
              disabled={loading}
              className="w-full bg-ohmega-green text-ohmega-dark py-3 rounded-lg font-bold hover:bg-emerald-400 hover:shadow-[0_0_15px_rgba(0,255,163,0.4)] transition"
            >
              {loading ? 'Carregando na fé...' : (isForgotPassword ? 'Enviar Link de Recuperação 📩' : (isSignUp ? 'Registrar e Entrar pro Time!' : 'Entrar no Sistema ⚡'))}
            </button>
          </div>
        </form>

        <div className="mt-6 space-y-3 text-center">
          {!isForgotPassword && (
            <button 
              type="button"
              onClick={() => {
                setIsSignUp(!isSignUp);
                setMessage('');
                setIsError(false);
              }} 
              className="text-sm text-gray-400 hover:text-white hover:underline transition block w-full"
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
            className="text-sm text-gray-500 hover:text-ohmega-green hover:underline transition block w-full"
          >
            {isForgotPassword ? '← Voltar pro Login' : 'Esqueceu sua senha super secreta? Clique aqui pra lembrar! 🧠'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default Login;
