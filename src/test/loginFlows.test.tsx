import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const { mockNavigate, mockConnectivity } = vi.hoisted(() => ({
  mockNavigate: vi.fn(),
  mockConnectivity: vi.fn(),
}));

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return { ...actual, useNavigate: () => mockNavigate };
});
vi.mock('../lib/supabase', async () => {
  const { fakeSupabase } = await import('./fakeSupabase');
  return {
    supabase: fakeSupabase.client,
    isSupabaseConfigured: true,
    checkSupabaseConnectivity: mockConnectivity,
  };
});

import Login from '../pages/Login';
import { useProfileStore } from '../stores/useProfileStore';
import { fakeSupabase } from './fakeSupabase';

const USER = { id: 'u-1', email: 'ana@ohmega.dev' };
const PERFIL = { id: 'u-1', name: 'Ana', email: 'ana@ohmega.dev', role: 'member' };

function renderLogin(route = '/login') {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <Login />
    </MemoryRouter>,
  );
}

async function abrir(route?: string) {
  renderLogin(route);
  await waitFor(() => expect(mockConnectivity).toHaveBeenCalled());
}

function preencher(campos: { nome?: string; email?: string; senha?: string }) {
  if (campos.nome !== undefined) {
    fireEvent.change(screen.getByLabelText('Nome'), { target: { value: campos.nome } });
  }
  if (campos.email !== undefined) {
    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: campos.email } });
  }
  if (campos.senha !== undefined) {
    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: campos.senha } });
  }
}

describe('tela de login: fluxos', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fakeSupabase.reset();
    useProfileStore.getState().clearProfile();
    mockConnectivity.mockResolvedValue({ ok: true });
  });

  describe('recuperar senha', () => {
    async function abrirRecuperacao() {
      await abrir();
      fireEvent.click(screen.getByRole('button', { name: 'Esqueci minha senha' }));
    }

    it('troca o título e os botões, e pede só o e-mail', async () => {
      await abrirRecuperacao();

      expect(screen.getByRole('heading', { name: 'Recuperar senha' })).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: 'Enviar link de recuperação' }),
      ).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Voltar para entrar' })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /Criar conta/ })).not.toBeInTheDocument();
      expect(screen.queryByLabelText('Senha')).not.toBeInTheDocument();
    });

    it('sem e-mail, pede o e-mail antes de chamar o servidor', async () => {
      await abrirRecuperacao();

      fireEvent.click(screen.getByRole('button', { name: 'Enviar link de recuperação' }));

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Informe seu e-mail para receber o link de recuperação.',
      );
      expect(fakeSupabase.client.auth.resetPasswordForEmail).not.toHaveBeenCalled();
    });

    it('manda o link com o e-mail limpo e o endereço de volta para o perfil', async () => {
      await abrirRecuperacao();
      preencher({ email: '  Ana@Ohmega.dev ' });

      fireEvent.click(screen.getByRole('button', { name: 'Enviar link de recuperação' }));

      expect(await screen.findByRole('status')).toHaveTextContent(
        'Link de recuperação enviado. Verifique seu e-mail, inclusive a pasta de spam.',
      );
      expect(fakeSupabase.client.auth.resetPasswordForEmail).toHaveBeenCalledWith(
        'ana@ohmega.dev',
        {
          redirectTo: window.location.origin + '/profile?recovery=1',
        },
      );
    });

    it('erro do servidor aparece traduzido e em alerta', async () => {
      vi.mocked(fakeSupabase.client.auth.resetPasswordForEmail).mockResolvedValueOnce({
        error: { message: 'Email rate limit exceeded' },
      });
      await abrirRecuperacao();
      preencher({ email: 'ana@ohmega.dev' });

      fireEvent.click(screen.getByRole('button', { name: 'Enviar link de recuperação' }));

      const alerta = await screen.findByRole('alert');
      expect(alerta.textContent).not.toContain('rate limit');
      expect(alerta.textContent?.length).toBeGreaterThan(10);
    });

    it('falha de rede confere o servidor de novo', async () => {
      vi.mocked(fakeSupabase.client.auth.resetPasswordForEmail).mockRejectedValueOnce(
        new TypeError('Failed to fetch'),
      );
      await abrirRecuperacao();
      preencher({ email: 'ana@ohmega.dev' });
      const antes = mockConnectivity.mock.calls.length;

      fireEvent.click(screen.getByRole('button', { name: 'Enviar link de recuperação' }));

      await waitFor(() => expect(mockConnectivity.mock.calls.length).toBeGreaterThan(antes));
    });

    it('"Voltar para entrar" volta ao modo normal e apaga o aviso', async () => {
      await abrirRecuperacao();
      fireEvent.click(screen.getByRole('button', { name: 'Enviar link de recuperação' }));
      await screen.findByRole('alert');

      fireEvent.click(screen.getByRole('button', { name: 'Voltar para entrar' }));

      expect(screen.getByRole('heading', { name: 'Entrar' })).toBeInTheDocument();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(screen.getByLabelText('Senha')).toBeInTheDocument();
    });
  });

  describe('servidor', () => {
    it('"Testar conexão novamente" confere de novo e tira o aviso quando o servidor volta', async () => {
      mockConnectivity.mockResolvedValueOnce({ ok: false, reason: 'unreachable', detail: 'x' });
      await abrir();
      expect(await screen.findByText('Servidor de login inacessível')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Testar conexão novamente' }));

      await waitFor(() =>
        expect(screen.queryByText('Servidor de login inacessível')).not.toBeInTheDocument(),
      );
      expect(mockConnectivity).toHaveBeenCalledTimes(2);
    });

    it('configuração ausente mostra o motivo que veio do servidor', async () => {
      mockConnectivity.mockResolvedValue({
        ok: false,
        reason: 'not_configured',
        detail: 'Configuração do Supabase ausente ou inválida.',
      });

      await abrir();

      expect(await screen.findByText('Servidor Supabase não configurado')).toBeInTheDocument();
      expect(screen.getByText('Configuração do Supabase ausente ou inválida.')).toBeInTheDocument();
    });

    it('o link "Voltar ao início" leva para a home', async () => {
      await abrir();

      expect(screen.getByRole('link', { name: 'Voltar ao início' })).toHaveAttribute('href', '/');
    });
  });

  describe('criar conta', () => {
    async function abrirCriacao() {
      await abrir();
      fireEvent.click(screen.getByRole('button', { name: 'Não tem conta? Criar conta' }));
    }

    it('exige o nome além do e-mail e da senha', async () => {
      await abrirCriacao();
      preencher({ email: 'ana@ohmega.dev', senha: '123456' });

      fireEvent.click(screen.getByRole('button', { name: 'Criar conta' }));

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Preencha todos os campos para continuar.',
      );
      expect(fakeSupabase.client.auth.signUp).not.toHaveBeenCalled();
    });

    it('manda o nome limpo nos metadados e o e-mail em minúsculas', async () => {
      await abrirCriacao();
      preencher({ nome: '  Ana Souza ', email: 'ANA@ohmega.dev', senha: '123456' });

      fireEvent.click(screen.getByRole('button', { name: 'Criar conta' }));

      await waitFor(() =>
        expect(fakeSupabase.client.auth.signUp).toHaveBeenCalledWith({
          email: 'ana@ohmega.dev',
          password: '123456',
          options: { data: { full_name: 'Ana Souza' } },
        }),
      );
    });

    it('com sessão e perfil já criado, entra direto no dashboard', async () => {
      vi.mocked(fakeSupabase.client.auth.signUp).mockResolvedValueOnce({
        data: { user: USER, session: { access_token: 't' } },
        error: null,
      });
      fakeSupabase.setTable('users', { data: PERFIL });
      await abrirCriacao();
      preencher({ nome: 'Ana', email: 'ana@ohmega.dev', senha: '123456' });

      fireEvent.click(screen.getByRole('button', { name: 'Criar conta' }));

      await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith('/dashboard'));
    });

    it('depois de criar, volta para o modo "Entrar" com o aviso', async () => {
      vi.mocked(fakeSupabase.client.auth.signUp).mockResolvedValueOnce({
        data: { user: USER, session: null },
        error: null,
      });
      await abrirCriacao();
      preencher({ nome: 'Ana', email: 'ana@ohmega.dev', senha: '123456' });

      fireEvent.click(screen.getByRole('button', { name: 'Criar conta' }));

      expect(await screen.findByRole('status')).toHaveTextContent('Confirme seu e-mail');
      expect(screen.getByRole('heading', { name: 'Entrar' })).toBeInTheDocument();
      expect(mockNavigate).not.toHaveBeenCalled();
    });
  });

  describe('entrar', () => {
    it('mostra "Entrando..." e trava o botão enquanto espera o servidor', async () => {
      let liberar!: () => void;
      vi.mocked(fakeSupabase.client.auth.signInWithPassword).mockReturnValueOnce(
        new Promise(resolve => {
          liberar = () => resolve({ data: { user: null, session: null }, error: null });
        }),
      );
      await abrir();
      preencher({ email: 'ana@ohmega.dev', senha: '123456' });

      fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));

      const botao = await screen.findByRole('button', { name: 'Entrando...' });
      expect(botao).toBeDisabled();

      liberar();
      await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith('/dashboard'));
    });

    it('senha errada mostra o erro traduzido, sem sair da tela', async () => {
      vi.mocked(fakeSupabase.client.auth.signInWithPassword).mockResolvedValueOnce({
        data: { user: null, session: null },
        error: { message: 'Invalid login credentials' },
      });
      await abrir();
      preencher({ email: 'ana@ohmega.dev', senha: 'errada' });

      fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));

      const alerta = await screen.findByRole('alert');
      expect(alerta.textContent).not.toContain('Invalid login credentials');
      expect(mockNavigate).not.toHaveBeenCalled();
    });

    it('erro de rede ao carregar o perfil mostra o aviso e não encerra a sessão', async () => {
      vi.mocked(fakeSupabase.client.auth.signInWithPassword).mockResolvedValueOnce({
        data: { user: USER, session: { access_token: 't' } },
        error: null,
      });
      fakeSupabase.setTable('users', { data: null, error: { message: 'Failed to fetch' } });
      await abrir();
      preencher({ email: 'ana@ohmega.dev', senha: '123456' });

      fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));

      expect(await screen.findByRole('alert')).toBeInTheDocument();
      expect(fakeSupabase.client.auth.signOut).not.toHaveBeenCalled();
      expect(mockNavigate).not.toHaveBeenCalled();
    });

    it('trocar de modo apaga o aviso que estava na tela', async () => {
      await abrir('/login?reason=session_expired');
      expect(screen.getByRole('alert')).toHaveTextContent('Sua sessão expirou');

      fireEvent.click(screen.getByRole('button', { name: 'Não tem conta? Criar conta' }));

      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Já tem conta? Entrar' })).toBeInTheDocument();
    });
  });
});
