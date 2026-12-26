import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/app/App';
import '@/styles/tokens.css';
import '@/styles/global.css';
import '@/styles/d04-overlays.css';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root container #root not found');
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
