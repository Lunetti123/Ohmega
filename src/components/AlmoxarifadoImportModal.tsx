import { useState, useRef } from 'react';
import { X, Sparkles, Loader2, CheckSquare, Square, Trash2, UploadCloud, FileSpreadsheet } from 'lucide-react';
import { supabase } from '../lib/supabase';
import * as XLSX from 'xlsx';

interface ImportItem {
  id: number;
  name: string;
  description: string;
  quantity: number;
  state: string;
  location: string;
  selected: boolean;
}

export default function AlmoxarifadoImportModal({ onClose, onImported, addToast }: { onClose: () => void; onImported: () => void; addToast: (m: string, t?: any) => void }) {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [parsedItems, setParsedItems] = useState<ImportItem[]>([]);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    try {
      if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
        const data = await file.arrayBuffer();
        const workbook = XLSX.read(data);
        const sheetName = workbook.SheetNames[0];
        const csvText = XLSX.utils.sheet_to_csv(workbook.Sheets[sheetName]);
        setText(prev => prev ? prev + '\n' + csvText : csvText);
        addToast('Planilha extraída com sucesso! Pode clicar em Processar.', 'success');
      } else {
        const textData = await file.text();
        setText(prev => prev ? prev + '\n' + textData : textData);
        addToast('Arquivo extraído com sucesso!', 'success');
      }
    } catch (err: any) {
      addToast('Erro ao ler arquivo: ' + err.message, 'error');
    }
  };

  async function handleAnalyze() {
    if (!text.trim()) return addToast('Cole algum texto da planilha primeiro.', 'warning');
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Não autenticado');

      const sysPrompt = `Você é um assistente do Almoxarifado Ohmega. Eu vou enviar um texto copiado de uma planilha CSV ou Excel.
Você deve extrair todos os itens de inventário e retornar EXATAMENTE um JSON com esta estrutura:
{
  "items": [
    { "name": "...", "description": "curto, sem quebras", "quantity": numero_inteiro, "state": "disponivel|em_uso|danificado|descartado", "location": "Gaveta, Prateleira ou vazio" }
  ]
}

REGRAS:
- 'state' DEVE ser estritamente um desses 4 valores. Tente deduzir (ex: "Sucata" = descartado, "Com Lucas" = em_uso). O padrão é "disponivel".
- 'quantity' deve ser numero. Se não achar, use 1.
- Responda SÓ com o JSON válido, sem texto antes ou depois.`;

      // Chama a edge function via proxy
      const res = await fetch(import.meta.env.VITE_SUPABASE_URL + '/functions/v1/openai-proxy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [{ role: 'system', content: sysPrompt }, { role: 'user', content: text }],
          temperature: 0.1
        })
      });

      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      const content = data.choices[0].message.content.trim().replace(/^```json/, '').replace(/```$/, '').trim();
      
      const parsed = JSON.parse(content);
      if (parsed.items && Array.isArray(parsed.items)) {
        setParsedItems(parsed.items.map((it: any, i: number) => ({ ...it, id: i, selected: true })));
        addToast(`A IA encontrou ${parsed.items.length} itens! Ajuste se necessário e confirme.`);
      } else {
        throw new Error('Formato inesperado retornado pela IA.');
      }
    } catch (e: any) {
      console.error(e);
      addToast('Erro na conversão: ' + e.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  async function handleImport() {
    const toImport = parsedItems.filter(i => i.selected);
    if (!toImport.length) return addToast('Nenhum item selecionado.', 'warning');
    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const payloads = toImport.map(it => ({
        name: it.name,
        description: it.description || null,
        quantity: it.quantity || 1,
        state: it.state || 'disponivel',
        location: it.location || null,
        created_by: user?.id
      }));

      // Inserção em batch
      const { error } = await supabase.from('inventory_items').insert(payloads);
      if (error) throw error;

      addToast(`Sucesso! ${toImport.length} itens foram adicionados ao inventário.`, 'success');
      onImported();
      onClose();
    } catch (e: any) {
      addToast('Erro ao salvar no banco: ' + e.message, 'error');
      setSaving(false);
    }
  }

  function toggleSelect(id: number) {
    setParsedItems(p => p.map(it => it.id === id ? { ...it, selected: !it.selected } : it));
  }

  function toggleAll() {
    const anyUnselected = parsedItems.some(i => !i.selected);
    setParsedItems(p => p.map(it => ({ ...it, selected: !!anyUnselected })));
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-[#1a1a1a] border border-ohmega-green/30 shadow-[0_0_50px_rgba(0,255,163,0.1)] rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="p-5 border-b border-gray-800 flex justify-between items-center bg-[#121212] rounded-t-2xl">
          <h2 className="text-xl font-bold flex items-center gap-2 text-white">
            <Sparkles className="w-5 h-5 text-ohmega-green" /> Importação com IA
          </h2>
          <button onClick={onClose} disabled={saving} className="text-gray-400 hover:text-white p-1 transition"><X className="w-5 h-5" /></button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {parsedItems.length === 0 ? (
            <div className="space-y-4 flex flex-col items-center">
              <div className="flex justify-between items-center w-full">
                <p className="text-sm text-gray-300">Cole os dados aqui, ou importe uma planilha:</p>
                <input type="file" accept=".csv,.xlsx,.xls,.txt" onChange={handleFileUpload} className="hidden" ref={fileInputRef} />
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-2 bg-[#121212] border border-gray-700 text-sm font-bold text-gray-300 rounded-xl hover:text-white hover:border-gray-500 transition flex items-center gap-2 active:scale-95"
                >
                  <FileSpreadsheet className="w-4 h-4" /> Importar Arquivo
                </button>
              </div>

              <textarea
                value={text} onChange={e => setText(e.target.value)}
                placeholder="Exemplo colado ou arquivo importado:&#10;Resistor 10k, 50, Gaveta 2&#10;Multímetro, 1, Em uso com João"
                rows={10}
                className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-3 text-sm text-white focus:border-ohmega-green outline-none transition resize-none custom-scrollbar"
              />
              <button
                onClick={handleAnalyze} disabled={loading || !text.trim()}
                className="w-full py-3 bg-ohmega-green text-ohmega-dark rounded-xl font-bold hover:bg-emerald-400 transition flex items-center justify-center gap-2 disabled:opacity-50 active:scale-95 mt-4"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
                {loading ? 'Analisando dados...' : 'Processar com IA'}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <button onClick={toggleAll} className="flex items-center gap-2 text-sm text-gray-300 hover:text-white transition">
                  {parsedItems.some(i => !i.selected) ? <Square className="w-4 h-4 text-gray-500" /> : <CheckSquare className="w-4 h-4 text-ohmega-green" />}
                  Selecionar Todos
                </button>
                <span className="text-sm text-gray-400 font-bold bg-[#121212] px-3 py-1 rounded-lg border border-gray-800">
                  {parsedItems.filter(i => i.selected).length} a importar
                </span>
              </div>
              
              <div className="border border-gray-800 rounded-xl overflow-hidden divide-y divide-gray-800/50 max-h-[50vh] overflow-y-auto custom-scrollbar">
                {parsedItems.map(it => (
                  <div key={it.id} className="p-3 flex items-center gap-4 hover:bg-[#121212] transition">
                    <button onClick={() => toggleSelect(it.id)} className="text-gray-400 pr-2">
                      {it.selected ? <CheckSquare className="w-5 h-5 text-ohmega-green" /> : <Square className="w-5 h-5 border-gray-600 rounded-lg" />}
                    </button>
                    <div className="flex-1 grid grid-cols-4 gap-2 items-center">
                      <div className="col-span-2">
                        <input className="bg-transparent text-sm font-bold text-white w-full outline-none" value={it.name} onChange={e => setParsedItems(p => p.map(x => x.id === it.id ? { ...x, name: e.target.value } : x))} />
                        <input className="bg-transparent text-[10px] text-gray-500 w-full outline-none" placeholder="Descrição" value={it.description} onChange={e => setParsedItems(p => p.map(x => x.id === it.id ? { ...x, description: e.target.value } : x))} />
                      </div>
                      <div>
                        <input type="number" className="bg-[#1a1a1a] border border-gray-700 rounded px-2 py-1 text-xs text-center w-16 outline-none focus:border-ohmega-green text-white" value={it.quantity} onChange={e => setParsedItems(p => p.map(x => x.id === it.id ? { ...x, quantity: parseInt(e.target.value) || 1 } : x))} />
                      </div>
                      <div>
                        <select className="bg-[#1a1a1a] border border-gray-700 rounded px-2 py-1 text-xs outline-none focus:border-ohmega-green text-white w-full" value={it.state} onChange={e => setParsedItems(p => p.map(x => x.id === it.id ? { ...x, state: e.target.value } : x))}>
                          <option value="disponivel">Disponível</option>
                          <option value="em_uso">Em Uso</option>
                          <option value="danificado">Danificado</option>
                          <option value="descartado">Descartado</option>
                        </select>
                      </div>
                    </div>
                    <button onClick={() => setParsedItems(p => p.filter(x => x.id !== it.id))} className="text-gray-600 hover:text-red-400 p-2 opacity-50 hover:opacity-100 transition">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex gap-3 pt-2">
                <button onClick={() => setParsedItems([])} className="flex-1 py-3 bg-[#121212] flex justify-center text-gray-400 rounded-xl font-bold hover:bg-gray-800 transition active:scale-95">Refazer</button>
                <button onClick={handleImport} disabled={saving || !parsedItems.some(i => i.selected)} className="flex-[2] py-3 bg-ohmega-green text-ohmega-dark rounded-xl font-bold hover:bg-emerald-400 flex items-center justify-center gap-2 transition disabled:opacity-50 active:scale-95">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckSquare className="w-4 h-4" />}
                  Confirmar Importação
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
