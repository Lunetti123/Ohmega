import { useState, useRef } from 'react';
import { X, Loader2, CheckSquare, Square, Trash2, FileSpreadsheet, Download } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { exportToCSV } from '../lib/csv';
import {
  INVENTORY_TEMPLATE_HEADERS,
  INVENTORY_TEMPLATE_ROWS,
  parseInventoryText,
  type InventoryState,
} from '../lib/inventoryImport';
import type { ToastType } from './Toast';

interface ImportItem {
  id: number;
  name: string;
  description: string;
  quantity: number;
  state: InventoryState;
  location: string;
  selected: boolean;
}

interface Props {
  onClose: () => void;
  onImported: () => void;
  addToast: (message: string, type?: ToastType) => void;
}

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

export default function AlmoxarifadoImportModal({ onClose, onImported, addToast }: Props) {
  const [text, setText] = useState('');
  const [parsedItems, setParsedItems] = useState<ImportItem[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      if (/\.xlsx?$/i.test(file.name)) {
        // A biblioteca de planilhas é pesada: só carrega quando alguém escolhe um .xlsx/.xls
        const XLSX = await import('xlsx');
        const data = await file.arrayBuffer();
        const workbook = XLSX.read(data);
        const csvText = XLSX.utils.sheet_to_csv(workbook.Sheets[workbook.SheetNames[0]]);
        setText(prev => (prev ? prev + '\n' + csvText : csvText));
        addToast('Planilha lida. Confira o texto e clique em "Ler dados".', 'success');
      } else {
        const textData = await file.text();
        setText(prev => (prev ? prev + '\n' + textData : textData));
        addToast('Arquivo lido. Confira o texto e clique em "Ler dados".', 'success');
      }
    } catch (err) {
      addToast('Erro ao ler o arquivo: ' + errorMessage(err), 'error');
    } finally {
      e.target.value = '';
    }
  };

  function handleParse() {
    if (!text.trim()) return addToast('Cole os dados ou importe um arquivo primeiro.', 'warning');
    const result = parseInventoryText(text);
    setWarnings(result.warnings);
    if (result.items.length === 0) {
      return addToast('Não encontrei nenhum item. Veja as colunas aceitas abaixo da caixa de texto.', 'warning');
    }
    setParsedItems(result.items.map((it, i) => ({ ...it, id: i, selected: true })));
    addToast(
      `Encontrei ${result.items.length} ${result.items.length === 1 ? 'item' : 'itens'}. Confira e confirme.`,
      'success',
    );
  }

  async function handleImport() {
    const toImport = parsedItems.filter(i => i.selected);
    if (!toImport.length) return addToast('Nenhum item selecionado.', 'warning');
    setSaving(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const payloads = toImport.map(it => ({
        name: it.name,
        description: it.description || null,
        quantity: it.quantity,
        state: it.state,
        location: it.location || null,
        created_by: user?.id,
      }));

      // Inserção em lote
      const { error } = await supabase.from('inventory_items').insert(payloads);
      if (error) throw error;

      addToast(`${toImport.length} ${toImport.length === 1 ? 'item adicionado' : 'itens adicionados'} ao inventário.`, 'success');
      onImported();
      onClose();
    } catch (err) {
      addToast('Erro ao salvar no banco: ' + errorMessage(err), 'error');
      setSaving(false);
    }
  }

  function updateItem(id: number, patch: Partial<ImportItem>) {
    setParsedItems(p => p.map(it => (it.id === id ? { ...it, ...patch } : it)));
  }

  function toggleAll() {
    const anyUnselected = parsedItems.some(i => !i.selected);
    setParsedItems(p => p.map(it => ({ ...it, selected: anyUnselected })));
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-[#1a1a1a] border border-ohmega-green/30 shadow-[0_0_50px_rgba(0,255,163,0.1)] rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        <div className="p-5 border-b border-gray-800 flex justify-between items-center bg-[#121212] rounded-t-2xl">
          <h2 className="text-xl font-bold flex items-center gap-2 text-white">
            <FileSpreadsheet className="w-5 h-5 text-ohmega-green" /> Importar itens
          </h2>
          <button onClick={onClose} disabled={saving} aria-label="Fechar" className="text-gray-400 hover:text-white p-1 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {parsedItems.length === 0 ? (
            <div className="space-y-4 flex flex-col items-center">
              <div className="flex flex-wrap justify-between items-center gap-2 w-full">
                <p className="text-sm text-gray-300">Cole os dados aqui ou importe uma planilha:</p>
                <div className="flex gap-2">
                  <button
                    onClick={() => exportToCSV('modelo-almoxarifado.csv', INVENTORY_TEMPLATE_HEADERS, INVENTORY_TEMPLATE_ROWS)}
                    className="px-4 py-2 bg-[#121212] border border-gray-700 text-sm font-bold text-gray-300 rounded-xl hover:text-white hover:border-gray-500 transition flex items-center gap-2 active:scale-95"
                  >
                    <Download className="w-4 h-4" /> Baixar modelo
                  </button>
                  <input type="file" accept=".csv,.xlsx,.xls,.txt" onChange={handleFileUpload} className="hidden" ref={fileInputRef} />
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="px-4 py-2 bg-[#121212] border border-gray-700 text-sm font-bold text-gray-300 rounded-xl hover:text-white hover:border-gray-500 transition flex items-center gap-2 active:scale-95"
                  >
                    <FileSpreadsheet className="w-4 h-4" /> Importar arquivo
                  </button>
                </div>
              </div>

              <textarea
                value={text}
                onChange={e => setText(e.target.value)}
                aria-label="Dados dos itens"
                placeholder={'Exemplo:\nResistor 10k, 50, Gaveta 2\nMultímetro, 1, Em uso com João'}
                rows={10}
                className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-3 text-sm text-white focus:border-ohmega-green outline-none transition resize-none custom-scrollbar"
              />
              <p className="text-xs text-gray-400 w-full leading-relaxed">
                Colunas aceitas: Nome, Quantidade, Local, Estado (disponivel, em_uso, danificado ou descartado) e Descrição.
                Com cabeçalho, a ordem não importa; sem cabeçalho, use essa ordem. Aceita CSV com vírgula, ponto e vírgula ou
                tabulação, e planilhas Excel. Um item por linha.
              </p>
              <button
                onClick={handleParse}
                disabled={!text.trim()}
                className="w-full py-3 bg-ohmega-green text-ohmega-dark rounded-xl font-bold hover:bg-emerald-400 transition flex items-center justify-center gap-2 disabled:opacity-50 active:scale-95 mt-4"
              >
                Ler dados
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {warnings.length > 0 && (
                <ul role="status" className="text-xs text-yellow-300 bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-3 space-y-1">
                  {warnings.map(w => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              )}

              <div className="flex justify-between items-center">
                <button onClick={toggleAll} className="flex items-center gap-2 text-sm text-gray-300 hover:text-white transition">
                  {parsedItems.some(i => !i.selected) ? (
                    <Square className="w-4 h-4 text-gray-500" />
                  ) : (
                    <CheckSquare className="w-4 h-4 text-ohmega-green" />
                  )}
                  Selecionar todos
                </button>
                <span className="text-sm text-gray-400 font-bold bg-[#121212] px-3 py-1 rounded-lg border border-gray-800">
                  {parsedItems.filter(i => i.selected).length} a importar
                </span>
              </div>

              <div className="border border-gray-800 rounded-xl overflow-hidden divide-y divide-gray-800/50 max-h-[50vh] overflow-y-auto custom-scrollbar">
                {parsedItems.map(it => (
                  <div key={it.id} className="p-3 flex items-center gap-4 hover:bg-[#121212] transition">
                    <button
                      onClick={() => updateItem(it.id, { selected: !it.selected })}
                      aria-label={it.selected ? 'Desmarcar item' : 'Marcar item'}
                      className="text-gray-400 pr-2"
                    >
                      {it.selected ? (
                        <CheckSquare className="w-5 h-5 text-ohmega-green" />
                      ) : (
                        <Square className="w-5 h-5 border-gray-600 rounded-lg" />
                      )}
                    </button>
                    <div className="flex-1 grid grid-cols-4 gap-2 items-center">
                      <div className="col-span-2">
                        <input
                          aria-label="Nome do item"
                          className="bg-transparent text-sm font-bold text-white w-full outline-none"
                          value={it.name}
                          onChange={e => updateItem(it.id, { name: e.target.value })}
                        />
                        <input
                          aria-label="Descrição do item"
                          className="bg-transparent text-[10px] text-gray-500 w-full outline-none"
                          placeholder="Descrição"
                          value={it.description}
                          onChange={e => updateItem(it.id, { description: e.target.value })}
                        />
                      </div>
                      <div>
                        <input
                          type="number"
                          min={0}
                          aria-label="Quantidade"
                          className="bg-[#1a1a1a] border border-gray-700 rounded px-2 py-1 text-xs text-center w-16 outline-none focus:border-ohmega-green text-white"
                          value={it.quantity}
                          onChange={e => {
                            const n = Number.parseInt(e.target.value, 10);
                            updateItem(it.id, { quantity: Number.isNaN(n) ? 1 : Math.max(0, n) });
                          }}
                        />
                      </div>
                      <div>
                        <select
                          aria-label="Estado"
                          className="bg-[#1a1a1a] border border-gray-700 rounded px-2 py-1 text-xs outline-none focus:border-ohmega-green text-white w-full"
                          value={it.state}
                          onChange={e => updateItem(it.id, { state: e.target.value as InventoryState })}
                        >
                          <option value="disponivel">Disponível</option>
                          <option value="em_uso">Em uso</option>
                          <option value="danificado">Danificado</option>
                          <option value="descartado">Descartado</option>
                        </select>
                      </div>
                    </div>
                    <button
                      onClick={() => setParsedItems(p => p.filter(x => x.id !== it.id))}
                      aria-label="Remover item"
                      className="text-gray-600 hover:text-red-400 p-2 opacity-50 hover:opacity-100 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => {
                    setParsedItems([]);
                    setWarnings([]);
                  }}
                  className="flex-1 py-3 bg-[#121212] flex justify-center text-gray-400 rounded-xl font-bold hover:bg-gray-800 transition active:scale-95"
                >
                  Voltar
                </button>
                <button
                  onClick={handleImport}
                  disabled={saving || !parsedItems.some(i => i.selected)}
                  className="flex-[2] py-3 bg-ohmega-green text-ohmega-dark rounded-xl font-bold hover:bg-emerald-400 flex items-center justify-center gap-2 transition disabled:opacity-50 active:scale-95"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckSquare className="w-4 h-4" />}
                  Confirmar importação
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
