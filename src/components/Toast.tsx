import { useEffect, useState, useCallback } from 'react';
import { CheckCircle, XCircle, AlertTriangle, X, Info } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
}

// ─── Hook ──────────────────────────────────────────────────

export function useToast() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const addToast = useCallback((message: string, type: ToastType = 'success') => {
    const id = Math.random().toString(36).slice(2, 9);
    setToasts(prev => [...prev, { id, message, type }]);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  return { toasts, addToast, removeToast };
}

// ─── Container ─────────────────────────────────────────────

interface ToastContainerProps {
  toasts: ToastItem[];
  removeToast: (id: string) => void;
}

export default function ToastContainer({ toasts, removeToast }: ToastContainerProps) {
  return (
    <div className="fixed bottom-6 right-6 z-[9999] flex flex-col gap-3 pointer-events-none">
      {toasts.map(t => (
        <ToastCard key={t.id} toast={t} onRemove={removeToast} />
      ))}
    </div>
  );
}

// ─── Card ──────────────────────────────────────────────────

const DURATION = 3800;

const CFG = {
  success: { icon: CheckCircle,    border: 'border-green-500/40',  bg: 'bg-green-500/10',  text: 'text-green-400',  bar: 'bg-green-400' },
  error:   { icon: XCircle,        border: 'border-red-500/40',    bg: 'bg-red-500/10',    text: 'text-red-400',    bar: 'bg-red-400' },
  warning: { icon: AlertTriangle,  border: 'border-yellow-500/40', bg: 'bg-yellow-500/10', text: 'text-yellow-400', bar: 'bg-yellow-400' },
  info:    { icon: Info,           border: 'border-blue-500/40',   bg: 'bg-blue-500/10',   text: 'text-blue-400',   bar: 'bg-blue-400' },
};

function ToastCard({ toast, onRemove }: { toast: ToastItem; onRemove: (id: string) => void }) {
  const [progress, setProgress] = useState(100);
  const [leaving, setLeaving] = useState(false);

  const dismiss = useCallback(() => {
    setLeaving(true);
    setTimeout(() => onRemove(toast.id), 280);
  }, [toast.id, onRemove]);

  useEffect(() => {
    const start = Date.now();
    const iv = setInterval(() => {
      const pct = Math.max(0, 100 - ((Date.now() - start) / DURATION) * 100);
      setProgress(pct);
      if (pct === 0) { clearInterval(iv); dismiss(); }
    }, 30);
    return () => clearInterval(iv);
  }, [dismiss]);

  const cfg = CFG[toast.type];
  const Icon = cfg.icon;

  return (
    <div
      className={`pointer-events-auto w-80 rounded-xl border ${cfg.border} ${cfg.bg} bg-[#1e1e1e] shadow-2xl overflow-hidden ${leaving ? 'animate-toast-out' : 'animate-toast-in'}`}
    >
      <div className="flex items-center gap-3 px-4 py-3">
        <Icon className={`w-5 h-5 flex-shrink-0 ${cfg.text}`} />
        <p className="flex-1 text-sm font-medium text-white leading-snug">{toast.message}</p>
        <button onClick={dismiss} className="text-gray-500 hover:text-white transition flex-shrink-0">
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="h-0.5 bg-[#2a2a2a]">
        <div className={`h-full ${cfg.bar} transition-all duration-75 ease-linear`} style={{ width: `${progress}%` }} />
      </div>
    </div>
  );
}
