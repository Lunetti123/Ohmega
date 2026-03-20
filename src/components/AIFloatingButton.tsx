import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAI } from '../lib/AIContext';

export default function AIFloatingButton() {
  const { isOpen, openPanel } = useAI();
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setAuthenticated(!!session);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_e, session) => {
      setAuthenticated(!!session);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  if (!authenticated || isOpen) return null;

  return (
    <button
      onClick={() => openPanel('general')}
      title="Assistente IA Ohmega"
      className="fixed bottom-6 right-6 z-[140] w-14 h-14 rounded-full bg-ohmega-green text-ohmega-dark font-black text-xl shadow-[0_0_20px_rgba(0,255,163,0.5)] hover:bg-emerald-400 hover:scale-110 hover:shadow-[0_0_30px_rgba(0,255,163,0.7)] transition-all duration-300 active:scale-95 animate-pulse-slow flex items-center justify-center select-none"
      style={{ fontFamily: 'serif' }}
    >
      Ω
    </button>
  );
}
