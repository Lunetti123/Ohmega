import type { ChangeEvent } from 'react';
import { FileText, Image as ImageIcon, Loader2, Trash2, Upload } from 'lucide-react';
import type { ArquivoProjeto } from '../types';
import { isImageFile } from '../view';

interface Props {
  files: ArquivoProjeto[];
  canManage: boolean;
  uploading: boolean;
  onUpload: (e: ChangeEvent<HTMLInputElement>) => void;
  onDelete: (fileId: string) => void;
}

/** A aba "Arquivos": a grade com os arquivos enviados e o botão de enviar outro. */
export default function AbaArquivos({ files, canManage, uploading, onUpload, onDelete }: Props) {
  return (
    <div className="animate-fade-in-up space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="font-bold text-lg">Arquivos ({files.length})</h2>
        {canManage && (
          <label className="flex items-center gap-2 bg-ohmega-green text-ohmega-dark px-4 py-2 rounded-xl font-bold hover:bg-emerald-400 transition-all active:scale-95 text-sm cursor-pointer">
            {uploading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Upload className="w-4 h-4" />
            )}
            {uploading ? 'Enviando...' : 'Enviar Arquivo'}
            <input type="file" className="hidden" onChange={onUpload} disabled={uploading} />
          </label>
        )}
      </div>
      {files.length === 0 && (
        <p className="text-gray-500 text-center py-12">Nenhum arquivo enviado ainda.</p>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {files.map(f => {
          const isImage = isImageFile(f.name);
          return (
            <div
              key={f.id}
              className="bg-[#161616] border border-gray-800 rounded-xl overflow-hidden hover:border-gray-700 transition group flex flex-col"
            >
              {isImage ? (
                <a
                  href={f.file_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full h-32 block overflow-hidden bg-[#121212]"
                >
                  <img
                    src={f.file_url}
                    alt={f.name}
                    className="w-full h-full object-cover transition-transform group-hover:scale-105"
                    loading="lazy"
                  />
                </a>
              ) : (
                <div className="w-full h-32 bg-[#121212] flex items-center justify-center">
                  <FileText className="w-12 h-12 text-gray-700 group-hover:text-ohmega-green transition" />
                </div>
              )}
              <div className="p-4 flex-1 flex flex-col">
                <div className="flex items-start gap-2">
                  <div className="mt-0.5">
                    {isImage ? (
                      <ImageIcon className="w-4 h-4 text-emerald-500" />
                    ) : (
                      <FileText className="w-4 h-4 text-blue-500" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <a
                      href={f.file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-bold text-sm text-white hover:text-ohmega-green transition truncate block"
                      title={f.name}
                    >
                      {f.name}
                    </a>
                    <p className="text-[10px] text-gray-500 mt-1">
                      {f.uploaded_by_name} · {new Date(f.created_at).toLocaleDateString('pt-BR')}
                    </p>
                  </div>
                  {canManage && (
                    <button
                      onClick={() => onDelete(f.id)}
                      className="text-gray-600 hover:text-red-400 transition opacity-0 group-hover:opacity-100 active:scale-90 flex-shrink-0 p-1 bg-black/40 rounded-lg ml-2"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
