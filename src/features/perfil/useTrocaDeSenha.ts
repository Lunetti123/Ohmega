import { useState } from 'react';
import { updatePassword } from './api';
import { validatePasswordChange } from './view';

/** A seção de troca de senha. Ela já começa aberta quando a pessoa chegou pelo link de recuperação. */
export function useTrocaDeSenha(initiallyOpen: boolean) {
  const [showPasswordSection, setShowPasswordSection] = useState(initiallyOpen);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');
  const [passwordIsError, setPasswordIsError] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const handlePasswordChange = async () => {
    const invalid = validatePasswordChange(newPassword, confirmPassword);
    if (invalid) {
      setPasswordIsError(true);
      setPasswordMessage(invalid);
      return;
    }

    setSavingPassword(true);
    setPasswordMessage('');
    setPasswordIsError(false);

    try {
      const { error } = await updatePassword(newPassword);
      if (error) throw error;
      setPasswordIsError(false);
      setPasswordMessage('Senha trocada! Agora guarda ela num lugar seguro. 🔐');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      console.error(err);
      setPasswordIsError(true);
      setPasswordMessage('Erro ao trocar a senha. Tenta de novo.');
    } finally {
      setSavingPassword(false);
    }
  };

  return {
    showPasswordSection,
    toggleSection: () => setShowPasswordSection(open => !open),
    newPassword,
    setNewPassword,
    confirmPassword,
    setConfirmPassword,
    passwordMessage,
    passwordIsError,
    savingPassword,
    handlePasswordChange,
  };
}
