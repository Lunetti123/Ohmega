import { Users } from 'lucide-react';

/** O que a conta pendente (cargo `public`) vê no lugar do painel. */
export default function ContaEmAnalise() {
  return (
    <div className="bg-yellow-900/20 border border-yellow-700/50 p-8 rounded-2xl text-yellow-500 flex flex-col items-center justify-center text-center mt-10 animate-fade-in-up">
      <Users className="w-16 h-16 mb-4 opacity-80" />
      <h2 className="text-2xl font-bold mb-2">Conta em Análise</h2>
      <p className="max-w-xl text-gray-400">
        Seu cadastro foi recebido! Aguarde a aprovação de um Desenvolvedor ou Administrador para
        acessar o sistema.
      </p>
    </div>
  );
}
