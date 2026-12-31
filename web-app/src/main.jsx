import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import { initMonitoring } from './lib/monitoring.js';

initMonitoring();
import './index.css';
import './marketing.css';
import App from './App.jsx';

// Public pages arrive with their text already in the HTML (scripts/prerender.mjs)
// for readers that don't run JavaScript. The app draws its own copy, so clear it.
const root = document.getElementById('root');
root.replaceChildren();
root.removeAttribute('data-prerendered');

createRoot(root).render(
  <StrictMode>
    <ErrorBoundary><App /></ErrorBoundary>
  </StrictMode>
);
