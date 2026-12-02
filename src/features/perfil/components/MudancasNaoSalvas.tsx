/** Faixa que avisa de mudanças ainda não salvas no formulário (`#profile-form`). */
export default function MudancasNaoSalvas({ onDiscard }: { onDiscard: () => void }) {
  return (
    <div className="flex items-center justify-between gap-4 bg-yellow-500/10 border border-yellow-500/30 rounded-2xl px-5 py-3 mb-4 animate-fade-in-up">
      <p className="text-sm text-yellow-400 font-bold">⚠️ Você tem mudanças não salvas</p>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={onDiscard}
          className="text-xs text-gray-400 hover:text-white border border-gray-700 px-3 py-1.5 rounded-lg transition"
        >
          Descartar
        </button>
        <button
          type="button"
          form="profile-form"
          onClick={() =>
            (document.getElementById('profile-form') as HTMLFormElement)?.requestSubmit()
          }
          className="text-xs text-ohmega-dark bg-ohmega-green px-3 py-1.5 rounded-lg font-bold hover:bg-emerald-400 transition"
        >
          Salvar agora
        </button>
      </div>
    </div>
  );
}
