import { useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  extractErrorMessage,
  getAuthRedirectMessage,
  normalizeEmail,
  resolveUserProfile,
  signOutClean,
  translateAuthError,
} from '../../lib/auth';
import { sendPasswordReset, signInWithPassword, signUpWithPassword } from './api';
import {
  MISSING_EMAIL_MESSAGE,
  PROFILE_MISSING_FALLBACK_MESSAGE,
  RESET_SENT_MESSAGE,
  getRecoveryRedirect,
  getSignUpMessage,
  isFetchFailure,
  validateLoginFields,
} from './loginView';

/**
 * O formulário de login: os três modos (entrar, criar conta, recuperar senha), os campos e o envio.
 * `onNetworkFailure` roda quando o erro parece falha de rede, para a tela conferir o servidor.
 */
export function useLoginForm(onNetworkFailure: () => void) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [isSignUp, setIsSignUp] = useState(false);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const initialReasonMsg = getAuthRedirectMessage(searchParams.get('reason'));
  const [message, setMessage] = useState(initialReasonMsg ?? '');
  const [isError, setIsError] = useState(Boolean(initialReasonMsg));

  const handleForgotPassword = async () => {
    const cleanEmail = normalizeEmail(email);
    if (!cleanEmail) {
      setIsError(true);
      setMessage(MISSING_EMAIL_MESSAGE);
      return;
    }
    setLoading(true);
    setMessage('');
    setIsError(false);
    try {
      const { error } = await sendPasswordReset(
        cleanEmail,
        getRecoveryRedirect(window.location.origin),
      );
      if (error) throw error;
      setIsError(false);
      setMessage(RESET_SENT_MESSAGE);
    } catch (error: unknown) {
      const rawMsg = extractErrorMessage(error);
      setIsError(true);
      setMessage(translateAuthError(rawMsg));
      if (isFetchFailure(rawMsg)) {
        onNetworkFailure();
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (isForgotPassword) {
      await handleForgotPassword();
      return;
    }

    const cleanEmail = normalizeEmail(email);
    const cleanName = name.trim();

    const missing = validateLoginFields({
      email: cleanEmail,
      password,
      name: cleanName,
      isSignUp,
    });
    if (missing) {
      setIsError(true);
      setMessage(missing);
      return;
    }

    setLoading(true);
    setMessage('');
    setIsError(false);

    try {
      if (isSignUp) {
        const { data, error } = await signUpWithPassword(cleanEmail, password, cleanName);
        if (error) throw error;

        if (data.session && data.user) {
          const resolution = await resolveUserProfile(data.user);
          if (resolution.status === 'ok') {
            navigate('/dashboard');
            return;
          }
        }

        setIsError(false);
        setMessage(getSignUpMessage(Boolean(data.session)));
        setIsSignUp(false);
      } else {
        const { data, error } = await signInWithPassword(cleanEmail, password);
        if (error) throw error;

        if (data.user) {
          const resolution = await resolveUserProfile(data.user);
          if (resolution.status === 'profile_missing') {
            await signOutClean();
            setIsError(true);
            setMessage(
              getAuthRedirectMessage('profile_missing') ?? PROFILE_MISSING_FALLBACK_MESSAGE,
            );
            return;
          }
          if (resolution.status === 'network_error' || resolution.status === 'query_error') {
            setIsError(true);
            setMessage(translateAuthError(resolution.error));
            return;
          }
        }

        navigate('/dashboard');
      }
    } catch (error: unknown) {
      const rawMsg = extractErrorMessage(error);
      if (import.meta.env.DEV) console.error(error);
      setIsError(true);
      setMessage(translateAuthError(rawMsg));
      if (isFetchFailure(rawMsg)) {
        onNetworkFailure();
      }
    } finally {
      setLoading(false);
    }
  };

  const toggleSignUp = () => {
    setIsSignUp(!isSignUp);
    setMessage('');
    setIsError(false);
  };

  const toggleForgotPassword = () => {
    setIsForgotPassword(!isForgotPassword);
    setIsSignUp(false);
    setMessage('');
    setIsError(false);
  };

  return {
    isSignUp,
    isForgotPassword,
    name,
    setName,
    email,
    setEmail,
    password,
    setPassword,
    showPassword,
    toggleShowPassword: () => setShowPassword(prev => !prev),
    loading,
    message,
    isError,
    handleSubmit,
    toggleSignUp,
    toggleForgotPassword,
  };
}
