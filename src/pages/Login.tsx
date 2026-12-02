import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useLoginForm } from '../features/auth/useLoginForm';
import { useServidorLogin } from '../features/auth/useServidorLogin';
import { getSubmitLabel, getSubtitle, getTitle } from '../features/auth/loginView';
import LoginLayout from '../features/auth/components/LoginLayout';
import LoginForm from '../features/auth/components/LoginForm';
import LoginModeLinks from '../features/auth/components/LoginModeLinks';
import ServidorAlert from '../features/auth/components/ServidorAlert';

function Login() {
  useDocumentTitle('Entrar');

  const { serverStatus, checkingServer, runHealthCheck } = useServidorLogin();
  const form = useLoginForm(runHealthCheck);

  return (
    <LoginLayout title={getTitle(form)} subtitle={getSubtitle(form)}>
      {serverStatus && !serverStatus.ok && (
        <ServidorAlert status={serverStatus} checking={checkingServer} onRetry={runHealthCheck} />
      )}

      <LoginForm
        isSignUp={form.isSignUp}
        isForgotPassword={form.isForgotPassword}
        name={form.name}
        onNameChange={form.setName}
        email={form.email}
        onEmailChange={form.setEmail}
        password={form.password}
        onPasswordChange={form.setPassword}
        showPassword={form.showPassword}
        onToggleShowPassword={form.toggleShowPassword}
        message={form.message}
        isError={form.isError}
        submitLabel={getSubmitLabel(form, form.loading)}
        loading={form.loading}
        onSubmit={form.handleSubmit}
      />

      <LoginModeLinks
        isSignUp={form.isSignUp}
        isForgotPassword={form.isForgotPassword}
        onToggleSignUp={form.toggleSignUp}
        onToggleForgotPassword={form.toggleForgotPassword}
      />
    </LoginLayout>
  );
}

export default Login;
