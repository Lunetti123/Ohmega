import { createContext, useContext, useState } from 'react';
import type { ReactNode } from 'react';

interface FormFill {
  formId: string;
  fields: Record<string, string>;
}

interface PanelContext {
  type: string;
  id?: string;
  data?: any;
}

interface AIContextType {
  isOpen: boolean;
  openPanel: (contextType?: string, contextId?: string, contextData?: any) => void;
  closePanel: () => void;
  currentSessionId: string | null;
  setCurrentSessionId: (id: string | null) => void;
  panelContext: PanelContext | null;
  pendingFormFill: FormFill | null;
  applyFormFill: (formId: string, fields: Record<string, string>) => void;
  clearFormFill: () => void;
}

const AIContext = createContext<AIContextType | null>(null);

export function AIProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [panelContext, setPanelContext] = useState<PanelContext | null>(null);
  const [pendingFormFill, setPendingFormFill] = useState<FormFill | null>(null);

  const openPanel = (contextType = 'general', contextId?: string, contextData?: any) => {
    setPanelContext({ type: contextType, id: contextId, data: contextData });
    setIsOpen(true);
  };

  const closePanel = () => setIsOpen(false);

  const applyFormFill = (formId: string, fields: Record<string, string>) => {
    setPendingFormFill({ formId, fields });
  };

  const clearFormFill = () => setPendingFormFill(null);

  return (
    <AIContext.Provider value={{
      isOpen, openPanel, closePanel,
      currentSessionId, setCurrentSessionId,
      panelContext,
      pendingFormFill, applyFormFill, clearFormFill,
    }}>
      {children}
    </AIContext.Provider>
  );
}

export function useAI(): AIContextType {
  const ctx = useContext(AIContext);
  if (!ctx) throw new Error('useAI must be used inside AIProvider');
  return ctx;
}
