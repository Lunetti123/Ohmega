import { useState, type ChangeEvent, type Dispatch, type SetStateAction } from 'react';
import { logAudit } from '../../lib/audit';
import { errorText } from '../../lib/db';
import { getErrorMessage } from '../../lib/funMessages';
import { getFirstZodError, inventarioSchema } from '../../lib/schemas';
import type { ToastType } from '../../components/Toast';
import type { Profile } from '../../types';
import {
  createItem,
  deleteItem,
  logLoan,
  setItemLoanState,
  updateItem,
  uploadItemPhoto,
} from './api';
import type { AcaoEmprestimo, ItemEstoque, ItemForm } from './types';
import { EMPTY_FORM, formFromItem } from './view';

interface Params {
  profile: Profile;
  items: ItemEstoque[];
  setItems: Dispatch<SetStateAction<ItemEstoque[]>>;
  reload: () => void;
  addToast: (message: string, type?: ToastType) => void;
}

/**
 * Criar, editar, apagar, emprestar e devolver itens, e subir a foto. Quase tudo atualiza a lista
 * antes da resposta do servidor e, se o banco recusar, desfaz buscando a lista de novo.
 */
export function useAcoesAlmoxarifado({ profile, items, setItems, reload, addToast }: Params) {
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ItemEstoque | null>(null);
  const [form, setForm] = useState<ItemForm>({ ...EMPTY_FORM });
  const [saving, setSaving] = useState(false);
  const [confirmDel, setConfirmDel] = useState<string | null>(null);

  const openNew = () => {
    setEditItem(null);
    setForm({ ...EMPTY_FORM });
    setShowModal(true);
  };

  const openEdit = (item: ItemEstoque) => {
    setForm(formFromItem(item));
    setEditItem(item);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditItem(null);
  };

  const handleSave = async () => {
    const validationError = getFirstZodError(inventarioSchema, form);
    if (validationError) {
      addToast(validationError, 'error');
      return;
    }
    setSaving(true);
    try {
      if (editItem) {
        // Optimistic update: reflete na UI antes da resposta do servidor
        const updated = {
          ...editItem,
          name: form.name,
          description: form.description || null,
          quantity: form.quantity,
          location: form.location || null,
          state: form.state,
          photo_url: form.photo_url || null,
          updated_at: new Date().toISOString(),
        };
        setItems(prev => prev.map(i => (i.id === editItem.id ? updated : i)));
        setShowModal(false);
        setEditItem(null);
        setForm({ ...EMPTY_FORM });
        const { error } = await updateItem(editItem.id, {
          name: form.name,
          description: form.description || null,
          quantity: form.quantity,
          location: form.location || null,
          state: form.state,
          photo_url: form.photo_url || null,
          updated_at: new Date().toISOString(),
        });
        if (error) throw error;
        await logAudit('Editou item', 'Item: ' + form.name, 'inventory', editItem.id);
        addToast('Circuito atualizado! ✏️');
      } else {
        const { data, error } = await createItem({
          name: form.name,
          description: form.description || null,
          quantity: form.quantity,
          location: form.location || null,
          state: form.state,
          photo_url: form.photo_url || null,
          created_by: profile.id,
        });
        if (error) throw error;
        if (data) setItems(prev => [data, ...prev]);
        await logAudit('Adicionou item', 'Item: ' + form.name, 'inventory', data?.id);
        addToast('Peça catalogada no circuito! 📦');
        setShowModal(false);
        setForm({ ...EMPTY_FORM });
      }
    } catch (e) {
      addToast(getErrorMessage(errorText(e)), 'error');
      reload(); // revert em caso de erro
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDel) return;
    // Optimistic: remove da UI imediatamente
    const removed = items.find(i => i.id === confirmDel);
    setItems(prev => prev.filter(i => i.id !== confirmDel));
    setConfirmDel(null);
    const { error } = await deleteItem(confirmDel);
    if (error) {
      // Revert se falhou
      if (removed) setItems(prev => [removed, ...prev]);
      addToast('Erro ao remover item.', 'error');
      return;
    }
    await logAudit(
      'Removeu item',
      removed ? 'Item: ' + removed.name : 'ID: ' + confirmDel,
      'inventory',
      confirmDel,
    );
    addToast('Item removido.', 'warning');
  };

  const handleLoan = async (item: ItemEstoque, action: AcaoEmprestimo) => {
    try {
      const newState = action === 'emprestar' ? 'em_uso' : 'disponivel';
      const newBorrowedBy = action === 'emprestar' ? profile.id : null;

      setItems(prev =>
        prev.map(i =>
          i.id === item.id ? { ...i, state: newState, borrowed_by: newBorrowedBy } : i,
        ),
      );

      const { error } = await setItemLoanState(item.id, {
        state: newState,
        borrowed_by: newBorrowedBy,
        borrowed_at: action === 'emprestar' ? new Date().toISOString() : null,
      });

      if (error) throw error;

      await logLoan({
        item_id: item.id,
        user_id: profile.id,
        user_name: profile.name,
        action: action === 'emprestar' ? 'emprestimo' : 'devolucao',
      });

      addToast(
        action === 'emprestar'
          ? 'Item emprestado para você! ✋'
          : 'Item devolvido ao almoxarifado! 🙌',
      );
    } catch (e) {
      addToast('Erro ao registrar empréstimo: ' + errorText(e), 'error');
      reload();
    }
  };

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setForm(f => ({ ...f, uploading: true }));
    try {
      const { publicUrl, error } = await uploadItemPhoto(file);
      if (error) throw error;
      setForm(f => ({ ...f, photo_url: publicUrl ?? '' }));
    } catch (err) {
      addToast('Erro ao fazer upload da foto: ' + errorText(err), 'error');
    } finally {
      setForm(f => ({ ...f, uploading: false }));
    }
  };

  return {
    showModal,
    editItem,
    form,
    setForm,
    saving,
    confirmDel,
    setConfirmDel,
    openNew,
    openEdit,
    closeModal,
    handleSave,
    handleDelete,
    handleLoan,
    handlePhotoUpload,
  };
}
