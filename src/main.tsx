import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { registerNotificationServiceWorker, supportsServiceWorker } from './utils/browserNotifications';

// Register production Service Worker for background notifications
if (supportsServiceWorker()) {
  window.addEventListener('load', () => {
    registerNotificationServiceWorker().catch(() => {});
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
