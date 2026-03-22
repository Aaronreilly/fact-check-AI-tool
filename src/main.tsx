import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

window.addEventListener('error', (event) => {
  console.error('Global window error:', event.error || event.message, event);
});

window.addEventListener('unhandledrejection', (event) => {
  console.error('Global unhandled rejection:', event.reason);
});

console.log('Starting app render...');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
