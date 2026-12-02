/** Tela de carregamento: troca de rota (lazy loading) e verificação de sessão. */
export default function PageLoader() {
  return (
    <div
      role="status"
      aria-label="Carregando"
      className="min-h-screen bg-[#121212] flex items-center justify-center"
    >
      <div className="w-8 h-8 border-2 border-ohmega-green border-t-transparent rounded-full animate-spin" />
    </div>
  );
}
