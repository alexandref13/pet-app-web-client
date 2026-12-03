import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import App from '@/app/App';
import { reportUncaughtReactError } from '@/app/report-uncaught-react-error';
import { registerServices } from '@/app/services';

import '@/shared/theme/global.css';

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Elemento #root não encontrado em index.html');

// Antes de renderizar; o adaptador do Sentry carrega por import() dinâmico e não atrasa a tela
registerServices();

createRoot(rootElement, { onUncaughtError: reportUncaughtReactError }).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
