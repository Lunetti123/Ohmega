import { Bell, BellOff, BellRing, Loader2, Mail } from 'lucide-react';
import { isEmailConfigured } from '../../../lib/email';
import { isPushSupported, isVapidConfigured } from '../../../lib/notifications';
import { getEmailHelpText, getPushHelpText, isNotifError } from '../view';

interface NotificacoesCardProps {
  pushActive: boolean;
  pushPermission: string;
  isLocalhost: boolean;
  togglingPush: boolean;
  onTogglePush: () => void;
  emailNotif: boolean;
  userEmail: string;
  togglingEmail: boolean;
  onToggleEmail: () => void;
  /** Resultado da última ação, ou vazio. */
  notifMsg: string;
}

/** Os dois interruptores de aviso: push do site e e-mail. */
export default function NotificacoesCard({
  pushActive,
  pushPermission,
  isLocalhost,
  togglingPush,
  onTogglePush,
  emailNotif,
  userEmail,
  togglingEmail,
  onToggleEmail,
  notifMsg,
}: NotificacoesCardProps) {
  return (
    <div className="bg-[#161616] border border-gray-800 rounded-2xl p-6 md:p-8 shadow-xl mb-8">
      <h3 className="text-xl font-bold mb-1 flex items-center gap-2">
        <BellRing className="w-5 h-5 text-ohmega-green" />
        Notificações
      </h3>
      <p className="text-gray-500 text-sm mb-6">
        Escolha como deseja ser avisado sobre comunicados, tarefas e novidades da equipe.
      </p>

      <div className="space-y-4">
        {/* Push do site */}
        <div className="flex items-center justify-between gap-4 p-4 rounded-xl border border-gray-700 bg-[#121212]">
          <div className="flex items-start gap-3">
            <div
              className={`p-2 rounded-lg ${pushActive ? 'bg-ohmega-green/10 border border-ohmega-green/20' : 'bg-gray-800 border border-gray-700'}`}
            >
              {pushActive ? (
                <Bell className="w-5 h-5 text-ohmega-green" />
              ) : (
                <BellOff className="w-5 h-5 text-gray-500" />
              )}
            </div>
            <div>
              <p className="font-semibold text-sm text-white">Notificações do Site</p>
              <p className="text-xs text-gray-500 mt-0.5">
                {getPushHelpText({
                  supported: isPushSupported(),
                  isLocalhost,
                  vapidConfigured: isVapidConfigured(),
                  permission: pushPermission,
                  active: pushActive,
                })}
              </p>
            </div>
          </div>
          <button
            onClick={onTogglePush}
            disabled={togglingPush || !isPushSupported() || pushPermission === 'denied'}
            className={`flex-shrink-0 relative w-12 h-6 rounded-full transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed ${pushActive ? 'bg-ohmega-green' : 'bg-gray-700'}`}
          >
            {togglingPush ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-white absolute top-1 left-1/2 -translate-x-1/2" />
            ) : (
              <span
                className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-all duration-300 ${pushActive ? 'left-7' : 'left-1'}`}
              />
            )}
          </button>
        </div>

        {/* E-mail */}
        <div className="flex items-center justify-between gap-4 p-4 rounded-xl border border-gray-700 bg-[#121212]">
          <div className="flex items-start gap-3">
            <div
              className={`p-2 rounded-lg ${emailNotif ? 'bg-blue-500/10 border border-blue-500/20' : 'bg-gray-800 border border-gray-700'}`}
            >
              <Mail className={`w-5 h-5 ${emailNotif ? 'text-blue-400' : 'text-gray-500'}`} />
            </div>
            <div>
              <p className="font-semibold text-sm text-white">Notificações por E-mail</p>
              <p className="text-xs text-gray-500 mt-0.5">
                {getEmailHelpText(emailNotif, userEmail, isEmailConfigured())}
              </p>
            </div>
          </div>
          <button
            onClick={onToggleEmail}
            disabled={togglingEmail}
            className={`flex-shrink-0 relative w-12 h-6 rounded-full transition-all duration-300 disabled:opacity-50 ${emailNotif ? 'bg-blue-500' : 'bg-gray-700'}`}
          >
            {togglingEmail ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-white absolute top-1 left-1/2 -translate-x-1/2" />
            ) : (
              <span
                className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-all duration-300 ${emailNotif ? 'left-7' : 'left-1'}`}
              />
            )}
          </button>
        </div>
      </div>

      {/* Mensagem de feedback */}
      {notifMsg && (
        <p
          className={`mt-4 text-sm text-center py-2 px-4 rounded-xl border ${isNotifError(notifMsg) ? 'bg-red-500/10 text-red-400 border-red-500/20' : 'bg-ohmega-green/10 text-ohmega-green border-ohmega-green/20'}`}
        >
          {notifMsg}
        </p>
      )}
    </div>
  );
}
