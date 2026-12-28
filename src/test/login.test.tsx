import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const {
  mockNavigate,
  mockCheckConnectivity,
  mockSignInWithPassword,
  mockSignUp,
  mockResetPassword,
  mockSignOut,
  mockMaybeSingleSelect,
} = vi.hoisted(() => {
  const mockMaybeSingleSelect = vi.fn();
  const mockEq = vi.fn(() => ({ maybeSingle: mockMaybeSingleSelect }));
  const mockSelect = vi.fn(() => ({ eq: mockEq }));
  const mockUpsertSelect = vi.fn(() => ({ maybeSingle: vi.fn().mockResolvedValue({ data: null, error: { message: 'rls' } }) }));
  const mockUpsert = vi.fn(() => ({ select: mockUpsertSelect }));

  return {
    mockNavigate: vi.fn(),
    mockCheckConnectivity: vi.fn(),
    mockSignInWithPassword: vi.fn(),
    mockSignUp: vi.fn(),
    mockResetPassword: vi.fn(),
    mockSignOut: vi.fn(),
    mockMaybeSingleSelect,
    mockFromImpl: () => ({ select: mockSelect, upsert: mockUpsert }),
  };
});

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock('../lib/supabase', () => ({
  isSupabaseConfigured: true,
  checkSupabaseConnectivity: mockCheckConnectivity,
  supabase: {
    auth: {
      signInWithPassword: mockSignInWithPassword,
      signUp: mockSignUp,
      resetPasswordForEmail: mockResetPassword,
      signOut: mockSignOut,
    },
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle: mockMaybeSingleSelect }) }),
      upsert: () => ({ select: () => ({ maybeSingle: vi.fn().mockResolvedValue({ data: null, error: { message: 'rls' } }) }) }),
    }),
  },
}));

import Login from '../pages/Login';
import { setPublicEvaluationModeForTests } from '../lib/publicMode';

function renderLogin(initialEntry = '/login') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Login />
    </MemoryRouter>,
  );
}

describe('Login page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setPublicEvaluationModeForTests(false);
    mockCheckConnectivity.mockResolvedValue({ ok: true });
  });

  afterEach(() => {
    setPublicEvaluationModeForTests(null);
  });

  it('shows server unreachable alert when Supabase health check fails', async () => {
    mockCheckConnectivity.mockResolvedValueOnce({
      ok: false,
      reason: 'unreachable',
      detail: 'Failed to fetch',
    });

    renderLogin();

    expect(await screen.findByText('Servidor de login inacessível')).toBeInTheDocument();
    expect(screen.getByText(/pausado por inatividade/i)).toBeInTheDocument();
  });

  it('displays redirect reason message from query string', async () => {
    renderLogin('/login?reason=profile_missing');

    expect(await screen.findByText(/tabela users/i)).toBeInTheDocument();
  });

  it('has a visible label on every field', async () => {
    renderLogin();
    await waitFor(() => expect(mockCheckConnectivity).toHaveBeenCalled());

    expect(screen.getByLabelText('E-mail')).toBeInTheDocument();
    expect(screen.getByLabelText('Senha')).toBeInTheDocument();
    expect(screen.queryByLabelText('Nome')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Criar conta/i }));
    expect(screen.getByLabelText('Nome')).toBeInTheDocument();
    expect(screen.getByLabelText('E-mail')).toBeInTheDocument();
    expect(screen.getByLabelText('Senha')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Esqueci minha senha/i }));
    expect(screen.getByLabelText('E-mail')).toBeInTheDocument();
    expect(screen.queryByLabelText('Senha')).toBeNull();
  });

  it('uses short, serious texts and no emoji in every mode', async () => {
    const { container } = renderLogin();
    await waitFor(() => expect(mockCheckConnectivity).toHaveBeenCalled());

    expect(screen.getByRole('heading', { name: 'Entrar' })).toBeInTheDocument();
    expect(screen.getByText('Entre com seu e-mail e senha.')).toBeInTheDocument();

    const modes = [
      () => {},
      () => fireEvent.click(screen.getByRole('button', { name: /Criar conta/i })),
      () => {
        fireEvent.click(screen.getByRole('button', { name: /Já tem conta/i }));
        fireEvent.click(screen.getByRole('button', { name: /Esqueci minha senha/i }));
      },
    ];
    for (const goToMode of modes) {
      goToMode();
      const text = container.textContent ?? '';
      expect(text).not.toMatch(/\p{Extended_Pictographic}/u);
      expect(text).not.toMatch(/ultra secret|na f[eé]|engenheiro|mais top/i);
    }
  });

  it('toggles password visibility for mobile usability', async () => {
    renderLogin();

    await waitFor(() => expect(mockCheckConnectivity).toHaveBeenCalled());

    const passwordInput = screen.getByLabelText('Senha') as HTMLInputElement;
    expect(passwordInput.type).toBe('password');

    const toggleBtn = screen.getByRole('button', { name: 'Mostrar senha' });
    fireEvent.click(toggleBtn);
    expect(passwordInput.type).toBe('text');

    fireEvent.click(screen.getByRole('button', { name: 'Ocultar senha' }));
    expect(passwordInput.type).toBe('password');
  });

  it('asks for every field before trying to sign in', async () => {
    renderLogin();
    await waitFor(() => expect(mockCheckConnectivity).toHaveBeenCalled());

    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Preencha todos os campos para continuar.');
    expect(mockSignInWithPassword).not.toHaveBeenCalled();
  });

  it('trims email and navigates to dashboard when credentials and profile succeed', async () => {
    mockSignInWithPassword.mockResolvedValueOnce({
      data: { user: { id: 'u-1', email: 'lucascites2@gmail.com' } },
      error: null,
    });
    mockMaybeSingleSelect.mockResolvedValueOnce({
      data: {
        id: 'u-1',
        name: 'Lucas (Roraima)',
        email: 'lucascites2@gmail.com',
        role: 'developer',
      },
      error: null,
    });

    renderLogin();

    fireEvent.change(screen.getByLabelText('E-mail'), {
      target: { value: '  LucasCites2@gmail.com  ' },
    });
    fireEvent.change(screen.getByLabelText('Senha'), {
      target: { value: 'secret123' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));

    await waitFor(() => {
      expect(mockSignInWithPassword).toHaveBeenCalledWith({
        email: 'lucascites2@gmail.com',
        password: 'secret123',
      });
      expect(mockNavigate).toHaveBeenCalledWith('/dashboard');
    });
  });

  it('shows profile_missing error inline instead of bouncing to dashboard and back', async () => {
    mockSignInWithPassword.mockResolvedValueOnce({
      data: { user: { id: 'u-missing', email: 'semperfil@gmail.com' } },
      error: null,
    });
    mockMaybeSingleSelect.mockResolvedValueOnce({ data: null, error: null });

    renderLogin();

    fireEvent.change(screen.getByLabelText('E-mail'), {
      target: { value: 'semperfil@gmail.com' },
    });
    fireEvent.change(screen.getByLabelText('Senha'), {
      target: { value: 'secret123' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByText(/tabela users/i)).toBeInTheDocument();
    expect(mockSignOut).toHaveBeenCalledTimes(1);
    expect(mockNavigate).not.toHaveBeenCalledWith('/dashboard');
  });

  it('shows email confirmation instruction when signUp requires email verification', async () => {
    mockSignUp.mockResolvedValueOnce({
      data: { user: { id: 'u-new' }, session: null },
      error: null,
    });

    renderLogin();

    fireEvent.click(screen.getByRole('button', { name: /Criar conta/i }));
    fireEvent.change(screen.getByLabelText('Nome'), {
      target: { value: 'Novo Membro' },
    });
    fireEvent.change(screen.getByLabelText('E-mail'), {
      target: { value: 'novo@ohmega.dev' },
    });
    fireEvent.change(screen.getByLabelText('Senha'), {
      target: { value: '123456' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Criar conta' }));

    expect(await screen.findByText(/Confirme seu e-mail/i)).toBeInTheDocument();
    expect(screen.getByText(/administrador precisa aprovar seu acesso/i)).toBeInTheDocument();
  });

  it('says an administrator must approve the account when signUp already returns a session', async () => {
    mockSignUp.mockResolvedValueOnce({
      data: { user: { id: 'u-new', email: 'novo@ohmega.dev' }, session: { access_token: 'token' } },
      error: null,
    });
    mockMaybeSingleSelect.mockResolvedValueOnce({ data: null, error: null });

    renderLogin();

    fireEvent.click(screen.getByRole('button', { name: /Criar conta/i }));
    fireEvent.change(screen.getByLabelText('Nome'), { target: { value: 'Novo Membro' } });
    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'novo@ohmega.dev' } });
    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: '123456' } });
    fireEvent.click(screen.getByRole('button', { name: 'Criar conta' }));

    expect(
      await screen.findByText('Conta criada. Um administrador precisa aprovar seu acesso.'),
    ).toBeInTheDocument();
    expect(mockNavigate).not.toHaveBeenCalledWith('/dashboard');
  });

  it('shows Supabase offline message when signIn fails with network error', async () => {
    mockSignInWithPassword.mockRejectedValueOnce(new TypeError('Failed to fetch'));

    renderLogin();

    fireEvent.change(screen.getByLabelText('E-mail'), {
      target: { value: 'lucascites2@gmail.com' },
    });
    fireEvent.change(screen.getByLabelText('Senha'), {
      target: { value: '123456' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByText(/pausado por inatividade/i)).toBeInTheDocument();
  });

  describe('modo público de avaliação', () => {
    beforeEach(() => {
      setPublicEvaluationModeForTests(true);
    });

    it('exibe acesso aberto sem bloquear com login e senha e sem emojis', () => {
      const { container } = renderLogin();

      expect(screen.getByRole('heading', { name: 'Acesso Público Liberado' })).toBeInTheDocument();
      expect(screen.queryByLabelText('Senha')).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Agendar Laboratório' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Abrir Painel de Projetos' })).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: 'Consultar Regimento e Regras' }),
      ).toBeInTheDocument();
      expect(container.textContent ?? '').not.toMatch(/\p{Extended_Pictographic}/u);
    });

    it('direciona corretamente os atalhos institucionais do cartão aberto', () => {
      renderLogin();

      fireEvent.click(screen.getByRole('button', { name: 'Agendar Laboratório' }));
      expect(mockNavigate).toHaveBeenCalledWith('/agendamento');

      fireEvent.click(screen.getByRole('button', { name: 'Abrir Painel de Projetos' }));
      expect(mockNavigate).toHaveBeenCalledWith('/dashboard');

      fireEvent.click(screen.getByRole('button', { name: 'Consultar Regimento e Regras' }));
      expect(mockNavigate).toHaveBeenCalledWith('/regras');
    });

    it('permite revelar o formulário administrativo da gestão sob demanda e voltar', async () => {
      renderLogin();

      fireEvent.click(screen.getByRole('button', { name: 'Acesso administrativo da gestão' }));
      await waitFor(() => expect(mockCheckConnectivity).toHaveBeenCalled());

      expect(screen.getByLabelText('E-mail')).toBeInTheDocument();
      expect(screen.getByLabelText('Senha')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Voltar ao acesso público' }));
      expect(screen.getByRole('heading', { name: 'Acesso Público Liberado' })).toBeInTheDocument();
    });
  });
});
