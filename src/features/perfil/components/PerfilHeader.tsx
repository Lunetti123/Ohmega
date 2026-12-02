import SidebarToggle from '../../../components/SidebarToggle';

/** Aviso fixo de quem chegou pelo link de recuperação de senha. */
export function RecuperacaoBanner() {
  return (
    <div className="mb-6 p-4 rounded-2xl bg-yellow-500/10 border border-yellow-500/30 text-yellow-300 text-sm">
      🔐 <strong>Recuperação de senha ativa:</strong> role até a seção{' '}
      <strong>Trocar Senha Ultra Secreta</strong> abaixo para definir sua nova senha.
    </div>
  );
}

export default function PerfilHeader() {
  return (
    <div className="mb-6 md:mb-8 flex items-center gap-3">
      <SidebarToggle className="" />
      <div>
        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
          Configurações de Perfil ⚙️
        </h1>
        <p className="text-gray-400 mt-1 text-sm">
          Gerencie suas informações, foto, senha e notificações.
        </p>
      </div>
    </div>
  );
}
