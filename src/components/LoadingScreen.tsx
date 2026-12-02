/** Tela de carregamento de uma página interna, com a frase própria dela. */
export default function LoadingScreen({ message }: { message: string }) {
  return (
    <div className="flex-1 h-screen bg-ohmega-dark flex flex-col items-center justify-center text-ohmega-green gap-4">
      <div className="w-12 h-12 border-4 border-ohmega-green border-t-transparent animate-spin rounded-full" />
      <p className="font-semibold tracking-widest text-sm uppercase">{message}</p>
    </div>
  );
}
