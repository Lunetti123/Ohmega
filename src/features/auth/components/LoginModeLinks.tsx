const LINK_BUTTON =
  'block min-h-11 w-full rounded-control text-center text-sm font-semibold text-night-mute underline underline-offset-4 transition-colors duration-150 hover:text-soft';

interface LoginModeLinksProps {
  isSignUp: boolean;
  isForgotPassword: boolean;
  onToggleSignUp: () => void;
  onToggleForgotPassword: () => void;
}

/** Os links de baixo: alternar entre entrar e criar conta, e abrir ou fechar a recuperação de senha. */
export default function LoginModeLinks({
  isSignUp,
  isForgotPassword,
  onToggleSignUp,
  onToggleForgotPassword,
}: LoginModeLinksProps) {
  return (
    <div className="mt-5 space-y-1">
      {!isForgotPassword && (
        <button type="button" onClick={onToggleSignUp} className={LINK_BUTTON}>
          {isSignUp ? 'Já tem conta? Entrar' : 'Não tem conta? Criar conta'}
        </button>
      )}

      <button type="button" onClick={onToggleForgotPassword} className={LINK_BUTTON}>
        {isForgotPassword ? 'Voltar para entrar' : 'Esqueci minha senha'}
      </button>
    </div>
  );
}
