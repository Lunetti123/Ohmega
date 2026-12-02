import { describe, it, expect } from 'vitest';
import {
  buildProfileUpdate,
  getEmailHelpText,
  getPushHelpText,
  getRoleBadge,
  isLocalhostHost,
  isNotifError,
  validateAvatarFile,
  validatePasswordChange,
  type PushStatus,
} from '../features/perfil/view';

describe('validateAvatarFile', () => {
  const MB = 1024 * 1024;

  it('aceita JPG, PNG, WebP e GIF até 2 MB', () => {
    for (const type of ['image/jpeg', 'image/png', 'image/webp', 'image/gif']) {
      expect(validateAvatarFile({ type, size: 1 * MB })).toBeNull();
    }
    expect(validateAvatarFile({ type: 'image/png', size: 2 * MB })).toBeNull();
  });

  it('recusa outro formato', () => {
    expect(validateAvatarFile({ type: 'application/pdf', size: 1000 })).toBe(
      'Formato inválido! Use apenas JPG, PNG, WebP ou GIF. 📸',
    );
    expect(validateAvatarFile({ type: '', size: 1000 })).toContain('Formato inválido');
  });

  it('recusa foto acima de 2 MB e diz o limite', () => {
    expect(validateAvatarFile({ type: 'image/png', size: 2 * MB + 1 })).toBe(
      'A foto é pesada demais! Máximo de 2MB. Tenta comprimir antes. 📸',
    );
  });

  it('o formato é conferido antes do tamanho', () => {
    expect(validateAvatarFile({ type: 'image/bmp', size: 10 * MB })).toContain('Formato inválido');
  });
});

describe('validatePasswordChange', () => {
  it('pede as duas senhas', () => {
    expect(validatePasswordChange('', '')).toBe('Preenche as duas senhas, engenheiro!');
    expect(validatePasswordChange('abcdef', '')).toBe('Preenche as duas senhas, engenheiro!');
    expect(validatePasswordChange('', 'abcdef')).toBe('Preenche as duas senhas, engenheiro!');
  });

  it('exige pelo menos 6 caracteres', () => {
    expect(validatePasswordChange('12345', '12345')).toBe(
      'Senha mais fraca que resistor queimado! Mínimo 6 caracteres.',
    );
    expect(validatePasswordChange('123456', '123456')).toBeNull();
  });

  it('as duas senhas precisam ser iguais', () => {
    expect(validatePasswordChange('segredo1', 'segredo2')).toBe(
      'As senhas não batem! Confere aí. 🔌',
    );
    expect(validatePasswordChange('segredo1', 'segredo1')).toBeNull();
  });
});

describe('buildProfileUpdate', () => {
  it('leva nome e foto, e a data de entrada só quando foi preenchida', () => {
    expect(buildProfileUpdate('Ana', 'https://x/a.png', '2026-03-01')).toEqual({
      name: 'Ana',
      avatar_url: 'https://x/a.png',
      joined_project_at: '2026-03-01',
    });
    const semData = buildProfileUpdate('Ana', '', '');
    expect(semData).toEqual({ name: 'Ana', avatar_url: '' });
    expect('joined_project_at' in semData).toBe(false);
  });
});

describe('getRoleBadge', () => {
  it('developer, admin e integrante têm cor própria', () => {
    expect(getRoleBadge('developer')).toEqual({
      label: 'Desenvolvedor',
      color: 'text-purple-400 bg-purple-400/10 border-purple-400/30',
    });
    expect(getRoleBadge('admin').color).toContain('text-red-400');
    expect(getRoleBadge('member')).toEqual({
      label: 'Integrante',
      color: 'text-ohmega-green bg-ohmega-green/10 border-ohmega-green/30',
    });
  });

  it('os demais cargos e o valor desconhecido saem em amarelo, com o nome certo', () => {
    expect(getRoleBadge('professora')).toEqual({
      label: 'Professora',
      color: 'text-yellow-500 bg-yellow-500/10 border-yellow-500/30',
    });
    expect(getRoleBadge('secretario').label).toBe('Secretário');
    expect(getRoleBadge('public').label).toBe('Acesso pendente');
    expect(getRoleBadge(undefined).label).toBe('Acesso pendente');
    expect(getRoleBadge('chefe').color).toContain('text-yellow-500');
  });
});

describe('isLocalhostHost', () => {
  it('reconhece o endereço local', () => {
    expect(isLocalhostHost('localhost')).toBe(true);
    expect(isLocalhostHost('127.0.0.1')).toBe(true);
    expect(isLocalhostHost('ohmega.vercel.app')).toBe(false);
  });
});

describe('getPushHelpText', () => {
  const ok: PushStatus = {
    supported: true,
    isLocalhost: false,
    vapidConfigured: true,
    permission: 'default',
    active: false,
  };

  it('segue a ordem dos impedimentos: navegador, localhost, chave, permissão', () => {
    expect(getPushHelpText({ ...ok, supported: false, isLocalhost: true })).toBe(
      'Seu navegador não suporta notificações push.',
    );
    expect(getPushHelpText({ ...ok, isLocalhost: true, vapidConfigured: false })).toBe(
      '🔒 Disponível apenas no site publicado (requer HTTPS).',
    );
    expect(getPushHelpText({ ...ok, vapidConfigured: false, permission: 'denied' })).toContain(
      'VITE_VAPID_PUBLIC_KEY',
    );
    expect(getPushHelpText({ ...ok, permission: 'denied', active: true })).toBe(
      '🚫 Permissão bloqueada — libere nas configurações do navegador.',
    );
  });

  it('sem impedimento, diz o que o push faz (ligado ou desligado)', () => {
    expect(getPushHelpText({ ...ok, active: true })).toBe(
      'Você receberá alertas mesmo com o site fechado.',
    );
    expect(getPushHelpText(ok)).toBe(
      'Receba alertas de comunicados, tarefas e eventos no seu dispositivo.',
    );
  });
});

describe('getEmailHelpText', () => {
  it('ligado mostra o endereço; desligado depende de o serviço estar configurado', () => {
    expect(getEmailHelpText(true, 'ana@ohmega.dev', false)).toBe(
      'Avisos serão enviados para ana@ohmega.dev',
    );
    expect(getEmailHelpText(false, 'ana@ohmega.dev', true)).toBe(
      'Receba avisos de comunicados e tarefas direto no seu e-mail.',
    );
    expect(getEmailHelpText(false, 'ana@ohmega.dev', false)).toBe(
      'Serviço de e-mail não configurado (fale com o desenvolvedor).',
    );
  });
});

describe('isNotifError', () => {
  it('é erro quando a mensagem fala em permissão negada ou em erro', () => {
    expect(isNotifError('Permissão negada. Libere nas configurações do navegador.')).toBe(true);
    expect(isNotifError('Erro ao salvar preferência de e-mail.')).toBe(true);
    expect(isNotifError('Notificações ativadas! 🔔')).toBe(false);
    expect(isNotifError('')).toBe(false);
  });
});
