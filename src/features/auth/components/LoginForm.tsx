import type { FormEvent } from 'react';
import { CircleAlert, CircleCheck, Eye, EyeOff } from 'lucide-react';

interface LoginFormProps {
  isSignUp: boolean;
  isForgotPassword: boolean;
  name: string;
  onNameChange: (value: string) => void;
  email: string;
  onEmailChange: (value: string) => void;
  password: string;
  onPasswordChange: (value: string) => void;
  showPassword: boolean;
  onToggleShowPassword: () => void;
  /** Aviso (ou erro) abaixo dos campos. Vazio não mostra nada. */
  message: string;
  isError: boolean;
  submitLabel: string;
  loading: boolean;
  onSubmit: (e: FormEvent) => void;
}

/** Os campos que cada modo pede, o aviso e o botão de enviar. */
export default function LoginForm({
  isSignUp,
  isForgotPassword,
  name,
  onNameChange,
  email,
  onEmailChange,
  password,
  onPasswordChange,
  showPassword,
  onToggleShowPassword,
  message,
  isError,
  submitLabel,
  loading,
  onSubmit,
}: LoginFormProps) {
  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-4">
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
            onChange={e => onNameChange(e.target.value)}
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
          onChange={e => onEmailChange(e.target.value)}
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
              onChange={e => onPasswordChange(e.target.value)}
            />
            <button
              type="button"
              onClick={onToggleShowPassword}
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
        {submitLabel}
      </button>
    </form>
  );
}
