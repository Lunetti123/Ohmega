import { useState } from 'react';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { isPasswordRecoveryUrl } from '../lib/auth';
import { useProfile } from '../features/auth/useAuth';
import LoadingScreen from '../components/LoadingScreen';
import { usePerfilForm } from '../features/perfil/usePerfilForm';
import { useNotificacoes } from '../features/perfil/useNotificacoes';
import { useTrocaDeSenha } from '../features/perfil/useTrocaDeSenha';
import { getRoleBadge } from '../features/perfil/view';
import PerfilHeader, { RecuperacaoBanner } from '../features/perfil/components/PerfilHeader';
import AvatarCard from '../features/perfil/components/AvatarCard';
import MudancasNaoSalvas from '../features/perfil/components/MudancasNaoSalvas';
import PerfilForm from '../features/perfil/components/PerfilForm';
import NotificacoesCard from '../features/perfil/components/NotificacoesCard';
import TrocaDeSenhaCard from '../features/perfil/components/TrocaDeSenhaCard';

function Profile() {
  useDocumentTitle('Meu Perfil');
  const profile = useProfile();
  const [isRecoveryMode] = useState(() => isPasswordRecoveryUrl());

  const form = usePerfilForm(profile);
  const notificacoes = useNotificacoes({ profile, name: form.name });
  const senha = useTrocaDeSenha(isRecoveryMode);

  if (notificacoes.loading) return <LoadingScreen message="Calibrando o multímetro..." />;

  const roleBadge = getRoleBadge(profile.role);

  return (
    <>
      {/* Main */}
      <main className="flex-1 min-h-screen overflow-y-auto bg-[#121212]">
        <div className="max-w-4xl mx-auto p-4 md:p-8">
          {isRecoveryMode && <RecuperacaoBanner />}

          <PerfilHeader />

          <AvatarCard
            name={form.name}
            avatarUrl={form.avatarUrl}
            roleBadge={roleBadge}
            joinedProjectAt={form.joinedProjectAt}
            uploadingAvatar={form.uploadingAvatar}
            onAvatarChange={form.handleAvatarUpload}
          />

          {/* Banner mudanças não salvas */}
          {form.isDirty && <MudancasNaoSalvas onDiscard={form.discard} />}

          <PerfilForm
            name={form.name}
            onNameChange={form.setName}
            email={profile.email || ''}
            roleLabel={roleBadge.label}
            joinedProjectAt={form.joinedProjectAt}
            onJoinedChange={form.setJoinedProjectAt}
            message={form.message}
            isError={form.isError}
            saving={form.saving}
            onSubmit={form.handleSave}
          />

          <NotificacoesCard
            pushActive={notificacoes.pushActive}
            pushPermission={notificacoes.pushPermission}
            isLocalhost={notificacoes.isLocalhost}
            togglingPush={notificacoes.togglingPush}
            onTogglePush={notificacoes.handleTogglePush}
            emailNotif={notificacoes.emailNotif}
            userEmail={profile.email || ''}
            togglingEmail={notificacoes.togglingEmail}
            onToggleEmail={notificacoes.handleToggleEmail}
            notifMsg={notificacoes.notifMsg}
          />

          <TrocaDeSenhaCard
            open={senha.showPasswordSection}
            onToggle={senha.toggleSection}
            newPassword={senha.newPassword}
            onNewPasswordChange={senha.setNewPassword}
            confirmPassword={senha.confirmPassword}
            onConfirmPasswordChange={senha.setConfirmPassword}
            message={senha.passwordMessage}
            isError={senha.passwordIsError}
            saving={senha.savingPassword}
            onSubmit={senha.handlePasswordChange}
          />
        </div>
      </main>
    </>
  );
}

export default Profile;
