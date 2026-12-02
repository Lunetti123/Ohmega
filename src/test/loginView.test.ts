import { describe, it, expect } from 'vitest';
import {
  MISSING_FIELDS_MESSAGE,
  getRecoveryRedirect,
  getSignUpMessage,
  getSubmitLabel,
  getSubtitle,
  getTitle,
  isFetchFailure,
  validateLoginFields,
  type LoginMode,
} from '../features/auth/loginView';

const ENTRAR: LoginMode = { isSignUp: false, isForgotPassword: false };
const CRIAR: LoginMode = { isSignUp: true, isForgotPassword: false };
const RECUPERAR: LoginMode = { isSignUp: false, isForgotPassword: true };

describe('textos de cada modo', () => {
  it('título', () => {
    expect(getTitle(ENTRAR)).toBe('Entrar');
    expect(getTitle(CRIAR)).toBe('Criar conta');
    expect(getTitle(RECUPERAR)).toBe('Recuperar senha');
  });

  it('subtítulo', () => {
    expect(getSubtitle(ENTRAR)).toBe('Entre com seu e-mail e senha.');
    expect(getSubtitle(CRIAR)).toBe(
      'Informe nome, e-mail e senha. Um administrador precisa aprovar seu acesso.',
    );
    expect(getSubtitle(RECUPERAR)).toBe(
      'Informe seu e-mail e enviaremos um link para criar uma nova senha.',
    );
  });

  it('botão de enviar, parado e enviando', () => {
    expect(getSubmitLabel(ENTRAR, false)).toBe('Entrar');
    expect(getSubmitLabel(CRIAR, false)).toBe('Criar conta');
    expect(getSubmitLabel(RECUPERAR, false)).toBe('Enviar link de recuperação');
    expect(getSubmitLabel(ENTRAR, true)).toBe('Entrando...');
    expect(getSubmitLabel(CRIAR, true)).toBe('Criando conta...');
    expect(getSubmitLabel(RECUPERAR, true)).toBe('Enviando...');
  });

  it('nenhum texto tem emoji nem piada (o login é sério)', () => {
    const textos = [ENTRAR, CRIAR, RECUPERAR].flatMap(modo => [
      getTitle(modo),
      getSubtitle(modo),
      getSubmitLabel(modo, false),
      getSubmitLabel(modo, true),
    ]);
    textos.push(getSignUpMessage(true), getSignUpMessage(false), MISSING_FIELDS_MESSAGE);
    for (const texto of textos) {
      expect(texto).not.toMatch(/\p{Extended_Pictographic}/u);
    }
  });
});

describe('validateLoginFields', () => {
  const completo = { email: 'ana@ohmega.dev', password: 'segredo', name: 'Ana', isSignUp: false };

  it('com tudo preenchido não há erro', () => {
    expect(validateLoginFields(completo)).toBeNull();
    expect(validateLoginFields({ ...completo, isSignUp: true })).toBeNull();
  });

  it('pede e-mail e senha para entrar', () => {
    expect(validateLoginFields({ ...completo, email: '' })).toBe(MISSING_FIELDS_MESSAGE);
    expect(validateLoginFields({ ...completo, password: '' })).toBe(MISSING_FIELDS_MESSAGE);
  });

  it('o nome só é exigido na criação da conta', () => {
    expect(validateLoginFields({ ...completo, name: '' })).toBeNull();
    expect(validateLoginFields({ ...completo, name: '', isSignUp: true })).toBe(
      MISSING_FIELDS_MESSAGE,
    );
  });
});

describe('getSignUpMessage', () => {
  it('com sessão só falta a aprovação; sem sessão falta também confirmar o e-mail', () => {
    expect(getSignUpMessage(true)).toBe(
      'Conta criada. Um administrador precisa aprovar seu acesso.',
    );
    expect(getSignUpMessage(false)).toContain('Confirme seu e-mail');
    expect(getSignUpMessage(false)).toContain('administrador precisa aprovar seu acesso');
  });
});

describe('getRecoveryRedirect', () => {
  it('leva para o perfil no modo de recuperação', () => {
    expect(getRecoveryRedirect('https://ohmega.vercel.app')).toBe(
      'https://ohmega.vercel.app/profile?recovery=1',
    );
  });
});

describe('isFetchFailure', () => {
  it('reconhece falha de rede pela palavra fetch, em qualquer caixa', () => {
    expect(isFetchFailure('Failed to fetch')).toBe(true);
    expect(isFetchFailure('TypeError: NetworkError when attempting to FETCH resource')).toBe(true);
    expect(isFetchFailure('Invalid login credentials')).toBe(false);
    expect(isFetchFailure('')).toBe(false);
  });
});
