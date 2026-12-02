import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, fireEvent, screen, waitFor } from '@testing-library/react';

vi.mock('../lib/supabase', async () => {
  const { fakeSupabase } = await import('./fakeSupabase');
  return { supabase: fakeSupabase.client, isSupabaseConfigured: true };
});
vi.mock('../features/auth/useAuth', async () => {
  const { fakeAuthModule } = await import('./pageTestUtils');
  return fakeAuthModule();
});
vi.mock('../lib/audit', () => ({ logAudit: vi.fn() }));
vi.mock('../lib/auth', async importOriginal => ({
  ...(await importOriginal<typeof import('../lib/auth')>()),
  isPasswordRecoveryUrl: vi.fn(() => false),
}));
vi.mock('../lib/email', () => ({
  isEmailConfigured: vi.fn(() => false),
  sendWelcomeEmail: vi.fn(),
}));
vi.mock('../lib/notifications', () => ({
  isVapidConfigured: vi.fn(() => true),
  isPushSupported: vi.fn(() => true),
  getPushPermission: vi.fn(() => 'default'),
  requestPushPermission: vi.fn(async () => 'granted'),
  subscribeToPush: vi.fn(async () => true),
  unsubscribeFromPush: vi.fn(async () => true),
  hasPushSubscription: vi.fn(async () => false),
  setEmailNotification: vi.fn(async () => true),
  showLocalNotification: vi.fn(),
}));

import Profile from '../pages/Profile';
import { logAudit } from '../lib/audit';
import { isPasswordRecoveryUrl } from '../lib/auth';
import { isEmailConfigured, sendWelcomeEmail } from '../lib/email';
import * as notifications from '../lib/notifications';
import { useProfileStore } from '../stores/useProfileStore';
import { fakeSupabase } from './fakeSupabase';
import { makeProfile, renderPage, testAuth } from './pageTestUtils';

function perfil(overrides: Parameters<typeof makeProfile>[0] = {}) {
  return makeProfile({
    id: 'u-me',
    name: 'Lucas',
    email: 'lucas@ohmega.dev',
    role: 'member',
    ...overrides,
  });
}

async function abrir(overrides: Parameters<typeof makeProfile>[0] = {}) {
  testAuth.profile = perfil(overrides);
  useProfileStore.setState({ profile: testAuth.profile });
  renderPage(<Profile />);
  await screen.findByRole('heading', { name: /Configurações de Perfil/ });
}

/** Troca o endereço do site: o push só liga fora do localhost. */
function noSitePublicado() {
  vi.stubGlobal('location', {
    hostname: 'ohmega.vercel.app',
    href: 'https://ohmega.vercel.app/profile',
    pathname: '/profile',
    search: '',
    hash: '',
  });
}

describe('página Profile', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fakeSupabase.reset();
    vi.mocked(isPasswordRecoveryUrl).mockReturnValue(false);
    vi.mocked(isEmailConfigured).mockReturnValue(false);
    vi.mocked(notifications.isPushSupported).mockReturnValue(true);
    vi.mocked(notifications.isVapidConfigured).mockReturnValue(true);
    vi.mocked(notifications.getPushPermission).mockReturnValue('default');
    vi.mocked(notifications.hasPushSubscription).mockResolvedValue(false);
    vi.mocked(notifications.requestPushPermission).mockResolvedValue('granted');
    vi.mocked(notifications.subscribeToPush).mockResolvedValue(true);
    vi.mocked(notifications.setEmailNotification).mockResolvedValue(true);
    fakeSupabase.setTable('users', {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('mostra o carregamento e depois os dados da pessoa: nome, e-mail, cargo e desde quando está no projeto', async () => {
    testAuth.profile = perfil({ joined_project_at: '2026-03-01' });
    renderPage(<Profile />);
    expect(screen.getByText('Calibrando o multímetro...')).toBeInTheDocument();

    await screen.findByRole('heading', { name: /Configurações de Perfil/ });

    expect(screen.getByRole('heading', { name: 'Lucas' })).toBeInTheDocument();
    expect(screen.getByDisplayValue('lucas@ohmega.dev')).toBeDisabled();
    expect(screen.getByDisplayValue('Integrante')).toBeDisabled();
    expect(screen.getByText(/No projeto desde março de 2026/)).toBeInTheDocument();
    expect(screen.getByDisplayValue('2026-03-01')).toBeInTheDocument();
  });

  it('se o service worker demorar, a tela abre depois de 3 segundos mesmo assim', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.mocked(notifications.hasPushSubscription).mockReturnValue(new Promise(() => {}));
    testAuth.profile = perfil();
    renderPage(<Profile />);
    expect(screen.getByText('Calibrando o multímetro...')).toBeInTheDocument();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(3100);
    });

    expect(screen.getByRole('heading', { name: /Configurações de Perfil/ })).toBeInTheDocument();
  });

  describe('dados pessoais', () => {
    it('mudar o nome mostra o aviso de mudança não salva; "Descartar" volta ao valor salvo', async () => {
      await abrir();
      expect(screen.queryByText(/mudanças não salvas/)).not.toBeInTheDocument();

      fireEvent.change(screen.getByPlaceholderText('Seu nome maneiro'), {
        target: { value: 'Lucas Novo' },
      });
      expect(screen.getByText(/Você tem mudanças não salvas/)).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'Lucas Novo' })).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Descartar' }));

      expect(screen.getByPlaceholderText('Seu nome maneiro')).toHaveValue('Lucas');
      expect(screen.queryByText(/mudanças não salvas/)).not.toBeInTheDocument();
    });

    it('salva o nome e a data de entrada, atualiza o perfil da tela e registra a auditoria', async () => {
      await abrir();

      fireEvent.change(screen.getByPlaceholderText('Seu nome maneiro'), {
        target: { value: 'Lucas Novo' },
      });
      fireEvent.change(document.querySelector('input[type="date"]') as HTMLInputElement, {
        target: { value: '2026-05-10' },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Salvar agora' }));

      expect(
        await screen.findByText('Perfil atualizado com sucesso! Você tá mais bonito(a) agora. ✨'),
      ).toBeInTheDocument();
      const update = fakeSupabase.callsTo('users', 'update')[0];
      expect(update.payload).toEqual({
        name: 'Lucas Novo',
        avatar_url: '',
        joined_project_at: '2026-05-10',
      });
      expect(update.filters).toContainEqual(['eq', 'id', 'u-me']);
      expect(useProfileStore.getState().profile?.name).toBe('Lucas Novo');
      expect(logAudit).toHaveBeenCalledWith('Atualizou perfil', 'Nome: Lucas Novo', 'user', 'u-me');
      // O que foi salvo vira o novo "original": o aviso some
      await waitFor(() =>
        expect(screen.queryByText(/mudanças não salvas/)).not.toBeInTheDocument(),
      );
    });

    it('sem data de entrada, o campo não vai no update', async () => {
      await abrir();

      fireEvent.change(screen.getByPlaceholderText('Seu nome maneiro'), {
        target: { value: 'Outro Nome' },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Salvar Alterações' }));

      await screen.findByText(/Perfil atualizado com sucesso/);
      expect(fakeSupabase.callsTo('users', 'update')[0].payload).toEqual({
        name: 'Outro Nome',
        avatar_url: '',
      });
    });

    it('erro do banco ao salvar mostra o motivo e não registra a auditoria', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {});
      fakeSupabase.setTable('users', { error: { message: 'sem permissão' } });
      await abrir();

      fireEvent.change(screen.getByPlaceholderText('Seu nome maneiro'), {
        target: { value: 'Lucas Novo' },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Salvar Alterações' }));

      expect(
        await screen.findByText(
          'Erro ao salvar: sem permissão. Roda o SQL de correção no Supabase!',
        ),
      ).toBeInTheDocument();
      expect(logAudit).not.toHaveBeenCalled();
      expect(screen.getByText(/Você tem mudanças não salvas/)).toBeInTheDocument();
    });
  });

  describe('foto de perfil', () => {
    function escolherFoto(file: File) {
      const input = document.querySelector('input[type="file"]') as HTMLInputElement;
      fireEvent.change(input, { target: { files: [file] } });
    }

    it('recusa formato que não é imagem aceita, sem enviar nada', async () => {
      await abrir();

      escolherFoto(new File(['x'], 'doc.pdf', { type: 'application/pdf' }));

      expect(
        await screen.findByText('Formato inválido! Use apenas JPG, PNG, WebP ou GIF. 📸'),
      ).toBeInTheDocument();
      expect(fakeSupabase.uploads).toHaveLength(0);
    });

    it('recusa foto de mais de 2 MB', async () => {
      await abrir();
      const grande = new File(['x'], 'grande.png', { type: 'image/png' });
      Object.defineProperty(grande, 'size', { value: 3 * 1024 * 1024 });

      escolherFoto(grande);

      expect(
        await screen.findByText('A foto é pesada demais! Máximo de 2MB. Tenta comprimir antes. 📸'),
      ).toBeInTheDocument();
      expect(fakeSupabase.uploads).toHaveLength(0);
    });

    it('sobe a foto, mostra a prévia e pede para salvar (a foto só vai para o perfil no "Salvar")', async () => {
      await abrir();

      escolherFoto(new File(['x'], 'eu.png', { type: 'image/png' }));

      expect(
        await screen.findByText('Foto carregada! Não esqueça de clicar em "Salvar" lá embaixo. 😉'),
      ).toBeInTheDocument();
      expect(fakeSupabase.uploads[0]).toMatchObject({
        bucket: 'avatars',
        options: { upsert: true },
      });
      expect(fakeSupabase.uploads[0].path).toMatch(/^u-me-\d+\.png$/);
      expect(screen.getByAltText('Avatar')).toHaveAttribute(
        'src',
        expect.stringMatching(/^https:\/\/arquivos\.test\/avatars\/u-me-\d+\.png$/),
      );
      expect(logAudit).toHaveBeenCalledWith(
        'Fez upload de avatar',
        'Nova foto de perfil',
        'user',
        'u-me',
      );
      expect(fakeSupabase.callsTo('users', 'update')).toHaveLength(0);

      fireEvent.click(screen.getByRole('button', { name: 'Salvar Alterações' }));
      await screen.findByText(/Perfil atualizado com sucesso/);
      expect(
        (fakeSupabase.callsTo('users', 'update')[0].payload as { avatar_url: string }).avatar_url,
      ).toMatch(/avatars\/u-me-\d+\.png$/);
    });

    it('falha no envio mostra o erro', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {});
      fakeSupabase.failUploadsWith({ message: 'bucket cheio' });
      await abrir();

      escolherFoto(new File(['x'], 'eu.png', { type: 'image/png' }));

      expect(await screen.findByText('Erro ao fazer upload: bucket cheio')).toBeInTheDocument();
      expect(screen.queryByAltText('Avatar')).not.toBeInTheDocument();
    });
  });

  describe('notificações do site (push)', () => {
    const interruptor = () =>
      screen.getAllByRole('button').filter(b => b.className.includes('rounded-full'))[0];

    it('no localhost avisa que só funciona no site publicado e não tenta ligar', async () => {
      await abrir();
      expect(
        screen.getByText('🔒 Disponível apenas no site publicado (requer HTTPS).'),
      ).toBeInTheDocument();

      fireEvent.click(interruptor());

      expect(
        await screen.findByText(/Notificações push só funcionam no site publicado/),
      ).toBeInTheDocument();
      expect(notifications.requestPushPermission).not.toHaveBeenCalled();
    });

    it('sem a chave VAPID avisa o que falta', async () => {
      noSitePublicado();
      vi.mocked(notifications.isVapidConfigured).mockReturnValue(false);
      await abrir();

      fireEvent.click(interruptor());

      expect(
        await screen.findByText(/Chave VAPID não configurada no servidor/),
      ).toBeInTheDocument();
      expect(notifications.requestPushPermission).not.toHaveBeenCalled();
    });

    it('liga: pede permissão, assina, grava notif_push e mostra a notificação local', async () => {
      noSitePublicado();
      await abrir();

      fireEvent.click(interruptor());

      expect(await screen.findByText('Notificações ativadas! 🔔')).toBeInTheDocument();
      expect(notifications.subscribeToPush).toHaveBeenCalledWith('u-me');
      expect(fakeSupabase.callsTo('users', 'update')[0].payload).toEqual({ notif_push: true });
      expect(notifications.showLocalNotification).toHaveBeenCalledWith(
        'Ohmega ⚡',
        'Notificações ativadas! Você será avisado das novidades.',
        '/dashboard',
      );
      expect(
        screen.getByText('Você receberá alertas mesmo com o site fechado.'),
      ).toBeInTheDocument();
    });

    it('permissão negada no navegador: avisa em vermelho e não grava nada', async () => {
      noSitePublicado();
      vi.mocked(notifications.requestPushPermission).mockResolvedValue('denied');
      await abrir();

      fireEvent.click(interruptor());

      const aviso = await screen.findByText(/Permissão negada/);
      expect(aviso.className).toContain('text-red-400');
      expect(notifications.subscribeToPush).not.toHaveBeenCalled();
      expect(fakeSupabase.callsTo('users', 'update')).toHaveLength(0);
      // Com a permissão bloqueada o interruptor trava
      expect(interruptor()).toBeDisabled();
    });

    it('já ligado: o interruptor desliga, cancela a assinatura e grava notif_push falso', async () => {
      noSitePublicado();
      vi.mocked(notifications.hasPushSubscription).mockResolvedValue(true);
      await abrir();
      expect(
        screen.getByText('Você receberá alertas mesmo com o site fechado.'),
      ).toBeInTheDocument();

      fireEvent.click(interruptor());

      expect(await screen.findByText('Notificações do site desativadas.')).toBeInTheDocument();
      expect(notifications.unsubscribeFromPush).toHaveBeenCalledWith('u-me');
      expect(fakeSupabase.callsTo('users', 'update')[0].payload).toEqual({ notif_push: false });
    });

    it('navegador sem suporte: explica e trava o interruptor', async () => {
      vi.mocked(notifications.isPushSupported).mockReturnValue(false);
      await abrir();

      expect(screen.getByText('Seu navegador não suporta notificações push.')).toBeInTheDocument();
      expect(interruptor()).toBeDisabled();
    });
  });

  describe('notificações por e-mail', () => {
    const interruptorEmail = () =>
      screen.getAllByRole('button').filter(b => b.className.includes('rounded-full'))[1];

    it('liga: grava a preferência e, com o serviço configurado, manda o e-mail de boas-vindas com o nome do formulário', async () => {
      vi.mocked(isEmailConfigured).mockReturnValue(true);
      await abrir();
      fireEvent.change(screen.getByPlaceholderText('Seu nome maneiro'), {
        target: { value: 'Lucas Novo' },
      });

      fireEvent.click(interruptorEmail());

      expect(await screen.findByText('Notificações por e-mail ativadas! ✉️')).toBeInTheDocument();
      expect(notifications.setEmailNotification).toHaveBeenCalledWith('u-me', true);
      expect(sendWelcomeEmail).toHaveBeenCalledWith('lucas@ohmega.dev', 'Lucas Novo');
      expect(screen.getByText('Avisos serão enviados para lucas@ohmega.dev')).toBeInTheDocument();
    });

    it('sem o serviço de e-mail configurado liga mas não manda nada', async () => {
      await abrir();
      expect(
        screen.getByText('Serviço de e-mail não configurado (fale com o desenvolvedor).'),
      ).toBeInTheDocument();

      fireEvent.click(interruptorEmail());

      await screen.findByText('Notificações por e-mail ativadas! ✉️');
      expect(sendWelcomeEmail).not.toHaveBeenCalled();
    });

    it('já ligado: desliga', async () => {
      await abrir({ notif_email: true });

      fireEvent.click(interruptorEmail());

      expect(await screen.findByText('Notificações por e-mail desativadas.')).toBeInTheDocument();
      expect(notifications.setEmailNotification).toHaveBeenCalledWith('u-me', false);
    });

    it('se não conseguir salvar a preferência, avisa em vermelho e o interruptor continua como estava', async () => {
      vi.mocked(notifications.setEmailNotification).mockResolvedValue(false);
      await abrir();

      fireEvent.click(interruptorEmail());

      const aviso = await screen.findByText('Erro ao salvar preferência de e-mail.');
      expect(aviso.className).toContain('text-red-400');
      expect(
        screen.getByText('Serviço de e-mail não configurado (fale com o desenvolvedor).'),
      ).toBeInTheDocument();
    });
  });

  describe('troca de senha', () => {
    async function abrirSecao() {
      await abrir();
      fireEvent.click(screen.getByRole('button', { name: /Trocar Senha Ultra Secreta/ }));
    }

    it('a seção começa fechada e abre e fecha pelo título', async () => {
      await abrir();
      expect(screen.queryByPlaceholderText('Nova senha maneira')).not.toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /Trocar Senha Ultra Secreta/ }));
      expect(screen.getByPlaceholderText('Nova senha maneira')).toBeInTheDocument();
      expect(screen.getByText('▲ Fechar')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /Trocar Senha Ultra Secreta/ }));
      expect(screen.queryByPlaceholderText('Nova senha maneira')).not.toBeInTheDocument();
    });

    it('confere os campos antes de chamar o servidor', async () => {
      await abrirSecao();
      const nova = screen.getByPlaceholderText('Nova senha maneira');
      const confirma = screen.getByPlaceholderText(/Confirma a senha/);
      const confirmar = () =>
        fireEvent.click(screen.getByRole('button', { name: 'Confirmar Nova Senha' }));

      confirmar();
      expect(screen.getByText('Preenche as duas senhas, engenheiro!')).toBeInTheDocument();

      fireEvent.change(nova, { target: { value: '123' } });
      fireEvent.change(confirma, { target: { value: '123' } });
      confirmar();
      expect(screen.getByText(/Mínimo 6 caracteres/)).toBeInTheDocument();

      fireEvent.change(nova, { target: { value: 'segredo123' } });
      fireEvent.change(confirma, { target: { value: 'segredo124' } });
      confirmar();
      expect(screen.getByText('As senhas não batem! Confere aí. 🔌')).toBeInTheDocument();

      expect(fakeSupabase.client.auth.updateUser).not.toHaveBeenCalled();
    });

    it('troca a senha, avisa e limpa os campos', async () => {
      await abrirSecao();
      fireEvent.change(screen.getByPlaceholderText('Nova senha maneira'), {
        target: { value: 'segredo123' },
      });
      fireEvent.change(screen.getByPlaceholderText(/Confirma a senha/), {
        target: { value: 'segredo123' },
      });

      fireEvent.click(screen.getByRole('button', { name: 'Confirmar Nova Senha' }));

      expect(
        await screen.findByText('Senha trocada! Agora guarda ela num lugar seguro. 🔐'),
      ).toBeInTheDocument();
      expect(fakeSupabase.client.auth.updateUser).toHaveBeenCalledWith({ password: 'segredo123' });
      expect(screen.getByPlaceholderText('Nova senha maneira')).toHaveValue('');
      expect(screen.getByPlaceholderText(/Confirma a senha/)).toHaveValue('');
    });

    it('se o servidor recusar, mostra o erro e mantém o que foi digitado', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {});
      vi.mocked(fakeSupabase.client.auth.updateUser).mockResolvedValueOnce({
        error: { message: 'senha fraca' },
      });
      await abrirSecao();
      fireEvent.change(screen.getByPlaceholderText('Nova senha maneira'), {
        target: { value: 'segredo123' },
      });
      fireEvent.change(screen.getByPlaceholderText(/Confirma a senha/), {
        target: { value: 'segredo123' },
      });

      fireEvent.click(screen.getByRole('button', { name: 'Confirmar Nova Senha' }));

      expect(await screen.findByText('Erro ao trocar a senha. Tenta de novo.')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('Nova senha maneira')).toHaveValue('segredo123');
    });

    it('quem chegou pelo link de recuperação vê o aviso e a seção já aberta', async () => {
      vi.mocked(isPasswordRecoveryUrl).mockReturnValue(true);

      await abrir();

      expect(screen.getByText(/Recuperação de senha ativa:/)).toBeInTheDocument();
      expect(screen.getByPlaceholderText('Nova senha maneira')).toBeInTheDocument();
    });
  });
});
