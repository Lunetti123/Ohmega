import { useRef, type ChangeEvent } from 'react';
import { Camera, CalendarDays, Shield, User as UserIcon } from 'lucide-react';
import { parseDbDate } from '../../../lib/dates';

interface AvatarCardProps {
  name: string;
  avatarUrl: string;
  roleBadge: { label: string; color: string };
  joinedProjectAt: string;
  uploadingAvatar: boolean;
  onAvatarChange: (e: ChangeEvent<HTMLInputElement>) => void;
}

/** Faixa do topo do perfil: foto (clicar troca), nome, cargo e desde quando está no projeto. */
export default function AvatarCard({
  name,
  avatarUrl,
  roleBadge,
  joinedProjectAt,
  uploadingAvatar,
  onAvatarChange,
}: AvatarCardProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="bg-[#161616] border border-gray-800 rounded-2xl overflow-hidden shadow-xl mb-8">
      <div className="bg-gradient-to-r from-ohmega-green/20 via-[#161616] to-purple-500/20 h-32 relative">
        <div className="absolute -bottom-12 left-8">
          <div className="w-28 h-28 rounded-full bg-gradient-to-tr from-ohmega-green to-emerald-600 p-1 shadow-[0_0_20px_rgba(0,255,163,0.3)]">
            <div
              className="w-full h-full bg-[#161616] rounded-full overflow-hidden flex items-center justify-center relative group cursor-pointer"
              onClick={() => fileInputRef.current?.click()}
            >
              {avatarUrl ? (
                <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <UserIcon className="w-12 h-12 text-gray-500" />
              )}
              <div className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded-full">
                <Camera className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={onAvatarChange}
          />
        </div>
      </div>

      <div className="pt-16 px-8 pb-6">
        <div className="flex flex-col md:flex-row md:justify-between md:items-end">
          <div>
            <h2 className="text-2xl font-bold">{name || 'Membro do Ohmega'}</h2>
            <div className="flex items-center gap-3 mt-2 flex-wrap">
              <span
                className={`inline-block px-3 py-1 rounded-full text-xs font-bold uppercase border ${roleBadge.color}`}
              >
                <Shield className="w-3 h-3 inline mr-1" />
                {roleBadge.label}
              </span>
              {joinedProjectAt && (
                <span className="text-gray-500 text-sm flex items-center gap-1">
                  <CalendarDays className="w-4 h-4" />
                  No projeto desde{' '}
                  {parseDbDate(joinedProjectAt).toLocaleDateString('pt-BR', {
                    month: 'long',
                    year: 'numeric',
                  })}
                </span>
              )}
            </div>
          </div>
          {uploadingAvatar && (
            <span className="text-ohmega-green text-sm font-semibold animate-pulse mt-2 md:mt-0">
              Fazendo upload... 📸
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
