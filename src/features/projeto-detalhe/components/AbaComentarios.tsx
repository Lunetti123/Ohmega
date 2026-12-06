import { Send } from 'lucide-react';
import type { ComentarioProjeto, UsuarioProjeto } from '../types';

interface Props {
  comments: ComentarioProjeto[];
  allUsers: UsuarioProjeto[];
  text: string;
  saving: boolean;
  onTextChange: (text: string) => void;
  onSend: () => void;
}

/** A aba "Comentários": a conversa do projeto e o campo para escrever o próximo. */
export default function AbaComentarios({
  comments,
  allUsers,
  text,
  saving,
  onTextChange,
  onSend,
}: Props) {
  return (
    <div className="animate-fade-in-up space-y-4">
      <h2 className="font-bold text-lg">Comentários ({comments.length})</h2>
      <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
        {comments.length === 0 && (
          <p className="text-gray-500 text-center py-8">
            Nenhum comentário ainda. Seja o primeiro! 💬
          </p>
        )}
        {comments.map(c => {
          const cu = allUsers.find(u => u.id === c.user_id);
          return (
            <div key={c.id} className="bg-[#161616] border border-gray-800 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-ohmega-green to-emerald-600 flex items-center justify-center text-xs font-bold text-ohmega-dark flex-shrink-0 overflow-hidden">
                  {cu?.avatar_url ? (
                    <img
                      src={cu.avatar_url}
                      alt={c.user_name ?? 'Avatar'}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    (c.user_name?.charAt(0).toUpperCase() ?? '?')
                  )}
                </div>
                <span className="font-bold text-sm text-white">{c.user_name}</span>
                <span className="text-[10px] text-gray-500 ml-auto">
                  {new Date(c.created_at).toLocaleString('pt-BR', {
                    day: 'numeric',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
              <p className="text-sm text-gray-300 leading-relaxed whitespace-pre-line">
                {c.content}
              </p>
            </div>
          );
        })}
      </div>
      <div className="flex gap-3 mt-4">
        <textarea
          value={text}
          onChange={e => onTextChange(e.target.value)}
          placeholder="Escreva um comentário..."
          rows={2}
          className="flex-1 bg-[#161616] border border-gray-700 rounded-xl px-4 py-3 text-sm focus:border-ohmega-green outline-none transition resize-none"
        />
        <button
          onClick={onSend}
          disabled={saving || !text.trim()}
          className="px-4 py-2 bg-ohmega-green text-ohmega-dark rounded-xl font-bold hover:bg-emerald-400 transition-all disabled:opacity-50 active:scale-95 self-end"
        >
          <Send className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
