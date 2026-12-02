import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { supabase } from '../lib/supabase';
import {
  authenticateSession,
  handleFailedAuthSession,
  isPasswordRecoveryUrl,
  signOutClean,
} from '../lib/auth';
import { useProfileStore } from '../stores/useProfileStore';
import { logAudit } from '../lib/audit';
import { getRoleLabel } from '../lib/permissions';
import Sidebar from '../components/Sidebar';
import AuthErrorScreen from '../components/AuthErrorScreen';
import {
  Save, Camera, Lock, User as UserIcon, Mail, Shield, CalendarDays,
  Bell, BellOff, BellRing, Menu, Loader2,
} from 'lucide-react';
import {
  isPushSupported, getPushPermission, requestPushPermission,
  subscribeToPush, unsubscribeFromPush, hasPushSubscription,
  setEmailNotification, showLocalNotification, isVapidConfigured,
} from '../lib/notifications';
import { sendWelcomeEmail, isEmailConfigured } from '../lib/email';

function Profile() {
  const navigate = useNavigate();
  useDocumentTitle('Meu Perfil');
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isRecoveryMode, setIsRecoveryMode] = useState(() => isPasswordRecoveryUrl());
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const [isSidebarOpen, setSidebarOpen] = useState(() => window.innerWidth >= 768);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Campos editáveis
  const [name, setName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [joinedProjectAt, setJoinedProjectAt] = useState('');

  const [originalName, setOriginalName] = useState('');
  const [originalJoined, setOriginalJoined] = useState('');
  const isDirty = name !== originalName || joinedProjectAt !== originalJoined;

  // Notificações
  const [pushPermission, setPushPermission] = useState<string>('default');
  const [pushActive, setPushActive] = useState(false);
  const [emailNotif, setEmailNotif] = useState(false);
  const [togglingPush, setTogglingPush] = useState(false);
  const [togglingEmail, setTogglingEmail] = useState(false);
  const [notifMsg, setNotifMsg] = useState('');

  // Seção de troca de senha
  const [showPasswordSection, setShowPasswordSection] = useState(() => isPasswordRecoveryUrl());
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');
  const [passwordIsError, setPasswordIsError] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const fetchUser = useCallback(async () => {
    const authResult = await authenticateSession();
    if (authResult.status !== 'ok') {
      const errMsg = await handleFailedAuthSession(authResult, navigate);
      if (errMsg) setAuthError(errMsg);
      setLoading(false);
      return;
    }
    setAuthError(null);

    const userProfile = authResult.profile;
    setUserEmail(userProfile.email || '');
    setProfile(userProfile);
    setName(userProfile.name);
    setOriginalName(userProfile.name);
    setAvatarUrl(userProfile.avatar_url || '');
    setJoinedProjectAt(userProfile.joined_project_at || '');
    setOriginalJoined(userProfile.joined_project_at || '');
    setEmailNotif(userProfile.notif_email ?? false);

    if (isPasswordRecoveryUrl()) {
      setIsRecoveryMode(true);
      setShowPasswordSection(true);
    }

    // Estado atual do push (com timeout para não travar se SW não estiver registrado)
    setPushPermission(getPushPermission());
    try {
      const pushCheck = Promise.race([
        hasPushSubscription(),
        new Promise<boolean>(resolve => setTimeout(() => resolve(false), 3000)),
      ]);
      const active = await pushCheck;
      setPushActive(active);
    } catch {
      setPushActive(false);
    }

    setLoading(false);
  }, [navigate]);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!ALLOWED_MIME.includes(file.type)) {
      setIsError(true);
      setMessage('Formato inválido! Use apenas JPG, PNG, WebP ou GIF. 📸');
      return;
    }

    const maxSizeMB = 2;
    if (file.size > maxSizeMB * 1024 * 1024) {
      setIsError(true);
      setMessage(`A foto é pesada demais! Máximo de ${maxSizeMB}MB. Tenta comprimir antes. 📸`);
      return;
    }

    setUploadingAvatar(true);
    setMessage('');
    setIsError(false);

    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${profile.id}-${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(fileName, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from('avatars').getPublicUrl(fileName);
      setAvatarUrl(data.publicUrl);
      setIsError(false);
      await logAudit('Fez upload de avatar', 'Nova foto de perfil', 'user', profile.id);
      setMessage('Foto carregada! Não esqueça de clicar em "Salvar" lá embaixo. 😉');
    } catch (err: any) {
      console.error('Upload error:', err);
      setIsError(true);
      setMessage('Erro ao fazer upload: ' + err.message);
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    setIsError(false);
    
    try {
      const updateData: any = {
        name: name,
        avatar_url: avatarUrl,
      };
      
      if (joinedProjectAt) {
        updateData.joined_project_at = joinedProjectAt;
      }

      const { error } = await supabase
        .from('users')
        .update(updateData)
        .eq('id', profile.id);

      if (error) throw error;
      setProfile({ ...profile, ...updateData });
      useProfileStore.getState().updateProfile(updateData);
      setOriginalName(name);
      setOriginalJoined(joinedProjectAt);
      setIsError(false);
      setMessage('Perfil atualizado com sucesso! Você tá mais bonito(a) agora. ✨');
      await logAudit('Atualizou perfil', `Nome: ${name}`, 'user', profile.id);
    } catch (err: any) {
      console.error('Save error:', err);
      setIsError(true);
      setMessage('Erro ao salvar: ' + err.message + '. Roda o SQL de correção no Supabase!');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async () => {
    if (!newPassword || !confirmPassword) {
      setPasswordIsError(true);
      setPasswordMessage('Preenche as duas senhas, engenheiro!');
      return;
    }
    if (newPassword.length < 6) {
      setPasswordIsError(true);
      setPasswordMessage('Senha mais fraca que resistor queimado! Mínimo 6 caracteres.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordIsError(true);
      setPasswordMessage('As senhas não batem! Confere aí. 🔌');
      return;
    }

    setSavingPassword(true);
    setPasswordMessage('');
    setPasswordIsError(false);

    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      setPasswordIsError(false);
      setPasswordMessage('Senha trocada! Agora guarda ela num lugar seguro. 🔐');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      console.error(err);
      setPasswordIsError(true);
      setPasswordMessage('Erro ao trocar a senha. Tenta de novo.');
    } finally {
      setSavingPassword(false);
    }
  };


  const isLocalhost = typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

  const handleTogglePush = async () => {
    if (!profile) return;

    // Push não funciona em localhost — exige HTTPS (produção)
    if (!pushActive && isLocalhost) {
      setNotifMsg('🔒 Notificações push só funcionam no site publicado (Vercel/HTTPS). No localhost não é possível por limitação do browser.');
      return;
    }
    if (!pushActive && !isVapidConfigured()) {
      setNotifMsg('⚙️ Chave VAPID não configurada no servidor. Adicione VITE_VAPID_PUBLIC_KEY nas variáveis de ambiente do Vercel e faça um novo deploy.');
      return;
    }

    setTogglingPush(true);
    setNotifMsg('');
    try {
      if (pushActive) {
        await unsubscribeFromPush(profile.id);
        await supabase.from('users').update({ notif_push: false }).eq('id', profile.id);
        setPushActive(false);
        setNotifMsg('Notificações do site desativadas.');
      } else {
        const permission = await requestPushPermission();
        setPushPermission(permission);
        if (permission !== 'granted') {
          setNotifMsg('Permissão negada. Libere nas configurações do navegador e tente novamente.');
          return;
        }
        const ok = await subscribeToPush(profile.id);
        if (ok) {
          await supabase.from('users').update({ notif_push: true }).eq('id', profile.id);
          setPushActive(true);
          setNotifMsg('Notificações ativadas! 🔔');
          showLocalNotification('Ohmega ⚡', 'Notificações ativadas! Você será avisado das novidades.', '/dashboard');
        } else {
          setNotifMsg('Não foi possível ativar. Tente no site publicado (ohmega.vercel.app).');
        }
      }
    } finally {
      setTogglingPush(false);
    }
  };

  const handleToggleEmail = async () => {
    if (!profile) return;
    setTogglingEmail(true);
    setNotifMsg('');
    const next = !emailNotif;
    const ok = await setEmailNotification(profile.id, next);
    if (ok) {
      setEmailNotif(next);
      if (next) {
        setNotifMsg('Notificações por e-mail ativadas! ✉️');
        // Enviar email de boas-vindas se EmailJS configurado
        if (isEmailConfigured()) {
          sendWelcomeEmail(userEmail, name || 'Membro');
        }
      } else {
        setNotifMsg('Notificações por e-mail desativadas.');
      }
    } else {
      setNotifMsg('Erro ao salvar preferência de e-mail.');
    }
    setTogglingEmail(false);
  };

  const getRoleBadge = (role: string) => {
    const label = getRoleLabel(role);
    switch(role) {
      case 'developer': return { label, color: 'text-purple-400 bg-purple-400/10 border-purple-400/30' };
      case 'admin': return { label, color: 'text-red-400 bg-red-400/10 border-red-400/30' };
      case 'member': return { label, color: 'text-ohmega-green bg-ohmega-green/10 border-ohmega-green/30' };
      default: return { label, color: 'text-yellow-500 bg-yellow-500/10 border-yellow-500/30' };
    }
  };

  if (loading) return (
    <div className="h-screen bg-ohmega-dark flex flex-col items-center justify-center text-ohmega-green">
      <div className="w-12 h-12 border-4 border-ohmega-green border-t-transparent animate-spin rounded-full mb-4"></div>
      <p className="font-semibold tracking-widest text-sm uppercase">Calibrando o multímetro...</p>
    </div>
  );

  if (authError) return (
    <AuthErrorScreen
      message={authError}
      onRetry={() => {
        setLoading(true);
        setAuthError(null);
        fetchUser();
      }}
      onBackToLogin={async () => {
        await signOutClean();
        navigate('/login?reason=network_error');
      }}
    />
  );

  const roleBadge = getRoleBadge(profile?.role);

  return (
    <div className="min-h-screen bg-ohmega-dark text-white flex overflow-hidden">
      <Sidebar isOpen={isSidebarOpen} onToggle={() => setSidebarOpen(p => !p)} active="profile" profile={profile} />

      {/* Main */}
      <main className="flex-1 min-h-screen overflow-y-auto bg-[#121212]">
        <div className="max-w-4xl mx-auto p-4 md:p-8">

          {isRecoveryMode && (
            <div className="mb-6 p-4 rounded-2xl bg-yellow-500/10 border border-yellow-500/30 text-yellow-300 text-sm">
              🔐 <strong>Recuperação de senha ativa:</strong> role até a seção{' '}
              <strong>Trocar Senha Ultra Secreta</strong> abaixo para definir sua nova senha.
            </div>
          )}

          <div className="mb-6 md:mb-8 flex items-center gap-3">
            <button onClick={() => setSidebarOpen(p => !p)} className="md:hidden p-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition">
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">Configurações de Perfil ⚙️</h1>
              <p className="text-gray-400 mt-1 text-sm">Gerencie suas informações, foto, senha e notificações.</p>
            </div>
          </div>

          {/* Card do Avatar */}
          <div className="bg-[#161616] border border-gray-800 rounded-2xl overflow-hidden shadow-xl mb-8">
            <div className="bg-gradient-to-r from-ohmega-green/20 via-[#161616] to-purple-500/20 h-32 relative">
              <div className="absolute -bottom-12 left-8">
                <div className="w-28 h-28 rounded-full bg-gradient-to-tr from-ohmega-green to-emerald-600 p-1 shadow-[0_0_20px_rgba(0,255,163,0.3)]">
                  <div className="w-full h-full bg-[#161616] rounded-full overflow-hidden flex items-center justify-center relative group cursor-pointer"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {avatarUrl ? (
                      <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                    ) : (
                      <UserIcon className="w-12 h-12 text-gray-500" />
                    )}
                    <div className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded-full">
                      <Camera className="w-6 h-6 text-white" />
                    </div>
                  </div>
                </div>
                <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
              </div>
            </div>
            
            <div className="pt-16 px-8 pb-6">
              <div className="flex flex-col md:flex-row md:justify-between md:items-end">
                <div>
                  <h2 className="text-2xl font-bold">{name || 'Membro do Ohmega'}</h2>
                  <div className="flex items-center gap-3 mt-2 flex-wrap">
                    <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold uppercase border ${roleBadge.color}`}>
                      <Shield className="w-3 h-3 inline mr-1" />
                      {roleBadge.label}
                    </span>
                    {joinedProjectAt && (
                      <span className="text-gray-500 text-sm flex items-center gap-1">
                        <CalendarDays className="w-4 h-4" />
                        No projeto desde {new Date(joinedProjectAt + 'T00:00:00').toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}
                      </span>
                    )}
                  </div>
                </div>
                {uploadingAvatar && (
                  <span className="text-ohmega-green text-sm font-semibold animate-pulse mt-2 md:mt-0">Fazendo upload... 📸</span>
                )}
              </div>
            </div>
          </div>

          {/* Banner mudanças não salvas */}
          {isDirty && (
            <div className="flex items-center justify-between gap-4 bg-yellow-500/10 border border-yellow-500/30 rounded-2xl px-5 py-3 mb-4 animate-fade-in-up">
              <p className="text-sm text-yellow-400 font-bold">⚠️ Você tem mudanças não salvas</p>
              <div className="flex gap-2">
                <button type="button" onClick={() => { setName(originalName); setJoinedProjectAt(originalJoined); }}
                  className="text-xs text-gray-400 hover:text-white border border-gray-700 px-3 py-1.5 rounded-lg transition">
                  Descartar
                </button>
                <button type="button" form="profile-form" onClick={() => (document.getElementById('profile-form') as HTMLFormElement)?.requestSubmit()}
                  className="text-xs text-ohmega-dark bg-ohmega-green px-3 py-1.5 rounded-lg font-bold hover:bg-emerald-400 transition">
                  Salvar agora
                </button>
              </div>
            </div>
          )}

          {/* Formulário */}
          <form id="profile-form" onSubmit={handleSave} className="bg-[#161616] border border-gray-800 rounded-2xl p-8 shadow-xl mb-8">
            <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
              <UserIcon className="w-5 h-5 text-ohmega-green" />
              Informações Pessoais
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-300">Como a galera te chama? 🎤</label>
                <input 
                  type="text" value={name} onChange={(e) => setName(e.target.value)}
                  placeholder="Seu nome maneiro"
                  className="w-full bg-[#121212] border border-gray-700 rounded-lg px-4 py-3 focus:border-ohmega-green outline-none transition"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-300 flex items-center gap-2">
                  <Mail className="w-4 h-4" /> E-mail Conectado
                </label>
                <input 
                  type="email" value={userEmail} disabled
                  className="w-full bg-[#121212] border border-gray-700 rounded-lg px-4 py-3 text-gray-400 cursor-not-allowed"
                />
                <p className="text-xs text-gray-600">O e-mail não pode ser alterado. Ele é a chave da sua conta.</p>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-300 flex items-center gap-2">
                  <Shield className="w-4 h-4" /> Cargo no Sistema
                </label>
                <input 
                  type="text" value={roleBadge.label} disabled
                  className="w-full bg-[#121212] border border-gray-700 rounded-lg px-4 py-3 text-gray-400 cursor-not-allowed"
                />
                <p className="text-xs text-gray-600">Só um Administrador ou Desenvolvedor pode alterar cargos.</p>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-300 flex items-center gap-2">
                  <CalendarDays className="w-4 h-4" /> Quando você entrou no projeto? 📅
                </label>
                <input 
                  type="date" value={joinedProjectAt} onChange={(e) => setJoinedProjectAt(e.target.value)}
                  className="w-full bg-[#121212] border border-gray-700 rounded-lg px-4 py-3 focus:border-ohmega-green outline-none transition text-white"
                />
                <p className="text-xs text-gray-600">Coloque a data (ou o mês/ano) que você começou a fazer parte da equipe.</p>
              </div>
            </div>

            {message && (
              <div className={`mt-6 text-sm text-center p-3 rounded font-medium border ${isError ? 'bg-red-900/20 text-red-500 border-red-500/30' : 'bg-ohmega-green/10 text-ohmega-green border-ohmega-green/30'}`}>
                {message}
              </div>
            )}

            <div className="pt-6 flex justify-end">
              <button type="submit" disabled={saving}
                className="flex items-center gap-2 bg-ohmega-green text-ohmega-dark px-6 py-3 rounded-lg font-bold hover:bg-emerald-400 hover:shadow-[0_0_15px_rgba(0,255,163,0.3)] transition">
                <Save className="w-5 h-5" />
                {saving ? 'Salvando...' : 'Salvar Alterações'}
              </button>
            </div>
          </form>

          {/* ── Notificações ─────────────────────────────── */}
          <div className="bg-[#161616] border border-gray-800 rounded-2xl p-6 md:p-8 shadow-xl mb-8">
            <h3 className="text-xl font-bold mb-1 flex items-center gap-2">
              <BellRing className="w-5 h-5 text-ohmega-green" />
              Notificações
            </h3>
            <p className="text-gray-500 text-sm mb-6">Escolha como deseja ser avisado sobre comunicados, tarefas e novidades da equipe.</p>

            <div className="space-y-4">
              {/* Push do site */}
              <div className="flex items-center justify-between gap-4 p-4 rounded-xl border border-gray-700 bg-[#121212]">
                <div className="flex items-start gap-3">
                  <div className={`p-2 rounded-lg ${pushActive ? 'bg-ohmega-green/10 border border-ohmega-green/20' : 'bg-gray-800 border border-gray-700'}`}>
                    {pushActive ? <Bell className="w-5 h-5 text-ohmega-green" /> : <BellOff className="w-5 h-5 text-gray-500" />}
                  </div>
                  <div>
                    <p className="font-semibold text-sm text-white">Notificações do Site</p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {!isPushSupported()
                        ? 'Seu navegador não suporta notificações push.'
                        : isLocalhost
                          ? '🔒 Disponível apenas no site publicado (requer HTTPS).'
                          : !isVapidConfigured()
                            ? '⚙️ Adicione VITE_VAPID_PUBLIC_KEY no Vercel → Settings → Env Vars e faça redeploy.'
                            : pushPermission === 'denied'
                              ? '🚫 Permissão bloqueada — libere nas configurações do navegador.'
                              : pushActive
                                ? 'Você receberá alertas mesmo com o site fechado.'
                                : 'Receba alertas de comunicados, tarefas e eventos no seu dispositivo.'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleTogglePush}
                  disabled={togglingPush || !isPushSupported() || pushPermission === 'denied'}
                  className={`flex-shrink-0 relative w-12 h-6 rounded-full transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed ${pushActive ? 'bg-ohmega-green' : 'bg-gray-700'}`}
                >
                  {togglingPush
                    ? <Loader2 className="w-3.5 h-3.5 animate-spin text-white absolute top-1 left-1/2 -translate-x-1/2" />
                    : <span className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-all duration-300 ${pushActive ? 'left-7' : 'left-1'}`} />
                  }
                </button>
              </div>

              {/* E-mail */}
              <div className="flex items-center justify-between gap-4 p-4 rounded-xl border border-gray-700 bg-[#121212]">
                <div className="flex items-start gap-3">
                  <div className={`p-2 rounded-lg ${emailNotif ? 'bg-blue-500/10 border border-blue-500/20' : 'bg-gray-800 border border-gray-700'}`}>
                    <Mail className={`w-5 h-5 ${emailNotif ? 'text-blue-400' : 'text-gray-500'}`} />
                  </div>
                  <div>
                    <p className="font-semibold text-sm text-white">Notificações por E-mail</p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {emailNotif
                        ? `Avisos serão enviados para ${userEmail}`
                        : isEmailConfigured()
                          ? 'Receba avisos de comunicados e tarefas direto no seu e-mail.'
                          : 'Serviço de e-mail não configurado (fale com o desenvolvedor).'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleToggleEmail}
                  disabled={togglingEmail}
                  className={`flex-shrink-0 relative w-12 h-6 rounded-full transition-all duration-300 disabled:opacity-50 ${emailNotif ? 'bg-blue-500' : 'bg-gray-700'}`}
                >
                  {togglingEmail
                    ? <Loader2 className="w-3.5 h-3.5 animate-spin text-white absolute top-1 left-1/2 -translate-x-1/2" />
                    : <span className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-all duration-300 ${emailNotif ? 'left-7' : 'left-1'}`} />
                  }
                </button>
              </div>
            </div>

            {/* Mensagem de feedback */}
            {notifMsg && (
              <p className={`mt-4 text-sm text-center py-2 px-4 rounded-xl border ${notifMsg.includes('negada') || notifMsg.includes('Erro') ? 'bg-red-500/10 text-red-400 border-red-500/20' : 'bg-ohmega-green/10 text-ohmega-green border-ohmega-green/20'}`}>
                {notifMsg}
              </p>
            )}
          </div>

          {/* Troca de Senha */}
          <div className="bg-[#161616] border border-gray-800 rounded-2xl p-8 shadow-xl">
            <button 
              type="button"
              onClick={() => setShowPasswordSection(!showPasswordSection)}
              className="w-full flex items-center justify-between"
            >
              <h3 className="text-xl font-bold flex items-center gap-2">
                <Lock className="w-5 h-5 text-yellow-500" />
                Trocar Senha Ultra Secreta 🤫
              </h3>
              <span className="text-gray-400 text-sm">{showPasswordSection ? '▲ Fechar' : '▼ Expandir'}</span>
            </button>

            {showPasswordSection && (
              <div className="mt-6 space-y-4">
                <p className="text-gray-400 text-sm">Quer mudar a senha? Bota uma nova aí embaixo. A gente guarda com carinho (e criptografia). 🔐</p>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <input 
                    type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Nova senha maneira"
                    className="w-full bg-[#121212] border border-gray-700 rounded-lg px-4 py-3 focus:border-yellow-500 outline-none transition"
                  />
                  <input 
                    type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirma a senha (sem olhar pra cima 😁)"
                    className="w-full bg-[#121212] border border-gray-700 rounded-lg px-4 py-3 focus:border-yellow-500 outline-none transition"
                  />
                </div>

                {passwordMessage && (
                  <div className={`text-sm text-center p-3 rounded font-medium border ${passwordIsError ? 'bg-red-900/20 text-red-500 border-red-500/30' : 'bg-ohmega-green/10 text-ohmega-green border-ohmega-green/30'}`}>
                    {passwordMessage}
                  </div>
                )}

                <div className="flex justify-end">
                  <button type="button" onClick={handlePasswordChange} disabled={savingPassword}
                    className="flex items-center gap-2 bg-yellow-500 text-black px-6 py-3 rounded-lg font-bold hover:bg-yellow-400 transition">
                    <Lock className="w-5 h-5" />
                    {savingPassword ? 'Trocando...' : 'Confirmar Nova Senha'}
                  </button>
                </div>
              </div>
            )}
          </div>

        </div>
      </main>
    </div>
  );
}

export default Profile;
