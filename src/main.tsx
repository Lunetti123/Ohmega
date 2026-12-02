import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import * as Sentry from '@sentry/react'
import '@fontsource-variable/montserrat'
import './index.css'
import App from './App.tsx'

// Sentry: monitoramento de erros em produção.
// Configure VITE_SENTRY_DSN no .env.local com o DSN do seu projeto Sentry.
if (import.meta.env.VITE_SENTRY_DSN) {
  Sentry.init({
    dsn: import.meta.env.VITE_SENTRY_DSN,
    environment: import.meta.env.MODE,
    // Captura 10% das transações de performance (ajuste conforme necessário)
    tracesSampleRate: 0.1,
    // Não captura erros em desenvolvimento
    enabled: import.meta.env.PROD,
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
